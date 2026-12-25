---
title: S3, RDS and Secrets Manager
summary: Object storage and presigned uploads, managed Postgres with failover and replicas, connection limits, and keeping credentials out of code, with the follow-ups each one brings.
---

## What is S3, and how is it different from a normal disk? {basic}

Also asked: S3 vs EBS vs EFS?

**In one line:** S3 (Simple Storage Service) stores complete files, which are called objects. Each file has a key (its name), and you read or write it over HTTP. It is not a disk that you attach to a server and edit.

**If you know JavaScript:** think of a very big `Map<string, Blob>` that you use over HTTPS. You have `put(key, file)`, `get(key)` and `delete(key)`. You cannot change only "bytes 10 to 20" of a file. You have to replace the full file.

| | S3 | EBS (Elastic Block Store) | EFS (Elastic File System) |
|---|---|---|---|
| What it is | File storage over HTTP | A disk for one server | A shared folder on the network |
| Who uses it | Anything that has permission | Normally one server, in one zone | Many servers at the same time |
| Good for | Uploads, images, backups, static sites | The data of a database | Files shared between servers |

**Good facts to say:**
- **Your files are very safe.** Each file is stored in several availability zones. S3 is designed for eleven nines of durability (99.999999999%).
- **Folders are not real.** `videos/2026/a.mp4` is only one key that has slashes in it.
- **You always read the latest data.** After a write is successful, the next read will see it. Some people still say "S3 is eventually consistent", but that is not true since December 2020.

## How would you let users upload large files? What is a presigned URL? {basic}

Also asked: Why not upload through your backend?

**In one line:** the backend creates a signed URL that works for a short time and for only one upload. The browser then sends the file directly to S3 (Simple Storage Service, AWS's file store).

**The problem it solves:** if a 1 GB file goes through your Node server, it uses the server's bandwidth and memory, keeps a connection open for minutes, and can time out at the load balancer. If ten users do this together, the API becomes slow for everyone.

```
1. browser → API:  "I want to upload holiday.mp4, 800 MB"
2. API:            checks the user, chooses the key, signs a URL (valid 5 minutes)
3. browser → S3:   PUT the file to that URL
4. browser → API:  "done", and the API verifies the object and saves the record
```

```ts
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({});

export async function createUploadUrl(userId: string, contentType: string) {
  if (!ALLOWED_TYPES.has(contentType)) throw new BadRequest('Unsupported file type');
  const key = `uploads/${userId}/${crypto.randomUUID()}`;   // the server picks the key, never the client
  const command = new PutObjectCommand({ Bucket: process.env.BUCKET, Key: key, ContentType: contentType });
  return { key, url: await getSignedUrl(s3, command, { expiresIn: 300 }) };
}
```

**How the signature works:** the server creates a signature with its own credentials. The signature covers the bucket, the key, the method and the expiry time. S3 calculates the signature again and compares. If someone changes the key, it does not match, and S3 rejects it. Also, the URL can never do more than what the role of the server is allowed to do.

## Cross-questions on presigned URLs {intermediate}

Also asked: Is a presigned URL secure? / How do you limit the file size? / What about a 20 GB file?

S3 is Simple Storage Service, AWS's file store.

**"What if someone else gets the URL?"** They can use it until it expires. So keep the expiry short, sign only one exact key, send it over HTTPS, and don't write it in the logs.

**"How do you stop a user uploading 50 GB?"** With a presigned `PUT`, you cannot say "maximum 100 MB". Use a presigned **POST**, because its policy supports `content-length-range`. Or check the size after the upload, and delete the file if it is too big.

**"What about a very large file?"** One `PUT` can upload up to 5 GB, and AWS suggests multipart upload for files above about 100 MB. It works like this:
1. The backend starts the upload and signs one URL for each part.
2. The browser uploads the parts in parallel. If one part fails, it uploads only that part again.
3. The backend completes the upload.

Also add a lifecycle rule that deletes unfinished uploads, because you pay for those parts too.

**"How do you know the upload really finished?"** Don't trust only the message from the browser. Check the file with `HeadObject`. Or let S3 send an event when the file arrives, for example to a queue in SQS (Simple Queue Service).

**"What if it's a virus, or not really an image?"** First upload it to a separate folder that is not public. When the S3 event comes, scan the file, and move it to the public folder only if it is clean. Don't trust the `Content-Type` header, because the client can write anything there.

**"The browser shows a CORS error."** CORS is Cross-Origin Resource Sharing. It is the browser's rule for calling another site. The bucket needs a CORS rule that allows your site and the `PUT` method. For multipart upload, also expose the `ETag` header.

**"How do users download private files?"** With a presigned `GET`. If you also want to keep a copy near the user for speed, use CloudFront with signed URLs.

## How do you keep an S3 bucket secure and cheap? {intermediate}

S3 is Simple Storage Service, AWS's file store.

**To keep it secure:**
- Keep **Block Public Access** on. If files must be public, serve them through CloudFront, not from a public bucket. CloudFront is AWS's CDN (Content Delivery Network), which keeps copies of files near the users.
- Give each service its own role. The role should allow only its own bucket and folder, and only the actions it needs.
- S3 encrypts the files by default. Use your own key from KMS (Key Management Service) if you want to control who can decrypt the files and see a record of it.
- Turn on **versioning** for data that you cannot create again. Then you can get it back if someone replaces or deletes it.

**To keep it cheap:** use lifecycle rules. They move old files to cheaper storage and delete files that are not needed. Cheaper storage costs less to keep, but you pay when you read from it. So use it for data that you read rarely.

## What is RDS? What does it do for you, and what is still your job? {basic}

Also asked: Is Postgres part of AWS?

**In one line:** RDS (Relational Database Service) means AWS runs a normal database, like Postgres, for you. The database is the same, but AWS does the maintenance.

Postgres is an open-source database. RDS is the AWS service that runs it. So say "Postgres on RDS".

| RDS does | You still do |
|---|---|
| Installs and patches the database | Schema and migrations |
| Takes automatic backups, and can restore to a point in time | Indexes and slow queries |
| Replaces a failed server | Connection pooling |
| Copies the data to a standby or replica | Choose the size, and notice when it is not correct |

**Trap:** "it is on RDS, so performance is the job of AWS." This is wrong. If an index is missing, the query is slow on RDS also.

## Multi-AZ vs read replica {intermediate}

**In one line:** Multi-AZ keeps your app running when the database server fails. A read replica helps you serve more reads.

| | Multi-AZ (Availability Zone) standby | Read replica |
|---|---|---|
| Why we use it | To stay available | To handle more reads |
| How data is copied | At the same time as the write (synchronous) | A little later (asynchronous), so it can be behind |
| Can you query it? | Not in the classic setup with one standby | Yes |
| When the main database fails | It switches automatically, and the address stays the same | You promote it yourself or with a tool |

**"What does your app see during a failover?"** The open connections are lost, and new connections fail for around one to two minutes. In this time, the DNS (Domain Name System) entry, which changes the name into an address, moves to the standby. So the app needs three things: a connection pool that removes dead connections, retries with some wait, and writes that are safe to repeat.

**"What bug does a read replica introduce?"** A user saves a change. The next read goes to a replica that is behind, so the user sees the old value. To fix it, send the reads that must be fresh to the main database, at least for a short time after a write.

**"Is a replica a backup?"** No. If someone runs a wrong `DELETE`, it is copied to the replica also, almost immediately. For this you need backups that can restore to a point in time.

## Your app runs out of database connections. Why, and what do you do? {intermediate}

**Why it happens:** in Postgres, each connection is a separate process on the server, and it uses several MB of memory. So the limit is some hundreds, not thousands. The total number of connections is **pods × pool size**, so it increases every time you add pods.

```
10 pods × pool of 20 = 200 connections
autoscaler goes to 30 pods = 600 connections  → "too many clients already"
```

**What to do, in this order:**
1. Find the leaks. Maybe a transaction is left open, or a connection is not released after an error.
2. Make the pool smaller. Many times this makes things faster, because the database can really run only about as many queries at one time as it has CPU cores.
3. Put a pooler in between (PgBouncer, or RDS Proxy if you are on RDS, the Relational Database Service). Then many app connections can share a few database connections.
4. Set a timeout for waiting on the pool. Then the request fails quickly, and requests don't keep collecting.

**During a rolling deployment,** the old pods and the new pods run together for some time. So keep space for the connections of both.

## What is Secrets Manager, and why not an environment variable? {basic}

**In one line:** Secrets Manager stores passwords and API keys in encrypted form. You control who can read each secret through IAM (Identity and Access Management). It also records each read, and it can change the secrets on a schedule.

**The problem:**
- If a password is in Git, it stays in the history forever.
- If it is in a Docker image, anyone who can pull the image can read it.
- If it is in a plain environment variable, it can appear in crash dumps and debug pages. Nobody knows who read it, and to change it you have to deploy again.

**"But the app still gets it as an environment variable?"** Yes, in many teams the secret is copied into the container when it starts. This is acceptable, because the original is still encrypted, only allowed people can read it, and each read is recorded. But if you want to change the secret without a restart, it is better to read it at runtime.

| | Secrets Manager | Parameter Store | Kubernetes Secret |
|---|---|---|---|
| Encrypted | Yes, with KMS (Key Management Service) | Yes for the SecureString type, with KMS | Only Base64, unless the cluster encrypts it |
| Can change secrets automatically | Yes | No | No |
| Cost | For each secret and each call | Standard parameters are free | Free |
| Good for | Database passwords, API keys | Config and simple secrets | Giving a value to a pod |

## How do you rotate a database password without downtime? {advanced}

**The problem:** the password is changed in the database, but the app does not know the new one yet. In this time, new connections fail.

**Two ways to do it:**
- **Single user:** change the password of the one user and update the secret. The open connections continue to work, but for a short time new connections can fail. Retries can handle this.
- **Two users, one after the other:** keep two users, `app_a` and `app_b`. Change the password of the one that is not in use, and then point the secret to it. The old login still works while the apps move to the new one. So this is the safest way when the app must always be available.

**The app must also do its part:** don't read the secret one time at the start and keep it forever.

```ts
let cached: { value: DbSecret; at: number } | undefined;

async function getDbSecret(force = false): Promise<DbSecret> {
  if (!force && cached && Date.now() - cached.at < 5 * 60_000) return cached.value;
  const res = await client.send(new GetSecretValueCommand({ SecretId: 'app/prod/db' }));
  cached = { value: JSON.parse(res.SecretString!), at: Date.now() };
  return cached.value;
}
// On an "authentication failed" error: call getDbSecret(true) once and reconnect.
```

**One step better:** log in to the database through IAM (Identity and Access Management, AWS's permission system). Then the app uses a token that works for 15 minutes, and there is no permanent password to change.

## What does least privilege look like for a database? {advanced}

**In one line:** each login can do only one job on one part of the data. So if it leaks, only that part is at risk.

**Example:** a service writes to its own schema. It also reads data that another team puts into a second schema. One powerful user can do both, but if it leaks, everything is open. So two users are better:

```sql
CREATE ROLE app_writer LOGIN;   -- owns the write path
GRANT USAGE ON SCHEMA app TO app_writer;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA app TO app_writer;

CREATE ROLE feed_reader LOGIN;  -- can only read what other teams deliver
GRANT USAGE ON SCHEMA feed TO feed_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA feed TO feed_reader;
```

The app has one connection pool for each role. The extra work is two secrets to rotate and two pools to size.

**Follow-up: "A new table appears and the reader can't see it. Why?"** `GRANT ... ON ALL TABLES` works only for the tables that exist at that time. For tables that are created later, use `ALTER DEFAULT PRIVILEGES`.
