---
title: Search Engines & Inverted Indexes
summary: Why SQL LIKE can't do search, how an inverted index and text analysis work, BM25 relevance, how Elasticsearch shards, replicates and answers a query, near-real-time indexing, autocomplete and typo tolerance, keeping search in sync with the database, and when Postgres full-text is enough.
category: Storing Data
order: 56
---

## The problem: `LIKE '%phone%'` isn't search

Users type "wireless headphone noise cancelling" into a box. With SQL:

```sql
SELECT * FROM products WHERE title LIKE '%headphone%';
```

- **Slow:** a leading wildcard can't use a B-tree index, so every row is scanned.
- **Literal:** misses "headphones", "Headphones", "head-phone", and "earbuds" (a synonym), and can't tolerate the typo "hedphones".
- **No ranking:** a product mentioning "headphone" once in a long description ranks the same as one titled "Noise Cancelling Wireless Headphones".
- **No facets:** "show counts by brand, price band and rating next to the results" is another set of heavy queries.

Search engines solve this with a different data structure: the **inverted index**. Lucene (1999) is the library behind most of them. **Elasticsearch** (2010) and its fork **OpenSearch** wrap Lucene into a distributed, JSON-over-HTTP system. Solr is the other long-standing option.

## The inverted index

A normal ("forward") index maps **document → words**. An inverted index maps **word → documents**, like the index at the back of a book.

```
Docs:  1: "Wireless noise cancelling headphones"
       2: "Wired headphones with mic"
       3: "Noise cancelling earbuds"

Inverted index (after analysis):
  wireless  → [1]
  nois      → [1, 3]            ← stemmed "noise"
  cancel    → [1, 3]
  headphon  → [1, 2]
  wire      → [2]
  earbud    → [3]
  ...each posting also stores term frequency and positions (for phrase queries)
```

A query `noise headphones` becomes: look up `nois` → {1, 3}, `headphon` → {1, 2}, combine (OR, or AND → {1}), then **score** and sort. Lookups are by term, so the cost depends on the matching postings, not on the total number of documents.

## Analysis: turning text into terms

The same **analyzer** runs on documents when indexing and on the query when searching, so both sides produce matching terms:

| Step | Input → output |
|---|---|
| Character filters | Strip HTML, normalise `&` → "and" |
| **Tokenizer** | "Noise-Cancelling Headphones!" → `Noise`, `Cancelling`, `Headphones` |
| Lowercase | → `noise`, `cancelling`, `headphones` |
| Stop words (optional) | Remove "the", "with", "a" |
| **Stemming / lemmatisation** | `cancelling` → `cancel`, `headphones` → `headphon` |
| Synonyms | `earbuds` ↔ `earphones`, `tv` ↔ `television` |
| Language-specific | Separate analyzers for Hindi, Japanese (no spaces between words) and so on |

Getting analysis right matters more than any other tuning. Most "search is bad" complaints are analysis problems.

## Relevance: BM25

Search engines rank by how well each document matches. The default today is **BM25**, a refinement of TF-IDF:

- **Term frequency (TF):** a document that mentions the term more is more relevant, **with diminishing returns** (the 10th mention adds little).
- **Inverse document frequency (IDF):** **rare** terms matter more. Matching "cancelling" says more than matching "with".
- **Length normalisation:** a match in a short title counts more than one in a 5,000-word description.

On top, real systems add **field boosts** (title matches > description matches) and **business signals** (popularity, rating, in-stock, recency), often via function scores or a learning-to-rank model.

## How Elasticsearch is built

```
Index "products"  =  N primary SHARDS (each a full Lucene index) × R REPLICAS each
     ┌ node A: P0, R1 ┐   ┌ node B: P1, R2 ┐   ┌ node C: P2, R0 ┐
Query → any node acts as COORDINATOR
   1. scatter: send query to one copy of every shard
   2. each shard returns its local top-K (IDs + scores)
   3. gather: coordinator merges into the global top-K
   4. fetch: retrieve full documents for the final page
```

- **Shards** spread data and query work across nodes. **Replicas** give failover and more read capacity.
- **The primary shard count is fixed when the index is created.** Changing it means a split/shrink operation or a full reindex, so size shards up front (commonly tens of GB each).
- **Deep pagination is expensive:** page 1,000 at 10 per page means every shard returns its top 10,010 and the coordinator sorts them all. Elasticsearch caps `from + size` at 10,000 by default. Use `search_after` (cursor-style) for deep scrolling ([API design](/fundamentals/api-design)).

### Near-real-time, not real-time

Lucene writes new documents into immutable **segments**. A document becomes searchable only after a **refresh** opens a new segment, every 1 s by default. So:

- An item saved to the database appears in search **about a second later** (plus the pipeline delay). Design the UX for that.
- Updates are delete-plus-reinsert, and deletes are marks until segments **merge**. Heavy update workloads cost merging I/O.
- Durability comes from a translog (the same idea as a [WAL](/fundamentals/storage-engines)).

## Features users expect, and how they're built

| Feature | Technique |
|---|---|
| **Autocomplete / search-as-you-type** | Edge n-grams at index time (`hea`, `head`, `headp`…) or a completion suggester (in-memory prefix structure). For the top queries, a precomputed **prefix → suggestions** cache in Redis or at the CDN. Debounce on the client ([web clients](/fundamentals/web-clients)). |
| **Typo tolerance** | Fuzzy queries by edit distance (Levenshtein, usually 1–2), or "did you mean" from term statistics |
| **Facets / filters** | Aggregations over keyword fields (brand, price ranges), with filters cached as bitsets |
| **Phrase search** | Positions in postings: "noise cancelling" must be adjacent |
| **Geo filtering** | `geo_distance` queries on geo-point fields ([geospatial](/fundamentals/geospatial-indexing)) |
| **Semantic search** | Embeddings plus approximate nearest-neighbour search (HNSW). Combine with BM25 for **hybrid search**. |

## Keeping search in sync with the database

The database is the **source of truth**. The search index is a **derived view** that can always be rebuilt.

```
Postgres ──(CDC via Debezium / outbox)──▶ Kafka ──▶ indexer service ──▶ Elasticsearch
                                                    (denormalise: join product + brand + price + stock into one doc)
```

- **Don't dual-write** from the app ("save to DB, then to ES"). A crash between the two leaves them out of sync forever. Use CDC or the outbox ([message queues](/fundamentals/message-queues-and-kafka)).
- **Denormalise in the indexer:** search documents are flat and self-contained, with no joins at query time.
- **Make the indexer idempotent**, using the source row's version so an old update can't overwrite a newer one.
- **Reindex with zero downtime** using an alias: build `products_v2` in the background, backfill, catch up from Kafka, then atomically switch the alias `products` from v1 to v2.

## Is Postgres enough?

| Need | Postgres | Elasticsearch / OpenSearch |
|---|---|---|
| Basic full-text over a moderate dataset | `tsvector` + **GIN** index, `ts_rank` | — |
| Fuzzy matching / `LIKE '%x%'` speed-up | `pg_trgm` trigram index | Built in |
| Advanced relevance tuning, synonyms, many languages | Limited | Strong |
| Facets over large result sets | Possible, but heavy | Built in, fast |
| Autocomplete at high QPS | Possible with care | Built in |
| Scale-out of search load | Read replicas | Sharded cluster |
| Operational cost | **No extra system** | A cluster to run, tune and keep in sync |

Start with Postgres full-text for internal tools and modest catalogues. Move to a search engine when relevance, facets, language support or search traffic outgrow it.

## Common misconceptions

| Misconception | Reality |
|---|---|
| "Elasticsearch is a database." | It's a search index: eventually consistent, no multi-document transactions, routinely rebuilt. Keep the truth elsewhere. |
| "Search is real-time." | It's near-real-time: about one refresh interval (1 s by default) plus pipeline lag. |
| "More shards = faster." | Too many small shards add coordination overhead and heap per shard. Size shards deliberately. |
| "Relevance is the algorithm's job." | Most relevance comes from good analysis, field boosts and business signals. |
| "Just add a `LIKE` index." | B-trees can't serve leading wildcards. That needs trigram indexes or a real inverted index. |

## Interview questions

### Q: What is an inverted index?
A map from each term to the list of documents containing it, with frequencies and positions. A query looks up its terms, combines the posting lists and scores the matches, so cost depends on the matching documents, not the corpus size. It's the index at the back of a book, built automatically.

### Q: Why doesn't `LIKE '%term%'` scale, and what replaces it?
A leading wildcard can't use a B-tree, so every row is scanned. There's also no stemming, synonyms, typo tolerance or ranking. Replace it with an inverted index: Postgres full-text or trigram indexes for modest needs, Elasticsearch/OpenSearch for real search.

### Q: How does Elasticsearch execute a query across shards?
The coordinating node sends the query to one copy of every shard. Each returns its local top-K with scores, the coordinator merges them into the global top-K, and then fetches the full documents for the requested page. That's also why deep pagination is costly: every shard must return from + size results.

### Q: A product updated in the database doesn't show in search for a few seconds. Bug?
Expected. Search is near-real-time: documents become searchable after a refresh (1 s by default), plus the CDC → Kafka → indexer delay. If users need to see their own edit immediately, read it from the database on the detail page, or force a refresh for that write sparingly.

### Q: How do you keep Elasticsearch in sync with Postgres?
CDC or a transactional outbox into Kafka, and an idempotent indexer that builds denormalised documents and applies updates only if the version is newer. The index can be rebuilt by replaying or backfilling, and schema changes reindex into a new index behind an alias.

### Q: How would you build autocomplete for an e-commerce search box?
Debounce on the client. On the server, use edge n-grams or a completion suggester over product titles and popular queries, ranked by popularity. Cache the top prefixes in Redis or at the CDN, since a small set of prefixes covers most keystrokes. Add fuzzy matching for typos.

## Interview soundbites

- "Search is a derived view: Postgres is the truth, CDC feeds Kafka, an idempotent indexer feeds Elasticsearch."
- "Most search quality comes from analysis: stemming, synonyms and field boosts before any fancy ranking."
- "Search is near-real-time, about a second behind. The product page reads from the database."
- "For the internal admin search, Postgres full-text with a GIN index is enough; no new cluster."

## Further reading

- Manning, Raghavan & Schütze, *Introduction to Information Retrieval* (free online): inverted indexes, TF-IDF, BM25.
- Gormley & Tong, *Elasticsearch: The Definitive Guide*.
- PostgreSQL documentation: full-text search and `pg_trgm`.
- Related: [Choosing a database](/fundamentals/choosing-a-database), [Storage engines](/fundamentals/storage-engines), [Message queues & Kafka](/fundamentals/message-queues-and-kafka).
