---
title: Security in System Design Interviews
summary: A revision playbook for the security-minded interviewer. How to run a threat-model pass in under two minutes, then go layer by layer — identity and sessions, authorization and tenant isolation, service-to-service trust, private networking and zero trust, data protection and keys, secrets, API and input hardening, abuse prevention, audit and detection, supply chain and compliance — with what to say, the failure each control prevents, and a security cheat sheet for every system in this playbook.
category: Interview Method
order: 6
---

## The problem: security said as a list of words earns nothing

Almost every candidate says "we'll use HTTPS, JWT and a WAF". A security-focused interviewer — especially someone who has worked on an identity platform — has heard that hundreds of times. It tells them you know the names, not the threats.

What earns points is the same thing that earns points everywhere else in the interview: **a threat, a control, and the trade-off**.

- **Weak:** "We'll secure the APIs with JWT."
- **Strong:** "Access tokens are short-lived JWTs, around 10 minutes, verified locally at the gateway against cached signing keys, so there's no network hop per request. The cost of local verification is that I can't revoke a JWT instantly, so I keep it short-lived, rotate refresh tokens with reuse detection, and keep a small deny-list for emergency revocation, such as a stolen device or an admin who leaves."

The second answer names what can go wrong (a stolen token), why the design is shaped as it is (latency versus revocability) and what was given up. That is the whole skill.

> **Rule of thumb for this round:** for every box you draw, be ready to answer three questions — *who is calling, what are they allowed to do, and what happens if this box is compromised?*

Deep mechanics live in their own pages: [OAuth, OIDC & JWT](/fundamentals/oauth-oidc-jwt), [TLS & HTTPS](/fundamentals/tls-and-https), [Rate limiting](/fundamentals/rate-limiting), [Proxies, gateways & ingress](/fundamentals/proxies-gateways-and-ingress). This page is the interview layer on top: what to bring up, in what order, and how deep to go.

## Precise definitions (the words an identity person will listen for)

| Term | What it is | What it is *not* |
|---|---|---|
| **Authentication (authn)** | Proving *who* the caller is: a user, a device or a workload. | Deciding what they may do. |
| **Authorization (authz)** | Deciding whether *this* caller may perform *this* action on *this* resource, now. | A role check at login. It happens on every request, per resource. |
| **Identity provider (IdP)** | The system that authenticates users and issues tokens or assertions (OIDC or SAML). | Your app's user table with a login form. |
| **Session** | The continuing proof of an earlier login: a cookie, or an access and refresh token pair. | The login itself. Most account takeovers steal the session, not the password. |
| **Principal** | Any authenticated actor: a human, service, device or API key. | Always a human. |
| **Least privilege** | Every principal gets the minimum permissions needed, for the minimum time. | "Admins can do anything". |
| **Defense in depth** | Several independent controls, so one failure is not a breach. | Adding the same control twice. |
| **Zero trust** | Never grant trust because of network location. Verify identity, device and policy on every request. | A product you buy, or "no VPC". Private networking still helps; it is just not the trust boundary. |
| **Blast radius** | How much an attacker gets if one component, credential or tenant is compromised. | The number of servers. |
| **Threat model** | A structured list of what you protect, from whom, through which entry points, and which controls cover each. | A penetration test. |

## How it works: the two-minute threat model you say out loud

Do this **after** the core design is on the board, typically in the deep-dive phase, or earlier if the interviewer steers there. Do not open with security; open with requirements and add "security requirements" to the non-functional list.

### Step 1 — assets and actors (20 seconds)

"What are we protecting? Account credentials and sessions, user PII, payment data, and the integrity of X (bookings, messages, ad spend). Who are the actors? End users, tenant admins, our support staff, internal services, third-party integrators, and attackers — anonymous, authenticated-but-malicious, and insiders."

Naming **support staff and insiders** is a strong signal. Several real identity-industry breaches started from support tooling, not the product API.

### Step 2 — trust boundaries on the diagram (30 seconds)

Draw or point at every line where data crosses from less trusted to more trusted:

```
 Internet ──▶ [CDN/WAF] ──▶ [API Gateway] ──▶ [Services] ──▶ [Data stores]
   (1)            (2)             (3)             (4)              (5)
                                   ▲
 Partners / webhooks ──────────────┘  (6)      Admin & support tools (7)
```

Each numbered line is a place where you authenticate, authorize, validate input and log.

### Step 3 — walk STRIDE across the boundaries (60 seconds)

STRIDE (from Microsoft's threat-modelling work) gives you six questions so you don't miss a class of threat.

| Letter | Threat | Question to ask | Typical control |
|---|---|---|---|
| **S** | Spoofing | Can someone pretend to be another user or service? | OIDC + MFA, mTLS between services, signed webhooks |
| **T** | Tampering | Can data be changed in transit or at rest? | TLS, signatures/HMAC, DB permissions, checksums |
| **R** | Repudiation | Can someone deny they did something? | Append-only audit log with actor, action, time, source |
| **I** | Information disclosure | Can data leak? | Object-level authz, encryption, no PII in logs, field masking |
| **D** | Denial of service | Can someone exhaust us? | Rate limits per identity, WAF, autoscaling caps, queue backpressure |
| **E** | Elevation of privilege | Can a user become admin, or a tenant reach another tenant? | Deny-by-default authz, tenant scoping in every query, least-privilege IAM |

### Step 4 — pick the top two or three and go deep

Don't try to cover everything. Say: "The highest risks here are account takeover, cross-tenant data access and abuse of the public API. Let me go deeper on those." This is prioritisation, which senior interviewers value more than coverage.

### Worked example: a ride-booking app, in about 90 seconds

"Assets are rider and driver accounts, live locations, and payments. Location is sensitive: it reveals home and work, so it's PII with short retention. Boundaries are the mobile apps to the gateway, drivers' location stream, the payment provider, and internal ops tools.

- *Spoofing:* riders log in with OIDC, Authorization Code + PKCE from the mobile app; drivers additionally pass device attestation, because fake GPS apps are a real fraud vector.
- *Info disclosure:* a rider can see a driver's location only while they share an active trip. That's a relationship check, not a role check. Exact coordinates are dropped after the trip ends, keeping only a coarse route for receipts.
- *Tampering/fraud:* location pings are signed per session and plausibility-checked (speed, jumps).
- *Payments:* we never touch card numbers; the provider's tokenisation keeps us out of most PCI scope.
- *Elevation:* the support console is a separate app behind SSO, with just-in-time access and every lookup of a rider's trip history written to an audit log."

## Where it sits: the controls, layer by layer

```
Client ── device security, secure token storage, PKCE, cert validation
  │
Edge ──── DNS (DNSSEC/CAA), CDN, WAF, DDoS protection, bot management, TLS termination
  │
Gateway ─ authn (token validation), coarse authz (scopes), rate limits per identity, schema validation
  │
Service ─ fine-grained authz (this user, this object, this tenant), input validation, business-rule abuse checks
  │
Service-to-service ── mTLS / workload identity, propagated user context, network policies
  │
Data ──── encryption at rest (KMS), field-level encryption, row-level tenant scoping, least-privilege DB users
  │
Platform ─ private subnets, security groups, secrets manager, IAM roles, egress control
  │
Across everything ── audit logs, detection & alerting, CI/CD supply chain, incident response
```

The point of drawing this: **no single layer is trusted to do everything.** The gateway checks the token; the service still checks ownership of the object; the database still restricts what the service's DB user can touch.

## 1. Identity and authentication

This is home ground for an identity interviewer. Getting the details right here matters more than anywhere else.

### Users

| Decision | What to say | Why |
|---|---|---|
| **Don't build login yourself** | "Users authenticate with an IdP over OIDC; our services only ever see tokens." | Password storage, MFA, recovery and breach detection are a product in themselves. |
| **Flow** | Authorization Code + **PKCE** for web SPAs and mobile. Client Credentials for machines. Device Code for TVs/CLIs. | Implicit flow and password (ROPC) grants are deprecated in current OAuth security guidance. |
| **MFA** | Offer it to everyone, require it for admins and sensitive actions. Prefer **phishing-resistant** factors — passkeys/WebAuthn — over SMS codes. | SMS is vulnerable to SIM swap; push-approval fatigue is a real attack. |
| **Step-up auth** | Re-authenticate (or require MFA again) before changing email, password, payout account, or exporting data. | A stolen session shouldn't be enough to lock the owner out. |
| **Passwords (if you must store them)** | argon2id (or bcrypt/scrypt) with per-user salt; check against breached-password lists; no forced periodic rotation. | Fast hashes (SHA-256) are cracked at billions per second on GPUs. Current NIST guidance favours length and breach checks over rotation and complexity rules. |
| **Account recovery** | Treat recovery as an authentication path with the same strength as login. | Recovery is usually the weakest door; attackers go to the help desk or the "forgot email" flow. |
| **Enterprise customers** | SSO via SAML or OIDC, user provisioning and deprovisioning via **SCIM**. | Deprovisioning is the important half: when someone leaves the customer, their access must disappear within minutes. |

### Sessions and tokens

| Decision | What to say |
|---|---|
| **Access token lifetime** | 5–15 minutes. Short enough that theft is bounded, long enough to avoid constant refresh. |
| **Refresh tokens** | Rotate on every use, and detect reuse: if an old refresh token is presented, revoke the whole token family, because either the user or the thief has a copy. |
| **Where the browser keeps tokens** | Prefer a **backend-for-frontend** that holds tokens server-side and gives the browser an `HttpOnly; Secure; SameSite` cookie. Tokens in `localStorage` are readable by any XSS. |
| **Mobile** | Store in the Keychain / Android Keystore, never in plain preferences. |
| **Verifying JWTs** | Check signature with the issuer's published keys (JWKS, cached, selected by `kid`), pin the expected algorithm, reject `none`, check `iss`, `aud`, `exp`, `nbf`. |
| **Revocation** | JWTs can't be recalled once issued. Options: short lifetime; a deny-list of token IDs checked at the gateway; or opaque tokens with introspection for high-risk APIs. |
| **Sender-constrained tokens** | For high-value APIs, bind the token to the client's key (DPoP or mTLS-bound tokens) so a stolen token is useless on another machine. |
| **Logout** | Kill the server-side session, revoke the refresh token, and for SSO consider back-channel logout to the apps that share the session. |

**A lesson worth knowing:** session tokens are credentials. There have been well-known incidents across the industry where session cookies leaked through debugging artefacts — browser HAR files uploaded to support systems, logs, crash reports — and were replayed to skip both password and MFA. Controls: scrub tokens from logs and uploads, bind sessions to device/client where possible, and re-check risk signals (new IP, new device, impossible travel) on sensitive actions even mid-session.

## 2. Authorization: the part most designs get wrong

Authentication failures make headlines, but **broken object-level authorization** is consistently the number one item in the OWASP API Security Top 10. It means: the user is logged in, but can read or change an object that isn't theirs by changing an ID.

```
GET /api/invoices/1042   ← my invoice, allowed
GET /api/invoices/1043   ← someone else's. Does the code check ownership, or only that I'm logged in?
```

### Models

| Model | Decision based on | Good for | Weak at |
|---|---|---|---|
| **RBAC** (roles) | User's role: admin, editor, viewer | Internal tools, simple SaaS | "Only the documents I own"; role explosion |
| **ABAC** (attributes) | Attributes of user, resource, environment: department, region, time, classification | Compliance rules, data residency | Hard to audit "who can see X?" |
| **ReBAC** (relationships) | Graph of relationships: user → member of → team → owner of → folder → contains → doc | Sharing (Docs, Drive, calendars), nested orgs | Needs a dedicated system at scale (Google's Zanzibar model; OpenFGA, SpiceDB) |
| **ACLs** | Per-object list of who can do what | Small numbers of objects with explicit sharing | Doesn't scale to inheritance |

Most real systems combine them: RBAC for coarse permissions, relationships for sharing, attributes for policy (region, tenant plan, time).

### Where to enforce

| Layer | Checks | Why not only here |
|---|---|---|
| **Gateway** | Token valid, scope allows the endpoint (`orders:read`), rate limit | It doesn't know who owns order 1043. |
| **Service** | This principal may do this action on this specific object, in this tenant | This is the real check. Every handler, deny by default. |
| **Database** | Row-level security or tenant_id on every query; DB user limited to its own schema | Last line if a code path forgets the check. |

**Policy as code:** centralise *decisions* in a policy engine (OPA/Rego, AWS Cedar, or a Zanzibar-style service) but keep *enforcement* inside each service, with the decision cached for a short time. That gives one auditable source of rules without adding a network hop to every call.

### Multi-tenancy (very likely to come up)

- Every row carries `tenant_id`; every query is scoped by it, ideally enforced by a repository layer or row-level security rather than developer discipline.
- The tenant comes from the **token**, never from a request parameter the client controls.
- Choose isolation by risk: shared tables (cheapest) → schema per tenant → database per tenant → cell or account per tenant (strongest, for regulated or very large customers).
- Per-tenant encryption keys let you crypto-shred one tenant's data and contain a key compromise.
- Test it: automated tests that try to read tenant B's objects with tenant A's token.

## 3. Service-to-service trust

"The services are inside the VPC so they trust each other" is the answer a security interviewer is waiting to challenge.

| Control | What it gives | Say it as |
|---|---|---|
| **mTLS** | Both sides prove identity with certificates; traffic is encrypted. | "Service identity comes from short-lived certificates issued by the mesh (SPIFFE-style IDs), so a compromised pod can't impersonate the payments service." |
| **Workload identity** | Services get credentials from the platform (IAM roles for service accounts, instance roles) rather than long-lived keys. | "No static AWS keys anywhere; pods assume roles." |
| **Authorization between services** | Allow-list which service may call which endpoint. | "The notification service can call user-profile read, but not payments." |
| **Propagating the user** | Pass the end user's identity downstream, either the original token or an exchanged, narrower token (OAuth token exchange). | "Downstream services authorize against the *user*, not just the calling service — otherwise any service becomes a confused deputy." |
| **Network policies** | Kubernetes NetworkPolicies / security groups limiting who can even connect. | "Defense in depth: identity is the primary control, the network is the second." |

**Confused deputy:** a service with broad permissions is tricked into using them on behalf of a caller who shouldn't have them. Example: an image-resizer service with read access to every bucket, given a URL to another tenant's file. Fix: carry the user's context and check it, or give the deputy only scoped, short-lived access (presigned URLs).

## 4. Private networking and zero trust

You already know this from work; the interview point is to place it correctly: **network controls reduce blast radius; identity is the trust boundary.**

### Baseline cloud layout

```
                Internet
                   │
         ┌─────────▼──────────┐   Public subnets: only load balancers / NAT
         │  ALB + WAF   NAT GW │
         └─────────┬──────────┘
                   │
         ┌─────────▼──────────┐   Private app subnets: services, no public IPs
         │   ECS / EKS pods    │──── VPC endpoints / PrivateLink ──▶ S3, KMS, Secrets Manager
         └─────────┬──────────┘
                   │  security group: app-sg → db-sg on 5432 only
         ┌─────────▼──────────┐   Isolated data subnets: no route to the internet at all
         │ RDS / ElastiCache   │
         └────────────────────┘
```

| Control | What to say |
|---|---|
| **Public vs private subnets** | Only load balancers are public. Services and databases have no public IPs. |
| **Security groups referencing groups** | "DB accepts 5432 only from the app's security group", not from CIDR ranges. |
| **VPC endpoints / PrivateLink** | Traffic to S3, KMS, Secrets Manager and partner services never crosses the internet, and bucket policies can require the endpoint. |
| **Egress control** | Restrict outbound traffic (egress proxy or firewall allow-list). This blocks data exfiltration and limits SSRF. |
| **Admin access** | No SSH bastions with shared keys; use session-manager style access tied to SSO identity, with sessions recorded. |
| **Separate accounts** | Prod, staging and security tooling in separate cloud accounts; the strongest blast-radius boundary the cloud gives you. |
| **Edge** | WAF for common attack signatures, managed DDoS protection, TLS 1.2+ (prefer 1.3), HSTS. |

### Zero trust, said correctly

Zero trust (the idea popularised by Google's BeyondCorp) means access decisions use **identity + device posture + context**, per request, instead of "you're on the VPN, so you're trusted". For internal tools: put them behind an identity-aware proxy with SSO and device checks rather than on a VPN. For services: mTLS identity plus per-call authorization. The VPC still exists; it's just no longer the thing you rely on.

## 5. Data protection, keys and privacy

| Layer | Control | Detail worth saying |
|---|---|---|
| **In transit** | TLS everywhere, including inside the VPC for sensitive data | "Internal traffic is mTLS through the mesh." |
| **At rest** | Disk/DB encryption with a KMS-managed key | Necessary, but only protects against stolen disks and snapshots, not against an attacker using the app's credentials. |
| **Envelope encryption** | Data encrypted with a data key; the data key encrypted by a master key in KMS/HSM | Fast local encryption, master key never leaves the HSM, rotation re-wraps keys not data. |
| **Field-level encryption** | Encrypt SSNs, bank details, health data in the application before storage | A DB dump or an over-privileged analyst query still sees ciphertext. |
| **Tokenization** | Replace card numbers with tokens from a vault or payment provider | Shrinks PCI scope dramatically. |
| **Minimisation & retention** | Don't collect what you don't need; delete on a schedule | Data you don't hold can't leak. Precise location → keep minutes, not years. |
| **Right to erasure** | Delete across primary DB, caches, search indexes, analytics and backups — or crypto-shred by destroying the user's key | Backups are the hard part; per-user or per-tenant keys make it tractable. |
| **Logs** | Mask PII and never log tokens, passwords or full request bodies | Logs are copied to many more places than the database. |
| **Residency** | Pin EU tenants' data to EU regions, including backups and support access | Often a contract requirement, not only a law. |

## 6. Secrets management

- Secrets live in a secrets manager (AWS Secrets Manager, Vault), fetched at startup or injected by the platform — not in git, images, or plain environment files checked into a repo.
- Prefer **no secret at all**: IAM roles, workload identity, and OIDC federation from CI to the cloud instead of long-lived deploy keys.
- **Dynamic, short-lived credentials** (e.g. Vault-issued DB users that expire in hours) beat a shared password rotated yearly.
- Rotation is automated and tested; a secret you can't rotate in an hour is an incident waiting to happen.
- Secret scanning in CI and on push, so a leaked key is caught before merge.

## 7. API and input hardening

Map to the OWASP API Security Top 10 — naming the list shows you know where the real-world failures are.

| Threat | Control in the design |
|---|---|
| Broken object-level authorization (IDOR/BOLA) | Ownership/tenant check in every handler; non-guessable IDs as an extra layer, never as the control |
| Broken function-level authorization | Admin endpoints on a separate route/service with their own authz; deny by default |
| Mass assignment | Explicit allow-listed DTOs; never bind request JSON straight into the entity (`isAdmin: true`) |
| Injection (SQL, NoSQL, command) | Parameterised queries, ORM, no string-built queries or shell calls with user input |
| SSRF | When the server fetches user-supplied URLs (webhooks, link previews, image import): allow-list schemes and hosts, block private and metadata IP ranges, fetch through an egress proxy |
| Excessive data exposure | Response DTOs shaped for the client; never return the full DB row |
| Unrestricted resource consumption | Pagination limits, payload size limits, timeouts, per-identity rate limits and quotas |
| File uploads | Upload direct to object storage via presigned URL with size/type limits; scan asynchronously; serve from a separate domain; never execute |
| Webhooks (inbound) | Verify HMAC signature + timestamp to block replay; idempotency keys to make retries safe |
| Browser apps | CSP against XSS, `SameSite` cookies + CSRF tokens for cookie auth, strict CORS allow-list (never `*` with credentials) |

## 8. Abuse and fraud: the attacks that use valid credentials

| Attack | Defense |
|---|---|
| Credential stuffing (leaked passwords from other sites) | Rate limit per account *and* per IP/ASN, breached-password check, bot detection, MFA, risk-based challenges |
| Account enumeration | Same response and timing for "user not found" and "wrong password", and for password reset |
| Account takeover after login | Risk signals (new device, impossible travel), step-up on sensitive actions, notify the user of new logins |
| Scraping | Per-identity quotas, behavioural detection, pagination caps |
| Business-logic abuse (promo farming, fake signups, click fraud) | Device fingerprinting, velocity rules, async fraud scoring on a queue, manual review for high-value actions |

Say where these run: cheap checks inline at the gateway, expensive scoring **asynchronously** off a queue so fraud detection doesn't add latency to every request.

## 9. Audit, detection and response

Prevention will eventually fail; the interviewer wants to know you'd notice.

- **Audit log** for security-relevant events: logins, MFA changes, permission grants, admin and support actions, data exports. Fields: who (principal + on whose behalf), what, which resource, when, from where (IP, device), result.
- **Tamper-resistant:** append-only, shipped off-host to a separate account/storage with object lock; the people being audited can't delete it.
- **Detection:** alert on auth-failure spikes, a token used from two continents, unusual export volume, new admin grants, access from a support account to many tenants.
- **Response levers designed in up front:** revoke all sessions for a user or tenant, rotate a signing key, disable an API key, block an IP range — each a one-click, tested operation.
- Connect to [Reliability & observability](/fundamentals/reliability-and-observability): same pipelines, different consumers.

## 10. Supply chain and delivery pipeline

- Dependency and container image scanning in CI; an SBOM per build.
- Signed images, and the cluster only runs signed images from your registry.
- CI runners have least privilege and short-lived cloud credentials via OIDC federation; protected branches and required reviews for production deploys.
- Infrastructure as code is reviewed like application code; policy checks (no public buckets, no `0.0.0.0/0` on databases) run before apply.

See [From commit to production](/fundamentals/from-commit-to-production) and [CI/CD](/fundamentals/ci-cd-gitlab).

## 11. Compliance in one breath

You won't be quizzed on law, but naming the right regime for the data shows maturity:

| Data | Regime | Design consequence |
|---|---|---|
| Card numbers | PCI DSS | Tokenize via the payment provider; keep card data out of your systems |
| EU personal data | GDPR | Consent, minimisation, erasure, residency, breach notification |
| US health data | HIPAA | Encryption, access logging, business associate agreements |
| B2B SaaS customers | SOC 2, ISO 27001 | Audit logs, access reviews, change management — mostly evidence of controls above |

## When you reach for what

| Situation in the prompt | Bring up first |
|---|---|
| Consumer app with accounts | OIDC + PKCE, MFA/passkeys, session rotation, credential stuffing |
| B2B / multi-tenant SaaS | Tenant isolation, SSO + SCIM, RBAC/ReBAC, audit log, per-tenant keys |
| Payments or money | Tokenization, idempotency, step-up auth, fraud scoring, dual control for admin actions |
| Sharing (docs, calendars, files) | ReBAC, link-sharing tokens with expiry, permission checks on every read |
| Public API / partners | API keys or client credentials, scopes, quotas, signed webhooks, versioning |
| User-generated uploads | Presigned uploads, scanning, separate serving domain, size limits |
| Location, health, children's data | Minimisation, short retention, field encryption, access audit |
| Internal/admin tooling | SSO, just-in-time access, audit of every lookup, separate deployment |

**When not to go deep:** if the interviewer is clearly driving towards scale or data modelling, give the one-line security pass and offer to expand: "I'd handle authz at the service with tenant scoping — happy to go deeper there later."

## Options compared: common security trade-offs

| Choice | Option A | Option B | Pick A when | Pick B when |
|---|---|---|---|---|
| Token format | **JWT** (self-contained) | **Opaque + introspection** | High request volume, many services, short lifetimes acceptable | Instant revocation matters more than one extra hop (banking, admin) |
| Browser token storage | **BFF + HttpOnly cookie** | **Tokens in JS memory** | Default for web apps | Pure SPA with no backend, very short-lived tokens, strong CSP |
| Authz decision | **Library in each service** | **Central policy service** | Few services, simple rules | Many services, shared rules, audit "who can access X" |
| Tenant isolation | **Shared tables + tenant_id** | **DB/account per tenant** | Many small tenants, cost-sensitive | Regulated or large tenants, noisy-neighbour or contractual isolation |
| Service identity | **mTLS via mesh** | **Signed service tokens (JWT)** | Kubernetes with a mesh already | Mixed platforms, serverless, or calls crossing clouds |
| Encryption | **At-rest only (KMS)** | **+ Field-level** | Low-sensitivity data | PII, financial, health; reduce insider and dump risk |
| Admin access | **Standing roles** | **Just-in-time, approved, time-boxed** | Tiny team, early stage | Anything with customer data at scale |

## Explain it like I'm five

| Concept | The everyday picture | Bridge to say in the interview |
|---|---|---|
| Authentication vs authorization | The school gate checks your ID card (who you are); each classroom teacher decides if you can come in (what you may do). | "The gateway authenticates; each service authorizes the specific object." |
| Short-lived token + refresh | A wristband that's valid for one hour at the fair; to stay longer you go to the booth and swap it, and they can refuse. | "Short access tokens bound the damage of theft; the refresh step is where we can say no." |
| Refresh token reuse detection | If two people turn up with the same numbered ticket, both get thrown out and the owner gets a new one. | "Reuse of a rotated refresh token revokes the whole family." |
| Object-level authorization | Having a hotel key card doesn't mean it opens every room — only yours. | "Logged in isn't enough; I check ownership on every object." |
| Zero trust | Being inside the office building doesn't let you into the server room; you still badge in at every door. | "Network location isn't trust; every call carries identity." |
| Least privilege | The babysitter gets the front-door key, not the key to the safe. | "Each service and person gets only what their job needs, and only for as long as needed." |
| Defense in depth | A castle with a moat, a wall, guards and a locked keep. | "If one control fails, the next still holds." |
| Envelope encryption | Each diary has its own little lock; all the little keys are kept in one big safe. | "Data keys encrypt data; the master key never leaves KMS." |
| Audit log | The visitors' book at reception that nobody is allowed to tear pages out of. | "Append-only, stored where the audited people can't delete it." |
| Rate limiting abuse | One free sample per person, and the shop notices if the same person keeps coming back in different hats. | "Limit per identity, per IP range and per device, not just per IP." |
| Confused deputy | A kid asks the teacher's helper to fetch something from the teacher's desk, and the helper does it because the helper is allowed — even though the kid isn't. | "Downstream services check the end user's rights, not just the caller service's." |

## Failure modes and misconceptions

### What goes wrong in production

- **Authz checked at the gateway only.** Scopes pass, but object ownership was never checked; an ID change leaks other users' data.
- **Tenant ID from the request body.** A client sends `tenantId=other` and the service trusts it.
- **Long-lived tokens with no revocation path.** An employee leaves or a laptop is stolen, and access lasts for days.
- **Secrets in logs, error messages or support uploads.** Tokens and keys spread to systems with weaker access controls.
- **Internal endpoints without auth.** "It's only reachable inside the VPC" — until an SSRF bug makes it reachable from outside.
- **Over-privileged service roles.** One compromised pod has `s3:*` on every bucket.
- **Recovery flows weaker than login.** MFA on login, but email change needs only the session.
- **Audit logs the attacker can delete.** Stored with the same credentials the application uses.

### Myth vs reality

| Myth | Reality |
|---|---|
| "HTTPS makes the API secure." | TLS protects data in transit. It does nothing for authorization, injection or abuse. |
| "JWTs are encrypted." | Standard JWTs (JWS) are signed and base64-encoded — anyone can read them. Don't put secrets or sensitive PII in claims. |
| "Inside the VPC is trusted." | Network location is a weak signal; SSRF, compromised pods and insiders all start inside. |
| "Encryption at rest protects against breaches." | It protects stolen disks and snapshots. An attacker using the app's credentials reads plaintext. |
| "UUIDs prevent IDOR." | They make guessing harder; IDs leak through URLs, logs and shares. Authorization is the control. |
| "OAuth is authentication." | OAuth is delegated authorization. OIDC adds the ID token and the identity layer on top. |
| "MFA stops account takeover." | It stops password-only attacks. Session theft, phishing proxies and MFA fatigue bypass weak factors — hence passkeys and session binding. |
| "A WAF handles security." | A WAF blocks known patterns at the edge. It doesn't know your business rules or who owns which object. |

## Where it's used: a security cheat sheet per system in this playbook

| System | Top threats | Controls to name |
|---|---|---|
| [URL shortener](/systems/url-shortener) | Malicious/phishing links, enumeration of private links, redirect abuse | Safe-browsing check on create and async rescans, non-sequential codes for private links, per-user creation quotas, interstitial for flagged links |
| [Chat](/systems/chat-messaging) | Message confidentiality, account takeover, spam | End-to-end encryption option (server stores ciphertext; keys on devices), per-conversation membership checks on every fetch, device list visible to users, spam rate limits |
| [Social feed](/systems/social-media-feed) | Privacy settings leaks, scraping, bots | Visibility check at read time (not only at fan-out), per-identity quotas, bot detection, media served via signed URLs |
| [Video streaming](/systems/video-streaming) | Content theft, hotlinking, account sharing | Signed, short-expiry CDN URLs/cookies, DRM for licensed content, concurrent-stream limits per account |
| [Ride booking](/systems/ride-booking) | Location privacy, GPS spoofing, payment fraud | Location visible only during an active trip, short retention, device attestation for drivers, payment tokenization, fraud scoring |
| [Job portal](/systems/job-portal) | Resume PII exposure, malicious uploads, fake recruiters | Field-level encryption for contact details, presigned uploads + scanning, employer verification, recruiter access audit |
| [Calendar](/systems/calendar) | Over-sharing, cross-org data access | ReBAC for calendar sharing, free/busy vs full-detail permissions, SSO + SCIM for enterprise, audit of delegated access |
| [Ad tech](/systems/ad-tech-platform) | Click fraud, consent/privacy, advertiser account takeover | Async fraud scoring and invalid-traffic filtering, consent signals honoured in targeting, MFA for advertiser accounts with spend |

## Interview questions

### Q: Walk me through what happens, security-wise, when a user opens the app and loads their orders.
The app sends the user through Authorization Code + PKCE to the IdP, which authenticates them (with MFA if risk is high) and returns a code that the app or its backend exchanges for an access and refresh token. Each API call goes over TLS to the gateway, which validates the JWT signature against cached keys, checks issuer, audience, expiry and the `orders:read` scope, and applies a per-user rate limit. The orders service then queries only orders where `user_id` and `tenant_id` come from the token, so a changed order ID in the URL can't return someone else's data. The access is logged, and PII in the response is limited to what the screen needs.

### Q: How do you revoke access immediately if JWTs are stateless?
You can't recall a JWT already issued, so you design around it. Keep access tokens short (5–15 minutes), revoke the refresh token so no new ones are issued, and for emergencies keep a deny-list of token IDs or a per-user "tokens issued before T are invalid" timestamp that the gateway checks from a fast cache. For the highest-risk APIs, use opaque tokens with introspection and accept the extra hop. The trade-off is latency and an extra dependency versus revocation speed.

### Q: Why is checking roles at the gateway not enough? Explain from first principles.
Authorization is a question about a specific principal, action and resource. The gateway knows the principal and the endpoint, but it doesn't know that order 1043 belongs to another customer — only the service that owns orders has that data. So the gateway enforces coarse rules cheaply (valid token, right scope), and the service makes the real decision. Putting it only at the gateway is how broken object-level authorization, the most common API vulnerability, happens.

### Q: How would you isolate tenants in a multi-tenant SaaS?
Start by deriving the tenant from the authenticated token, never from client input, and scope every query by `tenant_id`, enforced centrally through a data-access layer or row-level security. Add per-tenant encryption keys, per-tenant rate limits, and tests that try cross-tenant access. For regulated or very large customers, move up the isolation ladder — separate schema, database, or a dedicated cell/account — trading cost and operational overhead for a smaller blast radius and contractual guarantees.

### Q: The services are all in a private VPC. Why do they need to authenticate each other?
Because the VPC boundary fails in common ways: an SSRF bug lets an outside request reach an internal endpoint, one compromised pod can call everything, and insiders are already inside. With mTLS and workload identity, each call proves which service it comes from, and an allow-list says which service may call which endpoint. Passing the end user's identity downstream also stops a service from becoming a confused deputy. The private network stays as a second layer that reduces blast radius.

### Q: How do you store and rotate secrets?
Ideally there's no static secret: services use IAM roles or workload identity, and CI uses OIDC federation to get short-lived cloud credentials. Where secrets are unavoidable — a third-party API key, a database password — they live in a secrets manager, are fetched at runtime, never written to images, logs or git, and are rotated automatically, ideally as dynamic short-lived credentials. Secret scanning in CI catches leaks before merge.

### Q: A customer reports that their account was taken over even though MFA is enabled. What could have happened, and what would you change?
The likely paths are session theft (a stolen cookie or token via malware, XSS, a phishing proxy that relays MFA, or a token leaked in a support upload), MFA fatigue (approving a push prompt), SIM swap for SMS codes, or a weak account-recovery flow. Changes: move to phishing-resistant factors like passkeys, bind sessions to the device where possible, re-evaluate risk and require step-up for sensitive actions such as changing the email or MFA, harden recovery to match login strength, and alert the user on new devices. And make sure revoking all their sessions is one action.

### Q: How would you design the audit log for an admin console?
Every security-relevant action — logins, permission changes, support staff viewing customer data, exports — writes an event with actor, on-behalf-of, action, resource, tenant, timestamp, source IP/device and result. Events go to an append-only store in a separate account with write-once retention, so neither the application nor the admins being audited can alter them. Customers can query their own tenant's events, and detection rules alert on unusual patterns such as one support account touching many tenants.

## Interview soundbites

- "The gateway answers *who are you*; the service answers *can you touch this object*; the database makes sure a forgotten check still can't cross tenants."
- "I keep access tokens short-lived because I can't revoke a JWT — the refresh step is where I get to say no."
- "Network location isn't trust. The VPC reduces blast radius; identity on every call is the actual boundary."
- "Session tokens are credentials. Most modern account takeovers steal the session, not the password, so I scrub them from logs and bind them where I can."
- "The cheapest data to protect is data we never collected, so I minimise and set retention before I talk about encryption."

## How to talk about security you haven't built yourself

Same honesty rule as elsewhere in this playbook. For example, if asked about a relationship-based authorization system and you've only built RBAC:

1. **Say what you've done:** "I've implemented role-based checks and tenant scoping in services, and private networking for the data tier."
2. **Show you understand the gap:** "For sharing — a doc shared with a team that contains a user — roles explode, so you need relationship tuples and a graph check, as in Google's Zanzibar design."
3. **Reason about the trade-off:** "The hard part is consistency: a revoked share must not still grant access because of a stale cache, which is why Zanzibar uses consistency tokens."
4. **Say how you'd de-risk it:** "I'd adopt an existing implementation like OpenFGA or SpiceDB rather than build one, and load-test the check latency."

An identity-focused interviewer will respect precise humility far more than a confident wrong detail.

## Further reading

- *OWASP API Security Top 10* and the *OWASP Application Security Verification Standard (ASVS)*.
- *OAuth 2.0 Security Best Current Practice* (RFC 9700); *OAuth 2.0 Token Exchange* (RFC 8693); *DPoP* (RFC 9449).
- NIST SP 800-63B, *Digital Identity Guidelines: Authentication and Lifecycle Management*.
- Adam Shostack, *Threat Modeling: Designing for Security*.
- Evan Gilman and Doug Barth, *Zero Trust Networks*.
- Ross Anderson, *Security Engineering*.
- Google, *BeyondCorp* papers; *Zanzibar: Google's Consistent, Global Authorization System* (USENIX ATC 2019).
- Related here: [OAuth, OIDC & JWT](/fundamentals/oauth-oidc-jwt), [TLS & HTTPS](/fundamentals/tls-and-https), [Rate limiting](/fundamentals/rate-limiting), [Service architecture patterns](/fundamentals/service-architecture-patterns), [AWS core services](/fundamentals/aws-core-services).
