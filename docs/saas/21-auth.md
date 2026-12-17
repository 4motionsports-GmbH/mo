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
| Shopify webhook verification, security headers, audit log, operator sign-in; the limiter with the buckets `webhook.invalid` and `auth.factor.fail` | P0 |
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
| Visitor key | A random 128-bit secret in the shopper's browser. It names one `visitors` row and is stored hashed. |
| Bootstrap grant, bootstrap token | The grant is what the App Proxy route returns (120 seconds). The token is the widget API's credential, obtained for a grant (10 minutes). |
| Purpose, `kid` | A key serves exactly one purpose (`BOOTSTRAP`, `LINK_UNSUBSCRIBE`, …) and has a key id. |
| KEK, DEK | Key-encryption key (environment) and data-encryption key (one per shop, stored wrapped). |

## 3. Requirements

### 3.1 All identities

- **AUT-001 [P0]** Every route of `admin` and `edge` must declare one mechanism of section 4.1 or be listed in `packages/platform/auth/public-routes.ts`; the route-manifest test fails otherwise.
- **AUT-002 [P0]** The shop of a request must come from the verified credential, never from an unsigned path, query, header or body value. Exceptions, limited to counters and records without personal data: `POST /v1/widget/errors` and `POST /v1/pixel/events`; their shop value selects such a counter or record and nothing else ([`04-api.md`](./04-api.md) section 2).
- **AUT-003 [P0]** Every authenticated request must resolve to one `Principal` before module code runs; modules read shop and actor from it only.
- **AUT-004 [P0]** No password must exist anywhere: no column, no form, no reset flow.
- **AUT-005 [P0]** A value that a browser holds or the theme extension ships must never be the only protection of a route, because it is public.
- **AUT-006 [P0]** No credential of ours must travel in a query string; link tokens travel in the path. The one exception is the widget test token (`advisor_test` on the storefront address, `test` on the proxy bootstrap): it grants only a test session, and access logs redact both parameters ([`04-api.md`](./04-api.md) section 1).

### 3.2 Shopify staff

- **AUT-007 [P0]** `admin` must verify every embedded request with Shopify's server package (HS256 with the client secret of the app record AUT-067 names; `exp`, `nbf`, `aud`, `iss`, `dest`) and answer `401 session_token_invalid` on failure.
- **AUT-008 [P0]** Embedded mode must use no cookie and no browser storage for authentication, because Shopify requires the app to work without them, also in a private window.
- **AUT-009 [P0]** A staff member's first request in a shop, and one request every 24 hours after, must run an online token exchange, copy the profile to `memberships` and discard the token unstored.
- **AUT-010 [P0]** The Shopify account owner must always resolve to role `owner`, whatever the stored role, so that nothing in our app locks the owner out.
- **AUT-011 [P1]** A staff member seen for the first time must get the role of setting `auth.staff_default_role`, or `viewer` while `billing.seatAvailable` answers false (BIL-042); the one who completes the installation gets `admin`.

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
- **AUT-027 [P2]** An invitation must carry a role not above the inviter's, expire after 7 days and be revocable; only an owner grants `owner` or `admin`; nobody changes their own role; an invitation with a role other than `viewer` fails with `409 seat_limit_reached` while every team seat is taken (BIL-042).
- **AUT-028 [P0]** Processing `app/uninstalled` must end every live credential of the shop in one transaction (section 4.5).
- **AUT-029 [P1]** After a reinstall, invited users' memberships must stay suspended until an owner reactivates them, because a reinstall may follow a change of hands.

### 3.5 Shoppers

- **AUT-030 [P1]** The widget must get its credential in two steps: a bootstrap grant through the App Proxy, then an exchange at `POST /v1/widget/session`.
- **AUT-031 [P1]** The proxy route must verify Shopify's signature and a `timestamp` within ±300 seconds before any other work, else `401 proxy_signature_invalid`; a valid signature with a `timestamp` outside the window answers `401 proxy_timestamp_stale`.
- **AUT-032 [P1]** The proxy route must write nothing except one named column, `shop_installations.last_bootstrap_at`, at most once per 10 minutes per shop (it shows that the theme embed is active, ONB-047); it must send `Cache-Control: no-store` and no CORS header; the visitor key must travel only in the body of the session exchange.
- **AUT-033 [P1]** A visitor must be linked to a customer only by the session exchange, from a single-use grant carrying Shopify's `logged_in_customer_id`, for the visitor whose key the same request presents.
- **AUT-034 [P1]** An id or address taken from a URL, a form or a client message must never create or move such a link; a typed address raises the proof level to `email_claimed` at most.
- **AUT-035 [P1]** When a grant names another customer than the visitor's link, the exchange must end the link and issue a new visitor, so a shared browser never mixes two people.
- **AUT-036 [P1]** Every read of a shopper's stored personal data must pass `resolveShopperProof`, which re-reads the link row and fails closed on any doubt or error.
- **AUT-037 [P1]** Every shopper capability must declare its minimum proof level in `packages/core/proof-levels`; below it the API answers `403 proof_required`.

### 3.6 Machines

- **AUT-038 [P0]** A webhook must be parsed only after its signature over the raw body is verified in constant time: Shopify's HMAC-SHA-256 with the client secret of the shop's app record (AUT-067), the mail provider's by its adapter.
- **AUT-039 [P1]** A signed link must be verified in constant time with the key of its own purpose and `kid`, its expiry and the shop of its link host; it carries ids only.
- **AUT-040 [P1]** A `GET` with a valid link token must never change state; the change happens on a `POST` from the page or the mailbox provider's one-click request.
- **AUT-041 [P1]** The export link after an uninstall must allow 7 days and 3 downloads, and a new link must go to the stored owner addresses only.
- **AUT-042 [P3]** An API key must be shown once, stored as a SHA-256 hash, scoped, revocable at once, and accepted only in the `Authorization` header of a request without `Origin`.

### 3.7 Shopify token service

- **AUT-043 [P0]** One expiring offline token pair per shop must be obtained by token exchange, stored envelope-encrypted and read only inside `packages/shopify`.
- **AUT-044 [P0]** Token exchange and refresh for one shop must run under one lease across all processes, never at the same time.
- **AUT-045 [P0]** The service must refresh on demand below 120 seconds of validity and daily for every active shop (`shopify.token.refresh`).
- **AUT-046 [P0]** A refresh that Shopify rejects must set `reauth_required`, pause the shop's Shopify jobs and heal at the next embedded request.
- **AUT-047 [P0]** The client secret and the access tokens must never sign, encrypt or derive anything of ours and never be a fallback for one of our keys.

### 3.8 Keys and secrets

- **AUT-048 [P0]** Every purpose must have its own key with a key id; a process must exit at start when a purpose it needs has no active key, has two, or shares material with another.
- **AUT-049 [P0]** Verification must use only keys of the token's own purpose, selected by `kid`; an unknown `kid` is a rejection and no other key is tried.
- **AUT-050 [P0]** Every stored secret, and the contact columns of the customer mirror (e-mail, first and last name, [`14-customers.md`](./14-customers.md)), must be encrypted with the shop's DEK, itself wrapped by a KEK, and bound to shop, table, column and row.
- **AUT-051 [P0]** A process role must receive only the keys section 4.9 assigns to it; a KEK must never be in the database, a backup, a log or an error report.
- **AUT-052 [P1]** Every key must be replaceable without downtime, and a key that verifies unsubscribe links must stay while a mail signed with it can exist.

### 3.9 Abuse controls

- **AUT-053 [P1]** The limits of section 4.10 must be enforced and answered with `429 rate_limited` and `Retry-After`, or with `challenge_required` where the table says so.
- **AUT-054 [P1]** A failure limit must slow one factor, address or key only and never disable an account, a membership or a shop.
- **AUT-055 [P0]** A fault of the limiter itself must let the request pass and raise an alert, because a limiter outage must not lock staff out.
- **AUT-066 [P1]** The session exchange must set `visitors.flagged_automated` when the user agent belongs to a family listed in `packages/core/automation-agents.ts`, and `edge` must set it when a visitor hits the per-minute turn cap of ADV-021 twice within 10 minutes; such visitors are never counted ([`22-billing.md`](./22-billing.md) BIL-014).

### 3.10 Web security

- **AUT-056 [P0]** Every embedded response must send `frame-ancestors https://<shop>.myshopify.com https://admin.shopify.com` for the verified shop; every other surface sends `frame-ancestors 'none'`.
- **AUT-057 [P0]** Own session cookies must be `__Host-` cookies with `Secure` and `HttpOnly`; `api.{{domain}}` and the link hosts must set no cookie.
- **AUT-058 [P0]** A cookie-authenticated request other than `GET` or `HEAD` must be refused with `403 csrf_origin_mismatch` unless `Origin` equals the own origin.
- **AUT-059 [P1]** The widget API must refuse an `Origin` that is no storefront origin of the token's shop with `403 origin_not_allowed` and never send `Access-Control-Allow-Credentials`.
- **AUT-060 [P0]** Logs, traces and error reports must show `[redacted]` for query strings of auth routes and for the token segment of link paths.
- **AUT-061 [P1]** HTML from a model, a merchant or a mail must be shown in the admin only in a sandboxed frame without script permission.

### 3.11 Audit

- **AUT-062 [P0]** `platform.audit` must be the only writer of both audit tables, write in the transaction of the change it records, and accept ids and codes only, besides a typed reason (`reason`: an operator act, or a lifted suppression of TRU-028).
- **AUT-063 [P0]** Run-time database roles must hold only `INSERT` and `SELECT` on the audit tables; rows leave through `audit_purge` alone ([`01-foundation.md`](./01-foundation.md) section 6).
- **AUT-064 [P1]** Audit rows and access logs must answer "which shops and actors used credential type X or key id Y between two times", because both sign-in flaws of the PoC needed that query.
- **AUT-065 [P1]** A merchant must be able to read the own shop's audit rows; operator actions appear as "Support" with the reason.
- **AUT-067 [P0]** A Shopify credential must be verified only with the app record of the shop it names. Webhook: read `X-Shopify-Shop-Domain`, load the installation through the intake lookup `db.asPlatform('shopify_webhook_intake')` ([10] 4.5) and verify with the current and previous secret of its `app_client_id` record only; a shop without an installation row is verified with the environment's default record only (`PROD` in production, `STAGING` in staging). App Proxy: the record of the installation of the signed `shop` parameter. Session token: `aud` must equal the `app_client_id` of the installation of `dest` (the default record before the first install), else `401 session_token_invalid`. A credential that verifies only with another record's secret is refused and raises `auth.app_record_mismatch` (critical).
- **AUT-068 [P0]** `edge` must unwrap a shop's DEK only inside `db.withShop` for the shop of the verified credential and never cache it across requests. On `edge`, decryption is allowed only for `customers.first_name` in `recall_customer_context` and for export objects streamed by `/d/<token>`; every other use there is encryption (captures, hand-overs, IP addresses of TRU-008, website requests). A dependency-cruiser rule allows imports of the decrypt functions in `apps/edge` only from those two modules.
- **AUT-069 [P0]** `platform.auth.cleanup` must delete every hour: `auth.auth_sessions` 30 days after `expires_at`, `auth.auth_verifications` 24 hours after `expires_at`, `rate_limit_buckets` rows past `expires_at`, `identity_link_codes` 30 days after `redeemed_at` (from P1), `invitations` 90 days after `closed_at` (from P2), an account of kind `account` 30 days after its last active membership ended, and a disabled operator account 24 months after `disabled_at` (default, section 10 item 6), each account with its passkeys and second factors.
- **AUT-070 [P2]** An account must be able to change its address after step-up: a single-use link (24 hours) to the new address confirms it; then `email`, `email_hash` and `email_verified` change, a security notice goes to the old address (AUT-020) and the audit log records `auth.account.email_changed`; the page answers the same whether or not the new address is in use.

## 4. Behaviour in detail

### 4.1 The identity types

| Identity (`kind`) | Proven by | Credential, lifetime | Revoked by | On failure |
| --- | --- | --- | --- | --- |
| Shopify staff, collaborator (`shopify_staff`) | Shopify session token on every request | JWT, HS256, 1 minute; never stored by us | Shopify; `memberships.status` | `401 session_token_invalid`; App Bridge retries with a new token |
| Invited or agency user (`account`) | Passkey; or e-mail link plus TOTP | `auth_sessions` row, cookie `__Host-session`; idle 7 days, absolute 30 days | Sign-out, reset, removal | Redirect to `/auth/sign-in`; fetch: `401 unauthenticated` |
| Operator (`operator`) | VPN, passkey, TOTP | Row, cookie `__Host-ops_session`; idle 30 minutes, absolute 12 hours | Sign-out; an `operator_admin` | As above |
| Shopper (`shopper`) | Bootstrap grant plus visitor key | Bootstrap token: JWT, EdDSA, 10 minutes, widget memory only | `shops.token_epoch`; expiry | `401 token_expired`: bootstrap again; else the widget hides |
| Shopify webhook; App Proxy request (`shopify`) | HMAC over the raw body; signature over the query with a fresh `timestamp` | Per request | Secret rotation | `401 webhook_signature_invalid`; `401 proxy_signature_invalid` |
| Mail-provider webhook (`mail_provider`) | Provider signature | Per request | Secret rotation | `401 webhook_signature_invalid` |
| Mail recipient (`link`) | HMAC token of one purpose | See 4.7 | Key retirement; row state | Static page `link_invalid`, status 410 |
| Former merchant (`link`) | HMAC token, purpose `LINK_EXPORT` | 7 days, 3 downloads | Reinstall, purge | Page offering a new link |
| API client (`api_key`) [P3] | API key | Until revoked or expired | Revoke, uninstall | `401 api_key_invalid` |
| Admin block, customer account extension [P3] | Shopify-issued token | As issued | Shopify | `401 session_token_invalid` |

### 4.2 Shopify staff

1. Shopify's package verifies the session token (AUT-007).
2. The claim `dest` selects the shop by `shops.myshopify_domain` (cached 60 seconds; a miss or a row that is not active is never cached). No row, or status `offboarding` or `purged`: the install flow of [`10-shopify-app.md`](./10-shopify-app.md) 4.3 runs (step 3 there: the upsert first, then the token exchange under the lease). A reinstall sets `shop_installations.installed_at`, clears `uninstalled_at` and `shops.purge_due_at` and sets status `installing`; after the purge the upsert creates a new row, because the purge nulls the domain. A staff request gets `403 shop_inactive` only when Shopify refuses that token exchange; status `country_not_served` renders the screen of PRD-025.
3. No usable offline token: the token service runs a token exchange (4.8).
4. The staff-user claim selects `memberships (shop_id, shopify_user_id)`. AUT-009 fills `display_name`, `contact_email`, `locale`, `is_shopify_owner` and `profile_checked_at`.
5. `status = 'suspended'`: page `auth.blocked` (403). Otherwise the principal is `{ kind: shopify_staff, role, assurance: strong }`.

- `contact_email` never signs anyone in and never merges staff with an account, because an address asserted by one system must not open a door in another.
- An owner can change a staff member's role or suspend them; removing access altogether is done in Shopify.
- Verification functions take the app record's client id and secret as arguments, so a staging or pilot app needs no code change; which record verifies a credential is AUT-067's rule. Each registered record has `SHOPIFY_APP_<RECORD>_CLIENT_ID`, `SHOPIFY_APP_<RECORD>_SECRET` and `SHOPIFY_APP_<RECORD>_SECRET_PREVIOUS` (`PROD`, `STAGING`, `PILOT_<SLUG>`; [`04-api.md`](./04-api.md) section 20).

### 4.3 Own accounts

**Library.** Better Auth, pinned to an exact 1.7 release, mounted in `admin` at `/auth/api/*`, with `magic-link`, `@better-auth/passkey` and `two-factor`. Passwords, social sign-in and the `admin` plugin stay off. Default: no `organization` plugin; memberships are our own tenant table, because Shopify staff, who have no account, need the same permission check. Tables in schema `auth`: `user` → `users`, `session` → `auth_sessions`, `verification` → `auth_verifications`, `passkey` → `auth_passkeys`, `twoFactor` → `auth_two_factors`. Its adapter connects only as `app_auth` (`DATABASE_URL_AUTH`; grants in [`01-foundation.md`](./01-foundation.md) section 6).

One instance each serves `app.{{domain}}` and `ops.{{domain}}`, with its own cookie, signing key and WebAuthn relying-party id (the host name), so a credential of one never works on the other. Guard, assurance rule and routes are our code; they stay if the foundation's fallback replaces the library after a failed check of section 10.

**Guard `requireAccountSession`.** Cookie → session row (`realm` matches the host, not expired, user not disabled) → `assurance = 'strong'` (except on enrolment and second-step routes) → `active_shop_id` → active membership → principal. No membership: page `auth.no_shop`. A user's shops are listed through `db.asPlatform('auth.memberships_of_user')`.

**Invitation.**

1. An owner or admin enters address, role and language under Team; at most 20 invitations are pending per shop.
2. The invitation mail leaves from `notify.{{domain}}`. `GET /auth/invite/<token>` shows shop, inviter and role.
3. `POST`: find or create `users` by normalised address, insert the membership, open a session with `assurance = 'email'`. An address that already has an account signs in first.
4. Enrolment, then `assurance = 'strong'` and a redirect to `/app`.

**Sign-in.** A passkey at `/auth/sign-in`. Or the e-mail form, which always shows "check your mail"; `GET /auth/link/<token>` shows a button, its `POST` opens an `email` session and leads to `/auth/verify`. With several active memberships the user chooses at `/auth/shops` [P3].

**Redirect targets.** `next` and Better Auth's callback URLs accept only a relative path on the same host that starts with `/app/` or `/auth/` (on `ops.{{domain}}`: a path of the console), contains no scheme, no `//` and no backslash, and has at most 512 characters; anything else becomes `/app` (on `ops.{{domain}}`: `/`). Better Auth's trusted origins are exactly `https://app.{{domain}}` and, for the ops instance, `https://ops.{{domain}}`.

**Address change** [P2] (AUT-070). On `/app/account` the user chooses `change_email` (after step-up) and enters the new address. The page always shows `auth.email_change.sent`; only when no other account holds the address does the mail `email_change` ([`17-messaging.md`](./17-messaging.md) 4.8) carry a single-use link to it, stored hashed (AUT-015). `GET /auth/email-change/<token>` shows one button; its `POST` sets `email`, `email_hash` and `email_verified`, sends the security notice of AUT-020 to the old address and writes `auth.account.email_changed`. A link whose address another account took meanwhile answers `link_invalid`. On `ops.{{domain}}` an `operator_admin` starts the same change for an operator (`change_email` on `/operators`).

| Parameter | Value |
| --- | --- |
| Sign-in link | 15 minutes |
| Enrolment link `/auth/enrol/<token>` after a reset | 24 hours |
| Address-change link `/auth/email-change/<token>` (AUT-070) | 24 hours |
| Passkey | User verification required, discoverable, attestation `none`, at most 10 per user |
| TOTP | 6 digits, 30 seconds, one step of tolerance, each step accepted once |
| Recovery codes | 10, shown once, stored hashed, single use |
| Reset (AUT-019) | Deletes passkeys, TOTP secret, recovery codes and sessions |
| Step-up | A passkey assertion or TOTP code sets `strong_at = now()` |

### 4.4 Operators

- `users.kind = 'operator'` with `operator_role`; no membership; no sign-in at `app.{{domain}}`. Enrolment requires passkey and TOTP.
- `pnpm ops:operator-create <address>` prints a one-time enrolment URL (`/auth/enrol/<token>`) valid 30 minutes; `pnpm ops:operator-reset` is the break-glass command. Later an `operator_admin` creates colleagues in the ops console.
- Impersonation sets `acting_shop_id`, `acting_reason` (at least 10 characters) and `acting_until = now() + 60 minutes` on the session. Requests run as `{ kind: operator, role: viewer, impersonatorId }`. An operator may choose `editor` for a shop in mode `concierge` whose set-up wizard is not `completed` ([`20-onboarding.md`](./20-onboarding.md) 4.13); an `operator_admin` may choose `editor` for any shop to repair configuration. The role and the reason are audited (`auth.impersonation.started`), and `editor` never includes the acts of AUT-023.
- Personal data is shown only while `shop_settings['support.access_until']` is in the future. An owner grants 7 days from the help screen and can end it at once.

### 4.5 Roles, membership, removal, uninstall

Role intent (matrix: chapter 19): `owner` everything, including billing, legal attestations, team, exports and support access; `admin` the same without granting `owner` or `admin`; `editor` daily work in Desk, campaigns, Brain and customers; `viewer` read only, no export.

- **Organisation.** Each shop gets its own `organizations` row at install. An organisation grants nothing; a person with several shops has one membership per shop. Grouping shops is a Phase 3 topic of [`22-billing.md`](./22-billing.md).
- **Removal.** `status = 'removed'` fails the next request. An account without an active membership is deleted after 30 days by `platform.auth.cleanup`. A member with an own account may leave a shop (`leave_shop` on `/app/account`): the membership becomes `removed`, audited as `auth.membership.removed` with cause `left`; the shop's last active owner cannot leave (`409 last_owner`).

| Credential | At `app/uninstalled` | Later |
| --- | --- | --- |
| Session tokens of staff | Refused: `403 shop_inactive`, because Shopify refuses the token exchange (4.2) | Accepted again after a reinstall |
| Offline token pair | Deleted | New token exchange at reinstall |
| Bootstrap tokens | `shops.token_epoch` + 1; dead within 30 seconds | — |
| API keys | `revoked_at` set | Stay revoked; deleted at purge |
| Invited memberships | `suspended` | AUT-029; deleted at purge |
| Own sessions | Account kept; `active_shop_id` cleared | — |
| Links in mails | Keep working | Static page of chapter 15 after the purge |
| Export link | Issued (4.7) | Revoked at reinstall and purge |
| The shop's DEK | Kept | Deleted last at purge |

### 4.6 Shoppers

1. The loader calls `GET <path_prefix>/bootstrap` on the shop's origin. Shopify forwards it to `api.{{domain}}/proxy/bootstrap` with `shop`, `timestamp`, `signature` and `logged_in_customer_id`.
2. `edge` verifies (AUT-031). No active installation: `404 shop_not_installed`. An installed shop whose widget may not run (`advisor.state` `off`, `test` without a valid test token, `widget.kill`, country not served, database unreachable): `200 { "enabled": false }`.
3. Otherwise `{ enabled, grant, expires_in: 120, api_base, flags }`. The grant is a JWT (EdDSA, purpose `PROXY_GRANT`): `aud: "widget.session"`, `shop`, `sc` (Shopify customer id, absent when nobody is logged in), `tt` (the id of the widget test token, only with a valid one), `jti`, `iat`, `exp`.
4. The widget calls `POST /v1/widget/session` with `{ grant, visitor_key?, challenge? }`.
5. `edge` verifies grant, origin and limits, and finds the visitor by `sha256(visitor_key)` in the grant's shop. No key or no match: a new visitor and key. A grant with `tt` creates an `is_test` visitor carrying that `test_token_id`.
6. The pure function `decideShopperLink` (`packages/core`) applies the first table below. Every exchange whose grant carries `sc` first inserts `identity_link_codes (shop_id, sha256(jti), outcome)`; a conflict answers `409 grant_used` and changes nothing.
7. Answer: `{ token, expires_in: 600, proof_level, visitor_key?, visitor_rotated }`. The token is a JWT (EdDSA, purpose `BOOTSTRAP`): `aud: "widget.api"`, `sub` (visitor id), `shop`, `pl`, `sc?`, `ep` (token epoch), `tst` (test visitor), `iat`, `exp`.
8. Every widget API request sends `Authorization: Bearer <token>`. Checks: signature by `kid`; `aud`; `exp` (30 seconds of leeway); shop active and `ep` equal to `shops.token_epoch` (cached 30 seconds); origin; limits. A running stream is not cut at expiry.
9. The widget repeats steps 1 to 7 after 8 minutes or on `401 token_expired`, so a shop logout or a change of customer takes effect within 10 minutes.

| Grant carries | Visitor's link | Result |
| --- | --- | --- |
| No customer | None | Level stays 0 or 1 |
| No customer | `shop_session` | Link ended, reason `shop_logout` |
| Customer C | None | `customers.linkVisitor` (chapter 14): level 2, outcome `linked`. The visitor's conversations without a customer join C; a conversation of another customer stays theirs |
| Customer C | C | Renewal: `proved_at = now()`, outcome `renewed` |
| Customer C | Another customer D | Handover: link ended, visitor key revoked, new visitor linked to C, outcome `handed_over`; earlier conversations stay with D |

| Level | Proven by | Minimum level for |
| --- | --- | --- |
| 0 `anonymous` | The visitor key | Advice; this visitor's conversations |
| 1 `email_claimed` | An address typed into the widget | The confirmation mail and the summary mail to that address |
| 2 `shop_session` | A grant with a customer, exchanged by this browser | Advice that uses the customer's record within the rules of chapter 15; consent settings. The widget still shows only the open conversation; earlier conversations are not listed (O44 a) |
| 3 `customer_account` [P3] | Shopify's token inside the customer account extension | Order status; export and erasure without a mail round trip |

- Level 2 lasts exactly as long as a token carries `pl: 2`; no longer-lived "signed in" flag exists.
- A confirmed double opt-in changes the consent state (chapter 15), not the proof level, because the link may be opened in another browser or by a scanner.
- Default: no own OAuth sign-in against Shopify's Customer Account API, because it needs a client set-up per shop that a non-technical merchant cannot do.

### 4.7 Machines

**Webhooks.** After verification (AUT-038) the shop is read from `X-Shopify-Shop-Domain` or the provider's payload. A signed provider timestamp older than 5 minutes is refused.

**Signed links.** Format `v1.<kid>.<payload>.<mac>`. `payload` is the base64url of `shop_id` (16 bytes) ‖ `ref` (16 bytes, the row the owner chapter names) ‖ `exp` (unsigned 32-bit Unix seconds; 0 = none). `mac` is the base64url of HMAC-SHA-256 over `v1.<kid>.<payload>`. Encoder and verifier live in `packages/core/token-formats`. A token is valid only on a link host of the shop it names.

| Path | Purpose | Expiry | State changes on |
| --- | --- | --- | --- |
| `/c/<token>` | `LINK_CONFIRM` | As the `doi_requests` row (chapter 15) | `POST` from the page |
| `/u/<token>` | `LINK_UNSUBSCRIBE` | None; `ref` is the `outbound_messages` row | `POST` from the page; one-click `POST` |
| `/r/<token>` | `LINK_REDIRECT` | None; the target comes from the `links` row, never from the URL | — |
| `/d/<token>` | `LINK_DATA_REQUEST` | None; `ref` is the `outbound_messages` row or the `dsr_requests` row; a person's export downloads through it for 7 days and at most 3 times ([`15-trust.md`](./15-trust.md)) | `POST` from the page |
| `app.{{domain}}/auth/export/<token>` | `LINK_EXPORT` | 7 days | `POST` (download) |

`/o/<token>` and `/m/<key>` carry stored random tokens (chapters 16 and 17).

**Export link.** `shop.offboard` builds the export (chapter 15) and mails the link to the `contact_email` of every `owner` membership; if none exists, to the shop contact address chapter 10 stores. `GET` shows shop name, file size and expiry. `POST` checks token, `exports.status = 'ready'` and `exports.downloads < 3`, then streams the file through `admin`; no pre-signed storage URL is exposed. A dead link offers "send a new link", at most 3 times a day.

**Download link.** Every in-app download (report and X-ray PDFs, evidence PDFs, person and shop exports, the audit export) is a link `v1.<kid>.<payload>.<mac>` of purpose `DOWNLOAD`: payload `shop_id` ‖ object row id ‖ actor id ‖ `exp` (at most 15 minutes). It is valid only for the same signed-in actor and streams through `admin` at `GET /app/api/downloads/<token>` ([`04-api.md`](./04-api.md) section 6); on `ops.{{domain}}` the same path serves the console's exports under the internal shop's id. A download of an object that holds personal data is audited as `data.personal.read`. No pre-signed storage URL is exposed.

**API keys [P3].** Format `shk_<live|test>_<key id, 12 characters>_<secret, 22 characters>`. The key id selects the row through `db.asPlatform('auth.api_key_lookup')`; the secret's SHA-256 is compared in constant time. At most 10 active keys per shop; creating one is `sensitive`. A key holds the scopes chosen at creation, read permission keys of [`19-admin-app.md`](./19-admin-app.md) 4.6 and never one its creator lacks; a `live` key reads only rows with `is_test = false`, a `test` key only rows with `is_test = true` ([`04-api.md`](./04-api.md) section 9).

### 4.8 The Shopify token service

`shopify.getAccessToken(shopId, { sessionToken? })`:

1. Read `shop_installations`. An access token valid for more than 120 seconds is decrypted and returned. No usable pair (token state `none`, `reauth_required` or `revoked`) and no `sessionToken`: fail with `shopify_reauth_required`.
2. Otherwise take the lease: one `UPDATE` sets `token_lease_until = now() + 30 seconds` where the lease is free or expired. No row updated: re-read every 200 ms for at most 10 seconds, then fail with `shopify_token_busy`.
3. Outside any transaction call Shopify: a refresh, or, when no usable pair exists, a token exchange (`expiring=1`) of the `sessionToken`.
4. In one short transaction store the new pair under the shop's data key, both expiry times from the response and `token_state = 'ok'`; release the lease. After an exchange the same transaction enqueues `shop.install` (SHP-012).
5. A crash between steps 3 and 4 is harmless: Shopify keeps the previous refresh token valid until the new one is used.

| `token_state` | Entered when | Effect | Leaves when |
| --- | --- | --- | --- |
| `none` | The install flow created the row (chapter 10, 4.3 step 3); no pair yet | Shopify work waits | The first stored pair (`ok`) |
| `refresh_failing` | 3 refreshes in a row failed on network or 5xx | Retries with backoff; alert | Next success (`ok`) |
| `reauth_required` | Shopify rejects the refresh token, or it expired | Shopify jobs pause with `shopify_reauth_required`; after 24 hours a mail asks the owners to open the app | The next embedded request exchanges a new pair |
| `revoked` | `app/uninstalled` | Pair deleted | Reinstall |

An Admin API `401` on a token believed valid causes one forced refresh and one retry; a `403` is not a token fault (chapter 10). The daily job spreads shops by a hash of the shop id and alerts when a `refresh_token_expires_at` is under 30 days away.

### 4.9 Keys and secrets

Material: Ed25519 for the two token purposes, 32 random bytes for all others.

| Purpose (variable `KEY_<PURPOSE>_<id>`) | Protects | Roles | Rotate every; old key kept for |
| --- | --- | --- | --- |
| `PROXY_GRANT` | Bootstrap grant | edge | 90 days; 10 minutes |
| `BOOTSTRAP` | Bootstrap token | edge | 90 days; 1 hour |
| `SESSION`, `OPS_SESSION` | Cookies of `app.{{domain}}`, of `ops.{{domain}}` | admin | 180 days; none, users sign in again |
| `LINK_CONFIRM` | `/c/` | worker signs, edge verifies | 365 days; 30 days |
| `LINK_UNSUBSCRIBE`, `LINK_REDIRECT`, `LINK_DATA_REQUEST` | `/u/`, `/r/`, `/d/` | worker signs, edge verifies | 365 days; while a mail signed with it can exist |
| `LINK_EXPORT` | Export link | worker signs, admin verifies | 365 days; 7 days |
| `WIDGET_TEST` | The storefront test link of [`12-widget.md`](./12-widget.md) | admin signs, edge verifies | 90 days; 8 hours |
| `EMAIL_HASH` | `email_hash` columns | all | Never by routine. After a leak a new key becomes `active`; rows that still hold the address are re-hashed, rows that hold only the hash (suppressions, erasure tombstones, trust journal) keep their key id and the old key stays `verify` for them ([`15-trust.md`](./15-trust.md) 4.6) |
| `SEARCH_TOKEN` | `customers.search_token_hashes` (keyed hashes of whole words and their 3–12-character prefixes, [`14-customers.md`](./14-customers.md)) | edge (captures), admin, worker | Never by routine; a rotation recomputes the hashes from the decrypted columns |
| `IP_HASH` | `ip_hash` in limits and audit | all | 90 days; none |
| `KEK_<id>` | Wraps DEKs | edge (AUT-068), admin, worker | 365 days; until the rewrap job is done |
| `TOTP` | `auth.auth_two_factors.secret_enc` (TOTP secrets of accounts and operators) | admin | 365 days; until `platform.keys.rewrap` has re-encrypted every secret |
| `CHALLENGE` | HMAC of the ALTCHA challenges of `GET /v1/widget/challenge` and `GET /v1/site/challenge` (4.10) | edge | 90 days; 10 minutes |
| `DOWNLOAD` | In-app download links (4.7) | admin | 90 days; 15 minutes |
| `SHOPIFY_APP_<RECORD>_SECRET` | Verifies Shopify's tokens, webhooks and proxy signatures of the shops installed under that app record (AUT-067); token exchange | all | When Shopify rotates; `SHOPIFY_APP_<RECORD>_SECRET_PREVIOUS` verifies for 24 hours |

- **Value format.** `<state>:<base64 material>`, state `active` or `verify`; exactly one `active` per purpose. A `verify` entry of an Ed25519 key holds the public key only.
- **Envelope.** One DEK per shop (`shop_keys`), created by the install transaction (chapter 10, 4.3 step 3), wrapped by the active KEK with XChaCha20-Poly1305 (libsodium), associated data `shop_id ‖ dek_id`. A stored secret is `v1.<dek id>.<nonce>.<ciphertext>`, kept in a `bytea` column like every encrypted column, with associated data `shop_id ‖ table ‖ column ‖ row id`, so a ciphertext copied elsewhere does not decrypt. Stored secrets: Shopify token pairs, provider credentials per shop, signing secrets of merchant webhook endpoints [P3].
- **Where the master key lives.** All keys are entries of the SOPS files under `infra/deploy/`, encrypted with age and injected as environment at deploy (chapter 40). age identities: one per operator, one on the CI runner, one offline copy sealed in two places. The database, its backups and object storage never hold a KEK, so a stolen dump cannot be decrypted.
- **Routine rotation.** (1) `pnpm keys:new <PURPOSE>` adds new material with a new id as `verify`. (2) Deploy. (3) Swap the states and deploy; audit `auth.key.rotated`. (4) After the time in the table remove the old entry and deploy.
- **KEK rotation.** Add the new KEK as `active`, run `platform.keys.rewrap`, check that no row names the old id, remove it.
- **Emergency rotation.** The old key is removed in step 3. Exception: old `LINK_UNSUBSCRIBE` keys stay as `verify`, because a forged unsubscribe harms less than a dead unsubscribe link.

### 4.10 Abuse controls

Counters live in `rate_limit_buckets` (two fixed windows, weighted) behind an in-process counter that sheds floods first. Addresses appear only as `ip_hash`: for proxy requests the address Shopify forwards, otherwise the one the load balancer reports.

| Bucket | Key | Limit | Beyond it |
| --- | --- | --- | --- |
| `proxy.bootstrap` | shop + `ip_hash` | 30 per minute, 300 per hour | 429; the loader waits |
| `widget.session` | shop + `ip_hash` | 20 per minute; 3 new visitors per 10 minutes | 429; `challenge_required` |
| `widget.session.shop` | shop | 5 times the shop's median hour of new visitors | `challenge_required` for all; alert `auth.session_flood` |
| `widget.api` | visitor | 60 requests per minute (turn caps: chapter 11) | 429 |
| `widget.errors` | `ip_hash` | 30 error beacons per minute | Beacons dropped silently |
| `pixel.events` | shop + `ip_hash` | 60 per minute | 429; the pixel does not retry |
| `auth.link.request` | `email_hash`; `ip_hash` | 3 per 15 minutes and 10 per day; 10 per 15 minutes | Same page, no mail |
| `auth.factor.fail` | user + factor; `ip_hash` | 5 failures per 15 minutes; 10 per 10 minutes | That factor waits 15 minutes; 429 |
| `auth.invite.create`, `export.resend` | shop | 20 per day; 3 per day | 429; page says so |
| `link.invalid`, `webhook.invalid` | `ip_hash` | 30 invalid tokens per 10 minutes; 20 invalid signatures per minute | 429 for 10 minutes; alert `auth.invalid_flood` |
| `link.data_request` | `email_hash`; `ip_hash` | 3 per day; 10 per hour | The same page, no mail (`/d` without a token, [`15-trust.md`](./15-trust.md) 4.10) |
| `api.key` [P3] | key; `ip_hash` for invalid keys | 120 per minute; 10 invalid per minute | 429 |
| `support.request` | shop | 10 per hour | 429; the form says so |
| `site.challenge` | `ip_hash` | 30 per hour | 429 |
| `site.request`, `site.request.email` | `ip_hash`; `email_hash` | 5 per hour and 20 per day; 3 per day | 429 `rate_limited`; the form says so ([`30`](./30-site.md)) |

- **Challenge.** `challenge_required` (`409`) carries a proof-of-work challenge (ALTCHA) in `details.challenge`. The widget solves it without user action and repeats the exchange. The capture and hand-over forms fetch their challenge from `GET /v1/widget/challenge` when the form opens and send the solution once ([`04-api.md`](./04-api.md) section 2). A missing or automation user agent always gets one. A challenge is signed with the `CHALLENGE` key (4.9); its salt names its scope (`shop:<shop_id>` or `site`) and it is valid only there. A used solution is recorded in `rate_limit_buckets` under `challenge.used:<sha256(salt)>` until the challenge expires; a second use answers `409 challenge_required`. The sign-in form carries a honeypot field.
- **No lock-out of the owner.** The owner enters through Shopify, where none of these limits apply. Passkey sign-in does not depend on the e-mail buckets. No counter ever sets `disabled_at` or a membership status.

### 4.11 Web security

| Header | Embedded app | Standalone console, sign-in, ops | Widget and public API | Link hosts | Website (`www`) |
| --- | --- | --- | --- | --- | --- |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'nonce-<n>' https://cdn.shopify.com; style-src 'self' 'unsafe-inline' https://cdn.shopify.com; img-src 'self' data: https://cdn.shopify.com https://*.{{link_domain}} https://link.post.<merchant domain>; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'` plus AUT-056; the link-host sources serve the images of mail previews, the last one only where the shop has its own link host | The same; ops without `cdn.shopify.com` | `default-src 'none'` | `default-src 'self'; img-src 'self' data:; form-action 'self'` | `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.{{domain}}; worker-src 'self' blob:; form-action 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'` ([`30`](./30-site.md)) |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | same | same | `max-age=63072000` | same |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | `no-referrer` under `/auth/*` | — | `no-referrer` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=()` | plus `publickey-credentials-get=(self), publickey-credentials-create=(self)` | — | as embedded | `camera=(), microphone=(), geolocation=()` |
| Cookies | None | `__Host-session` with `SameSite=Lax`; ops: `__Host-ops_session` with `SameSite=Strict` | None | None | None, never `Set-Cookie` |

All surfaces send `X-Content-Type-Options: nosniff`, and `Cache-Control: no-store` on every authenticated, token-bearing or personal response.

- **CSRF.** Embedded requests, the widget API and the public API carry a bearer token and no ambient credential. Cookie surfaces apply AUT-058 and also refuse a non-`GET` request whose `Sec-Fetch-Site` is `cross-site`. A `GET` never changes state.
- **CORS.** The widget API's preflight has no token, so it is answered for any `https` origin: methods `GET, POST`; headers `Authorization, Content-Type, Idempotency-Key, Last-Event-ID`; max age 600. The real request is checked against `shops.storefront_origins` (AUT-059) and answered with that one origin and `Vary: Origin`. The bearer token is the access control; CORS is not. The website forms' `/v1/site/*` carry no token, so preflight and request are answered only for `https://www.{{domain}}` (methods `GET, POST`, header `Content-Type`, max age 600, `Vary: Origin`). The proxy route, the public API, webhooks and link hosts send no CORS header.

### 4.12 PoC reference

- `docs/CUSTOMER_ACCOUNT.md` sections 2 to 4; `docs/frontend/ACCOUNT_CONTRACT.md` sections 1 to 5: one-time link code, handover on a shared browser, "a typed address never signs in".
- `src/lib/customer-link-grant.mjs`, `customer-session-link.mjs`, `signed-in-proof.mjs`, `shopify-app-proxy.mjs` (each with tests); `src/lib/token-crypto.ts`.
- `docs/FEATURE_INVENTORY.md` section 11 (purpose-bound link tokens, `GET` pages for scanners). Key rotation and verify-only keys follow this chapter's own requirements, not the PoC.

## 5. Data

Exact shapes are fixed in [`03-data-model.md`](./03-data-model.md). Tables in schema `auth`, `platform_audit_log` and `rate_limit_buckets` are platform tables; all others are tenant tables.

| Table | Purpose | Columns (pii class where not `none`) | Keys; retention |
| --- | --- | --- | --- |
| `auth.users` | Account | `id`, `email` (contact), `email_hash`, `email_verified`, `display_name` (contact), `locale`, `kind` (`account`, `operator`), `operator_role`, `disabled_at` | Unique `email`; deleted 30 days after the last membership ended |
| `auth.auth_sessions` | Own session | `id`, `user_id`, `realm` (`app`, `ops`), `token_hash`, `assurance`, `strong_at`, `active_shop_id`, `acting_shop_id`, `acting_role`, `acting_reason`, `acting_until`, `ip_hash` (identifier), `user_agent_family`, `last_seen_at`, `expires_at` | Deleted 30 days after expiry |
| `auth.auth_passkeys` | WebAuthn credential | `id`, `user_id`, `credential_id`, `public_key`, `counter`, `transports`, `label`, `backed_up`, `last_used_at` | Unique `credential_id` |
| `auth.auth_verifications` | E-mail-link and enrolment tokens | `id`, `identifier_hash`, `token_hash`, `purpose` (`sign_in`, `enrolment`), `expires_at`, `consumed_at` | Deleted 24 hours after expiry |
| `auth.auth_two_factors` | TOTP | `user_id`, `secret_enc`, `recovery_code_hashes`, `last_step` | Primary key `user_id` |
| `memberships` | A person's right in a shop | `shop_id`, `id`, `user_id`, `shopify_user_id` (identifier), `role`, `status` (`active`, `suspended`, `removed`), `is_shopify_owner`, `display_name` (contact), `contact_email` (contact), `locale`, `profile_checked_at`, `last_seen_at` | Unique `(shop_id, user_id)` and `(shop_id, shopify_user_id)`; exactly one of the two ids is set, unless `status = 'removed'` (deleting the account sets `user_id` to null); kept until purge |
| `invitations` | Invitation | `shop_id`, `id`, `email` (contact), `email_hash`, `role`, `locale`, `token_hash`, `invited_by`, `status` (`pending`, `accepted`, `revoked`, `expired`), `expires_at` | Deleted 90 days after it closed |
| `identity_link_codes` | Single-use record of customer grants | `shop_id`, `code_hash`, `kind` (`proxy_grant`), `shopify_customer_id` (identifier), `visitor_id`, `outcome` (`linked`, `renewed`, `handed_over`), `redeemed_at` | Unique `(shop_id, code_hash)`; 30 days; erasure deletes the rows of the person's Shopify id or of one of their visitors |
| `shop_keys` | Wrapped DEKs | `shop_id`, `id`, `wrapped_dek`, `kek_id`, `retired_at` | Deleted last at purge |
| `api_keys` [P3] | API keys | `shop_id`, `id`, `key_id`, `secret_hash`, `name`, `scopes`, `created_by`, `last_used_at`, `expires_at`, `revoked_at` | Unique `key_id`; until purge (revoked at uninstall, 4.5) |
| `audit_log` | Audit trail of a shop | `shop_id`, `id`, `occurred_at`, `actor_kind` (the kinds of 4.1, and `system` for jobs and module code), `actor_id` (`system:<module>` for `system`), `impersonator_id`, `event`, `outcome` (`success`, `denied`, `failure`), `reason_code`, `target_type`, `target_id`, `request_id`, `ip_hash` (identifier), `details` (jsonb), `reason` (content: the typed reason of an operator act, copied from `acting_reason` in a support view, AUT-065, or of a lifted suppression, TRU-028) | Indexes `(shop_id, event, occurred_at)`, `(shop_id, actor_id, occurred_at)`; 24 months |
| `platform_audit_log` | Audit trail without a single shop | As `audit_log` without `shop_id`; plus `shop_ids uuid[]`, `reason` | 24 months |
| `rate_limit_buckets` | Counters (unlogged) | `key`, `window_start`, `count`, `expires_at` | 24 hours |

Columns this chapter needs on tables of other chapters: `shops.myshopify_domain`, `shops.token_epoch`, `shops.storefront_origins` (chapter 10); `visitors.key_hash`, `visitors.key_revoked_at` (chapter 11); on `shop_installations` the token columns `access_token_enc`, `refresh_token_enc`, `access_token_expires_at`, `refresh_token_expires_at`, `token_state`, `token_lease_until`, `consecutive_failures`.

## 6. Interfaces

| Route | Authentication | Does |
| --- | --- | --- |
| `GET api.{{domain}}/proxy/bootstrap` | Proxy signature | Returns the bootstrap grant |
| `POST api.{{domain}}/v1/widget/session` | Bootstrap grant | Returns the bootstrap token |
| `app.{{domain}}/auth/sign-in`, `/auth/link/<token>`, `/auth/invite/<token>` | — | Sign-in, link and invitation pages |
| `/auth/email-change/<token>` on `app.{{domain}}` and `ops.{{domain}}` | Address-change link | Confirms a new account address (AUT-070) |
| `/auth/enrol/<token>` on `app.{{domain}}` and `ops.{{domain}}` | Enrolment link | Opens an enrolment session: after a reset (24 hours) or for a new operator (30 minutes) |
| `app.{{domain}}/auth/enrol`, `/auth/verify`, `/auth/shops`, `POST /auth/sign-out` | Own session | Enrolment, second step, shop choice, sign-out |
| `app.{{domain}}/auth/export/<token>` | Link token | Export page and download |
| `/auth/api/*` on `app.{{domain}}` and `ops.{{domain}}` | Library | Passkey, link and TOTP endpoints of Better Auth |

- **Alert codes.** `auth.limiter_fault` (warning; AUT-055), `auth.token_exchange_rejected` (critical), `auth.refresh_expiring` (warning: a refresh token within 30 days of expiry, as 4.8; default), `auth.session_flood` (warning: bucket `widget.session.shop` exceeded), `auth.invalid_flood` (warning: bucket `link.invalid` or `webhook.invalid` exceeded for one `ip_hash`), `auth.app_record_mismatch` (critical; AUT-067). **Platform audit events** (`platform_audit_log`): `auth.platform_access` (written by `db.asPlatform` with its reason and the shop ids touched); from the operations commands of [`40-infrastructure.md`](./40-infrastructure.md): `platform.deploy`, `platform.failover`, `platform.restore`, `platform.restore_drill`, `platform.break_glass`, `platform.shell_session`, `platform.db_session`, `platform.secrets_viewed`; from the release process of [`42-quality.md`](./42-quality.md): `platform.release_promoted`, `platform.release_withdrawn`, `platform.release_rolled_back`, `platform.release_hold_cleared`. Host secrets outside the application key set: `S3_SSE_C_KEY_<id>`, the read-only Hetzner tokens, the pgBackRest cipher passphrases and the LUKS recovery passphrases, all in the SOPS files of chapter 40.
- **Jobs.** `shopify.token.refresh` (daily per shop). New: `platform.auth.cleanup` (hourly: expired sessions, verifications, link codes, invitations, counters, orphan accounts; AUT-069) and `platform.keys.rewrap` (on demand).
- **Audit events** (not outbox events). An event that concerns one shop is a value of `audit_log.event`; one that concerns no shop or several goes to `platform_audit_log` ([`04-api.md`](./04-api.md) section 19.1), such as `auth.key.rotated`, `auth.operator.created` and `auth.operator.disabled` (`/operators`), the sign-ins and factors of operators, and a signature failure before the shop is known: `auth.staff.first_seen` · `auth.membership.role_changed` · `auth.membership.suspended` · `auth.membership.reactivated` · `auth.membership.removed` · `auth.invitation.created` · `auth.invitation.accepted` · `auth.invitation.revoked` · `auth.signin.succeeded` · `auth.signin.failed` · `auth.factor.added` · `auth.factor.removed` · `auth.account.reset` · `auth.account.email_changed` · `auth.session.revoked` · `auth.stepup.succeeded` · `auth.stepup.failed` · `auth.permission.denied` · `auth.impersonation.started` · `auth.impersonation.ended` · `auth.support_access.granted` · `auth.support_access.ended` · `auth.shopper.linked` · `auth.shopper.link_refused` · `auth.shopper.unlinked` · `auth.shopify_token.exchanged` · `auth.shopify_token.state_changed` · `auth.api_key.created` · `auth.api_key.revoked` · `auth.export_link.issued` · `auth.export_link.downloaded` · `auth.export_link.refused` · `auth.signature.invalid` (one row per source and minute, with a count) · `auth.key.rotated` · `data.personal.read` (every read of one person's stored data by a member, operator or signed-in shopper, at most one per actor, subject and hour; fields of [`41-privacy-security.md`](./41-privacy-security.md) section 5). HTTP access logs carry the fields of SEC-022 and are kept 90 days.
- **Access-log fields** on every request: `auth_method`, `kid`, `actor_kind`, `actor_id`, next to the fields of the foundation.
- **Settings.** `auth.staff_default_role` (`editor` or `viewer`; default `editor`); `support.access_until` (timestamp; default null).
- **Feature flags.** `auth.standalone_console` (on from Phase 2), `auth.api_keys` (on from Phase 3). Entitlement keys: none; seat limits belong to chapter 22.
- **Error codes.** `unauthenticated`, `session_token_invalid`, `token_expired`, `forbidden`, `stepup_required`, `shop_inactive`, `membership_suspended`, `last_owner`, `proof_required`, `origin_not_allowed`, `csrf_origin_mismatch`, `proxy_signature_invalid`, `proxy_timestamp_stale`, `webhook_signature_invalid`, `grant_invalid`, `grant_used`, `challenge_required`, `rate_limited`, `link_invalid`, `api_key_invalid`, `shopify_reauth_required`, `shopify_token_busy`.
- **Environment**, in addition to the foundation, section 9.5: `KEY_PROXY_GRANT_<id>`, `KEY_OPS_SESSION_<id>`, `KEY_IP_HASH_<id>`, `KEY_TOTP_<id>`, `KEY_CHALLENGE_<id>`, `KEY_DOWNLOAD_<id>`, `SHOPIFY_APP_<RECORD>_CLIENT_ID`, `SHOPIFY_APP_<RECORD>_SECRET`, `SHOPIFY_APP_<RECORD>_SECRET_PREVIOUS` (per registered app record, AUT-067).

## 7. User interface

Screens of this chapter: sign-in, link sent, link confirmation, invitation, enrolment, second step, shop choice, "no shop", "blocked", step-up dialog, export page, ops sign-in. Layout follows chapter 19. Team, "my account" (passkeys, TOTP, sessions) and the audit view are screens of chapter 19. The sign-in page and the invitation mail link the privacy policy for website and accounts (`/datenschutz`, `/en/privacy`; [`30-site.md`](./30-site.md) 4.7) with the key `signin.privacy`. Keys are `auth.<screen>.<element>`.

| Key | German | English |
| --- | --- | --- |
| `signin.title` | Anmelden | Sign in |
| `signin.passkey` | Mit Passkey anmelden | Sign in with a passkey |
| `signin.send_link` | Anmeldelink senden | Send sign-in link |
| `signin.privacy` | Datenschutz | Privacy policy |
| `signin.shopify_hint` | Sie arbeiten im Shopify-Admin? Öffnen Sie {{product_name}} dort unter „Apps“ – ganz ohne Anmeldung. | Working in the Shopify admin? Open {{product_name}} there under "Apps" – no sign-in needed. |
| `link_sent.body` | Wenn es zu dieser Adresse ein Konto gibt, ist ein Anmeldelink unterwegs. Er gilt 15 Minuten. | If an account exists for this address, a sign-in link is on its way. It is valid for 15 minutes. |
| `link.invalid` | Dieser Link ist abgelaufen oder wurde schon benutzt. | This link has expired or was already used. |
| `email_change.sent` | Wenn die Adresse frei ist, ist ein Bestätigungslink an sie unterwegs. Er gilt 24 Stunden. | If the address is free, a confirmation link is on its way to it. It is valid for 24 hours. |
| `email_change.confirm` | Neue Adresse bestätigen | Confirm the new address |
| `invite.title` | {inviter} lädt Sie zu {shop} ein | {inviter} invites you to {shop} |
| `invite.accept` | Einladung annehmen | Accept invitation |
| `enrol.passkey_title` | Passkey einrichten | Set up a passkey |
| `enrol.passkey_body` | Ein Passkey ersetzt das Passwort. Sie bestätigen mit Fingerabdruck, Gesicht oder Geräte-PIN. | A passkey replaces the password. You confirm with fingerprint, face or device PIN. |
| `verify.title` | Bestätigen Sie, dass Sie es sind | Confirm it is you |
| `verify.totp_label` | 6-stelliger Code aus Ihrer Authenticator-App | 6-digit code from your authenticator app |
| `verify.no_factor` | Kein Zugriff mehr auf Passkey und Code? Bitten Sie die Inhaberin oder den Inhaber Ihres Shops, Ihren Zugang zurückzusetzen. | Lost your passkey and code? Ask the owner of your shop to reset your access. |
| `no_shop.body` | Ihr Konto hat derzeit keinen Zugriff auf einen Shop. | Your account currently has no access to a shop. |
| `blocked.body` | Ihr Zugriff auf {shop} wurde gesperrt. Bitte wenden Sie sich an die Inhaberin oder den Inhaber. | Your access to {shop} has been suspended. Please contact the owner. |
| `rate_limited` | Zu viele Versuche. Bitte versuchen Sie es in {minutes} Minuten erneut. | Too many attempts. Please try again in {minutes} minutes. |
| `export.expired` | Dieser Link ist nicht mehr gültig. Wir senden einen neuen an die hinterlegte Adresse. | This link is no longer valid. We will send a new one to the address on file. |
| `notice.subject` (mail) | Neue Anmeldemethode in Ihrem {{product_name}}-Konto | New sign-in method on your {{product_name}} account |
| `support.banner` | Support-Zugriff aktiv bis {time} | Support access active until {time} |

## 8. Privacy, security and failure behaviour

- **Personal data.** Staff names and addresses are `pii:contact` and exist only in `auth.users`, `memberships` and `invitations`. Network addresses are stored only as `ip_hash`, user agents only as a family name. Tokens carry ids, never names or addresses.
- **Staff erasure.** On request a staff member's `display_name` (`auth.users`, `memberships`) is replaced by "Removed user", `memberships.contact_email` is set to null and their invitations are deleted by `email_hash`; the account is deleted by `platform.auth.cleanup` once it has no active membership (4.5); audit rows keep the id. Whether it reaches `attestations.attested_name` is open ([`15-trust.md`](./15-trust.md) §10).
- **No new sub-processor.** Better Auth is a library in our process; `BETTER_AUTH_TELEMETRY` stays unset.
- **Suspected credential flaw.** Runbook: emergency rotation (4.9), raise `token_epoch` for the shops concerned, run the query of AUT-064, inform the merchants per chapter 41.

| Failure | Behaviour |
| --- | --- |
| Database unreachable | Embedded and console: error page with status 503. Proxy route: `{ "enabled": false }`, the widget hides. Link hosts: static page (foundation, section 2.1) |
| Shopify rejects a token exchange | Page "please reload"; nothing is stored; alert after 3 in a row |
| Mail provider down | The sign-in link is queued; the page does not change; passkey sign-in works |
| Limiter fault | Request passes; alert (AUT-055) |
| Key missing or duplicated at start | The process exits; the deploy fails its health check; the previous version keeps serving |
| Clock skew | 30 seconds of leeway on our tokens; the proxy window is ±300 seconds |

## 9. Acceptance checks

1. The route manifest shows a mechanism for every route and a permission for every authenticated one (AUT-001, AUT-026).
2. A session token of shop A with path, query and body naming shop B reads and writes only A.
3. A tampered, expired or wrong-`aud` session token gets 401; the embedded app works in a private window without cookies.
4. An account owner stored as `viewer` acts as `owner`.
5. A `GET` on an invitation, sign-in, unsubscribe or data-request link changes nothing; the `POST` works once.
6. After enrolment, a session opened by e-mail link alone cannot load `/app`; a removed membership fails on the next request.
7. Prepared-URL attack: a foreign page sends a logged-in customer's browser to the proxy URL. The attacker's visitor stays at level 0 and cannot read the response.
8. A customer grant exchanged twice links once and then answers `409 grant_used`.
9. Handover: a visitor linked to D presents a grant for C and gets a new visitor; D's conversations stay unreadable.
10. A bootstrap token of shop A fails from an origin of shop B, and everywhere within 30 seconds of an epoch change.
11. An unsubscribe token fails at `/d/`; a token of shop A fails on the link host of shop B.
12. Start-up fails with a missing key, with two active keys of one purpose, and with the same material under two purposes.
13. On staging, `BOOTSTRAP` and a KEK are rotated without a failed request; afterwards no row names the old KEK.
14. Twenty concurrent callers at token expiry cause one refresh call at the fake Shopify; a crash after its response heals on the next call.
15. After `app/uninstalled` every row of the table in 4.5 holds, and an unsubscribe link still works.
16. The fourth link request within 15 minutes sends no mail and shows the same page; a limiter fault lets requests pass and alerts.
17. A header snapshot per surface matches 4.11; `frame-ancestors` names exactly the verified shop.
18. Every audit event of section 6 is written by its flow; `UPDATE audit_log` fails for the run-time roles; the redaction test finds no token in logs.
19. An impersonating operator cannot approve a draft; the merchant's audit view shows "Support" with the reason.

## 10. Open points

**OPEN (owner):**

1. Support access to personal data. Default: on request by an owner, 7 days. Alternative: always allowed, stated in the data-processing agreement.
2. Default role of Shopify staff. Default: `editor`. Alternative: `viewer`, with an owner raising each person.
3. Invited users. Default: Phase 2. Earlier only if a pilot's daily approver has no Shopify staff account.
4. The second operator and the keeper of the offline age key (decision O2 f). Blocks AUT-024.
5. Settled by O44 (a): a shop session (level 2) shows only the open conversation. A list of earlier conversations is not planned; it would need a new owner decision, a requirement and a route in [`04-api.md`](./04-api.md).
6. How long a disabled operator account is kept. Default: 24 months after `disabled_at`, the window of the audit rows that name it; then `platform.auth.cleanup` deletes it.

**To verify at build time:**

- Better Auth 1.7: custom table names in schema `auth`; two instances in one process; `__Host-` cookie names; the link verification behind our own `POST`; a hashed session token or a signed cookie; rotation of its secret; the content of the security release of 3 November 2026. A failed item triggers the fallback by ADR.
- Shopify session token: the claim that names the staff user; whether the first embedded load carries the token in the URL. Online token response: name, address, locale and the account-owner flag.
- The patched package versions for the ID-token fix of 11 December 2026; whether the server package verifies with two client secrets during a rotation; behaviour after a refresh token expired.
- App Proxy: which client address Shopify forwards; whether response headers pass unchanged; `logged_in_customer_id` with new customer accounts; caching.
- The exact sources App Bridge and Polaris need in the content-security policy; the storefront origins of theme previews.
- The tokens of admin blocks and the customer account extension [P3]; the mail provider's webhook signature (chapter 17).
- Better Auth's required models beyond section 5 (an `account` table; passkey fields such as `aaguid` and `deviceType`) against the renamed tables in schema `auth`.
