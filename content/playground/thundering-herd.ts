// Thundering herd: the text beside the simulator. Written in simple English, for saying out loud.

export type FixId = "merge" | "jitter" | "early" | "stale" | "cap" | "replica";

export type FixNote = {
  id: FixId;
  name: string;
  short: string;
  how: string;
  why: string;
  whyNot: string;
  cost: string;
};

export const fixes: FixNote[] = [
  {
    id: "merge",
    name: "Merge the same requests",
    short: "The first request rebuilds the item. The others wait for its answer.",
    how: "Before asking the database, a request checks if the same rebuild is already running. If yes, it waits for that result. On one server this is a map of running promises, often called single flight. Across all servers it needs a shared lock, for example `SET key value NX PX 5000` in Redis, where NX means set only if it is missing and PX is the expiry in milliseconds.",
    why: "It removes the real waste, which is asking the same question many times. It works for every cause.",
    whyNot: "Requests still wait for one full rebuild. If the rebuild fails, everyone waiting on it fails too.",
    cost: "On one server: a few lines of code. Shared lock: one more network call on a miss, and an expiry on the lock in case its owner crashes.",
  },
  {
    id: "jitter",
    name: "Random expiry times",
    short: "Items saved together no longer expire together.",
    how: "Add a random part to the TTL (Time To Live), the time an item stays in the cache. In real systems 10 to 20 percent of a long TTL is common. This model uses a bigger range because its TTL is only 10 seconds.",
    why: "It is one line of code and it turns one big wave into a steady, small load.",
    whyNot: "It does nothing for one hot item, and it cannot help when the whole cache is empty.",
    cost: "Almost free. Some items live for a shorter time, so there are a few more rebuilds in total.",
  },
  {
    id: "early",
    name: "Refresh before expiry",
    short: "Rebuild in the background while the current answer is still valid.",
    how: "When a request reads an item in the last 20 percent of its life, it starts one background rebuild and still returns the current answer.",
    why: "Users never wait, and the answer they get is never older than the TTL.",
    whyNot: "An item that nobody reads in that last part still expires. An empty cache has nothing to refresh.",
    cost: "More rebuilds, because each item is built before it is really needed. You also need a marker so that only one refresh runs.",
  },
  {
    id: "stale",
    name: "Serve the old answer",
    short: "After expiry, return the old copy while one request refreshes it.",
    how: "Keep the item for some extra time after it expires. During that time return the old copy and refresh it in the background. In HTTP (HyperText Transfer Protocol) caching this is the `stale-while-revalidate` setting.",
    why: "Users never wait, and the page can stay up even when the database is slow.",
    whyNot: "Do not use it where the answer must be exact, such as a balance or the last seat.",
    cost: "Some users see old data, and old copies take more cache memory.",
  },
  {
    id: "cap",
    name: "Limit the rebuilds",
    short: "Rebuilds may use half of the connections. Extra ones fail quickly.",
    how: "Count the rebuild queries that wait or run now. When they reach half of the connections, refuse the next one with a quick error, or show a simpler page.",
    why: "One busy page cannot stop checkout or login, because the other half stays free for them. This separation is called a bulkhead.",
    whyNot: "It does not remove the herd. By itself it can fail more page requests than doing nothing.",
    cost: "You must choose the limit, and decide what the refused users see.",
  },
  {
    id: "replica",
    name: "Keep a spare cache",
    short: "A second copy takes over when the first one goes down.",
    how: "Run a replica that copies every change from the main cache. When the main one stops, the replica is promoted and it already has the data.",
    why: "It is the direct answer to a cache restart, because the cache is never empty.",
    whyNot: "It does nothing for expiry. An expired item is expired in both copies.",
    cost: "About double the cache memory and money. The switch can take some seconds and can lose the last few writes. This model makes it instant.",
  },
];

export const steps = [
  { title: "The cache answers almost everything", text: "The database sees only a little work, so its size is chosen for that small load." },
  { title: "The answer is suddenly missing", text: "An item expires, many items expire together, or the cache restarts empty." },
  { title: "Everyone asks the database at once", text: "Until the first answer comes back, every new request also misses and sends its own query. A longer line means slower answers, and slower answers mean more misses." },
];

export const say =
  "A thundering herd is when many requests wake up for the same thing at the same moment. In caching, a popular item expires and all its requests go to the database together. I would merge the same requests first, so only one of them rebuilds the item. Then I would add a random part to the expiry time, so items do not expire together. If slightly old data is fine, I would serve the old copy while it refreshes. And I would limit how many connections the rebuilds can use, so other features stay safe.";

export const followUps = [
  { q: "What if the server that holds the lock crashes?", a: "The lock needs its own expiry, a little longer than a normal rebuild. After that another request can take it. The owner should also store a random value in the lock and delete it only if the value still matches, so that it never deletes a lock that now belongs to someone else." },
  { q: "Why not just use a longer expiry time?", a: "The herd comes less often, but it is the same size when it comes. Users also see older data. It moves the problem and does not solve it." },
  { q: "Why not just add more database connections?", a: "Connections do not add processor or disk power. After some point more of them make every query slower. In the simulator each connection adds full speed, which a real database cannot do for ever." },
  { q: "How would you notice it in production?", a: "Look at the cache hit rate, the number of queries waiting for a connection, and the slowest 1 percent of requests. A herd shows as a sudden drop in the hit rate and a jump in the other two at the same second. If it repeats at a fixed gap, compare that gap with the TTL." },
  { q: "Where else does a herd happen?", a: "Many clients reconnect together after a server restart, many jobs start at exactly midnight, or many clients retry after the same delay. The idea of the fix is the same: spread them with a random delay, and limit how many you accept at once." },
];

export const limits =
  "This is a simple model for learning. Every query takes the same time, the cache answers at once, and users do not retry. A real system behaves in the same direction, but do not use these numbers for planning.";

export const reading = [
  { to: "/read/system-design/fundamentals/caching", label: "Caching" },
  { to: "/read/system-design/fundamentals/resilience-patterns", label: "Resilience patterns" },
  { to: "/read/system-design/fundamentals/redis", label: "Redis" },
];
