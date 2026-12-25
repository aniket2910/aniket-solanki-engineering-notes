---
title: SQS, SNS and EventBridge
summary: Amazon's managed queue explained through the visibility timeout, standard vs FIFO, dead-letter queues, long polling, a safe Node.js worker, scaling, and when SNS, EventBridge or Kinesis fits better.
---

## What is SQS? {basic}

**In one line:** SQS (Simple Queue Service) is a queue that AWS runs for you. You send messages, and the workers take them, do the work and delete them. You don't have to manage any server.

```
API → SQS queue → worker 1, worker 2, worker 3 … → delete when done
```

**Picture it:** a ticket counter. A worker takes a ticket, and for some time the other workers cannot see it. When the work is done, the worker tears the ticket. If the worker suddenly becomes sick, the ticket comes back to the counter, and someone else takes it.

**Numbers to know:** a message is kept for 4 days by default, and for a maximum of 14 days. One message can be up to 1 MiB (it was 256 KB until 2025). In one receive call, you can get up to 10 messages.

**When to use it:** for background work on AWS, when you want a queue but don't want to manage a broker.

## What is the visibility timeout? {basic}

Also asked: What happens if a worker crashes while processing an SQS message?

**In one line:** when one worker takes a message, SQS (Simple Queue Service) hides that message from the other workers for some time. The default is 30 seconds. If the worker deletes the message in that time, it is gone. If not, it becomes visible again.

```
receive → hidden for 30 s → work finishes in 5 s → delete            ✔ done
receive → hidden for 30 s → worker crashes       → visible again      ✔ another worker retries
receive → hidden for 30 s → work takes 45 s      → visible at 30 s    ✘ two workers on one message
```

**The third line is what interviewers ask about.** The work took 45 seconds, but the message was hidden only for 30 seconds, so two workers processed the same message. To avoid this, keep the timeout longer than your slowest normal job. If some jobs take much longer than others, increase the timeout while the job is running, with `ChangeMessageVisibility` (this is called a heartbeat). A message can be hidden for a maximum of 12 hours.

**"Why not set it to an hour, to be safe?"** Because if the worker crashes, the message has to wait for one full hour before anyone can try it again.

**The most important thing to remember:** receiving a message does not delete it. SQS never thinks that you have finished. You have to delete the message yourself.

## Standard vs FIFO queues {intermediate}

| | Standard | FIFO (First In, First Out) |
|---|---|---|
| Order | It tries to keep the order, but does not promise it | Strict order inside a **message group** |
| Duplicates | Possible | Removed if they come within 5 minutes |
| Speed | Almost no limit | Lower: 300 calls per second for each action by default, more with batching or high-throughput mode |
| Name | Anything | Must end with `.fifo` |

**The message group ID is like a key in Kafka.** Messages with the same `MessageGroupId`, for example the ID of one order, are processed in order. Different groups are processed in parallel. If you use only one group for everything, all messages have to wait in one line.

**"FIFO says exactly-once, so do I still need idempotency?"** Yes. FIFO removes only the duplicates that are *sent* within five minutes. If your worker finishes the work and crashes before deleting the message, the message comes again. So processing it twice should still give the same result.

**What to choose:** start with a standard queue and an idempotent worker. Choose FIFO only when the order is really important.

## Write a reliable SQS worker in Node.js {intermediate}

SQS is Simple Queue Service, AWS's managed queue. In the code, SIGTERM is the "terminate" signal, a polite request to stop.

```ts
import { SQSClient, ReceiveMessageCommand, DeleteMessageCommand, type Message } from '@aws-sdk/client-sqs';

const sqs = new SQSClient({});
const QueueUrl = process.env.QUEUE_URL!;
let running = true;
process.on('SIGTERM', () => { running = false; });     // finish this batch, take no more

async function handle(msg: Message) {
  await doWork(JSON.parse(msg.Body!));               // must be idempotent
  await sqs.send(new DeleteMessageCommand({ QueueUrl, ReceiptHandle: msg.ReceiptHandle! }));
}

while (running) {
  const { Messages = [] } = await sqs.send(new ReceiveMessageCommand({
    QueueUrl,
    MaxNumberOfMessages: 10,
    WaitTimeSeconds: 20,                                // long polling
  }));
  const results = await Promise.allSettled(Messages.map(handle));
  for (const r of results) if (r.status === 'rejected') log.error(r.reason);   // not deleted, so it retries
}
```

**Why each part is there:**
- **Delete after the work.** If the worker crashes, the message is retried and not lost.
- **`allSettled`.** If one message fails, you can still see the result of the other nine.
- **Long polling.** The call waits up to 20 seconds for a message, so you don't have to ask again and again. There are fewer empty calls, and the cost is lower.
- **SIGTERM.** A deployment does not stop the work in the middle.
- **No delete on failure.** SQS makes the message visible again. After a few attempts, it goes to the dead-letter queue.

## How do retries and the dead-letter queue work in SQS? {intermediate}

**In one line:** SQS (Simple Queue Service) counts how many times each message was received. When the count goes above `maxReceiveCount`, SQS moves the message to the dead-letter queue (DLQ) that you configured.

- Three to five attempts is a common setting. **One** attempt is too strict, because a good message can go to the DLQ only because of one deployment or one timeout.
- The DLQ is a normal queue. If the main queue is FIFO (First In, First Out), the DLQ must also be FIFO.
- Keep messages in the DLQ for the maximum time, 14 days. In standard queues, a moved message keeps its **original** date. So if the time is short, it can expire soon after it arrives.
- After you fix the problem, use **redrive** to send the messages back to the main queue.
- Add an alarm for "DLQ has more than 0 messages".

**If you want to wait longer after each failure:** by default, SQS waits for the same visibility timeout every time. So when a message fails, set a longer timeout for that message, based on how many times it was received.

## The queue is growing. What do you do? {advanced}

**First check the age of the oldest message,** not only the count. If there are 100,000 messages but they finish in a minute, it is fine. If there are fifty messages and they are stuck for an hour, it is a problem.

1. **Are the workers running?** Check the errors, the last deployment, and the DLQ (dead-letter queue, where failed messages go).
2. **Is each message slow?** Usually the reason is a database or an API of a partner. Do that work in batches, or fix it.
3. **Add workers.** Standard queues don't have partitions, so adding workers really helps. Scale based on the number of waiting messages per worker.
4. **Check the systems behind the workers.** Fifty workers can put too much load on Postgres, and then everything becomes slower. So keep a limit on how many run at the same time.

**With a FIFO (First In, First Out) queue,** more workers help only if there are enough different message groups.

## SQS vs SNS vs EventBridge vs Kinesis {intermediate}

| | In one line | Use it for |
|---|---|---|
| **SQS** (Simple Queue Service) | A queue: one worker handles each message | Background jobs |
| **SNS** (Simple Notification Service) | Like a loudspeaker: it pushes a copy to every subscriber | One event, many receivers |
| **EventBridge** | A router: it has rules on the content of the event, and also schedules | Events between services, and events from AWS or SaaS (Software as a Service) tools |
| **Kinesis** | A log like Kafka: it has ordered shards, and you can read old data again | Very large streams on AWS |

**The pattern to know is called fan-out:** if a receiver is down for a long time, SNS does not keep the messages for it. So each service gets its own SQS queue, and that queue subscribes to the SNS topic.

```
order.placed → SNS topic ─┬→ SQS email     → email workers
                          ├→ SQS invoice   → invoice workers
                          └→ SQS analytics → analytics workers
```

Each service gets its own copy, its own retries and its own DLQ (dead-letter queue, where failed messages go). If one service is down, the others are not affected. In RabbitMQ, you do the same with a fanout exchange and three queues. In Kafka, it is one topic with three consumer groups.

## Your message is bigger than the limit. What do you do? {advanced}

**In one line:** save the data in S3 (Simple Storage Service, AWS's file store), and send only its location in the message. This is called the claim-check pattern.

```json
{ "type": "video.uploaded", "bucket": "uploads", "key": "v/981.mp4", "videoId": 981 }
```

**Many times this is better even when the message is below the limit.** Big messages cost more and make everything slower. Add a lifecycle rule to delete the file later. But the file must stay longer than the message can stay in the queue. Otherwise, a late retry will not find the file.

## You know Kafka and the company uses SQS. How do you bridge it? {intermediate}

**First compare it with what you know, and then say what is different:**

| Kafka | SQS (Simple Queue Service) |
|---|---|
| Commit the offset after the work | Delete the message after the work |
| Partition key | `MessageGroupId` on a FIFO (First In, First Out) queue |
| You build the dead-letter topic yourself | DLQ (dead-letter queue) is built in |
| Several consumer groups | SNS (Simple Notification Service) with one queue for each service |
| Consumer lag | Age of the oldest message |
| Consumers are limited by partitions | Add as many workers as you need |
| Move the offset to read old messages again | After delete, you cannot read it again |

**How to say it:** "I have used [the broker you know], not SQS. But the main rules are the same. A message can come more than once, so the writes should be idempotent. And failed messages should be retried, and then moved to a dead-letter queue. In SQS, I would be careful about two things. The visibility timeout must be longer than the slowest job. And after a message is deleted, we cannot read it again."
