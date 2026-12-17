# 40 — Infrastructure and operations on Hetzner

> **Owner of:** where and how the system runs: locations, servers and sizes, network, firewalls, load balancer, egress addresses and egress allow-lists, hostnames and certificates, deployment with migrations, infrastructure as code, PostgreSQL operations, backups and restores, object-storage layout and lifecycle, secret delivery, environments, telemetry storage, alert rules and paging, the infrastructure rows of the capacity register, the location inventory, recovery objectives, runbooks, host hardening, operator access, patching and infrastructure cost.
> **Not here:** the sub-processor register, the EU-only statement, measures and incidents ([`41-privacy-security.md`](./41-privacy-security.md)); keys, tokens and their rotation ([`21-auth.md`](./21-auth.md)); the trust journal and its replay ([`15-trust.md`](./15-trust.md)); AI routes and their vendor limits ([`11-advisor.md`](./11-advisor.md)); mail providers, sending domains and `link_hosts` ([`17-messaging.md`](./17-messaging.md)); ops console screens ([`19-admin-app.md`](./19-admin-app.md)); exact table shapes ([`03-data-model.md`](./03-data-model.md)); test layers ([`42-quality.md`](./42-quality.md)).

## 1. Purpose and scope

The PoC was found broken by people, never by alarms, and its region was an account setting rather than code. This chapter makes the platform run on Hetzner in the EU, declared as code, observed, alarmed and restorable by one founder with a named stand-in.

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

| Term | Meaning |
| --- | --- |
| Location A, B, C | A = `nbg1` (all compute, database primary, private bucket). B = `fsn1` (standby, backup repository 1). C = `hel1` (backup repository 2, bucket mirror, second journal copy). All are in network zone `eu-central`. |
| Size | S = two pilots, M = 50 shops, L = 500 shops (4.1). |
| Node | One Hetzner Cloud server with one purpose: `app-N`, `work-N`, `db-1`, `db-2`, `mon-1`, `ci-1`. `probe-1` runs at a second EU provider. |
| Project | A Hetzner Cloud project: the unit of API tokens, limits and private networks (4.2). |
| Private leg | Any connection between two of our machines. It carries TLS with verification or SSH, because Hetzner private networks do not encrypt. |
| Egress allow-list | The external hosts each process role may call, in `infra/egress.yaml`. |
| Inventory | The observed resources with their location, in `infra_inventory`; the input of `platform.region.assert` ([`41`](./41-privacy-security.md)). |
| Backup horizon | 35 days: the age after which no copy of deleted data exists anywhere. |
| Restore point | The moment a restore recovers to; journal replay starts there. |
| Severity | `critical` pages day and night; `warning` waits for the next business day; `info` shows on dashboards only. |
| Stand-in | The second person who receives unacknowledged pages and holds break-glass access (O2 f). |

## 3. Requirements

### 3.1 Locations, network and egress

- **OPS-001** [P0] Every server, volume, load balancer and bucket of staging and production must be declared in OpenTofu and placed in `nbg1`, `fsn1` or `hel1`.
- **OPS-002** [P0] Application nodes, the database primary and the private bucket must run in location A, the standby and repository 1 in B, and repository 2 and the mirrors in C.
- **OPS-003** [P0] No server may accept a connection from the internet, except the application nodes through the load balancer and the VPN gateway on its WireGuard port.
- **OPS-004** [P0] Every private leg must use TLS with certificate verification or SSH, the load-balancer leg, database, replication, backup and telemetry traffic included (SEC-017).
- **OPS-005** [P0] Every node that runs `admin` or `worker` must send Shopify Admin API calls over IPv4 from a protected primary IPv4 that is on the app's allow-list before the node takes traffic.
- **OPS-006** [P0] A process role must reach only the external hosts listed for it in `infra/egress.yaml`; any other call must fail with `egress_denied` and raise `platform.egress_denied`.

### 3.2 Ingress, hostnames and certificates

- **OPS-010** [P0] One load balancer must forward TCP 80 and 443 with the PROXY protocol to the application nodes, which terminate TLS themselves.
- **OPS-011** [P0] The certificates for `{{domain}}`, `*.{{domain}}`, `{{link_domain}}` and `*.{{link_domain}}` must be issued and renewed by DNS-01 with a token that can change only the zone `acme.{{domain}}`.
- **OPS-012** [P2] A merchant link host must receive a certificate on its first request only when `GET /internal/tls/allow` answers 200 for it.
- **OPS-013** [P0] `ops.{{domain}}` and its sub-hosts must answer only inside the operator VPN.
- **OPS-014** [P1] Every certificate must renew at least 30 days before expiry, and `platform.tls_expiring` must fire 14 days before expiry.
- **OPS-015** [P0] The load balancer's health check must test the process (`/healthz`), not its dependencies, so a database outage never takes link hosts offline.

### 3.3 Deployment and infrastructure as code

- **OPS-020** [P0] Every cloud resource, DNS record, host setting and container must be declared in `infra/`, and the nightly plan must report any drift as `platform.infra_drift`.
- **OPS-021** [P0] A deploy must apply the new image's pending migrations under the migration lock before any role of the new version takes traffic, and must stop with the old version serving when a migration fails.
- **OPS-022** [P0] Every migration must keep the previous release working (expand now, contract one release later), enforced by the migration lint in CI.
- **OPS-023** [P0] A deploy must hand over each role by health check without dropping a request, and only one deploy may run per environment at a time.
- **OPS-024** [P0] `kamal rollback` to the previous image must restore service within 5 minutes without touching the schema.
- **OPS-025** [P0] Production must run only images built by CI from `main`, signed with cosign and scanned (SEC-044).

### 3.4 PostgreSQL

- **OPS-030** [P0] Production must run PostgreSQL 18 with `vector`, `pg_trgm`, `unaccent` and `pg_stat_statements`, as one primary and one streaming standby in another location.
- **OPS-031** [P0] Process roles must connect through PgBouncer in transaction mode, one pool per process role and database role with the limits of 4.6; only the queue listener, migrations, replication and backups connect directly.
- **OPS-032** [P0] Database files and local WAL must sit on a LUKS2 device whose key is held neither on that device nor in any bucket (SEC-018).
- **OPS-033** [P0] Statement and idle-transaction timeouts must be set per process role as in 4.6.
- **OPS-034** [P1] A failover must be one scripted command that fences the old primary and moves the database address, rehearsed quarterly.
- **OPS-035** [P1] A major-version upgrade must follow 4.6, with the standby kept on the old version as a fallback for 24 hours.

### 3.5 Backups, restores and drills

- **OPS-040** [P0] WAL must be archived continuously to two pgBackRest repositories, in B and C, encrypted with a key that is not stored in either bucket, and an archive lag above 5 minutes must raise `platform.wal_archive_failing`.
- **OPS-041** [P0] Each repository must hold a weekly full and a daily differential backup and allow point-in-time recovery to any moment of the last 28 days.
- **OPS-042** [P0] No backup, WAL segment, bucket version or mirror copy may be kept longer than the backup horizon of 35 days.
- **OPS-043** [P1] A monthly drill must restore production to a scratch server at a point within the last hour, verify it, dry-run `trust.journal.replay` and write a `platform_audit_log` row with the result (SEC-023).
- **OPS-044** [P1] After a restore that will serve traffic, `trust.journal.replay` must finish from the restore point before the first request is accepted (TRU-057).
- **OPS-045** [P1] Drills must measure the recovery objectives of 4.12, and a miss must be recorded with a fix date.
- **OPS-046** [P3] One shop must be restorable to an earlier time without changing any other shop's data.

### 3.6 Object storage

- **OPS-050** [P0] Tenant objects must sit under `shops/<shop_id>/` in the private bucket and be written with SSE-C (SEC-018).
- **OPS-051** [P0] Journal objects must exist under `platform/trust-journal/` in location A and location C and be kept for the backup horizon plus 30 days.
- **OPS-052** [P1] Lifecycle rules must delete noncurrent versions after 30 days and objects under `tmp/` after 2 days.

### 3.7 Secrets and environments

- **OPS-060** [P0] Secrets must exist only in SOPS files under `infra/deploy/secrets/`, encrypted with age, and each process role must receive only its own file and the shared file (AUT-051).
- **OPS-061** [P0] Local development must run on Docker Compose with fakes for Shopify, AI and mail and without any production credential.
- **OPS-062** [P0] Staging must run in its own Hetzner project with its own Shopify app, vendor keys and age identities, and must never hold production data (SEC-020).
- **OPS-063** [P0] No coding agent and no CI job except the production deploy and infrastructure workflows may hold a production credential or VPN key.

### 3.8 Observability, alerts and on-call

- **OPS-070** [P0] Every role must emit logs, metrics and traces through OpenTelemetry to stores on `mon-1`, with the retention of 4.10 and without values forbidden by SEC-024.
- **OPS-071** [P0] Every alert must be raised through `platform.alert` with a registered code, severity and runbook, and a `critical` alert must reach the on-call phone within 5 minutes.
- **OPS-072** [P0] An external probe at a second EU provider must page when a public host, the status of the monitoring heartbeat or the alert path fails.
- **OPS-073** [P1] A `critical` alert unacknowledged after 30 minutes must page the stand-in.
- **OPS-074** [P0] `status.{{domain}}` must be served outside Hetzner and show the state of the public hosts.

### 3.9 Capacity, region and inventory

- **OPS-080** [P1] Every hard limit that can stop the service must be a `capacity_limits` row with owner, usage source and alarm threshold, checked hourly by `platform.capacity.check`.
- **OPS-081** [P1] `platform.inventory.refresh` must record every server, volume, load balancer, primary IP and bucket with its location in `infra_inventory` daily, before `platform.region.assert` runs.
- **OPS-082** [P0] Every host must run in UTC with synchronised clocks, and a skew above 1 second must raise `platform.clock_skew`.

### 3.10 Access, hardening and maintenance

- **OPS-090** [P0] No server may expose SSH publicly; people and the CI runner must reach hosts only through WireGuard with one key per person or runner.
- **OPS-091** [P0] Every host must carry the baseline of 4.15, applied by Ansible, and the nightly check run must report drift.
- **OPS-092** [P0] Patches must meet the deadlines of SEC-045, other updates must ship within 30 days, and only fixes may ship during the November freeze (O19).
- **OPS-093** [P1] Every runbook of 4.14 must exist under `docs/runbooks/` with trigger and first five steps, and every alert code must link one.
