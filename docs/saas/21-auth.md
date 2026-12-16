# 21 — Authentication and authorisation

> **Owner of:** who or what may do what, and how it is proven: every identity type with its credential and checks; the authentication library and its tables; the role model, memberships and invitations; the Shopify token service; keys and stored secrets; abuse controls; web security headers, CSRF, CORS and cookies; the audit log.
> **Not here:** the permission matrix and the team, account and ops screens ([`19-admin-app.md`](./19-admin-app.md)); install flow, scopes and webhook topics ([`10-shopify-app.md`](./10-shopify-app.md)); the widget's browser side ([`12-widget.md`](./12-widget.md)); which `customers` row a proven identity maps to ([`14-customers.md`](./14-customers.md)); what a verified mail link does, offboarding and purge ([`15-trust.md`](./15-trust.md)); link hosts and mail rendering ([`17-messaging.md`](./17-messaging.md)); VPN and secrets files ([`40-infrastructure.md`](./40-infrastructure.md)); the security programme ([`41-privacy-security.md`](./41-privacy-security.md)).

Vendor facts come from [`research/shopify-platform.md`](./research/shopify-platform.md) section 3 and [`research/eu-tooling.md`](./research/eu-tooling.md) section 3, collected on 15 December 2026.

## 1. Purpose and scope

One rule set for every caller: staff in the Shopify admin, people with an account of ours, operators, shoppers and machines. For each it fixes the credential, its lifetime, the checks on every request and the answer when a check fails.

| Capability | Phase |
| --- | --- |
| Shopify staff in the admin (session token), roles, permission checks | P0 |
| Shopify token service; keys per purpose; envelope encryption | P0 |
| Shopify webhook verification, security headers, audit log, operator sign-in | P0 |
| Shopper credential: App Proxy grant, bootstrap token, proof levels | P1 |
| Signed links in mails, mail-provider webhooks, the export link after an uninstall | P1 |
| Rate limits, proof-of-work challenge, operator impersonation | P1 |
| Invited users and the standalone console (e-mail link, passkey, TOTP) | P2 |
| Shop choice for users with several shops; API keys; tokens of admin blocks and the customer account extension | P3 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Principal | The verified caller of one request: `{ kind, shopId, actorId, role, assurance, impersonatorId }`. |
| Kind | `shopify_staff`, `account`, `operator`, `shopper`, `api_key`, `shopify`, `mail_provider`, `link`, `system` (a job; its shop comes from the job row). |
| Membership | One person's right in one shop: a `memberships` row with a role, keyed by Shopify's user id (staff) or by `user_id` (account). |
| Account | A `users` row of our own: invited user, agency user or operator. Shopify staff have none. |
| Role | `owner`, `admin`, `editor`, `viewer` on a membership; `operator`, `operator_admin` on an operator. |
| Permission | A key `<module>.<resource>.<action>` in `packages/core/permissions`. Chapter 19 maps roles to permissions and flags some `sensitive`. |
| Assurance | Strength of an own session: `email` (e-mail link only) or `strong` (passkey, or link plus TOTP or recovery code). |
| Proof level | What is proven about a shopper's browser: `anonymous` (0), `email_claimed` (1), `shop_session` (2), `customer_account` (3). |
| Visitor key | A random 128-bit secret in the shopper's browser; names one `visitors` row; stored hashed. |
| Bootstrap grant | Signed value from the App Proxy route: Shopify vouches for the shop and, if present, the logged-in customer. 120 seconds. |
| Bootstrap token | The credential of the widget API, obtained by exchanging a grant. 10 minutes. |
| Purpose, `kid` | A key serves exactly one purpose (`BOOTSTRAP`, `LINK_UNSUBSCRIBE`, …) and has a key id. |
| KEK, DEK | Key-encryption key (environment) and data-encryption key (one per shop, stored wrapped). |

## 3. Requirements

### 3.1 All identities

- **AUT-001 [P0]** Every route of `admin` and `edge` must declare one mechanism of section 4.1 or be listed in `packages/platform/auth/public-routes.ts`; the route-manifest test fails otherwise.
- **AUT-002 [P0]** The shop of a request must come from the verified credential, never from an unsigned path, query, header or body value.
- **AUT-003 [P0]** Every authenticated request must resolve to one `Principal` before module code runs; modules read shop and actor from it only.
- **AUT-004 [P0]** No password must exist anywhere: no column, no form, no reset flow.
- **AUT-005 [P0]** A value that a browser holds or the theme extension ships must never be the only protection of a route, because it is public.
- **AUT-006 [P0]** No credential must travel in a query string, except Shopify's `id_token` on the first embedded load; link tokens travel in the path.

### 3.2 Shopify staff

- **AUT-007 [P0]** `admin` must verify every embedded request with Shopify's server package (HS256 with the client secret; `exp`, `nbf`, `aud`, `iss`, `dest`) and answer `401 session_token_invalid` on failure.
- **AUT-008 [P0]** Embedded mode must use no cookie and no browser storage for authentication, because Shopify's review opens the app in a private window.
- **AUT-009 [P0]** A staff member's first request in a shop, and one request every 24 hours after, must run an online token exchange, copy the profile to `memberships` and discard the token unstored.
- **AUT-010 [P0]** The Shopify account owner must always resolve to role `owner`, whatever the stored role, so that nothing in our app locks the owner out.
- **AUT-011 [P1]** A staff member seen for the first time must get the role of setting `auth.staff_default_role`; the one who completes the installation gets `admin`.

### 3.3 Own accounts and operators

- **AUT-012 [P2]** An account must be created only by an accepted invitation, or for operators by the bootstrap command; public sign-up does not exist.
- **AUT-013 [P2]** Accepting an invitation must enrol a passkey with user verification before a shop opens; a browser without WebAuthn enrols TOTP instead.
- **AUT-014 [P2]** Sign-in must be a passkey, or an e-mail link followed by TOTP or a recovery code; after enrolment an e-mail link alone must never open a shop.
- **AUT-015 [P2]** E-mail-link and invitation tokens must be single use, stored hashed and consumed by a `POST` from a confirmation page, because mail scanners open links.
- **AUT-016 [P2]** The link-request form must answer identically whether or not the address has an account.
- **AUT-017 [P2]** Every request with an own session must re-read the session row and the membership, so that a removal takes effect on the next request.
- **AUT-018 [P2]** A `sensitive` permission must require a strong proof no older than 12 hours, else `403 stepup_required`.
- **AUT-019 [P2]** A user who lost every factor must be reset by an owner or admin of one of their shops; recovery by e-mail alone does not exist.
- **AUT-020 [P2]** Every credential change must send a security notice to the account's address and write an audit entry.
- **AUT-021 [P0]** Operator sign-in must require the VPN, a passkey with user verification and a TOTP code; `ops.{{domain}}` offers no e-mail link.
- **AUT-022 [P1]** An operator must reach shop data only through an impersonation with a typed reason and a 60-minute limit; personal data also needs the merchant's support-access grant.
- **AUT-023 [P1]** An impersonating operator must be refused every send, approval, legal attestation, billing change, team change, export and key creation, because those acts belong to a named person of the merchant.
- **AUT-024 [P0]** Two operator accounts and a break-glass reset command must exist before the first pilot goes live.

### 3.4 Roles and membership

- **AUT-025 [P0]** Authorisation must be one pure function `can(principal, permission)` in `packages/core`, fed by one matrix file.
- **AUT-026 [P0]** Every loader, action and API handler must call `requirePermission(request, key)`; a denial answers `403 forbidden` and is audited; hiding a control is never the check.
- **AUT-027 [P2]** An invitation must carry a role not above the inviter's, expire after 7 days and be revocable; only an owner grants `owner` or `admin`; nobody changes their own role.
- **AUT-028 [P0]** Processing `app/uninstalled` must end every live credential of the shop in one transaction (section 4.5).
- **AUT-029 [P1]** After a reinstall, invited users' memberships must stay suspended until an owner reactivates them, because a reinstall may follow a change of hands.

### 3.5 Shoppers

- **AUT-030 [P1]** The widget must get its credential in two steps: a bootstrap grant through the App Proxy, then an exchange at `POST /v1/widget/session`.
- **AUT-031 [P1]** The proxy route must verify Shopify's signature and a `timestamp` within ±300 seconds before any other work, else `401 proxy_signature_invalid`.
- **AUT-032 [P1]** The proxy route must write nothing and send `Cache-Control: no-store` and no CORS header, so that only a same-origin script reads the grant.
- **AUT-033 [P1]** The visitor key must travel only in the body of the session exchange, never through the App Proxy or a URL.
- **AUT-034 [P1]** A visitor must be linked to a customer only by the session exchange, from a single-use grant carrying Shopify's `logged_in_customer_id`, for the visitor whose key the same request presents.
- **AUT-035 [P1]** An id or address taken from a URL, a form or a client message must never create or move such a link; a typed address raises the proof level to `email_claimed` at most.
- **AUT-036 [P1]** When a grant names another customer than the visitor's link, the exchange must end the link and issue a new visitor, so a shared browser never mixes two people.
- **AUT-037 [P1]** Every read of a shopper's stored personal data must pass `resolveShopperProof`, which re-reads the link row and fails closed on any doubt or error.
- **AUT-038 [P1]** Every shopper capability must declare its minimum proof level in `packages/core/proof-levels`; below it the API answers `403 proof_required`.

### 3.6 Machines

- **AUT-039 [P0]** A webhook must be parsed only after its signature over the raw body is verified in constant time: Shopify's HMAC-SHA-256 with the client secret, the mail provider's by its adapter.
- **AUT-040 [P1]** A signed link must be verified in constant time with the key of its own purpose and `kid`, its expiry and the shop of its link host; it carries ids only.
- **AUT-041 [P1]** A `GET` with a valid link token must never change state; the change happens on a `POST` from the page or the mailbox provider's one-click request.
- **AUT-042 [P1]** The export link after an uninstall must allow 7 days and 3 downloads, and a new link must go to the stored owner addresses only.
- **AUT-043 [P3]** An API key must be shown once, stored as a SHA-256 hash, scoped, revocable at once, and accepted only in the `Authorization` header of a request without `Origin`.

### 3.7 Shopify token service

- **AUT-044 [P0]** One expiring offline token pair per shop must be obtained by token exchange, stored envelope-encrypted and read only inside `packages/shopify`.
- **AUT-045 [P0]** Token exchange and refresh for one shop must run under one lease across all processes, never at the same time.
- **AUT-046 [P0]** The service must refresh on demand below 120 seconds of validity and daily for every active shop (`shopify.token.refresh`).
- **AUT-047 [P0]** A refresh that Shopify rejects must set `reauth_required`, pause the shop's Shopify jobs and heal at the next embedded request.
- **AUT-048 [P0]** The client secret and the access tokens must never sign, encrypt or derive anything of ours and never be a fallback for one of our keys.

### 3.8 Keys and secrets

- **AUT-049 [P0]** Every purpose must have its own key with a key id, and each process role must receive only the keys it uses.
- **AUT-050 [P0]** A process must exit at start when a purpose it needs has no active key, has two, or shares material with another purpose.
- **AUT-051 [P0]** Verification must use only keys of the token's own purpose, selected by `kid`; an unknown `kid` is a rejection and no other key is tried.
- **AUT-052 [P0]** Every stored secret must be encrypted with the shop's DEK, itself wrapped by a KEK, and bound to shop, table, column and row.
- **AUT-053 [P0]** A KEK must exist only in the process environment and the encrypted secrets files, never in the database, a backup, a log or an error report.
- **AUT-054 [P1]** Every key must be replaceable without downtime, and a key that verifies unsubscribe links must stay while a mail signed with it can exist.

### 3.9 Abuse controls

- **AUT-055 [P1]** The limits of section 4.10 must be enforced and answered with `429 rate_limited` and `Retry-After`, or with `challenge_required` where the table says so.
- **AUT-056 [P1]** A failure limit must slow one factor, address or key only and never disable an account, a membership or a shop.
- **AUT-057 [P0]** A fault of the limiter itself must let the request pass and raise an alert, because a limiter outage must not lock staff out.

### 3.10 Web security

- **AUT-058 [P0]** Every embedded response must send `frame-ancestors https://<shop>.myshopify.com https://admin.shopify.com` for the verified shop; every other surface sends `frame-ancestors 'none'`.
- **AUT-059 [P0]** Own session cookies must be `__Host-` cookies with `Secure` and `HttpOnly`; `api.{{domain}}` and the link hosts must set no cookie.
- **AUT-060 [P0]** A cookie-authenticated request other than `GET` or `HEAD` must be refused with `403 csrf_origin_mismatch` unless `Origin` equals the own origin.
- **AUT-061 [P1]** The widget API must refuse an `Origin` that is no storefront origin of the token's shop with `403 origin_not_allowed` and never send `Access-Control-Allow-Credentials`.
- **AUT-062 [P0]** Logs, traces and error reports must show `[redacted]` for query strings of auth routes and for the token segment of link paths.
- **AUT-063 [P1]** HTML from a model, a merchant or a mail must be shown in the admin only in a sandboxed frame without script permission.

### 3.11 Audit

- **AUT-064 [P0]** `platform.audit` must be the only writer of both audit tables, write in the transaction of the change it records, and accept ids and codes only.
- **AUT-065 [P0]** Run-time database roles must hold only `INSERT` and `SELECT` on the audit tables; rows leave through the retention function alone.
- **AUT-066 [P1]** Audit rows and access logs must answer "which shops and actors used credential type X or key id Y between two times", because both sign-in flaws of the PoC needed that query.
- **AUT-067 [P1]** A merchant must be able to read the own shop's audit rows; operator actions appear as "Support" with the reason.
