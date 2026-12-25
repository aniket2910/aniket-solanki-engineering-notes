---
title: Kafka
summary: What Kafka is and why it exists, topics, partitions, offsets and consumer groups, how it stores data, ordering, replication, lag, rebalancing, retries, and the scenario questions interviewers build from them.
---

## What is Kafka, and why was it created? {basic}

**In one line:** Kafka is a log that runs on many servers. Services write events at the end of the log. The events stay there for a fixed time, and any number of other services can read them at their own speed.

**Why it was created:** around 2010, LinkedIn had many systems, like activity tracking, search, recommendations and analytics. All of them needed data from each other. Each pair of systems had its own custom pipeline, and it became impossible to maintain. Kafka put one shared log in the middle. Everyone writes there one time, and everyone reads from there.

**In JavaScript terms:**

```ts
const partition: Event[] = [];
partition.push(event);                 // producer: only ever adds at the end

let offset = 0;                        // each consumer group keeps its own position
while (offset < partition.length) {
  await handle(partition[offset]);
  offset++;                            // "commit": remember how far we got
}
```

Kafka is like that array, with three differences. It is saved on disk, it is copied to several machines, and it is divided into parts so that many consumers can share the work.

**The name is not a short form.** Jay Kreps, one of its creators, named it after the writer Franz Kafka, because it is a system made for writing.

**When to use it:** many teams need the same events, you may need to read old events again, the order is important for each item, or the volume is very high. **When not to use it:** for a simple background job in one service.

## Topic, partition, offset, broker, consumer group {basic}

| Term | What it is | Picture |
|---|---|---|
| **Topic** | A stream of events with a name, like `course.published` | The title of a notebook |
| **Partition** | One log where the order is kept. A topic is divided into several partitions | One part of the notebook |
| **Offset** | The number of a message inside its partition | The page number |
| **Broker** | A Kafka server that stores partitions | The shelf |
| **Producer** | It writes the messages | The writer |
| **Consumer group** | A team of consumers that share the work of one topic | One reading club with its own bookmarks |

**These two rules answer most of the follow-up questions:**
1. Inside one group, **each partition is read by exactly one consumer**.
2. **Different groups are independent.** Each group gets every message.

So with rule 1, the consumers share the work. With rule 2, many teams can read the same topic.

## How does Kafka store data? {intermediate}

Also asked: Is Kafka's storage sequential? / Why is Kafka so fast?

**In one line:** each partition is a log on disk. New messages are added only at the end, and the log is divided into files called segments. Kafka never adds a message in the middle, and never changes an old one.

- Kafka writes to the **active segment** file. When this file reaches a size or age limit, Kafka closes it and starts a new one.
- Next to each segment there are small **index files**. They tell Kafka where each offset is in the file. So it can go directly to offset 5,000,000 without reading everything before it.
- Old data is deleted as **complete segments** after the retention time (7 days by default). It does not matter if someone has read it or not.

**Why it is fast:**
1. **It writes in sequence.** Adding at the end of a file is much faster than writing at different places on the disk.
2. **It uses the memory of the operating system (page cache).** So recent data is read from memory.
3. **Zero-copy.** The data goes from the cache directly to the network, without passing through the application.
4. **Batching and compression** on the producer side.

**Compaction is another way to clean up:** here Kafka does not delete by age. It keeps only the latest value of each key. This is useful when you need only the current state, for example the latest profile of each user.

## How does Kafka guarantee ordering? {intermediate}

Also asked: How do you choose a partition key?

**In one line:** Kafka keeps the order only inside one partition. Messages with the same key go to the same partition. So to choose the key, ask "which messages must stay in order together?"

```ts
await producer.send({
  topic: 'orders',
  messages: [{ key: order.id, value: JSON.stringify(event) }],   // created → paid → shipped stay in order
});
```

Kafka finds the partition with `hash(key) % numberOfPartitions`. If there is no key, the messages are spread across the partitions.

**How to choose a key:**
- `orderId`: good. There are many different values, so the messages are spread equally.
- `country`: bad. One country may have 60% of the traffic, so one partition gets too much load. This is called a **hot partition**.
- No key: fine when the order is not important.

**A follow-up where many people make a mistake: "What if you add partitions later?"** `hash(key) % 10` and `hash(key) % 20` give different results. So the new messages of a key can go to a different partition from its old messages, and the order breaks during this change. Also, Kafka cannot reduce the number of partitions later. So start with a few more than you need today.

**"Can you have global order?"** Only with one partition, and then only one consumer can work at a time. You almost never need this.

## You have 10 partitions and 15 consumers in one group. What happens? {intermediate}

**In one line:** ten consumers work and five do nothing, because inside one group a partition goes to only one consumer.

| Consumers in the group | Result with 10 partitions |
|---|---|
| 1 | It reads all 10 |
| 5 | 2 partitions each |
| 10 | 1 partition each, this is the maximum |
| 15 | 10 are working, 5 are only waiting as a backup |

**"So how do you go faster than 10?"** There are three ways. Add more partitions. Or make each message faster to process, for example by writing to the database in batches or removing a slow call. Or process several messages at the same time inside one consumer, but keep the order for each key.

**A recent change that shows you are up to date:** in Kafka 4.2 (February 2026), **share groups** became ready for production. In a share group, several consumers can take messages from the same partition and send an ack (acknowledgement) for each message, like a queue. You can run more consumers in parallel, but you lose the strict order.

## When do you commit the offset? {intermediate}

**In one line:** commit after the work is safely done. Then, if there is a crash, a few messages are repeated, but nothing is lost.

```ts
await consumer.run({
  autoCommit: false,
  eachMessage: async ({ topic, partition, message }) => {
    await saveToDb(JSON.parse(message.value!.toString()));       // idempotent upsert
    await consumer.commitOffsets([
      { topic, partition, offset: (Number(message.offset) + 1).toString() },   // the NEXT one to read
    ]);
  },
});
```

**Details they may check:**
- The offset you commit is the **next** message to read. That is why there is `+ 1`.
- Committing after every message is safe but slow. In real projects, consumers commit after each batch.
- The offsets are stored in Kafka itself, in an internal topic called `__consumer_offsets`.
- Kafka does not track each message separately. If you commit offset 50, it means "everything before 50 is done". So if message 48 failed and you skip it, it will not come again.

**Libraries:** you will see KafkaJS in most Node projects, but it has had very little maintenance since 2024. Confluent has a library with a similar API, `@confluentinc/kafka-javascript`.

## What is a rebalance, and why can it hurt? {advanced}

**In one line:** when a consumer joins, leaves or looks dead, Kafka divides the partitions again between the consumers. During this time, the processing can stop.

**What starts a rebalance:** a deployment that restarts the pods, autoscaling, a crash, or **a consumer that takes too long before it asks for more messages**. The last one is the most dangerous. If one batch takes longer than `max.poll.interval.ms` (5 minutes by default in the Java client), Kafka thinks that the consumer is stuck, and gives its partitions to another consumer. That consumer gets the same slow batch, and the same thing happens again and again.

**How to reduce the problem:**
- Take smaller batches, and finish each one quickly.
- Use **cooperative** rebalancing. It moves only the partitions that really need to move.
- Use **static membership**. Then a pod that restarts quickly gets its old partitions back.
- Kafka 4.0 added a new rebalance protocol, where the broker does most of this work.

**In Node:** heavy synchronous work blocks the event loop. Then the heartbeats are not sent, and a healthy consumer looks dead to Kafka.

## Consumer lag keeps growing. What do you check? {advanced}

**In one line:** lag means how many messages the group is behind. If the lag is growing, the group is slower than the producers. So first find the reason, and only then add consumers.

1. **Is it in all partitions or only one?** If only one, there may be a hot key or a message that keeps failing. If all, the processing is slow in general.
2. **Did something change?** Maybe a deployment, or a sudden increase in traffic.
3. **Where is the time going for each message?** Usually it is a database write or an HTTP call for every message. Do it in batches.
4. **Is the group rebalancing again and again?** Check the logs.
5. **Then add consumers,** up to the number of partitions, if the database can handle it.

**"Can lag lose data?"** Yes. If the consumer is behind by more than the retention time, Kafka deletes messages that it never read. So add an alert on the lag in *time*, much before the retention limit.

## A broker dies. Do you lose messages? {advanced}

Also asked: What are ISR, acks and replication factor?

**In one line:** no, if each partition has copies on other brokers, and the producer waited for those copies.

- **Replication factor 3:** each partition has one leader and two followers, on different brokers.
- **ISR (In-Sync Replicas):** the copies that have all the latest messages.
- **`acks` (acknowledgements):** how long the producer waits. `0` = it does not wait, `1` = the leader has the message, `all` = every in-sync copy has the message.
- **`min.insync.replicas=2`:** Kafka rejects the write if fewer than two copies are in sync.

**The normal safe setup uses all three:** replication factor 3, `acks=all` and `min.insync.replicas=2`. If one broker goes down, there is no data loss and no downtime. If two go down, Kafka rejects new writes. This is better than accepting data that can be lost.

**What many people miss:** only `acks=all` is not enough. If only the leader is in sync, then "all in-sync copies" means just one copy.

## A message fails in the middle of a partition. How do you retry without blocking the rest? {advanced}

**The problem:** a partition is read in order. If message 48 fails and you keep retrying it, message 49 and all the messages after it have to wait.

**The options:**

| Option | Good | Cost |
|---|---|---|
| Retry a few times at the same place | It is simple and keeps the order | The partition is blocked during that time |
| Move it to a **retry topic** with a delay, and continue | The other messages continue | The order for that key is lost |
| Send it to a **dead-letter topic** with an alert | Nothing is blocked | Someone has to check it |

**A common design:** first two or three quick retries, then `orders.retry` (wait for a minute), and then `orders.dlq` with an alert.

**The follow-up: "What if order matters for that key?"** Then the later events of the same key also have to wait. You can stop that partition and send an alert. Or you can keep all the later messages of that key aside, together with the failed one. Also say that you would ask the business which one is worse: late data, or data in the wrong order.

Normal Kafka consumers don't have a built-in dead-letter queue. You have to publish the message to that topic yourself.

## How do teams keep from breaking each other when a message's shape changes? {advanced}

**In one line:** the teams agree on a schema, and every change is checked against it before anyone can publish it.

**What can go wrong:** one team changes `courseId` to `course_id`, or starts sending `null`. Then the consumers of three other teams break. Or they don't break, but they calculate wrong numbers and nobody notices.

**How to protect against it, step by step:**
1. **Use a schema registry.** It stores the schema of each topic (Avro, Protobuf or JSON Schema), and rejects a change that can break others.
2. **Make only safe changes.** Add optional fields. Don't rename or remove a field, and don't change its meaning. If you really need a breaking change, publish a new version next to the old one until everyone has moved.
3. **Still validate the data when it comes in.** A field can match the schema and still have a wrong value. So check it, and keep a bad record aside. Don't add it to a total.

**Backward compatible** means the new consumers can still read the old messages. This is important in Kafka, because the old messages are still in the log.

## Service XYZ needs data from teams A, B and C. How would you do it with Kafka? {advanced}

**Say it as a design, in five steps:**

1. A, B and C publish their changes to their own topics. The key is the entity ID, and there is an agreed schema.
2. XYZ reads the three topics with **its own consumer group**, so the other readers are not affected.
3. It saves the data it needs in **its own tables**. It uses upserts, so a repeated message is not a problem.
4. XYZ answers its users from its own database. If A is down, XYZ still works, but the data can be a little old.
5. When it starts for the first time, it reads from the beginning. If the topics don't have the full history, first load a full copy of the data, and then follow the changes.

**"B's event arrives before A's, but B refers to A. Now what?"** There is no order between different topics. So save what has come, and mark the row as incomplete. When the other part comes, complete it. Don't delete it.

**"Why not three API calls when a user asks?"** This is simpler, and the data is always fresh. For low traffic it is a good choice. But XYZ will be as slow as the slowest of the three services, and it fails if any one of them is down.

**The trade-off to say:** we keep a copy of the data, and it can be a little late. In return, our service is independent and the reads are fast.
