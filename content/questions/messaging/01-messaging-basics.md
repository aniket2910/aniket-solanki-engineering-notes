---
title: Messaging basics, from JavaScript to brokers
summary: Why services send messages instead of calling each other, queue vs log, acknowledgements, at-least-once delivery, idempotency, dead-letter queues, backpressure and the outbox pattern, explained with JavaScript you already know.
---

## What is a message broker, and why not just call the other service? {basic}

Also asked: Why do we need a message queue? / Synchronous vs asynchronous communication?

**In one line:** a broker is a separate server between the sender and the receiver. It stores the messages. So both services don't have to be running, or equally fast, at the same time. They also don't have to know about each other.

**The problem, in code:**

```ts
// Direct calls: checkout is as slow as all three together, and fails if any of them fails
await payment.charge(order);
await email.sendReceipt(order);
await analytics.track(order);

// With a broker: do what the user is waiting for, announce the rest
await payment.charge(order);
await broker.publish('order.placed', order);   // email and analytics react in their own time
```

**What you get:**
- **The user gets a fast response:** they wait only for the important part.
- **Nothing is lost:** if the email service is down for ten minutes, the messages wait.
- **It can handle sudden traffic:** if 10,000 orders come in one minute, the workers process them at their normal speed.
- **Services are independent:** you can add a new fraud service later, and you don't have to change the checkout code.

**What it costs:** the result is not immediate. It is harder to follow one request from start to end. Messages can come twice or in a different order. And you have one more system to manage.

**When not to use it:** when the caller needs the answer now. "Is this card valid?" should be a normal request.

## Isn't that just an EventEmitter? {basic}

**The idea is the same, but a broker gives you more safety.** `emitter.emit('order', data)` works only inside one process. If the process crashes, or if no listener is added yet, the event is lost.

| In JavaScript | In a broker | What the broker adds |
|---|---|---|
| `emitter.emit(name, data)` | A producer publishes a message | It is saved on disk, so it is safe after a crash |
| `emitter.on(name, handler)` | Consumer | It runs on another machine, and it can be offline for some time |
| An array with `push` and `shift` | Queue | Many workers can share it safely |
| An array where you only `push`, plus an index | Kafka partition and offset | It is kept for days, and you can read it again |
| The promise of the handler resolves | Acknowledgement (ack) | The broker knows that the work is done |
| The promise of the handler rejects | Nack (negative acknowledgement) or retry | The message is delivered again |
| `p-limit` or a promise pool | Prefetch or batch size | A limit on how much work runs at one time |

Remember this table. Most of the broker words are things that you already use in JavaScript. The difference is that a broker saves the data and works across many machines.

## Queue vs log: what is the difference? {basic}

Also asked: Is Kafka a message queue?

**In one line:** a queue removes the message after it is processed. A log keeps the message, and each reader remembers how far it has read.

SQS in this picture is Simple Queue Service, AWS's queue. The "MQ" in RabbitMQ means Message Queue.

```
QUEUE (RabbitMQ, SQS)                      LOG (Kafka)
[m3][m2][m1] → worker A takes m1           [0][1][2][3][4][5]  → new ones go on the end
             → worker B takes m2                  ▲        ▲
done = deleted                              email at 2   analytics at 5
```

**Picture it:** a queue is like a to-do list on a wall. You take one note, do the work, and throw the note away. A log is like a diary. Everyone reads the same pages, each person has their own bookmark, and you can go back to an old page.

**Because of this one difference:**

| | Queue | Log |
|---|---|---|
| A second team needs the same data | It needs its own copy | It just starts reading, and nothing else changes |
| You fixed a bug and want to process yesterday's data again | Not possible, the data is deleted | Move the bookmark back |
| One message is slow | The other workers continue | The messages behind it in the same partition have to wait |
| Best for | **Tasks:** "send this email" | **Facts:** "this course was published" |

A good line for the interview: **"commands go on a queue, events go on a log."**

## What is an acknowledgement, and what if a consumer crashes halfway? {basic}

**In one line:** an ack is a message from the consumer to the broker: "I have finished this one". If there is no ack, the broker thinks it failed, and delivers the message again.

**The order of these two lines is very important:**

```ts
await ack(msg); await process(msg);   // crash between them → the message is lost
await process(msg); await ack(msg);   // crash between them → the message comes again
```

Almost everyone chooses the second way. If a message comes again, we can handle it. If a message is lost, we cannot get it back. But this means the same message can be processed twice, and that brings us to the next question.

## At-most-once, at-least-once, exactly-once {intermediate}

- **At-most-once:** send the ack first. Nothing is repeated, but something can be lost. This is fine for things like metrics.
- **At-least-once:** send the ack after the work. Nothing is lost, but something can be repeated. This is the normal choice.
- **Exactly-once:** nobody can promise this between two separate systems. What we really build is at-least-once delivery, and a consumer that can handle repeated messages. So the final *effect* happens only once.

**Why nobody can promise it:** suppose the consumer finishes the work, but its ack is lost on the network. The broker cannot know if the work was finished or if the consumer crashed before finishing. So it has only two options: send the message again, or stop trying.

**"But Kafka says it has exactly-once?"** Inside Kafka, yes. If you read from one topic, change the data and write to another topic, all of it can be one transaction. But when you send an email or write to Postgres, you have to handle the repeated messages yourself.

## How do you make a consumer idempotent? {intermediate}

Also asked: The same message arrives twice. What happens?

**In one line:** idempotent means that if you do the same thing again, the result does not change. So write the code in a way that processing a message twice gives the same result as processing it once.

**There are three ways. Start with the simplest:**

**1. Set the value, don't add to it.** If you set the same value twice, the result is the same. If you add twice, the result is wrong.

```sql
UPDATE stats SET views = views + 10 WHERE ...;          -- twice = wrong total

INSERT INTO daily_views (viewer_id, course_id, day, seconds)
VALUES ($1, $2, $3, $4)
ON CONFLICT (viewer_id, course_id, day)
DO UPDATE SET seconds = EXCLUDED.seconds;                -- twice = same row
```

**2. Save which messages you have already processed,** in the same transaction as the work:

```ts
await db.tx(async (t) => {
  const fresh = await t.query(
    'INSERT INTO processed_messages (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id', [msg.id]);
  if (fresh.rowCount === 0) return;      // seen before
  await applyBusinessChange(t, msg);
});
```

**3. For an outside service, send an idempotency key.** Then, for example, a payment provider knows that this is a retry and not a new payment.

**The trap:** first checking `if (alreadyProcessed(id))` and then doing the work, without a transaction. Two workers can check at the same time, both get "no", and both do the work. The unique constraint in the database is what makes it safe.

## A message always fails. What do you do? What is a DLQ? {intermediate}

Also asked: What is a poison message?

**In one line:** retry a few times, and wait longer each time. If it still fails, move the message to a dead-letter queue (DLQ). Then the other messages can continue, and a person can check the failed one.

**First, understand which type of failure it is:**
- **Temporary:** for example, a timeout or a database restart. Retry after some wait. Make the wait a little random, so all the workers don't retry in the same second.
- **Permanent:** for example, a field is missing or the format is wrong. A retry will never help, so send it to the DLQ immediately.

**What a good DLQ has:** the original message, the error, the number of attempts, the time, an **alert** when it is not empty, and a way to process the messages again after the fix. If nobody watches the DLQ, you are still losing data, only more slowly.

**If one record in a batch is bad:** don't fail all 100 records. Process each record separately. Or divide the failed batch into two halves again and again, until you find the bad record.

## What is backpressure? {intermediate}

**In one line:** when work comes faster than you can do it, something has to slow down, wait or be dropped. You should decide which one.

**You have already used it in Node:** `stream.pipe()` stops the reader for some time when the buffer of the writer is full. Without it, the memory keeps increasing until the process crashes.

**The options with a broker:**
- **Let the messages wait in the queue.** They stay on the broker's disk, not in your memory. This is good for sudden traffic.
- **Limit the work at one time.** For example, take 10 messages at a time, not everything.
- **Add more consumers,** if the database can handle it.
- **Slow down the producer,** or drop data that is not important.

**The most important point to say:** a queue helps with *sudden traffic*, but it does not make your system *faster*. If 1,000 messages come every second and you can process only 800, the queue will keep growing forever. Watch the **age of the oldest message**. It shows the delay that the users feel, and the count does not show that so well.

## What is the outbox pattern? {advanced}

Also asked: How do you save to the database and publish an event safely? / What is the dual-write problem?

**The problem:**

```ts
await db.save(order);
await kafka.publish('order.placed', order);   // crash before this line → order exists, nobody is told
```

If you change the order of the two lines, it does not help. Then an event can be published for an order that was never saved. The database and the broker are two separate systems, so one simple transaction cannot cover both.

**The solution:** save the event in a table, in the *same database transaction* as the order. Then a separate worker publishes it.

```sql
BEGIN;
INSERT INTO orders (...) VALUES (...);
INSERT INTO outbox (topic, key, payload, status) VALUES ('order.placed', '981', '{...}', 'pending');
COMMIT;
```

The worker reads the pending rows, publishes each one, and marks it as done. If it crashes after publishing but before marking, it will publish the same event again. So the outbox gives you **at-least-once**, and the consumers must still be idempotent.

**Two ways to read the outbox:**
- **Check the table every second or so.** It is simple, but there is a small delay and some load on the database.
- **Read the change log of the database,** with a tool like Debezium. This is called CDC (Change Data Capture). It is faster, but you have more to manage.

**Follow-up about clean-up:** delete or archive the finished rows. Otherwise, the table keeps growing forever.
