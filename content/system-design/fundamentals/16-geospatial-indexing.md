---
title: Geospatial Indexing (Geohash, Quadtree, S2, H3)
summary: How "find nearby" works at scale — grid cells, geohash precision, quadtrees, Google S2, Uber H3, PostGIS and Redis GEO, with trade-offs for moving objects.
category: Storing Data
order: 57
---

## The problem

"Find drivers within 2 km" naïvely means computing distance to every driver — O(N) per query, impossible at 1M drivers and thousands of queries per second. We need to **index space** so we only look at nearby candidates.

A plain B-tree on `(lat, lng)` doesn't work well: it can range-scan one dimension, not two.

### Why a B-tree on latitude and longitude fails

A B-tree sorts keys along **one line**. Space has two dimensions, and "nearby" means close in both at once.

```
WHERE lat BETWEEN 12.95 AND 12.99 AND lng BETWEEN 77.57 AND 77.61
```

- An index on `lat` finds every point in a thin **horizontal band that wraps the whole planet**: Bengaluru, but also everything at the same latitude in Thailand, Central America and the Pacific. The `lng` condition then filters most of them out, one by one.
- A composite index on `(lat, lng)` doesn't help much: after a **range** on the first column, the second column isn't sorted within that range, so `lng` is still a filter, not a seek ([indexing](/fundamentals/file-organization-and-indexing)).
- Two separate indexes intersected with a bitmap scan still read the whole latitude band and the whole longitude band.

The work grows with the size of a **band**, not with the size of the **neighbourhood**. Every spatial index below solves this the same basic way: **map 2-D space onto keys so that points close together on the map are usually close together in the key order**, or organise space into a tree of regions.

## Precise definitions

| Term | Precise meaning | What it is *not* |
|---|---|---|
| **Cell** | A region of the map with an ID; every point belongs to exactly one cell at a given level | Not a circle. Cells are rectangles, quadrilaterals or hexagons. |
| **Resolution / precision** | How finely space is divided; higher means smaller cells | Not accuracy of the GPS reading itself. |
| **Space-filling curve** | A path that visits every cell once, turning 2-D positions into a 1-D order (Z-order, Hilbert) | Not distance-preserving. Nearby cells *usually*, not always, get nearby numbers. |
| **Covering** | The set of cells that together contain a search region | Not exact. It always includes some area outside the region, so results need an exact-distance filter. |
| **k-ring** | A cell plus all cells within k steps of it | Not a radius in metres. You choose k from the cell size. |

## Approaches

### 1. Geohash

Interleave latitude/longitude bits and encode as base-32 strings. Each extra character subdivides the cell into 32.

How the bits are produced, for Bengaluru (12.97° N, 77.59° E): repeatedly halve the longitude range and the latitude range, writing 1 if the point is in the upper half and 0 if in the lower half, alternating longitude and latitude.

```
bit  dimension  range           midpoint   point   bit
1    lng        [-180, 180]     0          77.59   1
2    lat        [-90, 90]       0          12.97   1
3    lng        [0, 180]        90         77.59   0
4    lat        [0, 90]         45         12.97   0
5    lng        [0, 90]         45         77.59   1
                                         bits 11001 = 25 → base-32 character "t"
```

Continuing for 10 more bits gives `"tdr"`, and every extra character narrows the cell further. Because each character refines the one before, a longer geohash is always **inside** any shorter geohash it starts with.

| Precision (chars) | Cell size (approx) |
|---|---|
| 4 | 39 km × 19.5 km |
| 5 | 4.9 km × 4.9 km |
| 6 | 1.2 km × 0.6 km |
| 7 | 153 m × 153 m |

(Sizes are at the equator. East–west width shrinks towards the poles because lines of longitude converge.)

- Nearby points usually share a **prefix** → index with an ordinary string/B-tree index or a key-value store.
- **Edge problem:** two points can be 1 m apart but in different cells (different prefixes). Always query the cell **plus its 8 neighbours**.
- Redis `GEOADD/GEOSEARCH` uses geohash-encoded sorted sets internally.

### 2. Quadtree

Recursively split a square into 4 children until each leaf holds ≤ K points. Dense cities get deep trees, deserts stay shallow → **adapts to density**.
- Usually built **in memory**; great for mostly static data (restaurants, businesses).
- For **moving** objects (drivers), constant updates mean frequent node splits/merges → costly. Rebuild periodically or prefer fixed grids.

```
┌─────────┬─────────┐
│         │ ┌──┬──┐ │   sparse quadrants stay large;
│  (3)    │ ├──┼──┤ │   the dense city-centre quadrant
│         │ └──┴──┘ │   is split again and again
├─────────┼─────────┤
│  (1)    │  (2)    │
└─────────┴─────────┘
```

### 3. Google S2

Projects the sphere onto a cube, then uses a Hilbert curve to number cells in 30 levels. Good locality, accurate on the sphere, supports covering arbitrary regions with cells. Used by Google Maps, Foursquare, and historically by Uber.

Each cell ID is a 64-bit integer, so S2 cells sit in any ordinary integer index. The Hilbert curve keeps locality better than geohash's Z-order curve: it never makes the long jumps that Z-order makes between quadrants. S2's `RegionCoverer` turns a circle or polygon into a small set of cells of mixed levels, which become a handful of integer range scans.

### 4. Uber H3

Hierarchical **hexagonal** grid (16 resolutions). Hexagons have the great property that **all 6 neighbours are equidistant** — ideal for "ring of cells around me" (k-ring), surge-pricing zones, demand heatmaps and ETA smoothing.

H3 projects an icosahedron onto the globe; each resolution has 12 pentagons, placed mostly over oceans, because a sphere can't be tiled with hexagons alone. A parent hexagon's seven children cover it only **approximately**, so rolling data up from fine to coarse resolution isn't exact at the edges.

### 5. Database spatial indexes

**PostGIS** (GiST/R-tree) supports `ST_DWithin`, polygons, geofences — excellent for relatively static data and geofence queries (airport zones, city boundaries). Less suited to 250k position updates/s.

An **R-tree** groups nearby objects into bounding boxes, boxes into larger boxes, and so on; a search descends only into boxes that overlap the query. It handles shapes (polygons, lines), not just points, which grids handle poorly.

```sql
-- geography type: distances in metres on the spheroid
CREATE INDEX ON places USING gist (location);

SELECT id, name FROM places
WHERE ST_DWithin(location, ST_MakePoint(77.5946, 12.9716)::geography, 2000);  -- lng first, then lat

-- k nearest, using the index for ordering
SELECT id FROM places
ORDER BY location <-> ST_MakePoint(77.5946, 12.9716)::geography
LIMIT 10;
```

## Worked example: "drivers within 2 km"

A rider in Bengaluru at (12.9716, 77.5946) wants available drivers within 2 km.

**Step 1: pick a cell size at least as large as the radius.** Geohash precision 5 gives cells of about 4.9 km. The rider's own cell plus its 8 neighbours extends at least one full cell (≥ 4.9 km) in every direction from the rider's cell, so a 2 km circle around the rider can't escape that 3 × 3 block.

**Step 2: look up candidates.** Fetch the driver sets for those 9 cell IDs. That's 9 key lookups (or 9 prefix range scans), no matter how many drivers exist worldwide.

**Step 3: filter exactly.** The 3 × 3 block covers about 14.7 km × 14.7 km ≈ 216 km², while the 2 km circle covers π × 2² ≈ 12.6 km². So roughly 17 out of every 18 candidates are too far away. Compute the real (haversine) distance for each candidate and keep those within 2 km.

**Step 4: rank.** Sort survivors by road **ETA**, not straight-line distance: a driver 800 m away across a river can be 15 minutes out.

**The trade-off.** Finer cells (precision 6) hug the circle more tightly and return fewer wasted candidates, but need more cells to cover it, so more lookups. Coarser cells mean fewer lookups and more filtering. H3 with a k-ring and S2 with a region coverer make the same trade with better-shaped cells.

### The same thing in Redis

```
GEOADD drivers:blr 77.5946 12.9716 driver:7                  # longitude first
GEOSEARCH drivers:blr FROMLONLAT 77.5946 12.9716 BYRADIUS 2 km ASC COUNT 20 WITHDIST
```

Redis stores each member in a sorted set with a 52-bit geohash as the score, and `GEOSEARCH` (Redis 6.2+) does the cell-plus-neighbours search and the exact distance filter for you. One gap: members of a sorted set **can't expire individually**, so a driver who goes offline stays in the set until removed. Keep a separate heartbeat (a key with a TTL, or a `last_seen` sorted set) and periodically remove stale members. See [Redis](/fundamentals/redis).

## Where it sits

```
driver app ──location every few s──▶ location service ──▶ in-memory geo index (Redis GEO / H3 cell map), sharded by city
rider app  ──"nearby drivers"──────▶ matching service ──▶ geo index → candidates → ETA service → ranked drivers
static places (shops, geofences) ───▶ PostGIS or a search engine with geo support
```

Moving objects live in a fast, in-memory, expiring index next to the matching service. Static places and polygons live in a database with a real spatial index. The source of truth for trips and payments stays in the transactional database.

## Comparison

| Approach | Best for | Weakness |
|---|---|---|
| Geohash | Simple KV/Redis-based lookup | Rectangular cells distort near poles; edge cases |
| Quadtree | Static points with uneven density | Updates of moving objects are expensive |
| S2 | Accurate region covering on sphere | More complex library |
| **H3** | Moving objects, zone analytics, surge, ETA | Hexagons don't nest perfectly |
| PostGIS | Geofences, polygons, static POIs | Write-heavy moving data |
| Redis GEO | Fast in-memory nearby search with simple setup | Radius queries only; memory-bound, shard by city |

## Moving objects pattern (ride hailing)

1. Driver app sends location every ~3–5 s.
2. Location service updates an **in-memory index** keyed by cell: `cell_id → {driver_ids}` plus `driver_id → (lat, lng, ts, status)`.
3. On cell change, remove from old cell, add to new.
4. Entries **expire** (TTL ~30s) so offline drivers disappear automatically.
5. Query: compute rider's cell, take k-ring neighbours, filter by status/vehicle type, rank by **ETA** (road network), not straight-line distance.
6. Partition the index **by city/region** across nodes.

Most updates don't change cell at all: a driver moving at 30 km/h covers about 40 m in 5 seconds, so with kilometre-sized cells only an occasional update needs the remove-and-add. Location history (for trip replay or analytics) goes to an append-friendly store or a stream, not to the live index ([batch & stream processing](/fundamentals/batch-and-stream-processing)).

## Failure modes in production

- **Latitude and longitude swapped.** PostGIS and Redis take **longitude first**; many APIs say "lat, lng". Swapped points land in the wrong hemisphere or fail validation.
- **Forgetting neighbours.** Searching only the rider's own cell misses drivers metres away across a boundary.
- **Ghost drivers.** Without expiry, drivers whose app died stay "available" forever.
- **Hot cells.** An airport or stadium cell gets far more updates and queries than others; split it to a finer resolution or shard by cell, not just by city.
- **Cell size mismatch.** Cells much smaller than the radius mean dozens of lookups per query; cells much larger mean filtering thousands of candidates.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Points with similar geohashes are close, so close points have similar geohashes." | The first is true; the converse isn't. Points either side of a cell boundary can have completely different prefixes. |
| "A composite B-tree on (lat, lng) handles nearby queries." | After a range on `lat`, `lng` isn't sorted, so it becomes a filter over a planet-wide band. |
| "The nearest driver is the best driver." | Straight-line distance ignores roads, rivers and one-way streets. Rank by ETA. |
| "Geohash cell sizes are the same everywhere." | The quoted sizes are at the equator; cells get narrower east–west towards the poles. |
| "H3 children tile their parent exactly." | They approximate it. Aggregating fine cells into coarse ones has small edge errors. |
| "Store live driver positions in the main SQL database." | Hundreds of thousands of short-lived updates per second belong in memory with a TTL; the database keeps trips, not pings. |

## Interview questions

### Q: Why, from first principles, can't an ordinary index answer "nearby" efficiently?
A B-tree orders keys along one dimension, but nearness needs both latitude and longitude to be close at once. A range on one coordinate returns a band around the whole planet that must be filtered on the other. Spatial indexes fix this by mapping 2-D cells onto 1-D keys with good locality (geohash, S2) or by nesting regions in a tree (quadtree, R-tree).

### Q: Geohash or quadtree for nearby drivers?
Fixed cells (geohash or H3): drivers move every few seconds, and a cell change is an O(1) remove-and-add. Quadtrees adapt to density but constantly rebalance with moving points — better for static places.

### Q: Why do you search neighbouring cells?
Two points metres apart can fall in different cells. Searching the cell plus its neighbours (k-ring) catches them.

### Q: Walk me through finding available drivers within 2 km of a rider.
Compute the rider's cell at a resolution whose cells are at least 2 km across, take it and its neighbours, and fetch the drivers indexed under those cells from the in-memory index. Drop drivers that are offline, busy or the wrong vehicle type, compute exact distance and drop those beyond 2 km, then rank the rest by road ETA and offer the trip to the best few.

### Q: How would you find the 10 nearest restaurants within 5 km?
Use a static spatial index (geohash prefix ranges, quadtree, or PostGIS GiST), expand rings until you have enough candidates, compute exact distances for those, and sort. Cache popular areas.

### Q: How do you choose the cell resolution?
Match cell size to the typical query radius. Cells about the size of the radius need only the cell and its immediate neighbours; much smaller cells need many lookups, and much larger ones return many candidates to filter. Some systems index at two resolutions for different query types.

### Q: How do you remove drivers who go offline?
Give every position a time-to-live: each update refreshes it, and entries that aren't refreshed for about 30 seconds disappear. With Redis GEO, whose members can't expire individually, track last-seen times separately and sweep stale members out.

### Q: When would you use PostGIS rather than an in-memory grid?
For data that changes rarely and needs real geometry: polygons such as delivery zones or airport geofences, point-in-polygon tests, and complex spatial joins. PostGIS handles shapes and exact geodesic distances well, but isn't built for hundreds of thousands of position updates per second.

## Interview soundbites

- "Positions are ephemeral and write-heavy, so I keep them in memory (Redis GEO or an H3-cell map) with a TTL, not in Postgres."
- "I always search the neighbouring cells to handle the cell-boundary case."
- "Hexagons give uniform neighbour distances, which makes k-ring searches and surge zones cleaner."
- "Cells give me candidates cheaply; exact distance and ETA decide the answer."

## Further reading

- Hanan Samet, *Foundations of Multidimensional and Metric Data Structures*: quadtrees, R-trees and space-filling curves in depth.
- Antonin Guttman, *R-Trees: A Dynamic Index Structure for Spatial Searching* (SIGMOD 1984).
- The S2 Geometry library documentation (s2geometry.io) and Uber's H3 documentation (h3geo.org).
- PostGIS documentation: spatial indexing, `ST_DWithin` and KNN ordering.
- Redis documentation: geospatial commands (`GEOADD`, `GEOSEARCH`).
- Related: [Redis](/fundamentals/redis), [File organisation & indexing](/fundamentals/file-organization-and-indexing), [Consistent hashing](/fundamentals/consistent-hashing).
