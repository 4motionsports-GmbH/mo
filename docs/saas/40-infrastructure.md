# 40 — Infrastructure and operations on Hetzner

> **Owner of:** where and how the system runs: servers, network, ingress, egress, certificates, deployment, infrastructure as code, PostgreSQL operations, backups, object storage, secret delivery, environments, telemetry, alerts and paging, infrastructure capacity rows, the location inventory, recovery objectives, runbooks, hardening, operator access, patching, cost.
> **Not here:** register, EU-only statement and incidents ([`41-privacy-security.md`](./41-privacy-security.md)); keys and rotation ([`21-auth.md`](./21-auth.md)); the trust journal ([`15-trust.md`](./15-trust.md)); AI routes ([`11-advisor.md`](./11-advisor.md)); mail providers and `link_hosts` ([`17-messaging.md`](./17-messaging.md)); console screens ([`19-admin-app.md`](./19-admin-app.md)); table shapes ([`03-data-model.md`](./03-data-model.md)).

## 1. Purpose and scope

In the PoC, people found the outages, not alarms, and the region was an account setting. Here the platform runs on Hetzner in the EU, declared as code, alarmed and restorable by one founder.

| Capability | Phase |
| --- | --- |
| Production and staging at size S, private network, load balancer, firewalls, protected egress IPv4 for Shopify, VPN | P0 |
| Deploy pipeline with automatic forward-only migrations and rollback | P0 |
| PostgreSQL primary and standby on encrypted disks, continuous archiving to two locations, point-in-time recovery | P0 |
| Telemetry stores, alert registry, paging, external probe and status page | P0 |
| Egress allow-lists per process role | P0 |
| Monthly restore drill with journal replay, runbooks, capacity checks, location inventory | P1 |
| Certificates on demand for merchant link hosts | P2 |
| Size M, single-shop restore | P3 |
| Size L, dedicated database for one tenant | P4 |

## 2. Concepts

- **Location A, B, C:** A = `nbg1` (compute, primary, private bucket); B = `fsn1` (standby, backup repository 1); C = `hel1` (backup repository 2, mirror, second journal copy).
- **Size:** S = two pilots, M = 50 shops, L = 500 shops.
- **Node:** a server with one purpose: `app-N`, `work-N`, `db-1`, `db-2`, `mon-1`, `ci-1`; `probe-1` runs at a second EU provider.
- **Project:** a Hetzner Cloud project, the unit of tokens, limits and private networks.
- **Private leg:** any connection between two of our machines.
- **Inventory:** observed resources with their location (`infra_inventory`), read by `platform.region.assert` ([`41`](./41-privacy-security.md)).
- **Backup horizon:** 35 days, after which no copy of deleted data exists anywhere.
- **Severity:** `critical` pages day and night; `warning` waits for the next business day; `info` shows on dashboards.
- **Stand-in:** the second person who receives unacknowledged pages and holds break-glass access (O2 f).

## 3. Requirements

### 3.1 Locations, network and egress

- **OPS-001** [P0] Every server, volume, load balancer and bucket must be declared in OpenTofu and placed in `nbg1`, `fsn1` or `hel1`.
- **OPS-002** [P0] Compute, primary and private bucket must run in location A, standby and repository 1 in B, repository 2 and mirrors in C.
- **OPS-003** [P0] No Hetzner server may accept internet connections except application nodes through the load balancer and the VPN gateway on its WireGuard port.
- **OPS-004** [P0] Every private leg must use verified TLS or SSH, the load-balancer leg, database, replication, backup and telemetry included (SEC-017).
- **OPS-005** [P0] Nodes running `admin` or `worker` must call the Shopify Admin API over IPv4 from a protected address that is allow-listed before the node takes traffic.
- **OPS-006** [P0] A process role must reach only its hosts in `infra/egress.yaml`; any other call must fail with `egress_denied` and raise `platform.egress_denied`.

### 3.2 Ingress, hostnames and certificates

- **OPS-010** [P0] One load balancer must pass TCP 80 and 443 with the PROXY protocol to the application nodes, which terminate TLS.
- **OPS-011** [P0] Wildcard certificates for `{{domain}}` and `{{link_domain}}` must renew by DNS-01 with a token limited to the zone `acme.{{domain}}`.
- **OPS-012** [P2] A merchant link host must get a certificate only when `GET /internal/tls/allow` answers 200 for it.
- **OPS-013** [P0] `ops.{{domain}}` and its sub-hosts must answer only inside the operator VPN.
- **OPS-014** [P1] Certificates must renew 30 days before expiry; `platform.tls_expiring` must fire at 14 days.
- **OPS-015** [P0] The load-balancer health check must test `/healthz`, not dependencies, so a database outage never takes link hosts offline.

### 3.3 Deployment and infrastructure as code

- **OPS-020** [P0] Every cloud resource, DNS record, host setting and container must be declared in `infra/`; the nightly plan must report drift as `platform.infra_drift`.
- **OPS-021** [P0] A deploy must apply pending migrations under the migration lock before any new role takes traffic, and stop with the old version serving if one fails.
- **OPS-022** [P0] Every migration must keep the previous release working (expand, contract one release later), enforced by a lint in CI.
- **OPS-023** [P0] A deploy must hand over each role by health check without dropping a request, one deploy per environment at a time.
- **OPS-024** [P0] `kamal rollback` must restore service within 5 minutes without touching the schema.
- **OPS-025** [P0] Production must run only images built by CI from `main`, signed and scanned (SEC-044).

### 3.4 PostgreSQL

- **OPS-030** [P0] Production must run PostgreSQL 18 with `vector`, `pg_trgm`, `unaccent` and `pg_stat_statements`: a primary and a streaming standby in another location.
- **OPS-031** [P0] Roles must connect through PgBouncer in transaction mode with the pools of 4.6; only queue listener, migrations, replication and backups connect directly.
- **OPS-032** [P0] Database files and WAL must sit on LUKS2 with the key held neither on that device nor in any bucket (SEC-018).
- **OPS-033** [P0] Statement and idle-transaction timeouts must be set per process role as in 4.6.
- **OPS-034** [P1] Failover must be one command that fences the old primary and moves the database address, rehearsed quarterly.
- **OPS-035** [P1] A major upgrade must keep the standby on the old version as fallback for 24 hours.

### 3.5 Backups, restores and drills

- **OPS-040** [P0] WAL must be archived continuously to two encrypted repositories, in B and C; an archive lag above 5 minutes must raise `platform.wal_archive_failing`.
- **OPS-041** [P0] Each repository must allow point-in-time recovery to any moment of the last 28 days.
- **OPS-042** [P0] No backup, WAL segment, object version or mirror copy may outlive the backup horizon of 35 days.
- **OPS-043** [P1] A monthly drill must restore production to a scratch server, verify it, dry-run `trust.journal.replay` and write a `platform_audit_log` row (SEC-023).
- **OPS-044** [P1] After a restore that will serve traffic, `trust.journal.replay` must finish from the restore point before the first request (TRU-057).
- **OPS-045** [P1] Drills must measure the objectives of 4.12; a miss must be recorded with a fix date.
- **OPS-046** [P3] One shop must be restorable to an earlier time without changing another shop's data.

### 3.6 Object storage

- **OPS-050** [P0] Tenant objects must sit under `shops/<shop_id>/` and be written with SSE-C (SEC-018).
- **OPS-051** [P0] Journal objects must exist under `platform/trust-journal/` in locations A and C for the backup horizon plus 30 days.
- **OPS-052** [P1] Lifecycle rules must delete noncurrent versions after 30 days and journal objects after 65 days.

### 3.7 Secrets and environments

- **OPS-060** [P0] Secrets must exist only in age-encrypted SOPS files under `infra/deploy/secrets/`; each role must receive only its own and the shared file (AUT-051).
- **OPS-061** [P0] Local development must run on Docker Compose with fakes and without production credentials.
- **OPS-062** [P0] Staging must have its own project, Shopify app, vendor keys and age identities, and never hold production data (SEC-020).
- **OPS-063** [P0] No coding agent and no CI job except deploy and infrastructure workflows may hold a production credential or VPN key.

### 3.8 Observability, alerts and on-call

- **OPS-070** [P0] Every role must send logs, metrics and traces through OpenTelemetry to `mon-1`, with the retention of 4.10 and nothing SEC-024 forbids.
- **OPS-071** [P0] Every alert must use a registered code with severity and runbook; a `critical` one must reach the on-call phone within 5 minutes.
- **OPS-072** [P0] A probe at a second EU provider must page when a public host fails or the alert path's heartbeat stops.
- **OPS-073** [P1] A `critical` alert unacknowledged after 30 minutes must page the stand-in.
- **OPS-074** [P0] `status.{{domain}}` must be served outside Hetzner.

### 3.9 Capacity, region and inventory

- **OPS-080** [P1] Every hard limit that can stop the service must be a `capacity_limits` row with owner, usage source and threshold, checked hourly.
- **OPS-081** [P1] `platform.inventory.refresh` must record every server, volume, load balancer, address and bucket with its location daily, before `platform.region.assert`.
- **OPS-082** [P0] Hosts must run in UTC; a clock skew above 1 second must raise `platform.clock_skew`.

### 3.10 Access, hardening and maintenance

- **OPS-090** [P0] No server may expose SSH publicly; people and the CI runner must use WireGuard, one key per device.
- **OPS-091** [P0] Every host must carry the Ansible baseline of 4.15; the nightly check must report drift.
- **OPS-092** [P0] Security patches must meet SEC-045 and other updates must ship within 30 days, outside November, which ships fixes only (O19).
- **OPS-093** [P1] Every runbook of 4.14 must exist under `docs/runbooks/`, and every alert code must link one.
- **OPS-094** [P1] Interactive access must go only through `pnpm ops:shell <host> --reason` and `pnpm ops:db-shell --role <role> --reason`, which write `platform.shell_session` and `platform.db_session` (operator, host or role, reason, start, end) to `platform_audit_log`; a SOPS file must be decrypted outside a deploy only by `pnpm ops:secrets-view --reason` (`platform.secrets_viewed`). PostgreSQL must log every connection and, with pgAudit, every statement of roles other than the run-time roles; sshd, sudo and `docker exec` must log to journald; these logs must reach VictoriaLogs and be kept 12 months. No operator may connect as `app_migrator` or a superuser outside a migration or a runbook step that names it.
- **OPS-095** [P1] The abuse and notice addresses of the Hetzner, mail-provider and AI-provider accounts must deliver to a monitored mailbox; each message must page as `platform.abuse_notice` and open a `security_incidents` row with source `provider_notice` (SEC-032).

## 4. Behaviour in detail

### 4.1 Topology and sizes

Types and prices are from the research brief of 15 December 2026, to verify with `hcloud`; CX and CAX cannot be ordered.

| Node | S (two pilots) | M (50 shops) | L (500 shops) | Runs |
| --- | --- | --- | --- | --- |
| `app-N` | 1 × CPX32 (4 vCPU, 8 GB) | 2 × CPX32 | 3 × CPX42 (8 vCPU, 16 GB) | Caddy ingress, kamal-proxy, `admin`, `edge`, `site`, `embed-local` for query embeddings ([`11`](./11-advisor.md) 4.2), OTel Collector; at S also `worker` and Gotenberg |
| `work-N` | — | 1 × CPX32 | 2 × CPX42 | `worker`, Gotenberg, `embed-local` for document batches, OTel Collector |
| `db-1` (A), `db-2` (B) | CCX13 (2 dedicated vCPU, 8 GB) | CCX23 (4, 16 GB) | CCX33 (8, 32 GB) | PostgreSQL, PgBouncer, pgBackRest, exporters, Tang |
| `mon-1` (A) | CPX22 (2 vCPU, 4 GB) | CPX22 | CPX32 | Telemetry stores, vmalert, Alertmanager, Grafana, GlitchTip, Umami, WireGuard gateway, ops reverse proxy, Tang |
| Load balancer | LB11 | LB11 | LB21 | TCP 80 and 443 to `app-N` |
| `probe-1` | Small instance at a second EU provider (open point 4) | same | same | Gatus, status page, ntfy |
| `ci-1` (project `ops`, location C) | CPX32 | CPX32 | CPX42 | GitHub runner, container registry, second WireGuard endpoint with the same peers |

`embed-local`, the primary embedding route, runs only while `ai.embed_local` is on ([`11`](./11-advisor.md)). With it on, `app-1` at S carries `admin`, `edge`, `site`, `worker`, Gotenberg and BGE-M3 on CPU, so the load test of profile S ([`42-quality.md`](./42-quality.md) 4.9) re-checks its memory against the trigger of 4.13 (p95 75 %) before the first pilot (open point 7). Default: `mon-1` exists from P0, unlike the research topology, so alarms never share the fate of what they watch.

**Gotenberg** runs with JavaScript disabled and every URL denied except the request's own files (Chromium allow and deny lists), on a Docker network without a route to the internet or the private network, reachable only from `admin` and `worker`. Templates escape every value; the caller embeds images as `data:` URIs.

Database files sit on a Hetzner Volume of 60, 150 or 500 GB. Default: a volume, because it re-attaches to a replacement server and grows online. Measure with `pgbench` on `db-2` (or `drill-1`) of the production size with its volume before the first shop. If p99 exceeds 20 ms, `pg_wal` moves to a local-disk partition and the data stays on the volume. Application nodes keep no tenant data on disk; temporary files use `tmpfs`.

### 4.2 Projects, network and firewalls

| Project | Holds | Tokens held by |
| --- | --- | --- |
| `prod` | Servers, volumes, `prod-net`, load balancer, firewalls, addresses, zones `{{domain}}` and `{{link_domain}}`, buckets `prod-private`, `prod-private-c`, `prod-public`, `prod-public-c` | CI; worker (read-only) |
| `prod-dns` | Zone `dns.{{link_domain}}` and merchant zones `post.<merchant domain>` ([`17`](./17-messaging.md)) | Worker |
| `prod-acme` | Zone `acme.{{domain}}`; bucket `prod-tls` from M | Caddy |
| `prod-backup` | `prod-pgbackrest-b` (B), `prod-pgbackrest-c` (C) | Database nodes |
| `staging` | All of staging, zone `staging.{{domain}}`, bucket `staging-pgbackrest` (B) | CI, staging |
| `ops` | `ci-1`, `ops-registry`, `ops-tofu-state` | CI |

Separate projects keep tokens narrow: an application node can neither delete a backup nor change a production DNS record.

`prod-net` is `10.10.0.0/16` in `eu-central`, staging `10.20.0.0/16`, the VPN pool `10.99.0.0/24` behind `mon-1`. `ci-1` has a fixed WireGuard address in `10.99.0.0/24`; `prod-net` routes that pool through `mon-1`; staging nodes are WireGuard peers. The staging node has its own peer of `mon-1` with a fixed address in `10.99.0.0/24`: operators reach staging's private network only through it, staging sends its telemetry and errors to `mon-1` through it over TLS verified against the internal CA, and `mon-1` forwards nothing from that peer into `prod-net`. Every server keeps a public IPv4 for egress, as Hetzner has no NAT gateway. Hetzner Firewalls filter public interfaces, Ansible-managed `nftables` the private one; everything unlisted is dropped.

| Direction · target | From | Port | Purpose |
| --- | --- | --- | --- |
| In · `app-N` | Load balancer (private IP) | TCP 80, 443 (PROXY protocol), 8081 | Ingress, health check |
| In · `db-N` | `app-N`, `work-N` | TCP 6432 | PgBouncer, TLS |
| In · `db-N` | `app-N`, `work-N`, other `db-N` | TCP 5432 | Queue listener, migrations, replication, TLS |
| In · `db-N`, `mon-1` | `db-N`, `mon-1` | TCP 7500 | Tang (disk unlock) |
| In · `mon-1` | All nodes | TCP 4317, 8443 | Telemetry, errors, alerts, Umami, TLS |
| In · `mon-1` | The staging node's WireGuard peer | TCP 4317, 8443 | Staging telemetry and errors, TLS verified against the internal CA |
| In · `app-N` | `mon-1` | TCP 8443 | Ops surface of `admin`, TLS |
| In · `work-N` | `app-N` | TCP 9443, 9444 | `embed-local`, Gotenberg, TLS with the internal CA |
| In · `ci-1` | Production nodes through `mon-1`, staging peers | TCP 5000 | Image pulls, TLS with the internal CA, pull-only credentials per environment |
| In · `mon-1`, `ci-1` | Internet | UDP 51820 | WireGuard; `ci-1` is the second endpoint (4.15) |
| In · all | `mon-1`; `ci-1` while location A is down | TCP 22 | SSH from the VPN |
| Out · all | — | TCP 443 to all; UDP and TCP 53 to all from nodes running `worker` (`mail.domain.verify`, link-host checks); 53 and 123 to Hetzner resolvers and time servers from all; from `mon-1` also 587 | Vendor APIs, updates, authoritative DNS checks, DNS, time, alert mail |

Each node running `admin` or `worker` gets an `hcloud_primary_ip` with `auto_delete = false` and delete protection; Admin API calls pin `family: 4` (SHP-005). Spare addresses in B, one per such node and at least two, are allow-listed from P1 for a move. `infra/shopify-allowlist.txt` is generated from OpenTofu; `pnpm ops:allowlist-check` fails CI when a node address is missing. The operator enters new addresses in the Shopify Dev Dashboard before Kamal adds the node.

### 4.3 Ingress, hostnames and certificates

Path: client → load balancer (TCP, PROXY protocol v2) → Caddy on `app-N` (TLS, HSTS) → kamal-proxy on `127.0.0.1:8080` → container. TLS ends on our node because the load balancer speaks plain HTTP to targets (SEC-017).

| Host | DNS | Certificate | Served by |
| --- | --- | --- | --- |
| `{{domain}}`, `www.`, `app.`, `api.{{domain}}` | To the load balancer | Wildcard, DNS-01 | `site`, `admin`, `edge` |
| `<shop-slug>.{{link_domain}}`, `ingress.{{link_domain}}` | To the load balancer | Wildcard, DNS-01 | `edge`; `ingress` is the target for merchant hosts |
| `link.post.<merchant domain>`, `<label>.<merchant domain>` | CNAME to `<dk>.link.dns.{{link_domain}}`, pointing at `ingress` ([`17`](./17-messaging.md)) | On demand, HTTP-01 or TLS-ALPN-01 | `edge` |
| `ops.{{domain}}`, `*.ops.{{domain}}` (`grafana`, `errors`, `stats`) | To `mon-1`'s private address | Wildcard, DNS-01 | Caddy on `mon-1` |
| `status.{{domain}}` | To `probe-1` | HTTP-01 | Gatus |
| `acme.{{domain}}`, `staging.{{domain}}` | NS to `prod-acme`, `staging` | — | Challenges; staging with link domain `links.staging.{{domain}}` |

The `_acme-challenge` record of every wildcard is a CNAME into `acme.{{domain}}`, the only zone Caddy can write. Load-balancer records have a TTL of 300 seconds, others 3,600. `{{domain}}` and `{{link_domain}}` have a secondary DNS outside Hetzner (default: the provider of `probe-1`), fed by zone transfer with the zone's TSIG key (to verify); the registrar lists both name-server sets.

1. Caddy answers `/internal/*` with 404 on public sites.
2. Before an on-demand issue, Caddy asks `http://edge.internal:8080/internal/tls/allow?domain=<host>` over loopback; `edge` answers 200 for a `link_hosts` row, else 404, and accepts `host` as an alias.
3. From M on, Caddy shares certificates and ACME state through storage, so a challenge reaching another node succeeds. Default: bucket `prod-tls` in `prod-acme`; fallback: a PostgreSQL storage module.
4. On `api.{{domain}}` Caddy flushes at once, without write timeout; the load balancer's idle timeout must exceed the 30-second keep-alive of [`12`](./12-widget.md).
5. The health check is `GET /healthz` on port 8081, forwarded to `edge`, never `/readyz`; `/readyz` is answered only on the private interface, and Caddy answers it on every public host with 404.
6. Caddy on `www` forwards only `POST /a/` (body at most 2 KB) to Umami's collection endpoint, rewritten to its fixed path, the only public path to `mon-1`; any other method or path under `/a/` answers 404 without forwarding; a per-address limit of 60 requests per minute applies (Caddy rate-limit module to verify). Caddy answers a request with `Sec-GPC: 1` or `DNT: 1` there with 204 and forwards nothing ([`30`](./30-site.md)). Umami's interface is reachable only through the ops reverse proxy inside the VPN.
7. Reserved shop slugs for the generator of [`10`](./10-shopify-app.md): `acme`, `api`, `app`, `dns`, `ingress`, `mail`, `mx`, `ops`, `staging`, `status`, `www`.
8. `{{domain}}` answers 301 to `https://www.{{domain}}` with path and query; every staging host sends `X-Robots-Tag: noindex, nofollow`.
9. Request bodies: at most 1 MB, except 25 MB on the upload route `POST app.{{domain}}/app/api/brain/sources` ([`13-brain.md`](./13-brain.md) BRN-030) and 5 MB on `api.{{domain}}/webhooks/*`; a larger body gets 413 before it reaches a process.

The ops console is a second service of the same image, `admin-ops` (`ADMIN_SURFACE=ops`), outside kamal-proxy. Caddy publishes it only on the private address, port 8443, with an internal-CA certificate; `mon-1` forwards `ops.{{domain}}` there. The public `admin` (`ADMIN_SURFACE=app`) never mounts ops routes.

### 4.4 Egress allow-lists

`infra/egress.yaml` lists per entry `host` (exact, or a leading `*.` pattern), `port`, `roles`, `register` (the key of [`41`](./41-privacy-security.md)) and `purpose`. CI fails when a host has no `active` register entry (SEC-010, `pnpm compliance:check`).

| Host | Roles | Register |
| --- | --- | --- |
| `*.myshopify.com` | `admin`, `worker` | Shopify (merchant's processor) |
| The host of Shopify's bulk-operation result URL (`BulkOperation.url`; exact host to verify at build time) | `worker` | Shopify (merchant's processor) |
| `cdn.shopify.com` | `worker` (`brand.logo.fetch`) | Shopify (merchant's processor) |
| The shop's own storefront hosts: a dynamic entry that admits only its `primary_domain` and the hosts of `shops.storefront_origins`, resolved to public addresses, port 443, for `onboarding.storefront.scan`, the proxy ping of `onboarding.checks.run` and `brand.logo.fetch` only (the mechanism of open point 6) | `worker` | Shopify (merchant's processor) |
| `api.eu.mistral.ai` | `edge`, `admin`, `worker` | `mistral` |
| `inference.hetzner.com` | `edge`, `admin`, `worker` | `hetzner-inference` |
| Scaleway Transactional Email API (host to verify) | `worker` | `scaleway-tem` |
| Lettermint API (host to verify) | `worker` | `lettermint` |
| `api.hetzner.cloud` | `worker` | `hetzner-cloud` |
| `nbg1.your-objectstorage.com`, `hel1.your-objectstorage.com` | `edge`, `admin`, `worker` | `hetzner-cloud` |
| The IMAP host of the notice mailbox `notices@{{domain}}`, port 993 (host to verify) | `worker` (`platform.notices.check`) | The support-mailbox provider (O36 b) |

At start, `packages/platform/http` installs a global undici dispatcher that checks every connection against the role's entries; a miss throws `egress_denied` before connecting. Private addresses are allowed only for the configured database, telemetry, error, `AI_EMBED_LOCAL_URL` and `PDF_RENDER_URL` endpoints. Host services (Caddy to Let's Encrypt, apt, pgBackRest, Docker pulling from the registry on `ci-1`) are listed under `hosts:` with their register key. The outbound firewall passes what 4.2 lists.

### 4.5 Deployment and infrastructure as code

```
infra/
  tofu/modules/        network, node, db-node, volume, load-balancer, zone, bucket, firewall
  tofu/{prod,staging,ops}/   one state each, encrypted, in ops-tofu-state
  ansible/roles/       baseline, wireguard, docker, postgres, pgbouncer, pgbackrest, tang,
                       luks, monitoring, internal-ca
  ansible/playbooks/   site, db, mon, patch, failover, restore-drill, unlock
  deploy/              admin.yml, admin-ops.yml, edge.yml, worker.yml, site.yml, node.yml
  deploy/secrets/<env>/  shared, edge, admin, worker, db, mon (.sops.env)
  monitoring/          vmalert rules, Alertmanager routes, Grafana dashboards, Gatus config
  egress.yaml  oncall.yaml  shopify-allowlist.txt (generated)
```

OpenTofu (hcloud provider ≥ 1.70.2) declares resources and DNS; Ansible, with inventories generated from it, sets up hosts and PostgreSQL; Kamal 2 runs containers, accessories in `node.yml`. `admin`, `edge` and `worker` share one image; `site` has a static image. Nightly, CI runs `tofu plan` and Ansible check mode. Each state uses the S3 backend's lock file; if Hetzner Object Storage refuses conditional writes (checked in P0), every `tofu apply` (CI, drill, runbooks, break-glass) first takes the environment's deploy lock.

Pipeline on `ci-1`, actions pinned by hash: `pnpm check`; image and SBOM; OSV-Scanner and Grype (SEC-044); cosign signature; push to `distribution` on `ops-registry`. Every merge deploys to staging; production deploys the same digest after manual approval.

**Pull requests and releases.** Pull-request jobs run in throw-away, unprivileged containers (runner group `pr`) without an age identity, the registry push credential, the signing key or a route to the WireGuard interface; their images are neither signed nor pushed. Only the workflow on `main` after the merge (runner group `release`, isolated from `pr` jobs; a separate VM if the runner cannot isolate them) signs with the cosign key of SOPS group `ci-sign` and pushes. `pnpm install` runs with dependency lifecycle scripts disabled except for the packages in `pnpm.onlyBuiltDependencies`, each reviewed like a new library (SEC-043).

Deploy (`pnpm deploy:<env> <sha>`, one lock per environment):
1. Verify the signature against the `ci-sign` public key, with the signed annotations `git.ref=refs/heads/main` and the commit sha being deployed; any mismatch stops the deploy.
2. `pnpm db:migrate` in a one-off container of the new image: dbmate `--strict --migration-lock`, directly as `app_migrator`, `lock_timeout = 5s`. A failure stops the deploy.
3. `worker`: the old one stops gracefully within 60 seconds; jobs are idempotent.
4. `edge`, `admin`, `admin-ops`, `site`: kamal-proxy starts the new container, waits for `/readyz`, switches and drains the old for 30 seconds (`edge` 120).
5. Smoke checks; `platform.deploy` in `platform_audit_log` with version and image digest; on failure `platform.deploy_failed`.

A production deploy also obeys the windows of `infra/deploy/release-calendar.json` and the watch of [`42-quality.md`](./42-quality.md) 4.12, for which the deploy job has read-only access to VictoriaMetrics. `pnpm load:env up|down` creates and destroys an ephemeral `load` environment in the staging project (`fakes-1`, `load-1`), because staging's one server cannot carry load profile M; `infra/plaintext-allowlist.yaml` lists the private endpoints that may skip TLS, each with a reason (QA-028).

The lint in `packages/db` refuses `DROP`, `RENAME`, type narrowing, `NOT NULL` without default and non-concurrent indexes on large tables, unless a header `-- contract-after: <release>` names the release that stopped using the object. Concurrent indexes run with `transaction:false`. Rollback is `kamal rollback <version>` per role (`admin`, `edge`, `worker`); the schema stays.

### 4.6 PostgreSQL

**Version.** PostgreSQL 18 from PGDG packages, pgvector 1.0, data checksums on; move to 19 after 19.2.

**Roles.** The foundation's four with their grants (01 section 6), `app_migrator` owning every schema including pg-boss's; plus `replicator`, `monitor` and `pgbouncer_auth`. Backstops for the application roles: `statement_timeout = 120s`, `idle_in_transaction_session_timeout = 30s`. `db.withShop` and `db.asPlatform` set `SET LOCAL statement_timeout`: `edge` 5 s, `admin` 15 s, `worker` 60 s.

**Pools.** PgBouncer ≥ 1.26.1 on each database node, `pool_mode = transaction`, client TLS required, `max_prepared_statements = 200`, `ignore_startup_parameters = extra_float_digits,search_path`, `query_wait_timeout = 10`. Each pool forces its database role.

| PgBouncer database | Role | S | M | L |
| --- | --- | --- | --- | --- |
| `edge_tenant` · `edge_platform` | `app_tenant` · `app_platform` | 10 · 3 | 20 · 5 | 40 · 10 |
| `admin_tenant` · `admin_platform` | same | 8 · 3 | 15 · 5 | 25 · 10 |
| `admin_auth` | `app_auth` | 3 | 5 | 10 |
| `worker_tenant` · `worker_platform` | same | 10 · 5 | 25 · 10 | 50 · 15 |
| Direct on 5432: one queue listener per worker, migration, replication, pgBackRest, exporters | — | ≈ 15 | ≈ 20 | ≈ 25 |
| `max_connections` | — | 100 | 150 | 250 |

The worker's pg-boss listener uses the new variable `DATABASE_URL_QUEUE` (direct, `app_platform`), because LISTEN does not survive transaction pooling.

**Configuration.** `shared_buffers` 25 % of memory; `effective_cache_size` 75 %; `work_mem` 16 MB, 32 MB from M; `maintenance_work_mem` 512 MB, 1 GB, 2 GB; `max_wal_size = 8GB`; `archive_timeout = 60s`; `log_min_duration_statement = 500ms`; `log_parameter_max_length = 0` and `log_parameter_max_length_on_error = 0`, so no value reaches a log; `ssl_min_protocol_version = TLSv1.3`; `timezone = UTC`.

**Encryption at rest.** The database volume is LUKS2. Clevis binds its key to two Tang servers (`mon-1` and the other database node, threshold 1), so it unlocks unattended while either answers. A recovery passphrase per node lives only in SOPS (`LUKS_RECOVERY_<node>`). `mon-1` encrypts its volume the same way.

**Standby and failover.** Asynchronous streaming replication with `sslmode=verify-full`, slot `standby_b`, `max_slot_wal_keep_size = 20GB`. Clients reach the primary at `pg-rw.prod.internal`, an alias IP (fallback: hosts file and `kamal app boot`). `pnpm ops:db-failover` powers the old primary off through the Hetzner API, promotes `db-2`, moves the alias and writes `platform.failover`; above 60 seconds of replay lag it shows the lag and asks for confirmation. The old primary never returns as primary; a new standby is built from backup.

**Major upgrade.** Rehearse on staging; announce on the status page 7 days ahead; window Sunday 05:00–06:00 Europe/Berlin; maintenance on; `pg_upgrade --link` on the primary; `pgbackrest stanza-upgrade` and a full backup. The standby stays on the old version for 24 hours as fallback, then is rebuilt. Target downtime: 30 minutes.

**Moving to managed PostgreSQL.** Re-examine when O10 is answered against self-running, after two incidents in 12 months that missed 4.12, above 500 GB, or without a stand-in at P3. Candidates need EU-only operation and a register entry.

### 4.7 Backups and restores

pgBackRest ≥ 2.59.3, stanza `main`, repositories `prod-pgbackrest-b` and `prod-pgbackrest-c`, each `aes-256-cbc` with its own passphrase from SOPS, kept on the node's system disk and in no bucket. Settings: `archive-async`, `archive-push-queue-max = 10GiB`, `compress-type = zst`, `repo-retention-full-type = time`, `repo-retention-full = 28`.

| Task | When (UTC) |
| --- | --- |
| Full backup, repo 1 then repo 2 | Sunday 01:00 and 02:30 |
| Differential backup, both repositories | Daily 01:00 and 02:30 |
| `pgbackrest check` | Daily 06:00 |
| `pgbackrest verify` | Wednesday 03:00 |
| Restore drill | First Monday of the month, 09:00 Europe/Berlin |

Time retention keeps what 28 days of recovery need, so the oldest copy is at most 35 days old: the backup horizon. If the archive queue overflows, WAL is dropped to protect the primary's disk, the alert fires, and a new full backup closes the gap.

**Restore drill** (`pnpm ops:restore-drill`, alternating repositories; also runnable on staging with a candidate image, which a production deploy with a migration requires, [`42-quality.md`](./42-quality.md)):
1. OpenTofu creates `drill-1` in B with an encrypted volume, outside every pool and allow-list.
2. `pgbackrest restore --type=time` to one hour ago. If the restore stops on an invalid page checksum, record the file, rerun with pgBackRest's `checksum-page-error` option set to report instead of stop (value per the pinned release), run `pg_amcheck` on the affected relation and record the result; `db-restore` does the same.
3. Checks: `pg_amcheck` on the ten largest tables; row counts against production; newest `outbox_events` row within 65 minutes of the target; `trust.journal.replay --dry-run` from the target.
4. `platform.restore_drill` in `platform_audit_log` with outcome, repository, target, duration, recovery point reached and check results (SEC-023).
5. `drill-1` and its volume are destroyed.

Staging runs its own stanza with one repository, `staging-pgbackrest` (project `staging`, location B; daily differential, weekly full, 14 days); the staging drill restores from it into a `drill-1` in project `staging`.

**Restore that serves traffic** (runbook `db-restore`): maintenance on, worker stopped; restore to a new node; `trust.journal.replay` from the restore point to the end (TRU-057); only then move `pg-rw`, start the worker and end maintenance.

**Single-shop restore** [P3]: restore to a drill node at the chosen time. `pnpm ops:shop-restore --shop <id> --at <time>` then copies that shop's rows into production under `db.asPlatform('ops.shop_restore')` and replays its journal. Conflict rules per table group are owned by [`03-data-model.md`](./03-data-model.md).

### 4.8 Object storage

| Bucket | Location | Content | Versioning · lifecycle |
| --- | --- | --- | --- |
| `prod-private` | A | `shops/<shop_id>/<module>/<id>`; `platform/trust-journal/<date>/`; `platform/mon/`; `platform/mail-forget/` (provider message ids awaiting deletion at a mail provider, [`15`](./15-trust.md) 4.12, 4.14) | On · noncurrent 30 days; journal 65 days; `platform/mon/` 14 days; `platform/mail-forget/` until the provider's deletion is done or confirmed |
| `prod-private-c` | C | Mirror of `prod-private`; second journal copy | Same |
| `prod-public` | A | Content without personal data that `edge` serves, such as `widget/<version>/` ([`12`](./12-widget.md)) | On · noncurrent 30 days |
| `prod-public-c` | C | Mirror of `prod-public`, copied by `platform.storage.mirror` | Same |
| `prod-pgbackrest-b`, `-c` | B, C | Backup repositories | Off · pgBackRest expiry |
| `ops-registry`, `ops-tofu-state` | C | Images; encrypted state | Off; on |
| `prod-tls` | A | Certificates (from M) | Off |
| `staging-pgbackrest` | B | Staging's backup repository (project `staging`, 4.7) | Off · pgBackRest expiry, 14 days |

Endpoints are `https://<location>.your-objectstorage.com`, path style. Requests to tenant-data buckets carry SSE-C with the active key `S3_SSE_C_KEY_<id>`; the object's metadata names the key id, and `pnpm ops:sse-rotate` rewrites objects to a new key. Repositories and state are encrypted by their client before upload. Because SSE-C needs the key on every read, no browser receives a bucket address: downloads stream through `edge` or `admin` behind our own signed link of at most 15 minutes ([`41`](./41-privacy-security.md) 4.8).

**Platform prefixes.** The only permitted prefixes outside `shops/<shop_id>/` and their only writers: `platform/trust-journal/<date>/` (`trust.journal.export`; `trust.purgeShop` for its own entry), `platform/trust-journal/inbound/` (`edge`'s unsubscribe fallback), `platform/mail-forget/` (the monthly retention run and `trust.purgeShop`), `platform/mon/` (the nightly dump of `mon-1`, 4.10). The storage port takes the writer's id and throws for any other prefix or writer; objects under `platform/` hold ids, hashes and states only ([`15`](./15-trust.md) 4.13 item 4).

`trust.journal.export` writes to both buckets itself ([`15`](./15-trust.md)). `platform.storage.mirror` (daily 03:00 UTC, worker) runs `rclone sync` from A to C for `prod-private` and `prod-public`, skipping `platform/trust-journal/`; deletions propagate, so a purged shop leaves C within 31 days.

### 4.9 Secrets and environments

One age-encrypted SOPS file per environment and group: `shared`, `edge`, `admin`, `worker` for containers (AUT-051), `db` and `mon` for hosts, `ci-sign` for the cosign key of the `release` runner group (4.5). Recipients: one age identity per operator, one per CI deploy job, one offline identity sealed in two places (O2 f). Kamal decrypts on `ci-1` at deploy and injects environment variables; no secret enters an image. The key set of [`21`](./21-auth.md) includes `KEY_SEARCH_TOKEN_<id>` ([`14`](./14-customers.md)) for `edge` (captures), `admin` and `worker`.

| | Local and CI | Staging | Production |
| --- | --- | --- | --- |
| Runs on | Docker Compose; throw-away containers on `ci-1` | Project `staging`: one CPX32 with database, LB11; its own WireGuard peer of `mon-1`, telemetry to `mon-1` (4.2) | Project `prod` |
| Database | PostgreSQL 18 image with pgvector, PgBouncer in transaction mode | Native, PgBouncer, pgBackRest | 4.6 |
| Shopify · AI · mail | Fakes; Mailpit | Staging app (`shopify.app.staging.toml`), development stores, own low-limit vendor keys | Production |
| Storage | S3-compatible container (to verify which) | `stg-private` | 4.8 |
| Data · secrets | Synthetic · dummies | Synthetic · own age identities | Real · production files |

Staging also hosts the quarterly failover drill with a temporary standby, upgrade rehearsals and the journal restore check of [`15`](./15-trust.md).

### 4.10 Observability

| Signal | Path | Store · retention |
| --- | --- | --- |
| Logs, access logs included | `pino` JSON → Docker log (3 × 20 MB) → Collector | VictoriaLogs · 90 days (SEC-022) |
| Host and database access logs (sshd, sudo, `docker exec`, PostgreSQL connections, pgAudit) | journald and the PostgreSQL log → Collector | VictoriaLogs · 12 months (OPS-094) |
| Metrics | OTel SDK and the node, PostgreSQL, PgBouncer and Caddy exporters → Collector | VictoriaMetrics · 400 days |
| Traces | OTel SDK → Collector; all errors, 10 % of the rest | VictoriaTraces · 7 days |
| Errors | Sentry SDK → `ERROR_REPORTING_DSN` on `mon-1` | GlitchTip · 30 days |

The Collector deletes `url.full`, `url.query`, `client.address`, `user_agent.original` and all headers; spans name `http.route`. Caddy and kamal-proxy log no requests; `edge` and `admin` write the access line of SEC-022. Application metric labels follow SEC-026; exporters add only `instance` and `location`. `mon-1` holds nothing the business needs; its own database is dumped nightly, encrypted, to `platform/mon/`.

### 4.11 Alerts, paging and on-call

1. Rules run in vmalert; code calls `platform.alert(code, { shopId, subjectType, subjectId, details })`, upserting an `alerts` row by `dedupe_key`.
2. `platform.alerts.evaluate` (every minute) pushes firing rows to Alertmanager, `endsAt` five minutes ahead.
3. Alertmanager routes by `infra/oncall.yaml`: `critical` to ntfy at top priority and mail; `warning` to mail and the console. An alert of audience `shop` becomes a notification of [`19`](./19-admin-app.md) 4.7 and reaches operators in the console only, without mail or page. Alertmanager templates send to ntfy and mail only the code, the severity and a console link; `shop_id`, `subject_id` and `details` stay in the database. The relay delivers to the on-call app over its own connection, with no third-party push service.
4. A heartbeat goes every minute to Gatus on `probe-1`; five missing minutes page through ntfy there.
5. Acknowledging silences for 2 hours; a `critical` alert unacknowledged after 30 minutes pages the stand-in.

Codes read `<module>.<condition>`. The registry `packages/platform/alerts/registry.ts` holds severity, audience (`operator`, or `shop` for notifications of [`19`](./19-admin-app.md)) and runbook. Owner chapters set their codes' severity; paged by default: `ai.provider_refused`, `shopify.admin_api_forbidden`, `shopify.webhooks_platform_silent`, `platform.region_violation`.

| Code | Condition → severity |
| --- | --- |
| `platform.site_down`, `platform.link_host_down` | Public host or the sample link host fails 3 probes → critical |
| `platform.db_primary_down` | Primary unreachable for 1 minute → critical |
| `platform.db_replication_lag` | Above 60 s for 5 minutes → warning; above 15 minutes → critical |
| `platform.wal_archive_failing` | Oldest unarchived WAL above 5 minutes, or `check` failed → critical |
| `platform.backup_missing`, `platform.restore_drill_missing` | No full in 8 days or differential in 26 hours; no drill in 35 days → warning |
| `platform.disk_high` | Above 70 % → warning; above 85 % or full within 24 hours → critical |
| `platform.node_down` | Node silent 3 minutes → critical at S, otherwise warning |
| `platform.memory_high`, `platform.db_connections_high` | Below 10 % free for 10 minutes or an OOM kill; above 80 % of `max_connections` or waits above 5 s → warning |
| `platform.http_5xx_rate` | Above 2 % of at least 50 requests in 5 minutes, per role → critical |
| `platform.latency_high` | `edge` p95 outside streams above 1 s for 10 minutes → warning |
| `platform.queue_backlog`, `platform.job_dead` | Oldest ready job above 10 minutes → warning, above 30 → critical; a dead letter → warning |
| `platform.tls_expiring`, `platform.tls_issuance_failing` | Below 14 days → warning, below 3 → critical; 5 failed issuances for one host in an hour → warning |
| `platform.clock_skew`, `platform.probe_down`, `platform.infra_drift`, `platform.egress_denied`, `platform.deploy_failed` | As named → warning |
| `platform.capacity_high`, `platform.capacity_unchecked` | Usage at threshold → warning, at 90 % → critical; manual row past `review_before` → warning |
| `platform.error_spike` | New error group above 50 events in 10 minutes → warning |
| `platform.release_rolled_back`, `platform.release_watch_failed` | An automatic rollback → critical; metrics unreadable during the watch → critical ([`42`](./42-quality.md) 4.12) |
| `platform.perf_budget_breach`, `platform.error_budget_spent` | A budget of 42 section 4.15 breached; an SLO's error budget spent → warning |
| `site.state_mismatch` | `/site-state.json` has differed from the database for 24 hours (checked hourly, WEB-009) → warning |
| `platform.monitoring_heartbeat_missing` | Heartbeat missing 5 minutes → critical |
| `platform.abuse_notice` | A new message at the notice mailbox (OPS-095) → critical; ends only when an operator resolves it |

**On-call reality.** One founder carries every page. Targets: acknowledge within 15 minutes between 07:00 and 23:00 Europe/Berlin, within 60 minutes at night; recovery times count from acknowledgement. Away periods in `infra/oncall.yaml` send pages to the stand-in. Without a named stand-in (open point 1) holidays and illness have no cover.

### 4.12 Recovery objectives and disaster recovery

| Event | Recovery point | Recovery time | Path |
| --- | --- | --- | --- |
| Application node lost | 0 | S 30 minutes; M and L none | Load balancer drops it; `node-lost` |
| Primary lost | ≤ 1 minute | 30 minutes | `db-failover` |
| Data destroyed by an error | Chosen point | 2 hours; one shop 4 hours [P3] | `db-restore`, `shop-restore` |
| Location A lost | ≤ 1 minute | 4 hours | `location-lost`, with the reserved addresses |
| Locations A and B lost | ≤ 5 minutes | 8 hours | Restore from repository 2 into `hel1`, then the steps of `location-lost` in the same order |
| Account locked by Hetzner | No copy outside Hetzner (open point 3) | Until lifted | `account-locked` |
| `mon-1` lost | Telemetry gap | 4 hours | Rebuild from code |

### 4.13 Capacity register and inventory

Rows owned here: `hetzner.<project>.servers`, `hetzner.<project>.primary_ips`, `hetzner.lb.connections`, `hetzner.lb.targets`, `hetzner.dns.zones`, `hetzner.object_storage.bytes`, `shopify.ip_allowlist.entries` (250), `db.connections`, `db.volume_bytes`, `node.<name>.disk`. AI rows belong to [`11`](./11-advisor.md), mail rows to [`17`](./17-messaging.md). `platform.capacity.check` (hourly) reads usage from `metric:` (a VictoriaMetrics query), `query:` (a named SQL query) or `manual`.

Move to the next size 4 weeks ahead, never in November. Triggers over 7 days: node CPU p95 above 60 %, memory p95 75 %, database CPU p95 50 %, PgBouncer wait p95 100 ms, database volume 60 %, load-balancer connections 60 %.

`platform.inventory.refresh` (daily 02:00 UTC, worker) reads servers, volumes, load balancers, addresses and zones through the Hetzner API with read-only tokens `HCLOUD_READ_TOKEN_<PROJECT>`. Buckets come from configured endpoints (location from the host name, existence by `HeadBucket`); `probe-1` is a manual row; vanished resources get `missing_since`. `packages/platform/locations.ts` maps locations to countries (`nbg1`, `fsn1` DE; `hel1` FI; `fr-par` FR). `platform.region.assert` ([`41`](./41-privacy-security.md)) reads the table at 03:00 UTC.

### 4.14 Runbooks

Each `docs/runbooks/<name>.md` follows the template of [`31-docs.md`](./31-docs.md) 4.10 and starts with trigger and first five steps; every incident ends with a note of the cause. Status posts go out with `pnpm ops:status-post` through Gatus on `probe-1` (31 4.15).

| Runbook | Trigger | First five steps |
| --- | --- | --- |
| `db-failover` | `platform.db_primary_down` for 5 minutes | Confirm primary down, check standby lag: promote only when the standby's replay lag is under 60 seconds or the primary cannot return within 30 minutes, otherwise `db-restore` with `--type=time`; status page; `pnpm ops:db-failover` (the incident records the lost window); check `/readyz` and queue; rebuild standby |
| `db-restore` | Data destroyed | Maintenance on, worker off; fix the restore point; restore to a new node (a checksum stop as in 4.7 drill step 2); `trust.journal.replay` from that point; move `pg-rw`, worker on, maintenance off |
| `wal-archive-failing` | `platform.wal_archive_failing` | Read the pgBackRest log; test bucket access; check disk; fix, run `check`; full backup if WAL was dropped |
| `disk-full` | `platform.disk_high` critical | Find the filesystem; stale slot or WAL queue?; grow the volume online; prune images or logs; record |
| `node-lost` | `platform.node_down` | Hetzner status; `tofu apply` recreates the node with its address; Ansible; `kamal setup`; target healthy? |
| `location-lost` | Location A down 30 minutes | Status page; `db-failover` (if `db-2` restarts, unlock with `LUKS_RECOVERY_db-2`); set `S3_ENDPOINT`, `S3_BUCKET_PRIVATE` and `S3_BUCKET_PUBLIC` to `S3_ENDPOINT_SECOND`, `S3_BUCKET_PRIVATE_SECOND` and `S3_BUCKET_PUBLIC_SECOND` (`prod-private-c`, `prod-public-c`); rebuild `mon-1` in B (Tang, alerts); `tofu apply -var compute_location=fsn1` from `ci-1`; Ansible, Kamal; DNS to the new load balancer |
| `account-locked` | Hetzner blocks the account | Read notice and abuse mailbox; call support; inform merchants; remove the cause; weigh open point 3 |
| `provider-notice` | `platform.abuse_notice` | Read the message in `notices@{{domain}}`; open the `security_incidents` row with source `provider_notice` ([`41`](./41-privacy-security.md) 4.11 step 1); find the shop or host it names; stop the cause: for a shop that breaches the terms `pause_advisor`, `impose_sending_pause` or `suspend_shop` (P2; [`17`](./17-messaging.md) 4.11, [`10`](./10-shopify-app.md) section 5), for a host its runbook; answer the provider within its deadline, record the answer on the row and resolve the alert |
| `deploy-failed` | `platform.deploy_failed` | Old version serving?; else `kamal rollback`; drop an invalid index; fix forward; redeploy |
| `queue-backlog` | `platform.queue_backlog` | Find queue and shop; read dead letters; pause a dominating shop's group; add a worker; record |
| `provider-refused` | `ai.provider_refused`, `mail.provider_unavailable` (a refusal or a suspended account); `mail.sending_paused` follows `mail-reputation` ([`31`](./31-docs.md) 4.10) | Read console and notice; check the capacity row; raise the limit or appeal; switch routes only as [`11`](./11-advisor.md) or [`17`](./17-messaging.md) allow; update the register |
| `shopify-forbidden` | `shopify.admin_api_forbidden` | `pnpm ops:allowlist-check`; compare the Dev Dashboard; add addresses; retry failed jobs; check bulk operations |
| `certificate-failing` | `platform.tls_expiring` critical, `platform.tls_issuance_failing` | Caddy log; ACME limits; DNS and CNAME chain; `/internal/tls/allow`; renew by hand |
| `secret-leak`, `security-incident` | Leak or incident | Rotation of [`21`](./21-auth.md); process of [`41`](./41-privacy-security.md) 4.11 |
| `platform-degraded` | The `platform.*` codes [`04-api.md`](./04-api.md) section 18.2 maps to it, and `auth.limiter_fault` | Default: find role and host in Grafana; a deploy within the hour → `deploy-failed`; restart or add an instance of the role; status post when merchants are affected (31 4.15); record |
| `capacity-high` | `platform.capacity_high`, `platform.capacity_unchecked`, `mail.quota_high` | Default: open `/capacity` and the row's usage source; confirm usage at the vendor; raise the limit or move load; edit the row and record the check; record |
| `shop-restore` [P3] | One shop's data destroyed by an error (4.12) | Agree the restore point with the owner; restore to a drill node at that time; `pnpm ops:shop-restore --shop <id> --at <time>` (4.7; the shop's audit log gets `trust.journal.replayed`); check the shop's Health page; record |

If creating a server fails with `resource_unavailable` (`db-restore`, `node-lost`, `location-lost`): the next type of 4.1 with at least the same memory, then the same type in B. `db-restore` then restores onto the standby (`db-2`: replication stopped, `pgbackrest restore --delta --type=time`), leaves the damaged primary untouched for comparison and builds a new standby later. At S the standby doubles as spare host for the application roles (Kamal role `spare`, firewall rows prepared).

The founder acts on every runbook; the stand-in acts when the founder has not acknowledged within 30 minutes. A suspended mail provider holds messages; nothing fails over by itself ([`17`](./17-messaging.md)).

### 4.15 Hardening and operator access

Baseline (Ansible role `baseline`): Debian 13 (image to verify); unattended security upgrades; reboot window Sunday 04:00–05:00 UTC, standby before primary; SSH with keys only, no root login, on the private interface only, FIDO2 keys for people; one sudo account per person; chrony; UTC; capped journald and Docker logs; containers non-root with `no-new-privileges`, all capabilities dropped and read-only root where possible.

Operators and `ci-1` reach hosts and the `ops` hosts only through WireGuard on `mon-1`, or on `ci-1` while location A is down, one peer per device; staging is reached the same way, through the staging node's own peer (4.2). Break-glass: the Hetzner console, or the OpenTofu variable `break_glass_ssh_cidr`, which opens port 22 to one address for at most one hour and writes `platform.break_glass`. Shell, database and secrets sessions go through the commands of OPS-094. Hetzner members are the founder and the stand-in, with two-factor login. The abuse and notice contacts of the Hetzner, mail-provider and AI-provider accounts (not their billing contacts) point to `notices@{{domain}}`, a mailbox at the support-mailbox provider (O36 b) that the founder and the stand-in read and that forwards to the on-call address; `platform.notices.check` reads it every 5 minutes with read-only access (`NOTICES_IMAP_URL`) and raises `platform.abuse_notice` for each new message, which pages and ends only when an operator resolves it after opening the `security_incidents` row (runbook `provider-notice`; OPS-095).

### 4.16 Maintenance

Operating-system security updates install daily. Security fixes in PostgreSQL, PgBouncer, pgBackRest, Caddy and images follow SEC-045; other updates ship within 30 days through Renovate. Base images rebuild weekly. Internal certificates last one year and renew with 60 days left. Capacity is reviewed in October, before the November freeze (O19).

### 4.17 Cost

EUR per month, net, IPv4 included; volumes for `mon-1` are 40, 80 and 200 GB.

| Item | S | M | L |
| --- | --- | --- | --- |
| Load balancer | 7.49 | 7.49 | 21.49 |
| Application and worker nodes | 35.99 | 107.97 | 349.95 |
| Database nodes | 86.98 | 172.98 | 277.98 |
| `mon-1` | 19.99 | 19.99 | 35.99 |
| Volumes at 0.0572 per GB | 9.15 | 21.74 | 68.64 |
| Reserved IPv4 | 1.00 | 1.50 | 2.50 |
| Object Storage | 6.49 | 6.49 | 12.96 |
| `probe-1` (to verify) | 5.00 | 5.00 | 5.00 |
| **Production** | **≈ 172** | **≈ 343** | **≈ 775** |
| Staging and `ci-1` | ≈ 82 | ≈ 82 | ≈ 116 |

### 4.18 Not built yet

Kubernetes: more than 10 nodes or a second operations person. Multi-region active-active: a contract demanding above 99.9 % availability or location recovery under 30 minutes. Automatic failover (Patroni): size L, or two failovers in 12 months that missed 4.12. Egress proxy: a penetration-test finding or the first enterprise contract. CDN: widget files above 300 ms p95 at the probe. Object Lock on backup buckets: before size L, once tested with pgBackRest expiry. Read replicas: database CPU p95 above 50 % on CCX33. A database for one tenant: an enterprise contract (P4).

**PoC reference.** People found the failures: webhooks gone for six days, an account-wide AI spend limit refusing every call in the busiest week, a stopped send. Scheduled work ran outside the EU through an account setting; migrations ran by hand; the pre-peak capacity check went through six consoles.

## 5. Data

| Table (level) | Columns | Retention |
| --- | --- | --- |
| `alerts` (tenant; platform alerts under the internal shop) | `shop_id`, `id`, `code`, `severity` (`critical`, `warning`, `info`), `source` (`app`, `rule`), `subject_type`, `subject_id`, `dedupe_key`, `state` (`firing`, `acknowledged`, `resolved`), `first_seen_at`, `last_seen_at`, `count`, `acknowledged_by` (pii:identifier), `acknowledged_at`, `resolved_at`, `details` jsonb (ids and counts, pii:none); unique open (`shop_id`, `dedupe_key`) | 13 months after resolution |
| `capacity_limits` (platform) | `id`, `key` (unique), `vendor`, `subject`, `unit`, `limit_value`, `usage_value`, `usage_source`, `usage_at`, `alarm_threshold` (default 0.7), `owner`, `check_method`, `last_checked_at`, `last_checked_by` (pii:identifier), `review_before`, `note` | Kept |
| `infra_inventory` (platform: describes our infrastructure, holds no tenant data) | `id`, `environment` (`production`, `staging`, `load`, `ops`), `provider`, `project`, `kind` (`server`, `volume`, `load_balancer`, `primary_ip`, `zone`, `bucket`, `probe`), `name`, `location`, `country`, `labels` jsonb, `source` (`api`, `config`, `manual`), `observed_at`, `missing_since`; unique (`provider`, `project`, `kind`, `name`) | 90 days after `missing_since` |

Events written to `platform_audit_log` ([`21`](./21-auth.md)): `platform.deploy`, `platform.failover`, `platform.restore`, `platform.restore_drill`, `platform.break_glass`, `platform.shell_session`, `platform.db_session`, `platform.secrets_viewed`.

## 6. Interfaces

- **Jobs:** `platform.alerts.evaluate` (every minute), `platform.capacity.check` (hourly), `platform.inventory.refresh` (daily 02:00 UTC), `platform.storage.mirror` (daily 03:00 UTC), `platform.notices.check` (every 5 minutes, OPS-095). Host timers run the pgBackRest tasks of 4.7; CI schedules the restore drill and the drift check.
- **Routes:** `/healthz` through Caddy's port 8081 for the load balancer; `GET /internal/tls/allow?domain=` ([`17`](./17-messaging.md)); `www.{{domain}}/a/*` to Umami.
- **Commands:** `pnpm deploy:<env>`, `pnpm db:migrate`, `pnpm ops:db-failover`, `pnpm ops:db-restore --to <time>`, `pnpm ops:restore-drill`, `pnpm ops:shop-restore` [P3], `pnpm ops:allowlist-check`, `pnpm ops:sse-rotate`, `pnpm ops:maintenance on|off` (stops the worker; Caddy answers `app` and `api` with 503 and `Retry-After: 300`; link hosts keep working).
- **Environment, new:** `DATABASE_URL_QUEUE`, `ADMIN_SURFACE` (`app`, `ops`), `S3_SSE_C_KEY_<id>`, `S3_ENDPOINT_SECOND`, `S3_BUCKET_PRIVATE_SECOND`, `S3_BUCKET_PUBLIC_SECOND`, `HCLOUD_READ_TOKEN_<PROJECT>` (worker), `HCLOUD_DNS_TOKEN_MAIL` (worker, project `prod-dns`), `PDF_RENDER_URL` (Gotenberg), `ERROR_REPORTING_DSN`, `ALERTMANAGER_URL`, `NOTICES_IMAP_URL` (worker, read-only access to `notices@{{domain}}`). Host secrets: `HCLOUD_DNS_TOKEN_ACME`, `PGBACKREST_REPO1_CIPHER_PASS`, `PGBACKREST_REPO2_CIPHER_PASS`, `LUKS_RECOVERY_<node>`, the internal CA key.
- **Files:** `infra/egress.yaml`, `infra/oncall.yaml`, `infra/shopify-allowlist.txt`, `infra/monitoring/`, `docs/runbooks/`.

## 7. User interface

The ops console shows this chapter's data on `/health` and `/capacity` ([`19`](./19-admin-app.md)).

| Element | DE | EN |
| --- | --- | --- |
| Status-page components | „Website“, „Händler-App“, „Shop-Widget und API“, „Links in E-Mails“; from P2 „E-Mail-Versand“ | "Website", "Merchant app", "Shop widget and API", "Links in e-mails"; from P2 "E-mail sending" |
| Maintenance answer | „Wartung – wir sind in wenigen Minuten zurück.“ | "Maintenance – we will be back in a few minutes." |
| Incident note | „Störung – wir arbeiten daran. Aktueller Stand: status.{{domain}}“ | "Disruption – we are working on it. Current state: status.{{domain}}" |

## 8. Privacy, security and failure behaviour

- Telemetry holds no personal data; each sink has a redaction test ([`42`](./42-quality.md)). Tang traffic is plain by design and carries no key in clear.
- Database down: link hosts serve static pages, the widget hides, the app shows its error page with `status.{{domain}}`; nodes stay in the load balancer.
- `mon-1` down: rules stop; the probe pages on the missing heartbeat; customers notice nothing.
- Object storage down: images and exports fail, journal export retries, WAL waits in the archive queue.
- Hetzner API down: the alias cannot move; failover uses the hosts-file fallback.
- Private-network fault (as on 14 December 2026): treated as database down.
- Compute in `hel1` after losing A and B departs from the published statement; merchants get a notice through [`41`](./41-privacy-security.md).

## 9. Acceptance checks

1. A scan of every public address finds only ports 80 and 443 on the load balancer and UDP 51820 on `mon-1` and `ci-1` (OPS-003).
2. A capture on the private interface during a chat, a deploy and a backup shows no plaintext HTTP or PostgreSQL (OPS-004).
3. A worker node missing from `infra/shopify-allowlist.txt` fails `pnpm ops:allowlist-check` and blocks the deploy (OPS-005).
4. `edge` calling a host listed only for `worker` gets `egress_denied`, and the alert fires (OPS-006).
5. A deploy under 50 requests per second with an expand migration drops no request; a failing migration leaves the old version serving (OPS-021, OPS-023).
6. `kamal rollback` on staging restores service within 5 minutes (OPS-024).
7. A detached database volume attached elsewhere without Tang stays locked; the recovery passphrase opens it (OPS-032).
8. An object read straight from a repository bucket is ciphertext; a private-bucket read without the SSE-C key fails (OPS-040, OPS-050).
9. The drill writes `platform.restore_drill`; on staging, an erasure, an unsubscribe and a purge made after the restore point are re-applied before the first request (OPS-043, OPS-044).
10. Killing `db-1` on staging: the failover command restores writes within 30 minutes (OPS-034).
11. Stopping Alertmanager pages through the probe within 10 minutes; an unacknowledged `critical` reaches the stand-in after 30 (OPS-072, OPS-073).
12. A staging server created in a non-EU location appears in `infra_inventory` and raises `platform.region_violation` the next night (OPS-081).
13. With the database stopped, a platform link host still answers (OPS-015).
14. An event stream through load balancer and Caddy stays open for 5 minutes (4.3).
15. With Hetzner's name servers unreachable, `status.{{domain}}` resolves through the secondary DNS (4.3).

## 10. Open points

**OPEN (owner):**
1. The stand-in and the keeper of the offline age key (O2 f). Default: none named; pages reach only the founder, and 4.12 holds only while the founder is reachable.
2. Database on-call by the founder (O10). Default: accepted, with the triggers of 4.6.
3. An encrypted copy outside Hetzner against an account lock. Default: none before P2; candidate Scaleway Object Storage in `fr-par`, which needs a register entry and statement change in [`41`](./41-privacy-security.md).
4. The second provider for `probe-1`. Default: Scaleway, `fr-par`, role `no_personal_data`.
5. Location A. Default: `nbg1`; `fsn1` if `nbg1` lacks capacity.
6. Merchant webhook endpoints [P3] ([`04-api.md`](./04-api.md) section 10) are arbitrary hosts, while `infra/egress.yaml` lists exact hosts per role (OPS-006). Default: one `worker` entry, used only by the webhook delivery, admits any public host on port 443; the dispatcher resolves each host and refuses private, loopback and link-local addresses before connecting; the entry carries no register key, because the merchant names its own recipient and the payload carries ids only. The owner confirms this reading of SEC-010 with [`41`](./41-privacy-security.md).
7. Size S with `embed-local` as the primary embedding route (4.1, [`11`](./11-advisor.md) 4.2). Default: `app-1` stays a CPX32 unless the load test of profile S puts its memory p95 above 75 %; then it becomes a CPX42 (8 vCPU, 16 GB), about €34 a month more at S (69.99 instead of 35.99), which the cost table of 4.17 does not yet include.

**To verify at build time:** prices and types with `hcloud`; Volume latency (4.1); whether Hetzner Firewalls filter private traffic; per-bucket credentials; alias-IP move time; the load balancer's TCP idle timeout; Caddy's Hetzner DNS module, CNAME following and shared storage with SSE-C; Caddy's rate-limit module (4.3 item 6); SSE-C with lifecycle and versioning; Clevis and Tang on the Debian 13 image; pgAudit for PostgreSQL 18 (OPS-094); pg-boss's insert behind `queue_enqueue` (01 section 6); kamal-proxy loopback binding; the zone limit of Hetzner DNS; ntfy on iOS without a non-EU relay; Alertmanager mail through the transactional provider; the local S3 server; the `probe-1` price; zone transfer with a TSIG key from Hetzner DNS to the secondary DNS and its provider's price (4.3); conditional writes for OpenTofu's S3 lock file on Hetzner Object Storage (4.5); Kamal's local-registry mode over its SSH connection as an alternative to image pulls from `ci-1` (4.2).

**Conflicts and requests:** TLS ends on the nodes, not on the load balancer as the research proposed (SEC-017). `alerts.code` accepts only the dotted form `<module>.<condition>` ([`03-data-model.md`](./03-data-model.md)); 17 and 20 use it. Uncoded alerts of [`15`](./15-trust.md) and [`21`](./21-auth.md) need codes, proposed `trust.journal_backlog`, `trust.retention_step_failed`, `trust.request_overdue`, `auth.limiter_fault`, `auth.token_exchange_rejected`, `auth.refresh_expiring`. The business model's infrastructure figures (137, 315, 700) must move to 4.17. [`41`](./41-privacy-security.md): register entries for Let's Encrypt and `probe-1`; SEC-026 read as applying to application metrics. [`10`](./10-shopify-app.md): the reserved slugs of 4.3. The foundation's allow-list gains `infra_inventory`, its variables the list of section 6.
