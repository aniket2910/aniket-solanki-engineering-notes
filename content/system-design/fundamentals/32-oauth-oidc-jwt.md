---
title: OAuth 2.0, OIDC & JWT
summary: Authentication vs authorisation, sessions vs tokens, what's inside a JWT and how to verify it, OAuth roles and flows (Authorization Code + PKCE, client credentials), OIDC's ID token, refresh tokens, and the security mistakes interviewers probe.
category: Front Door & Traffic
order: 34
---

## The problem before OAuth: the password anti-pattern

Around 2006, if a new app wanted to import your Gmail contacts or post to your Twitter account, it asked for **your Gmail or Twitter password** and logged in as you. That meant:

- The app had **full access**: it could read all your mail, not just your contacts.
- You couldn't **revoke** one app without changing your password everywhere.
- Every app stored your password, so **one breached app** leaked your main account.
- The provider couldn't tell the app's requests apart from yours.

**OAuth** (1.0 in 2007, 2.0 in 2012) replaced this with **delegation**: you log in *at the provider*, approve a **limited scope** ("read contacts"), and the app receives a **token**. The token has a scope and an expiry, can be revoked on its own, and the app never sees your password. **OIDC** (2014) later standardised *"Sign in with Google"*-style login on top of it.

**SSO (single sign-on)** is the result: one identity provider (Okta, Google Workspace, Azure AD) authenticates you once, and many apps trust its tokens, so you don't need a password per app.

## The vocabulary

- **Authentication (AuthN):** *who are you?* **Authorisation (AuthZ):** *what may you do?*
- **OAuth 2.0:** a framework for **delegated authorisation** — an app gets an **access token** to call an API on a user's behalf without seeing their password.
- **OpenID Connect (OIDC):** a thin identity layer **on top of OAuth 2.0** that adds authentication: an **ID token** (a JWT) saying who the user is, plus a `/userinfo` endpoint and discovery.
- **JWT (JSON Web Token):** a compact, **signed** token format. Used for ID tokens and often for access tokens.

## Sessions vs tokens

| | Server sessions (cookie + session store) | Stateless tokens (JWT) |
|---|---|---|
| State | Server stores session (Redis/DB) | Token carries claims; server only verifies signature |
| Revocation | Delete the session — instant | Hard: token valid until expiry (short TTL + refresh, or a denylist) |
| Scaling | Needs a shared session store | Any instance can verify with the public key |
| Best for | Classic web apps, same-site | APIs, microservices, mobile, third parties |

## Inside a JWT

`header.payload.signature`, each base64url-encoded.

```json
{ "alg": "RS256", "kid": "key-2026-01" }
{ "iss": "https://auth.example.com", "sub": "user_42", "aud": "rides-api",
  "exp": 1767225600, "iat": 1767222000, "scope": "rides:read rides:write" }
```

- **Signed, not encrypted** — anyone can read the payload. Never put secrets in it.
- **Verify every time:** signature (with the issuer's public key from JWKS, matched by `kid`), `alg` is the expected one (never `none`), `iss`, `aud`, `exp`/`nbf`, then scopes/roles.
- **HS256** (shared secret) vs **RS256/ES256** (private key signs, public key verifies — services only need the public key).

## OAuth 2.0 roles

**Resource owner** (user), **client** (the app), **authorisation server** (issues tokens — e.g. Okta, Auth0, Cognito, Keycloak), **resource server** (the API that accepts tokens).

## Flows (grant types)

| Flow | Use for |
|---|---|
| **Authorization Code + PKCE** | Web apps, SPAs, mobile — the default for users |
| **Client Credentials** | Service-to-service, no user (machine identity) |
| **Refresh Token** | Get a new access token without re-login |
| **Device Code** | TVs, CLIs |
| ~~Implicit~~, ~~Password~~ | Deprecated — don't use |

### Authorization Code with PKCE, step by step
1. App creates a random **code_verifier** and its hash, the **code_challenge**.
2. Redirect the user to `/authorize?response_type=code&client_id=…&redirect_uri=…&scope=openid profile&state=…&code_challenge=…`.
3. User logs in and consents at the authorisation server.
4. Redirect back with a one-time **code** (and the same `state`, checked to stop CSRF).
5. App exchanges the code **plus the code_verifier** at `/token` → access token, refresh token, and (OIDC) ID token.
6. App calls the API with `Authorization: Bearer <access_token>`.

PKCE proves the app that started the flow is the one finishing it, so an intercepted code is useless.

## Token types

| Token | Audience | Lifetime | Purpose |
|---|---|---|---|
| **ID token** (OIDC) | The client app | Short | *Who logged in* — never send it to APIs as authorisation |
| **Access token** | The API | Short (minutes) | *What the caller may do* (scopes) |
| **Refresh token** | Authorisation server | Long | Get new access tokens; rotate on use; store securely |

## Auth across microservices

Validate the token **at the gateway** (signature, expiry, audience), then pass identity to services (forward the token or signed identity headers over mTLS). Services still enforce **authorisation** for their own resources (e.g. "is this ride yours?" — preventing IDOR). Service-to-service calls use client-credentials tokens or mTLS identities.

## Authorisation models: deciding *what* a caller may do

A valid token says *who* is calling. Something still has to decide whether they may perform this action on this resource:

| Model | How it decides | Example | Good for | Struggles with |
|---|---|---|---|---|
| **RBAC** (role-based) | User → roles → permissions | `admin` may delete any post | Internal tools, admin panels | "Only *your own* orders", which needs ownership checks on top |
| **ABAC** (attribute-based) | A policy over attributes of the user, resource and context | "Managers in `IN` may approve expenses < ₹50k during business hours" | Complex enterprise rules | Policies get hard to reason about and audit |
| **ReBAC** (relationship-based) | A graph of relationships: user → member of → team → owner of → folder → contains → doc | Google Drive / Docs sharing (Google's Zanzibar system; OpenFGA, SpiceDB) | Sharing, nested groups, multi-tenant SaaS | Needs a dedicated authorisation service |
| **Ownership check** | `resource.owner_id == caller.id` | "Is this ride yours?" | Every user-facing API | Doesn't cover shared access |

**IDOR (Insecure Direct Object Reference)** is the bug of forgetting the ownership check: `GET /orders/1002` returns *someone else's* order because the API only checked that the token was valid. It's one of the most common real-world API vulnerabilities, so every resource endpoint needs a per-resource authorisation check, not just a valid token.

**Where authorisation lives:** coarse checks (valid token, has scope `orders:read`) at the [gateway](/fundamentals/proxies-gateways-and-ingress); fine-grained checks (owns this order, is a member of this workspace) in the service or a central policy engine (OPA, a Zanzibar-style service) that services call.

## Security checklist

- HTTPS everywhere; `state` and PKCE on redirects; exact `redirect_uri` matching.
- Short-lived access tokens; rotate refresh tokens; revoke on logout/password change.
- Browser storage: prefer **HttpOnly, Secure, SameSite cookies** (BFF pattern) over `localStorage` (readable by XSS).
- Validate `aud` — a token for another API must be rejected.
- Pin algorithms; rotate signing keys via JWKS `kid`.

## Interview questions

### Q: OAuth 2.0 vs OIDC?
OAuth 2.0 is about authorisation — getting an access token to call an API. OIDC adds authentication on top — an ID token that tells the client who the user is, in a standard way.

### Q: Is a JWT encrypted?
Usually not — it's signed. Anyone can decode the payload; the signature only proves it wasn't tampered with and who issued it. Use JWE if the contents must be secret, or keep sensitive data out of it.

### Q: How do you log out a user with JWTs?
Keep access tokens short-lived, revoke the refresh token server-side, and clear cookies. For immediate revocation, maintain a denylist of token IDs (`jti`) until expiry or use reference tokens checked by introspection.

### Q: Why PKCE?
Public clients (SPAs, mobile) can't keep a client secret. PKCE ties the code exchange to a secret generated per login, so an intercepted authorisation code can't be redeemed by an attacker.

### Q: What must an API check when it receives a JWT?
Signature with the right key, allowed algorithm, issuer, audience, expiry and not-before, then the scopes/roles needed for this endpoint — and resource-level ownership.

### Q: 401 or 403?
401 when the token is missing, invalid or expired (not authenticated); 403 when it's valid but lacks permission.

## Interview soundbites

- "OAuth gives the app an access token for the API; OIDC adds an ID token saying who the user is."
- "The gateway validates the JWT once; each service still checks the caller owns the resource."
- "Short-lived access tokens, rotated refresh tokens, HttpOnly cookies in the browser."
- "Every resource endpoint checks ownership, not just token validity. Forgetting that is how IDOR bugs leak other users' data."

## Common misconceptions

| Misconception | Reality |
|---|---|
| "OAuth is a login protocol." | OAuth is for delegated *authorisation*. Login is what OIDC adds on top. |
| "JWTs are encrypted." | They're signed, and anyone can base64-decode the payload. |
| "JWTs can't be revoked, so they're insecure." | Short lifetimes plus revocable refresh tokens (and a `jti` denylist if needed) cover most cases. |
| "A valid token means the request is allowed." | Authentication ≠ authorisation. Check scopes *and* ownership for each resource. |
| "Store the access token in localStorage, it's simpler." | Any XSS can read it. Prefer HttpOnly cookies via a BFF for browser apps. |

## Further reading

- RFC 6749 (OAuth 2.0), RFC 7636 (PKCE), RFC 7519 (JWT), the OpenID Connect Core specification.
- *OAuth 2.0 Security Best Current Practice* (IETF): what to stop doing.
- Pang et al., *Zanzibar: Google's Consistent, Global Authorization System* (USENIX ATC 2019).
- Related: [TLS & HTTPS](/fundamentals/tls-and-https), [Web clients](/fundamentals/web-clients), [Mobile clients](/fundamentals/mobile-clients), [Security in system design](/fundamentals/security-in-system-design).
