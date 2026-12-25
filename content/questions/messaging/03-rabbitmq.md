---
title: RabbitMQ
summary: What RabbitMQ is, exchanges, queues and bindings, acks and prefetch, retries and dead-lettering, durability, clustering, and how to talk about it honestly when your experience is with Kafka.
---

## What is RabbitMQ? {basic}

**In one line:** RabbitMQ (MQ means Message Queue) is a message broker. It receives messages, sends them to the correct queues based on your rules, and gives them to workers. When a worker confirms a message, RabbitMQ deletes it.

**Picture it:** a post office. You give a letter at the counter (**exchange**), and it has an address (**routing key**). The sorting rules (**bindings**) decide which mailbox (**queue**) gets it. The postman delivers the letter and the receiver signs for it (**ack**, short for acknowledgement). After that, the post office does not keep any record of it.

**Best for:** background jobs, where each message is one piece of work for one worker. For example, send an email, create a PDF, resize an image, or call a slow API of a partner.

**The difference from Kafka:** in RabbitMQ, the broker does most of the work. It tracks every message, so the consumers are simple. In Kafka, the broker only stores the log, and each consumer has to remember its own position.

## What is an exchange? What types are there? {basic}

**In one line:** a producer does not send a message directly to a queue. It sends it to an exchange. The exchange then puts a copy of the message in every queue whose binding matches.

| Type | Which queues get the message | Example |
|---|---|---|
| **Direct** | The binding key is equal to the routing key | `pdf.create` → the PDF queue |
| **Topic** | The binding pattern matches. `*` means one word, `#` means zero or more words | `order.*.failed` gets `order.payment.failed` |
| **Fanout** | Every queue that is bound to it | "Course published" → email, search and analytics |
| **Headers** | The headers of the message match | Used rarely |

**The default exchange:** in some tutorials, it looks like the code "sends to a queue". Really, it uses a built-in direct exchange, where every queue is bound with its own name.

**If you know Express:** an exchange is like the router. The routing key is the path, and a binding is a route. There is one difference: every route that matches gets a copy, not only the first one.

**Trap: "What happens if nothing matches?"** By default, the message is dropped and you don't get any error. To avoid this, publish with the `mandatory` flag, and the message comes back to you. Or set an alternate exchange, which receives such messages.

## Show a producer and a consumer in Node.js {intermediate}

The library is called `amqplib`, because apps talk to RabbitMQ with AMQP (Advanced Message Queuing Protocol). It is like HTTP between a browser and a server.

```ts
import amqp from 'amqplib';

const conn = await amqp.connect(process.env.AMQP_URL!);
const ch = await conn.createConfirmChannel();

await ch.assertExchange('jobs', 'direct', { durable: true });
await ch.assertQueue('pdf', {
  durable: true,
  arguments: { 'x-queue-type': 'quorum', 'x-dead-letter-exchange': 'jobs.dead' },
});
await ch.bindQueue('pdf', 'jobs', 'pdf.create');

// Producer
ch.publish('jobs', 'pdf.create', Buffer.from(JSON.stringify({ invoiceId: 42 })), { persistent: true });
await ch.waitForConfirms();                    // the broker has it safely

// Consumer
await ch.prefetch(10);                         // at most 10 unfinished messages for this worker
await ch.consume('pdf', async (msg) => {
  if (!msg) return;                            // the consumer was cancelled
  try {
    await createPdf(JSON.parse(msg.content.toString()));
    ch.ack(msg);                               // done, delete it
  } catch {
    ch.nack(msg, false, false);                // don't requeue → goes to the dead-letter exchange
  }
});
```

**What to explain in this code:** the ack is sent after the work is done. `prefetch` limits how many messages are processed at one time. If a message fails, it goes to a dead-letter exchange (also written as DLX), and not back to the front of the queue. Also, you must create the `jobs.dead` exchange and a queue for it. Otherwise, those messages are lost.

## What is prefetch, and how do you choose the number? {intermediate}

**In one line:** prefetch is the maximum number of messages that one consumer can have at a time without sending an ack. This is how RabbitMQ does backpressure, so a worker does not get more than it can handle.

RabbitMQ **pushes** messages to the workers. If there is no limit, it can send thousands of messages to one worker. The memory of that worker fills up, and the other workers have nothing to do.

- **Slow jobs** (some seconds each): use a small number, 1 to 5. Then the work is divided equally.
- **Fast jobs** (milliseconds): use a bigger number, 50 or more. Then the worker does not have to wait for the network after every message.

**Compare:** in Kafka and in SQS (Simple Queue Service, AWS's queue), the consumer *pulls* the messages when it is ready. So it controls the speed by asking for fewer messages.

## How do acks, nacks and redelivery work? {intermediate}

- **ack (acknowledgement):** the work is finished. RabbitMQ deletes the message.
- **nack (negative acknowledgement) with requeue:** put the message back in the queue. It is delivered again, usually immediately.
- **nack without requeue:** drop the message, or send it to the dead-letter exchange if there is one.
- **The connection is lost and there was no ack:** RabbitMQ puts the message back and gives it to another worker.

**A mistake that can bring the system down:** putting back a message that can never succeed. It fails, goes back, and fails again, thousands of times in a second. So limit the number of attempts and use a dead-letter exchange. Quorum queues have a built-in limit. Since RabbitMQ 4.0 it is 20 deliveries by default. After that, the message goes to the dead-letter exchange. If you did not configure one, the message is **dropped**.

**One more thing to know:** if a consumer takes too long to send the ack (30 minutes by default), RabbitMQ gives the message to another consumer. For very long jobs, increase this timeout or save the progress in a database.

## How do you retry after a delay in RabbitMQ? {advanced}

**The old way uses two queues:** the work queue sends the failed message to a *wait* queue. This queue has no consumers, and it has a time limit, which is called TTL (Time To Live). When the time is over, RabbitMQ moves the message back to the work queue.

```
work queue ──fails──▶ wait queue (30 s, no consumer) ──time is up──▶ work queue
     └── after 5 attempts ──▶ dead queue + alert
```

Count the attempts from the headers of the message. If you want to wait longer after each failure, use one wait queue for each delay (10 seconds, 1 minute, 10 minutes).

**In newer versions:** RabbitMQ 4.3 added delayed retry to quorum queues, so you don't need the extra queues. But before you suggest it, check which version the company uses.

## Does RabbitMQ lose messages if it restarts? {advanced}

**In one line:** no, if three things are true: the queue is durable, the message is persistent, and the publisher waited for a confirmation. If one of them is missing, you can lose data.

| Setting | What it protects from |
|---|---|
| Durable queue | The queue is gone after a restart |
| `persistent: true` | The message was only in memory |
| Publisher confirms | The message did not reach the broker safely |
| Consumer sends the ack after the work | The worker crashes in the middle |
| **Quorum queue** on three or more nodes | One complete server goes down |

**Quorum queues** copy each message to most of the nodes. They use a method called Raft for this. The older way was mirrored classic queues. It was removed in RabbitMQ 4.0, so don't suggest it.

## Does RabbitMQ keep messages in order? {intermediate}

**In one line:** a queue is first in, first out. But if you have several consumers, or if there is a retry, the *processing* order is not guaranteed.

For example, worker A gets message 1 and worker B gets message 2, and B finishes first. Or message 1 fails, goes back to the queue, and runs after message 2.

**If you need the order:** use only one active consumer for that queue (the setting is called "single active consumer"). To get parallel work again, divide the messages into several queues, based on a hash of the key. But this means you are building Kafka's partitions yourself. So if order for each key is a main requirement, think about using Kafka.

## RabbitMQ and replay: can a new service read old messages? {intermediate}

**In one line:** no, not from a normal queue, because a message is deleted after the ack.

A new service creates its own queue, and it gets the messages **only from that time**. For the old data, you need another source, like an export from the database of the service that owns it.

**One exception that shows deeper knowledge:** RabbitMQ also has **streams**. A stream is a log where messages are only added, and you can read old messages again, a little like Kafka. But if many teams need to read old messages, Kafka and its tools are still the more common choice.

## You haven't used RabbitMQ in production. How do you answer? {intermediate}

**Don't stop at "I haven't used it".** It is honest, but then the discussion ends there. Say the gap in one sentence, and then explain your thinking.

**An answer that works:**

"I have not used RabbitMQ in production, but I know how it works. RabbitMQ sends each message to a queue and deletes it after the ack. So it is good for background jobs, where we want to retry each message separately. Kafka keeps the events, so many teams can read them independently, and they can also read old events again. For your case, first I would ask two questions. Does more than one consumer need this data? And does anyone need the history? If both answers are no, then RabbitMQ is the simpler choice."

**Why this works:** it has one honest line, the real difference, and a decision for *their* problem. The interviewer can see how you think, and that is the purpose of this question.
