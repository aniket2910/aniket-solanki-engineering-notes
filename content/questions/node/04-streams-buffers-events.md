---
title: Streams, buffers and events
summary: The four kinds of streams, backpressure, readFile vs createReadStream, Buffer and character encodings, and EventEmitter.
---

## What are streams, and what types are there? {intermediate}

**In one line:** a stream processes data piece by piece (in chunks) as it arrives, instead of loading all of it into memory first; Node has readable, writable, duplex and transform streams.

**Picture it:** drinking from a tap rather than waiting for a tanker to fill a pool before you can take a sip.

| Type | Does | Examples |
|---|---|---|
| Readable | Produces data | `fs.createReadStream`, an HTTP request on the server, `process.stdin` |
| Writable | Consumes data | `fs.createWriteStream`, an HTTP response, `process.stdout` |
| Duplex | Both, independently | TCP sockets |
| Transform | Duplex that changes data as it passes | `zlib.createGzip()`, encryption, CSV parsing |

```js
const { pipeline } = require('node:stream/promises');
const fs = require('node:fs');
const zlib = require('node:zlib');

await pipeline(
  fs.createReadStream('access.log'),     // 10 GB file, never fully in memory
  zlib.createGzip(),
  fs.createWriteStream('access.log.gz'),
);
```

**Why streams matter:**
- **Memory:** constant memory use whatever the file size.
- **Time to first byte:** a client starts receiving data while the rest is still being read.
- **Composition:** small transforms chained like Unix pipes.

**Traps:**
- Use `pipeline` instead of `.pipe()`: `.pipe()` does not forward errors or clean up the other streams when one fails.
- Readable streams are also async iterables: `for await (const chunk of stream)` is often the simplest way to consume one.

## What is backpressure in streams? {intermediate}

**In one line:** backpressure is the mechanism that slows a fast producer down when the consumer cannot keep up, so data does not pile up in memory.

**Picture it:** a conveyor belt into a packing station: when the station's tray is full, the belt pauses until the packer catches up.

How it works: a writable stream has a buffer limit (`highWaterMark`, 64 KB by default for byte streams). `write()` returns `false` when the buffer is full; the producer should stop and wait for the `'drain'` event.

```js
function writeMany(writable, lines) {
  let i = 0;
  (function write() {
    while (i < lines.length) {
      const ok = writable.write(lines[i++] + '\n');
      if (!ok) return writable.once('drain', write);   // respect backpressure
    }
    writable.end();
  })();
}
```

`pipe` and `pipeline` handle backpressure for you: they pause the readable when the writable is full and resume on drain.

**Traps:**
- Ignoring `write()`'s return value: a fast database export into a slow network connection can buffer gigabytes and crash the process with an out-of-memory error.

## What is the difference between fs.readFile and fs.createReadStream? {advanced}

**In one line:** `readFile` loads the whole file into memory and gives it to you at once; `createReadStream` reads it in chunks (64 KB by default) that you process as they arrive.

| | `fs.readFile` | `fs.createReadStream` |
|---|---|---|
| Memory | The whole file | One chunk at a time |
| First data available | When the whole file is read | Immediately |
| API | Promise or callback with the full content | Stream events, piping, async iteration |
| Best for | Small files: config, templates, JSON | Large files, uploads, downloads, logs, video |

```js
// fine for a 2 KB config
const config = JSON.parse(await fs.promises.readFile('config.json', 'utf8'));

// serving a large file: constant memory, supports many concurrent downloads
app.get('/video', (req, res) => {
  res.setHeader('Content-Type', 'video/mp4');
  pipeline(fs.createReadStream('movie.mp4'), res).catch(() => res.destroy());
});
```

**Traps:**
- `readFile` on a large file under load multiplies memory by the number of concurrent requests; a buffer also cannot exceed about 2–4 GB.
- `readFileSync` blocks the event loop; acceptable at start-up only.

## What is the Buffer class for? {basic}

**In one line:** a `Buffer` is a fixed-size chunk of raw binary memory (a `Uint8Array` subclass) used for working with bytes: files, network packets, images, and converting between encodings.

**Why it exists:** JavaScript strings are text (UTF-16), but files and sockets deliver bytes. When Node started, the language had no binary type (typed arrays came later), so Node added `Buffer`.

```js
const b = Buffer.from('héllo', 'utf8');   // <Buffer 68 c3 a9 6c 6c 6f>: é takes 2 bytes
b.length;                                 // 6 bytes, though the string has 5 characters
b.toString('base64');                     // 'aMOpbGxv'
Buffer.from('aMOpbGxv', 'base64').toString();   // 'héllo'
Buffer.alloc(16);                         // zero-filled
Buffer.concat([chunk1, chunk2]);          // join stream chunks
b.subarray(0, 2);                         // a view, not a copy
```

**Traps:**
- `Buffer.allocUnsafe` is faster but may contain old memory; fill it before exposing it.
- `subarray` (and the old `slice`) share memory with the original; changing one changes the other.

## How do buffers relate to character encodings? {advanced}

**In one line:** a buffer is just bytes; an encoding is the rule for turning bytes into text and back, so the same bytes mean different text under different encodings, and you must decode with the encoding that was used to encode.

| Encoding | Notes |
|---|---|
| `utf8` | Default; 1–4 bytes per character; ASCII is 1 byte |
| `utf16le` | 2 or 4 bytes per character; JavaScript strings internally |
| `latin1` | 1 byte per character, first 256 code points only |
| `ascii` | 7-bit |
| `base64`, `base64url`, `hex` | Not text encodings: ways to write binary as text |

```js
const euro = Buffer.from('€');            // <Buffer e2 82 ac>: 3 bytes in UTF-8
euro.toString('latin1');                  // 'â‚¬': mojibake from the wrong encoding
Buffer.byteLength('€');                   // 3, while '€'.length is 1
```

**The classic stream bug:** a multi-byte character can be split across two chunks; calling `chunk.toString()` on each chunk produces garbage at the boundary. Use `stream.setEncoding('utf8')` or `StringDecoder` (or `TextDecoder` with `stream: true`), which hold incomplete bytes until the rest arrives.

**Traps:**
- Content-Length headers need byte length (`Buffer.byteLength`), not `string.length`.

## How does EventEmitter work? {intermediate}

**In one line:** `EventEmitter` is Node's implementation of the observer pattern: objects emit named events, and listeners registered with `on` are called synchronously, in registration order, with the event's arguments.

```js
const { EventEmitter, once } = require('node:events');

class OrderService extends EventEmitter {
  place(order) {
    // … save the order
    this.emit('placed', order);
  }
}

const orders = new OrderService();
orders.on('placed', (o) => sendEmail(o));
orders.once('placed', (o) => console.log('first order', o.id));
orders.on('error', (err) => logger.error(err));     // always handle 'error'

const [order] = await once(orders, 'placed');       // wait for one event as a promise
```

**Where it is used:** streams, HTTP servers and requests, sockets, `process` (signals, exit), child processes, and many libraries.

**Key behaviours:**
- `emit` calls listeners **synchronously**; heavy listeners block the emitter. Defer with `setImmediate` if needed.
- An `'error'` event with no listener **throws** and can crash the process.
- More than 10 listeners for one event logs a possible memory-leak warning (`setMaxListeners` if intended).
- Remove listeners with `off`/`removeListener` (same function reference) when the listener's owner goes away.
