---
title: Kafka, RabbitMQ or SQS, how to choose
summary: A decision method you can say out loud, the three compared side by side, "why did you pick Kafka" and its cross-questions, using Postgres or Redis as a queue, and practice scenarios with answers.
---

## Kafka vs RabbitMQ vs SQS {basic}

**In one line:** Kafka keeps events, so many teams can read them, and read them again. RabbitMQ sends jobs to workers, and gives you a lot of control over the routing. SQS (Simple Queue Service) is a simple job queue that AWS runs for you.

| | Kafka | RabbitMQ | SQS |
|---|---|---|---|
| Type | Log | Broker with routing | Managed queue |
| After processing | The message stays until the retention time is over | Deleted after the ack (acknowledgement) | Deleted by the consumer |
| Many teams need the same data | Built in, with consumer groups | One queue for each team, bound to an exchange | Add SNS (Simple Notification Service), with one queue for each team |
| Read old messages again | Yes | No (except with streams) | No |
| Order | Inside a partition | Inside a queue, but not with several consumers | FIFO (First In, First Out) queues, inside a group |
| Retry one message | You have to build it | Built in | Built in |
| Maximum parallel consumers | The number of partitions (share groups remove this limit) | No fixed limit | No fixed limit |
| Delivery | The consumer pulls | The broker pushes | The consumer pulls |
| Who runs it | You, or MSK (Managed Streaming for Apache Kafka, run by AWS) / Confluent | You, or Amazon MQ / CloudAMQP | AWS |

**Remember these three lines:** Kafka *keeps the message, and you can read it again*. RabbitMQ *sends the message to the right queue, and deletes it when it is done*. SQS is *a queue without a server to manage*.

## How do you decide which one to use? {intermediate}

**Ask these questions in this order, and stop when the answer is clear:**

1. **Does the caller need the result now?** Then use a normal API call. You don't need a broker.
2. **Do many independent teams need the same event? Or will anyone need to read old events again?** Kafka.
3. **Is it a very big stream that never stops? Or do you need the order for each item, at a large scale?** Kafka.
4. **Is it a job for one worker, and is the company on AWS?** SQS (Simple Queue Service).
5. **Does the job need complex routing or priorities? Or it cannot depend on AWS?** RabbitMQ.
6. **Does the company already run and support one of them?** Then use that one, unless it is really a bad fit.

**Point 6 shows senior thinking.** A second broker means new monitoring, new things to learn for the on-call team, and new ways to fail. If the other broker is only a little better, it is usually not worth it.

## "Why did you choose Kafka and not RabbitMQ?" {intermediate}

Also asked: Was Kafka the right choice? / Could SQS have done it?

**What they are testing:** do you know *why* your system was built this way, and can you also say what is not good about it?

**If it was not your decision, say that, and then give your opinion:**

"[Team] chose it. I think it fits when many teams need the same events: each team reads at its own speed, and a new team can start without any change in the producer. With RabbitMQ, every new team needs a new queue, and it gets only the messages from that day."

**Then show that you can see the other side** (SQS is Simple Queue Service, AWS's managed queue):

"For one consumer and a small volume, Kafka is more than you need, and SQS is enough. The extra work of running Kafka is worth it only when several teams read the same data."

**Cross-questions that can come after this:**
- **"What did Kafka cost you?"** The number of consumers is limited by the partitions. There is no built-in dead-letter queue. The teams have to agree on schemas. And someone has to run the cluster.
- **"When would you have picked RabbitMQ?"** For background jobs, like sending emails, creating reports or calling a slow partner, where each job is retried separately.
- **"What if you had to start from zero with one small team?"** SQS on AWS, or even a table in Postgres. I would move to Kafka when a second and a third consumer need the same data.

## Can you use Postgres as a queue? {advanced}

**In one line:** yes. If the volume is not very high, it is many times the best first choice, because you can save the job and the data in one transaction.

```sql
WITH next AS (
  SELECT id FROM jobs
  WHERE status = 'pending' AND run_at <= now()
  ORDER BY run_at
  LIMIT 100
  FOR UPDATE SKIP LOCKED            -- other workers skip rows this one has locked
)
UPDATE jobs SET status = 'running', started_at = now()
FROM next WHERE jobs.id = next.id
RETURNING jobs.*;
```

**Good:** you don't need a new system. You don't have the problem of writing to two systems. You can check the jobs with simple SQL. And a partial index on the pending rows keeps it fast.

**Cost:** checking the table again and again adds load. Many updates leave dead rows, and vacuum has to clean them. You have to write the retries and the clean-up yourself. You also need something that finds the jobs that are stuck in `running` after a crash, and puts them back.

**When to move to a real queue:** when you have thousands of jobs per second, when several teams read the same data, or when the queue makes the main database slow.

## Can you use Redis as a queue? What about BullMQ? {intermediate}

**In one line:** yes. BullMQ is a popular Node library that builds a job queue on Redis. It has retries, delays, priorities and jobs that repeat.

**When to use it:** for background jobs in a Node app that already has Redis.

**What to be careful about:** Redis keeps the data in memory. So if it restarts suddenly, you can lose the latest jobs, unless persistence is on. Also set the eviction policy to `noeviction`. Otherwise, Redis can delete jobs when the memory is full. If you cannot lose the work, use a durable broker, or an outbox table in Postgres.

**Redis Pub/Sub is not a queue.** Pub/Sub means publish and subscribe. If nobody is listening at that moment, the message is lost. **Redis Streams** are different: they store the messages and support consumer groups.

## Practice: which would you pick, and why? {advanced}

Hide the right column, and say your answer aloud with the reason. SQS is Simple Queue Service, AWS's queue. FIFO is First In, First Out.

| Situation | A good answer |
|---|---|
| Send a welcome email after sign-up | **SQS** (or RabbitMQ). It is one job for one worker, and we can retry if the email provider is down. Kafka does not add any benefit here |
| A course is published. Search, email, analytics and billing all need to know, and more teams will come | **Kafka.** There are many independent readers, and new ones can read the old events |
| Resize images, but paid customers go first | **RabbitMQ** with priorities, or two SQS queues |
| Track every video play, millions in a day, for reports | **Kafka.** The volume is high, the data is kept, and both batch and live consumers read it |
| Process bank transfers in order for each account | **Kafka** with the account as the key, or **SQS FIFO** with the account as the group. In both cases, the consumer must be idempotent |
| A small app needs one report every night | **A cron job.** No broker is needed |
| Check the stock before confirming an order | **A direct API call.** The user is waiting |
| Build the search index again after a mapping bug | **Kafka,** if the events are kept long enough. Otherwise, read the main database again |

## How would you move from RabbitMQ to Kafka without losing messages? {advanced}

**In one line:** run both for some time, make the consumer safe for repeated messages, and move one consumer at a time.

1. **First make the consumers idempotent,** because during this change some messages will come twice.
2. **Publish to both.** It is best to do this from an outbox table, so both always get the same messages.
3. **Run the new consumer in shadow mode.** It processes the messages and we compare the results, but it does not do any real action.
4. **Move one consumer.** Watch the errors and the delay, and keep the old one ready.
5. **Let the old queue become empty.** Then stop publishing to it and remove it.

**What to say about the risk:** "I would be most careful with actions like sending emails. In shadow mode, they must be turned off. Otherwise, the users will get two emails."
