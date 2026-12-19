---
title: TLS & HTTPS — Encryption, Certificates and Where to Terminate
summary: The three problems TLS solves, why encryption alone isn't enough, how certificates create trust, what happens in a TLS 1.3 handshake, and the system design decision that matters most — where TLS terminates, and when to use mTLS.
category: How Machines Talk
order: 12
---

## The problem before TLS

Early HTTP was **plain text**. Every router, Wi-Fi hotspot and ISP between you and the server could:

1. **Read** your traffic: passwords, cookies, card numbers.
2. **Modify** it: inject ads or malware into pages, change an account number in a form.
3. **Impersonate** the server: answer as `bank.com` without being it.

Netscape created **SSL** in the mid-1990s so people would trust the web enough to shop on it. It was standardised as **TLS** (1.0 in 1999). Today's version, **TLS 1.3** (2018), is faster and removed every weak option. **HTTPS is just HTTP sent inside a TLS connection.**

## The three guarantees, and why you need all of them

| Guarantee | Protects against | Built from |
|---|---|---|
| **Confidentiality** | Reading | Symmetric encryption (AES-GCM, ChaCha20) |
| **Integrity** | Modifying | Authenticated encryption: any changed byte fails verification |
| **Authentication** | Impersonating | Certificates + digital signatures |

**Why encryption alone isn't enough:** if you encrypt to whoever answers, an attacker in the middle answers, sets up an encrypted connection with you *and* another with the real server, and reads everything in between. Encryption only helps if you know **who** you're encrypting to. That's what certificates are for.

## The building blocks

| Tool | How it works | Strength | Weakness |
|---|---|---|---|
| **Symmetric encryption** | Same key encrypts and decrypts | Very fast (hardware-accelerated) | Both sides need the same secret key. How do you share it over a network that's being watched? |
| **Asymmetric (public-key) crypto** | Public key is shared openly; only the private key can sign or complete the key exchange | Solves key sharing and proves identity | Much slower |
| **Key exchange (ECDHE)** | Both sides combine their own secret with the other side's public value and arrive at the same shared secret, which an eavesdropper can't calculate | Creates a fresh secret per connection | Proves nothing about identity on its own |
| **Signatures** | The server signs data with its private key, and anyone can verify it with the public key | Proves "I hold the private key for this certificate" | — |

TLS is a **hybrid**: asymmetric crypto during the handshake to agree a key and prove identity, then fast symmetric encryption for all the data.

## Certificates and the chain of trust

A **certificate** is a signed statement: *"the public key X belongs to `api.app.com`, valid until 2027-03-01"*, signed by a **Certificate Authority (CA)**.

```
Root CA (pre-installed in your OS/browser trust store)
   └── signs ─▶ Intermediate CA
                   └── signs ─▶ api.app.com certificate (public key + names + expiry)
```

The client accepts the certificate only if:

1. The chain leads to a root it already trusts.
2. The hostname it asked for is listed in the certificate (the Subject Alternative Name field).
3. The certificate is within its validity dates and hasn't been revoked.
4. The server proves it holds the matching **private key** by signing part of the handshake.

Point 4 is what stops an attacker who just copies your public certificate. They don't have the private key, so they can't produce the signature.

Certificates are cheap and automated now: **Let's Encrypt** and the ACME protocol issue free certificates valid for 90 days and renew them automatically. AWS ACM does the same for load balancers.

## The TLS 1.3 handshake, step by step

It happens right after the TCP handshake:

```
Client                                              Server
  │ ClientHello: TLS versions, cipher suites,          │
  │   key share (ECDHE public value), SNI=api.app.com ─▶│
  │                                                     │ picks cipher, computes shared secret
  │◀─ ServerHello: its key share                        │
  │   {Certificate chain}                               │  ← already encrypted
  │   {CertificateVerify: signature with private key}   │
  │   {Finished}                                        │
  │ verifies chain + hostname + signature               │
  │ ─ {Finished} + {GET /feed ...} ───────────────────▶ │  ← request goes out after 1 RTT
```

- **1 round trip** (TLS 1.2 needed 2). The client guesses the key-exchange method and sends its key share up front.
- **Forward secrecy:** the session key comes from *ephemeral* ECDHE values that are thrown away after the connection ends. If someone records traffic today and steals the server's private key next year, they still can't decrypt it. The private key is only used to **sign**, not to encrypt the session key.
- **Session resumption / 0-RTT:** a returning client can send data in its very first message. The risk is that an attacker can **replay** that first message, so 0-RTT should only be allowed for idempotent requests like GETs.
- **SNI (Server Name Indication)** is sent in plain text in ClientHello. It lets one IP host certificates for many domains, and it lets an L4 proxy route by hostname *without* decrypting (TLS passthrough). Encrypted ClientHello (ECH) is starting to hide it.

Total cost before the first request byte: TCP (1 RTT) + TLS 1.3 (1 RTT). HTTP/3 over QUIC merges them into **1 RTT** (0 on resumption). The crypto itself is cheap on modern CPUs. **Round trips are the real cost of TLS.**

## Where TLS terminates: the decision that matters in system design

"Terminating" TLS means decrypting it. Everything after that point sees plain HTTP, and only then can it route by path, add headers, cache or apply WAF rules.

| Option | Flow | Pros | Cons | Use when |
|---|---|---|---|---|
| **Terminate at CDN / edge** | User ⇄TLS⇄ edge ⇄TLS⇄ origin | Handshake happens close to the user (fast), caching, DDoS/WAF | The CDN sees your plaintext | Public web and APIs (the default) |
| **Terminate at the load balancer** | User ⇄TLS⇄ ALB → plain HTTP → services | Certificates in one place, L7 routing, less CPU on app servers | Plain text inside your network | Simple setups inside a trusted VPC |
| **Re-encrypt** | User ⇄TLS⇄ LB ⇄TLS⇄ services | L7 features *and* encryption everywhere | Certificates on every service, more CPU | Compliance (PCI, HIPAA) or zero-trust |
| **Passthrough** | User ⇄TLS (through an L4 LB, routed by SNI)⇄ service | True end-to-end encryption | LB can't see HTTP: no path routing, no L7 health checks | The service must hold its own keys |
| **mTLS service mesh** | Sidecars encrypt and authenticate every service-to-service call | Zero-trust internally, with automatic certificate rotation | Mesh complexity | Many microservices, strict security |

**mTLS (mutual TLS):** normally only the server shows a certificate. With mTLS the **client presents one too**, so the server knows which *service* is calling, not just that the traffic is encrypted. Service meshes (Istio, Linkerd) issue a short-lived certificate to every workload and rotate it automatically. That's what makes mTLS practical at scale.

## Failure modes

| Failure | What happens | Mitigation |
|---|---|---|
| **Expired certificate** | Every client hard-fails at once. One of the most common causes of outages. | Automatic renewal (ACME/ACM) plus alerts 30 days and 7 days before expiry |
| **Incomplete chain** | Works in browsers (which fill in the gaps) but fails in mobile apps and server clients | Serve the full intermediate chain and test with a strict client |
| **Certificate pinning in mobile apps** | The app only trusts one specific key. Rotating it bricks old app versions. | Pin to the CA or to several backup keys, and plan rotation with app releases |
| **Plaintext between the LB and services** | Anyone inside the network can sniff traffic | Re-encrypt or use mTLS for sensitive data |
| **Downgrade to HTTP** | A user types `app.com` and the first request goes out unencrypted | Redirect to HTTPS plus **HSTS**, so browsers never use HTTP again |
| **Private key leak** | Attacker can impersonate you | Keep keys in a KMS/HSM, rotate them, revoke; forward secrecy protects past traffic |

## Common misconceptions

| Misconception | Reality |
|---|---|
| "HTTPS hides which website I visit." | The destination IP, the DNS lookup and (until ECH) the SNI hostname are visible. Paths, headers and bodies are hidden. |
| "TLS is slow because encryption is expensive." | Modern CPUs encrypt at many GB/s. The cost is handshake **round trips**, which session reuse, TLS 1.3 and QUIC reduce. |
| "The server's private key encrypts my data." | In TLS 1.3 it only **signs** the handshake. Data is encrypted with a per-connection symmetric key. |
| "HTTPS means the site is safe." | It means you're talking privately to whoever owns the certificate. Phishing sites have valid certificates too. |
| "Encryption in transit protects my data." | Data at rest (database, S3, backups) needs separate encryption. |

## Interview questions

### Q: What does TLS actually guarantee, and why do we need certificates?
Confidentiality, integrity and authentication of the server. Encryption without authentication is open to a man-in-the-middle, who simply sets up two encrypted connections. The certificate, signed by a CA the client already trusts, binds the domain to a public key, and the server proves it holds the private key by signing the handshake.

### Q: Walk me through a TLS 1.3 handshake.
The client sends supported ciphers, its ECDHE key share and the hostname (SNI). The server replies with its key share, certificate chain, a signature over the handshake and a Finished message. Both sides now derive the same symmetric keys. The client checks the chain, hostname and signature, sends Finished, and can send its request, all within one round trip.

### Q: What is forward secrecy and why does it matter?
Each session's key comes from ephemeral Diffie-Hellman values that are discarded afterwards. Stealing the server's long-term private key later doesn't let anyone decrypt previously recorded traffic, because that key only ever signed the handshake.

### Q: Where would you terminate TLS in a typical web architecture?
At the CDN or edge for user-facing traffic, so the handshake is close to the user and L7 features work. Then re-encrypt to the origin load balancer. Inside the cluster, plain HTTP is acceptable for low-risk systems, but anything regulated or multi-tenant should use mTLS through a mesh.

### Q: What is mTLS and when would you use it?
Both sides present certificates, so the server knows which workload is calling. It's the basis of zero-trust service-to-service security. You use it with a service mesh that issues and rotates short-lived certificates automatically.

### Q: Can an L4 load balancer route HTTPS traffic by hostname?
Yes, by reading the SNI field in the unencrypted ClientHello. That's TLS passthrough. It can't route by path or headers, because those are encrypted until TLS is terminated.

### Q: Why is 0-RTT resumption risky?
Data sent in the very first flight can be captured and replayed by an attacker, so the server might process it twice. Only allow 0-RTT for idempotent requests like GETs.

## Interview soundbites

- "Encryption without authentication just picks which attacker you talk to. Certificates are what make TLS work."
- "TLS cost is round trips, not CPU, so we terminate at the edge close to users and reuse connections."
- "We terminate at the edge for L7 features and re-encrypt to the origin; inside the mesh every hop is mTLS."
- "Certificate expiry is a top outage cause, so renewal is automated and alerted on."

## Further reading

- RFC 8446: TLS 1.3.
- Ilya Grigorik, *High Performance Browser Networking*: the TLS chapter.
- Related: [Networking & OSI](/fundamentals/networking-osi), [HTTP](/fundamentals/rest-and-http), [OAuth, OIDC & JWT](/fundamentals/oauth-oidc-jwt), [Security in system design](/fundamentals/security-in-system-design).
