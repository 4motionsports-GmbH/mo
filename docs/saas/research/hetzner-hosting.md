# Hetzner as the hosting platform — research brief

Collected on 15 December 2026.

> **Superseded in part (17 December 2026):** the topology and the monthly totals of section 5 are replaced by [`40-infrastructure.md`](../40-infrastructure.md) 4.17, which adds a monitoring node, volumes and TLS on the nodes (production about €172 / €343 / €775 instead of €137 / €315 / €700, plus staging and CI). The vendor facts below still stand as dated.

**How.** Web-search extracts only. Every page fetch failed in this session (DNS resolution is blocked by the session's network policy; `docs.hetzner.com`, `www.hetzner.com`, `docs.hetzner.cloud` and the third-party sites would have to be allowed). Each fact therefore rests on a search-engine extract of the cited page, not on a full read. "Official" means the vendor's or project's own page; "tracker" means a third-party price or status site. Prices are EUR net (excl. VAT) per month unless stated. Numbers in brackets refer to the source list at the end, which carries URL and date.

A second reading on the same day re-checked the version and API facts against the projects' own Git repositories and package registries [46]. It could not reach any Hetzner page either, so prices, limits and legal texts are marked "not confirmed" where they appear. What changed is listed under "Second reading" at the end.

## Recommendation

**Use Hetzner Cloud, but plan for the Hetzner of 2026, not the one of 2024.** Three things changed this year and drive the design:

- Prices rose twice (1 April, 15 June). On 15 June alone the shared-vCPU CPX line rose by 144–175 % and the dedicated-vCPU CCX line by 113–173 %, on top of April [1][2][5].
- Capacity is short. Hetzner restricted server creation for new customers from 26 June to 27 November 2026, and the cheap CX and CAX lines have been "currently not available" since about August [6][7].
- Hetzner still has no managed PostgreSQL and no managed Kubernetes [16][46].

The concrete choice:

| Layer | Choice |
| --- | --- |
| Provider and zone | Hetzner Cloud, network zone `eu-central`. Compute and database primary in one German location (`nbg1` or `fsn1`, whichever has stock), database standby in the other German location, second backup repository in Helsinki (`hel1`). |
| Ingress | One Hetzner Load Balancer (LB11) with managed certificate and TLS termination; the DNS zone hosted at Hetzner DNS. Targets over the private network. |
| App and worker | Docker images deployed with Kamal 2 (kamal-proxy for zero-downtime switch). No Kubernetes, no Coolify, no Dokploy. |
| Database | Self-managed PostgreSQL 18 on CCX servers: one primary, one asynchronous streaming standby, PgBouncer 1.26.1 or later in transaction mode, pgBackRest with WAL archiving to two Object Storage buckets in two locations. Manual, scripted failover. Patroni only at the 500-shop stage, if at all. |
| Infrastructure as code | OpenTofu with the `hcloud` provider; SOPS + age for secrets; no secrets server. |
| Egress | Primary IPv4 addresses as separate, protected resources on the worker nodes; these are the addresses for any allow-list. |
| Monitoring | Small monitoring node from 50 shops, plus an uptime probe outside Hetzner from day one. |

**Reasons.** German company with its own data centres, DPA concluded online, ISO 27001 and a BSI C5 Type 2 attestation [25][26][27]. Even at 2026 prices the platform costs about EUR 137 (pilots), EUR 315 (50 shops) and EUR 700 (500 shops) per month, which is small against AI and mail cost. Everything needed is available through one API and one Terraform provider.

**Order early.** Open and verify the account now, create the servers before they are needed, and size them correctly at creation: a rescale or re-creation is billed at the then-current price and can fail with `resource_unavailable` [2][6]. Do not design for autoscaling or for "restore onto a fresh server" as the only recovery path. This is why a standby database node is recommended from the first paying shop.

**Main risks — what breaks at 3 a.m. and who fixes it.** The founder fixes all of it; Hetzner support covers hardware and network only, and the SLA is effort-based with credits [22].

| Event | Effect | Mitigation in the design |
| --- | --- | --- |
| Database host dies (local NVMe) | Writes stop | Standby in second location; one promote script; alert by phone from the external probe |
| WAL archiving fails (Object Storage incident or 503 rate limit; Object Lock in Falkenstein was down from 10 Nov 2025 to 17 Jan 2026 [45]) | WAL fills the data disk, database stops | Alert on archive lag and disk at 70 %; pgBackRest `archive-push-queue-max`; two repositories |
| Capacity shortage or API fault (private-network API fault on 14 Dec 2026 [45]) | No new server, no rescale, no network attach | Headroom on running nodes; standby doubles as spare host |
| Abuse lock on a server | Node unreachable | Monitor the abuse mailbox; rate-limit any crawling of shop sites so it cannot look like a scan [38] |
| Failed restore discovered during an incident | Data loss | Automated monthly restore test into a scratch database |
| Another price round | Cost | Existing servers kept their price in June, not in April [1][2]; keep the stack portable (plain Postgres, S3 API, Docker, OpenTofu) |

If the owner does not want to carry database on-call alone, the clean alternative is not "Hetzner plus a managed database elsewhere" but a single EU provider that sells managed PostgreSQL (section 3). That decision should be taken before the build starts.

## 1. Hetzner Cloud product facts

### 1.1 The 2026 timeline

| Date | Event | Source |
| --- | --- | --- |
| 1 Jan 2026 | CX22–CX52 and the old CPX11–CPX51 deprecated; successors CX23–CX53 and CPX22–CPX62 | [7] tracker |
| 1 Apr 2026 | Price rise for new **and existing** products (cloud servers about +30–43 %, also Load Balancers, Volumes, Object Storage) | [1] official |
| 15 Jun 2026 | Second rise, new orders and rescales only; existing servers keep their price | [2][3] official |
| 26 Jun – 27 Nov 2026 | "Limited availability of cloud instances": creation restricted for new customers and randomly selected existing ones | [6] status mirrors |
| Aug – Dec 2026 | CX and CAX lines shown as not available; reports on CPX conflict | [7] trackers |
| 5 Oct 2026 | Load Balancers can be created with an existing Primary IP (API change, confirmed). A tracker adds that the Load Balancer IPv4 is billed as a separate Primary IP since then, total unchanged (not confirmed) | [46] official; [5] tracker |
| 10 Nov 2026 | CPX and CCX in Helsinki 15 % cheaper for new orders and rescales | [4] official |
| 1 Dec 2026 | Hetzner Inference API generally available, billed by usage | [18][46] official |

Second reading: the rows of 5 October and 1 December are confirmed by Hetzner's API changelog as quoted in its own client libraries [46]. The price adjustments of 1 April and 15 June, the capacity notice and the Helsinki reduction could not be re-checked and are **not confirmed** beyond the first reading's search extracts.

### 1.2 Servers (Germany, new orders, since 15 June 2026)

Add EUR 0.50 per public IPv4. Figures are from trackers that agree with each other; Hetzner's own table was not readable [5]. **Not confirmed:** neither reading saw Hetzner's own price list, so read every price in the Console before ordering. Stock per location can be read from the API instead of from trackers: since April 2026 `hcloud server-type list` has the columns `location_available` and `location_recommended` [46].

| Line | Type | vCPU / RAM / disk | EUR / month | Orderable Dec 2026 |
| --- | --- | --- | --- | --- |
| CX (shared, cost-optimised, EU only) | CX23 / CX33 / CX43 / CX53 | 2/4/40, 4/8/80, 8/16/160, 16/32/320 | 5.49 / 8.49 / 15.99 / 29.49 | No [7] |
| CAX (Arm, shared) | CAX11 / CAX21 / CAX31 / CAX41 | same sizes | 5.99 / 10.49 / 20.99 / 40.99 | No [7] |
| CPX (shared, regular) | CPX22 / CPX32 / CPX42 | 2/4/80, 4/8/160, 8/16/320 | 19.49 / 35.49 / 69.49 | Reports conflict |
| CCX (dedicated vCPU) | CCX13 / CCX23 / CCX33 | 2/8/80, 4/16/160, 8/32/240 | 42.99 / 85.99 / 138.49 | Reported yes |

Helsinki since 10 November: CPX22 16.99, CPX32 30.49, CPX42 59.49, CCX13 36.99, CCX23 73.49, CCX33 117.99 (two trackers only) [4][5]. CPX52, CPX62 and CCX43 (16/64/360) exist; their prices were not found. Each EU server includes 20 TB outbound traffic (larger CCX up to 60 TB); overage EUR 1.00 per TB [24].

### 1.3 Locations and private networks

EU locations are Falkenstein (`fsn1`), Nuremberg (`nbg1`) and Helsinki (`hel1`). All three form the network zone `eu-central`. A private Network and its subnets are bound to one zone, so **one private network can span Falkenstein, Nuremberg and Helsinki** [8]. Floating IPs can move between servers in the same zone [11]. Private networks isolate traffic but do not encrypt it (general knowledge, not from an extract).

### 1.4 Load Balancers

| Type | Connections | Services | Targets | Certificates | EUR / month |
| --- | --- | --- | --- | --- | --- |
| LB11 | 10,000 | 5 | 25 | 10 | 7.49 (6.99 + 0.50 IPv4) |
| LB21 | 20,000 | 15 | 75 | 25 | 20.99–21.49 |
| LB31 | 40,000 | 30 | 150 | 50 | 42.49–42.99 |

Limits are from the official overview (whose price column is stale); prices from trackers [5][9]. Limits and prices are not confirmed by the second reading; read them with `hcloud load-balancer-type list` at build time. HTTP, HTTPS and TCP services; TLS termination; HTTP-to-HTTPS redirect; active and passive health checks; sticky sessions by cookie; PROXY protocol per service (a target that does not speak it becomes unreachable). Managed certificates are Let's Encrypt with DNS-01 and renew automatically, but **a zone for the domain must exist at Hetzner DNS** [9]. The domain itself does not have to move: Hetzner's tutorial keeps the domain at an external DNS host and delegates only `_acme-challenge.<domain>` to Hetzner's name servers with `NS` records; a zone in another project must be shared with the Load Balancer's project [9]. Hosting the whole zone at Hetzner remains the simpler choice and is what Hetzner recommends. Wildcard names work (`*.example.com` in the provider's example) [46]. Targets can be private IPs when the Load Balancer is in the same Network. The Load Balancer talks plain HTTP to its targets by default; Hetzner's tutorial advises a private network or TLS on that leg [9]. Default limit 20 Load Balancers per account. Load Balancers and Firewalls are outside the availability commitment [22].

### 1.5 Firewalls, IPs, storage

- **Firewalls:** free, stateful; up to 5 per server, 50 per account, 500 effective rules each [10].
- **Primary IPv4:** EUR 0.50, static, a resource of its own that can outlive the server; IPv6 free. **Floating IPv4:** EUR 3.00 [11]. A server's Primary IPv4 is its egress address. With several nodes the allow-list holds several addresses, or outbound traffic is routed through one self-built NAT node. A managed NAT gateway did not appear in any extract; the official Terraform provider (v1.71.0) and CLI (v1.72.1) have no such resource, and Hetzner's own OpenTofu tutorial of March 2026 builds the gateway from a regular server with a network route [46]. The prices in this bullet are not confirmed by the second reading.
- **Volumes:** 10 GB–10 TB, grow only, EUR 0.0572 per GB. **Snapshots:** EUR 0.0143 per GB. **Backups:** +20 % of the server price, seven slots, same location but another data centre. Backups and snapshots do **not** include Volumes [12].
- **Object Storage:** EUR 6.49 base per account including 1 TB storage and 1 TB egress across all buckets; further storage EUR 0.0087 per TB-hour (about EUR 6.47 per TB-month); egress EUR 1.00 per TB; ingress and traffic inside `eu-central` free. Locations `fsn1`, `nbg1`, `hel1`. Up to 100 buckets of 100 TB. S3 compatibility is "basic": Signature V4 only, SSE-C only, versioning, Object Lock (must be enabled at bucket creation, turns on versioning), lifecycle expiry. Not supported: bucket replication, notifications, website hosting, tagging, logging, custom domains, CopyObject across buckets, conditional writes on versioned buckets [13]. Prices and the feature list are not confirmed by the second reading. Confirmed from Hetzner's tutorials: the endpoint is `https://<location>.your-objectstorage.com`, path-style addressing works (the OpenTofu S3 backend example sets `use_path_style = true`), and a custom domain needs a reverse proxy in front of the bucket [46].
- **Storage Box:** BX11 1 TB EUR 3.20, BX21 5 TB EUR 10.90 (page figures, possibly older than April) [14]. Not needed in this design.

### 1.6 DNS, managed services, GPU, mail ports, limits

- **DNS:** since 10 November 2025 part of the Hetzner Console and the Cloud API (zones and record sets, with protection); the old DNS Console and its API were scheduled to shut down in May 2026. The Terraform provider manages zones [15][23].
- **Managed database:** none (product overview checked by a reseller in November 2026). **Managed Kubernetes:** none; a Hetzner job advertisement says one is in development [16] (job advertisement not confirmed by the second reading). Confirmed from Hetzner's own tools: the Terraform provider v1.71.0 (2 December 2026) and the CLI v1.72.1 (3 December 2026) have resources for servers, networks, Load Balancers, Firewalls, IPs, volumes, certificates, DNS zones, Storage Boxes and Inference tokens, and none for a database or a Kubernetes cluster [46].
- **GPU:** only dedicated servers, no cloud GPU instances. GEX44 (RTX 4000 SFF Ada, 20 GB) launched at EUR 184 plus EUR 79 setup; an extract of the 2026 price table shows EUR 232.30 plus EUR 114. GEX131 carries an RTX PRO 6000 Blackwell (96 GB) at a four-digit monthly price [17]. For embeddings, the Hetzner Inference API (OpenAI-compatible, BGE-M3 among the models, EU data centres, no retention of prompts, 100 requests per minute per model per token) is the cheaper route than a GPU server [18]. Second reading: confirmed are the endpoint `https://inference.hetzner.com/v1`, general availability of the management API on 1 December 2026, usage-based tokens (type `usgb`) with an optional monthly cost cap, and per-model prices for input, output and cached tokens [46]. **Not confirmed:** that BGE-M3 or any embedding model is offered (Hetzner's examples show only chat and transcription models), EU-only hosting, the no-retention statement, the rate limit and the GPU server prices. Run `hcloud inference model list` before the specification relies on it.
- **SMTP:** outbound ports 25 and 465 are blocked on all cloud servers; after one month and a paid first invoice an unblock can be requested and is decided case by case. Port 587 is open [19] (not confirmed by the second reading). Mail goes through a provider API, so this does not matter.
- **Account limits:** per-account resource limits shown in the Console under "Limits"; increases are handled manually in business hours. Default 20 projects. New accounts may be asked for an ID document or a card prepayment. Server default limit not published [20].
- **DDoS protection:** automatic, free, for all customers [21].
- **SLA:** "commercially reasonable efforts" for 99.9 % per month per cloud server; compensation as credits on request within 14 days, capped at the server's monthly fee; denial-of-service attacks excluded [22] (wording and exclusions not confirmed by the second reading; quote the legal text itself in any promise to merchants).
- **API and Terraform:** `terraform-provider-hcloud` v1.71.0 (2 December 2026) is the newest release; v1.68.0 was of 28 July 2026 [46]. v1.67.0 removed `datacenter` from servers and Primary IPs in favour of `location`; v1.70.0 lets a Load Balancer be created with an existing Primary IP (`ipv4_id`, `ipv6_id`); v1.70.2 marks the DNS zone TSIG key as sensitive (it was printed in plan output before, advisory GHSA-jx87-47g9-rmx3); v1.71.0 adds experimental Inference resources; v1.57 added the Storage Box API as experimental [23][46]. Pin v1.70.2 or later. OpenTofu uses the same provider.

## 2. Compliance

Second reading: nothing in this section could be re-checked, because the legal texts and attestations are on hosts the session could not reach and the search budget was spent. Document versions, dates, the 14-day objection period, the sub-processor names and the C5 scope are therefore **not confirmed** beyond the first reading's search extracts. Download the DPA, the TOM, the sub-processor list and the attestation when concluding the DPA and quote from those files.

- **DPA (AVV):** concluded online in the customer account and retrievable there; covers Cloud, dedicated servers, Storage Box. Text version 1.1 of 10 February 2025. Processing takes place only in the EU or EEA; a third-country transfer needs the customer's prior consent; a new sub-processor counts as accepted after 14 days without objection [25].
- **TOM:** Appendix 2 of the DPA, also published in the docs; the extract shows version 1.3 dated 01.12.2026 [25].
- **Sub-processors:** Appendix 3, version 1.3 of 8 August 2024: Hetzner Finland Oy (Tuusula) and Hetzner US LLC. Hetzner states that the US company serves US locations only and that support for all locations is given from the EU [25].
- **Certification:** ISO/IEC 27001:2022 for infrastructure, operation and customer support of the data-centre parks Nuremberg, Falkenstein and Helsinki; certifier named as SOCOTEC Certification Deutschland [26]. BSI C5:2020 **Type 2** attestation, auditor's report of 17 November 2025, document dated 2 March 2026, announced 25 March 2026; the scope lists cloud servers with snapshots, volumes, Load Balancers and Firewalls, and Object Storage [27]. C5 is an attestation, not a certificate. BSI published C5:2026 on 7 April 2026; it is mandatory from 1 June 2027 (not confirmed: neither the publication date nor what "mandatory" refers to — a transition date for new attestations or a duty for certain customer groups — was read in the BSI text; do not put this date on the landing page).
- **Ownership:** Hetzner Online GmbH, Gunzenhausen, runs its own data-centre parks in Nuremberg, Falkenstein and Helsinki [28]. Copies of the DPA appendix name colocation providers for the US sites only [25].
- **Non-EU law:** the group is German. It has US and Singapore subsidiaries. Whether a US subsidiary gives US authorities reach to EU data depends on "possession, custody or control"; no independent legal opinion on Hetzner was found [29]. Leave this to counsel.

## 3. Production PostgreSQL on Hetzner

**Versions.** PostgreSQL 19.0 was released on 19 November 2026; 18.7 is the current minor of 18 (12 November 2026) [30] (confirmed: the release tags were stamped on 16 and 9 November [46]). pgvector 1.0.0 (8 December 2026) is the newest release; 0.8.7 is of 1 October 2026. 1.0.0 supports PostgreSQL 15 and later, publishes images for 19, and drops 13 and 14 [31][46]. PgBouncer 1.26.1 (14 October 2026) [32]. pgBackRest 2.60.1 (16 November 2026) [33]. Patroni 4.1.6 (14 December 2026; 4.1.5 was of 12 August) [34]. CloudNativePG 1.31.0 (10 December 2026), with in-tree Barman Cloud removed from 1.32 [35]. **Start on PostgreSQL 18**; move to 19 after its second minor release.

**Minimum versions for security.** PgBouncer 1.26.1 fixes three vulnerabilities, one of which lets a user listed in `auth_file` log in as any other SCRAM user including a superuser (CVE-2026-107350); 1.26.0 fixed three more. Do not run anything older than 1.26.1 [32][46]. pgBackRest before 2.59.3 could create weak encryption subkeys when the operating system's random source failed; use 2.59.3 or later and create the stanza with that version [33][46].

**pgBackRest caveat.** The maintainer announced on 27 April 2026 that the project was no longer maintained, after losing its sponsor; on 18 May 2026 he announced that a group of sponsors (AWS, Supabase, pgEdge, Tiger Data, Percona, Eon, Xata, Dalibo, Data Egret) funds it, and releases continue [33][46]. PostgreSQL 19 is supported since 2.59.0. From 2.60.0 a restore stops with an error when a restored file has an invalid page checksum (`checksum-page-error`); the restore runbook must know this option [46]. Barman (EDB) is the fallback.

**Patterns for a very small team.**

| Pattern | Verdict |
| --- | --- |
| Primary + asynchronous standby + pgBackRest to Object Storage, manual failover | Recommended. Five parts, each understood. Point-in-time recovery from the WAL archive. |
| Patroni + etcd (three nodes) + PgBouncer | Automatic failover in under a minute, but three more services to patch and a split-brain story to understand. Only at 500 shops. |
| CloudNativePG on k3s | Good operator, but it brings a Kubernetes cluster the founder must upgrade. Not for this team. |
| VM snapshots or Hetzner backups as database backup | Not a database backup; Volumes are not even included [12]. |

Reported lessons: the usual failure is an untested restore or an archive command that has been failing silently; one incident can cost a week [39].

**Managed alternatives.**

| Provider | Headquarters | Where it runs | Note |
| --- | --- | --- | --- |
| Hetzner | Germany | — | No offer [16] |
| Ubicloud | USA (San Francisco), Dutch B.V. | On Hetzner, Germany and Finland | Point-in-time recovery, high availability; prices +26 % (May 2026) and +25 % (September 2026) [36] |
| Aiven | Finland | AWS, Google, Azure, DigitalOcean, UpCloud | Standby plans from USD 180 [37] |
| Scaleway, OVHcloud | France | Own regions (Scaleway: Paris, Amsterdam, Warsaw) | pgvector at Scaleway [37] |
| STACKIT | Germany | Germany, Austria | "PostgreSQL Flex"; price not found [37] |
| Exoscale | Switzerland (Austrian parent) | Own zones | Built on Aiven [37] |

Headquarters are general knowledge where the extract did not state them. Only Ubicloud runs inside Hetzner, and it has a US parent. All others mean a second provider, public-internet database traffic and a second DPA.

**PgBouncer transaction pooling with row-level security and pgvector.**

- The tenant must be set **per transaction**: `SET LOCAL` or `set_config('app.shop_id', …, true)` inside an explicit transaction. A session-level `SET` leaks to the next client on the same server connection [32]. The same applies to `SET ROLE`. Every query therefore runs in a transaction; test for this.
- Protocol-level prepared statements work in transaction mode since PgBouncer 1.21 and are on by default since 1.24; SQL `PREPARE` is not tracked [32].
- Session advisory locks and `LISTEN` do not survive transaction pooling. The Postgres-based queue must use `FOR UPDATE SKIP LOCKED` or transaction-level locks; migrations and any listener need a direct connection.
- PgBouncer 1.26 changed `search_path` handling; read the changelog when pinning [32]. In detail: 1.26.0 tracks `search_path` per client by default on PostgreSQL 18 and later; 1.26.1 states that bugs in this tracking are open and that `ignore_startup_parameters = search_path` restores the 1.25 behaviour [46]. Do not depend on a per-request `search_path`; use schema-qualified names or `SET LOCAL`.
- pgvector settings such as `hnsw.ef_search` are session settings: use `SET LOCAL`. An HNSW index is searched first and the row-level policy filters afterwards, so a query can return fewer rows than its `LIMIT`; pgvector 0.8 offers iterative index scans for this, and for small tenants an exact search over the tenant's rows is often the better plan (from the pgvector documentation, not re-read in this session). Second reading, from the pgvector 1.0.0 README: iterative index scans are **on by default** for HNSW in 1.0, so this case needs no setting any more. The cost is a possible slowdown for queries with a distance filter in `WHERE`; pgvector's advice is to put the `ORDER BY … LIMIT` into a materialized CTE and filter on distance outside it, or to set `hnsw.iterative_scan = off`. The default number of IVFFlat probes also changed to `sqrt(lists)` [46]. A new build should start on pgvector 1.0.x and write its queries for these defaults.

## 4. Deployment tooling

| Tool | State in 2026 | Verdict |
| --- | --- | --- |
| Kamal 2 | 2.11.0 on RubyGems (18 March 2026); 2.12.0 seen in a third-party pull request. kamal-proxy switches containers without dropped requests; secrets come from `.kamal/secrets`, which can call a secret tool [38] | Recommended. A command-line tool with no server to secure. |
| Coolify v4 | 11 critical CVEs fixed in the April 2026 stable release, the "PHP2Shell" remote-code-execution pair in October, a cross-team flaw rated CVSS 9.9 on 1 December; described as a rolling beta [40] | No. A web control plane with root SSH to every server. |
| Dokploy | 0.29.4 seen (May 2026), Docker Swarm and Traefik; part of the code is source-available, not open source [41] | No. |
| k3s via hetzner-k3s | v2.27.0 seen [42] | Capable; too many moving parts for one person. |
| Docker Compose + Ansible | — | Works; zero-downtime switching must be built by hand. |

**Secrets:** SOPS 3.13.3 with age keys, files in the repository [43]. OpenBao (2.7.2, October 2026) is a server to run and unseal; not at this size [43]. **Registry:** Hetzner has none. `ghcr.io` stores in the USA; EU residency exists only for GitHub Enterprise Cloud on `ghe.com` [44]. Images hold code, not personal data. For an EU-only chain: Scaleway Container Registry (EUR 0.027 per GB-month) or a self-hosted registry backed by Object Storage [44]. Reported practice with Kamal: serialise deploys per server with a lock [38]. In this design the database is not a Kamal accessory.

## 5. Reference topology and monthly cost

German list prices from 1.2 and 1.4, each server with one IPv4, no VAT, no AI, mail or external monitoring cost.

| Component | (a) Two pilots | (b) 50 shops | (c) 500 shops |
| --- | --- | --- | --- |
| Load Balancer | LB11 — 7.49 | LB11 — 7.49 | LB21 — 21.49 |
| App nodes | 1 × CPX32, app and worker together — 35.99 | 2 × CPX32 — 71.98 | 3 × CPX42 — 209.97 |
| Worker nodes | on the app node | 1 × CPX32 — 35.99 | 2 × CPX42 — 139.98 |
| Database primary | CCX13 — 43.49 | CCX23 — 86.49 | CCX33 — 138.99 |
| Database standby, other German location | CCX13 — 43.49 | CCX23 — 86.49 | CCX33 — 138.99 |
| Object Storage (media, two backup repositories, state) | under 1 TB — 6.49 | under 1 TB — 6.49 | about 2 TB — 12.96 |
| Monitoring node | none; exporters on the app node | CPX22 — 19.99 | CPX32 — 35.99 |
| **Total** | **about 137** | **about 315** | **about 698** |

Notes. Without the standby, (a) costs about EUR 93, with a recovery time of hours and a dependency on being able to create a server. If CX servers become orderable, app and worker nodes cost a quarter (CX33 8.49 instead of CPX32 35.49). A staging environment on one CPX22 adds about EUR 20. Database data sits on local NVMe; CCX33 has 240 GB, so (c) may need a Volume or CCX43. The sizing for 500 shops is an assumption to be replaced by measurements from the pilots.

**Recovery objectives considered achievable.**

| Failure | Recovery point | Recovery time |
| --- | --- | --- |
| App or worker node lost | none (stateless) | (a) 15–30 min, if a server can be created or the standby host is used; (b), (c) none, the Load Balancer removes the node |
| Database primary lost, standby healthy | seconds (asynchronous replication) | 10–15 min by hand with the promote script, plus the time to wake the founder; under 1 min with Patroni |
| Operator error, bad migration | any second within the retention window (point-in-time recovery) | 30–90 min depending on size |
| Both German locations lost | up to 5 min (WAL archive to Helsinki) | 2–4 h, if capacity is available |

A written runbook and a monthly automated restore test are part of the product, not an optional extra.

## Not confirmed / to re-check at build time

- Every price: read Hetzner's own price pages and the Console; trackers disagree by EUR 0.50 (IPv4) and on LB21/LB31. Prices for CPX52, CPX62, CCX43 and the Helsinki list.
- Which server lines are orderable for a new account on the day, per location; whether the capacity notice is really closed (resolved 27 November per mirrors only).
- Whether a rebuild or snapshot restore of a legacy-priced server triggers the new price (Hetzner's FAQ on the adjustment was not readable).
- Dedicated-server prices after June 2026 (sources range from EUR 57 to EUR 187 for AX42) — relevant only if the database moves to bare metal.
- Whether Primary IPs are billed while unassigned; whether a managed NAT gateway exists; price of Hetzner DNS.
- Object Storage: path-style versus virtual-host addressing for pgBackRest; published rate limits (503 responses were mentioned for `nbg1`); whether the OpenTofu S3 state lock works without conditional writes; current state of the Helsinki degradation reported since September 2026 and of Object Lock in Falkenstein.
- Current sub-processor list and TOM version (download both PDFs when concluding the DPA); expiry date of the ISO 27001 certificate; the C5 scope in the attestation itself.
- Whether the old DNS Console was shut down as planned in May 2026.
- pgvector support statement for PostgreSQL 19; Patroni support for 19; Kamal's newest version and its option to deploy without an external registry.
- Inference API price list and model list (secondary sources only).
- Ubicloud's current prices and which legal entity signs its DPA.
- Legal assessment of US-law exposure through Hetzner US LLC.

## Sources

All seen as search extracts on 15 December 2026. Date in brackets is the page's date where the extract showed one.

1. Hetzner, statement on the price adjustment of 1 April 2026 — https://www.hetzner.com/pressroom/statement-price-adjustment/ (23 Feb 2026)
2. Hetzner, standardization and price adjustment effective 15 June 2026 — https://www.hetzner.com/pressroom/standardization-and-price-adjustment-of-our-server-products/ (27 May 2026)
3. Hetzner Docs, price adjustment — https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/ (2026)
4. Hetzner, Helsinki price reduction — https://www.hetzner.com/pressroom/price-reduction-cloud-servers-in-helsinki-now-15-percent-cheaper/ (Nov 2026)
5. Price trackers — https://www.bitdoze.com/hetzner-cloud-cost-optimized-plans/ (Oct 2026); https://www.eucloudcost.com/providers/hetzner/ ; https://costsignal.org/blog/hetzner-price-increase-2026-alternatives ; https://cloudspend.xyz/article/hetzner-price-increase-2026/ ; https://cloudtally.eu/hetzner-cloud-prices (undated)
6. Capacity notice — https://pingoru.io/providers/hetzner/incidents/1006802 (update 11 Sep 2026); https://github.com/robhunter/agentdeals/issues/3610 (resolved 27 Nov 2026); https://cloudfleet.ai/learning/cloud-providers/why-cant-i-create-a-hetzner-server/
7. Availability and deprecations — https://stackvaluelab.com/hetzner-cx-cax-unavailable/ ; https://dev.to/selfhostcalc/stackcost-weekly-n8n-hosting-price-check-dec-14-2026-3b5l (14 Dec 2026); https://hetzner.thegoated.dev/ (13 Dec 2026); https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/ (Oct 2026)
8. Hetzner Docs, locations — https://docs.hetzner.com/cloud/general/locations/ ; Cloud API reference — https://docs.hetzner.cloud/reference/cloud (undated)
9. Hetzner Docs, Load Balancers — https://docs.hetzner.com/cloud/load-balancers/overview ; https://docs.hetzner.com/cloud/load-balancers/faq/ ; https://community.hetzner.com/tutorials/configure-lb-cert-with-external-domain/ ; https://docs.hetzner.com/networking/dns/faq/general/ (undated)
10. Hetzner Docs, Firewalls — https://docs.hetzner.com/cloud/firewalls/faq/ (undated)
11. IP addresses — https://docs.hetzner.com/general/infrastructure-and-availability/ipv4-pricing/ ; https://docs.hetzner.com/cloud/floating-ips/faq/ ; https://peon.sh/blogs/hetzner-primary-ipv4-cost (2026)
12. Volumes, snapshots, backups — https://docs.hetzner.com/cloud/volumes/faq/ ; https://docs.hetzner.com/cloud/servers/backups-snapshots/faq/ ; https://cloudtally.eu/blog/hetzner-april-2026-price-increase (2026)
13. Object Storage — https://www.hetzner.com/storage/object-storage/ ; https://docs.hetzner.com/storage/object-storage/faq/general/ ; https://docs.hetzner.com/storage/object-storage/supported-actions/ (undated)
14. Storage Box — https://www.hetzner.com/storage/storage-box/ (undated)
15. DNS — https://docs.hetzner.com/networking/dns/faq/beta ; https://docs.hetzner.com/networking/dns/migration-to-hetzner-console/process (2025–Apr 2026)
16. No managed database or Kubernetes — https://wz-it.com/en/expertises/postgres/on-hetzner/ (Nov 2026); https://www.qovery.com/blog/managed-kubernetes-hetzner-production-ready-small-team (Oct 2026); https://hetznercloudgmbh.recruitee.com/o/senior-kubernetes-platform-engineer-mwd-managed-services (undated)
17. GPU servers — https://docs.hetzner.com/robot/dedicated-server/server-lines/gpu-server/ ; https://www.hetzner.com/pressroom/new-gpu-server (Mar 2024); https://www.hetzner.com/pressroom/new-gex131/
18. Inference API — https://www.hetzner.com/pressroom/taking-control-of-ai-hetzner-introduces-its-own-inference-api/ (1 Dec 2026); https://www.unite.ai/hetzner-launches-eu-hosted-inference-api-with-zero-data-retention/
19. Mail ports — https://docs.hetzner.com/cloud/servers/faq/ (undated)
20. Limits and verification — https://docs.hetzner.com/cloud/general/faq/ ; https://docs.hetzner.com/general/security-and-identify/fraud-prevention-faq/ (undated)
21. DDoS protection — https://www.hetzner.com/unternehmen/ddos-schutz/ ; https://www.hetzner.com/pressroom/nokia-network-security/ (2026)
22. Cloud service agreement — https://www.hetzner.com/legal/cloud-server/ (undated)
23. Terraform provider — https://newreleases.io/project/github/hetznercloud/terraform-provider-hcloud/release/v1.66.0 ; https://codeberg.org/Scrumplex/flake/pulls/169 (v1.68.0, 2026)
24. Traffic — https://docs.hetzner.com/cloud/billing/faq/ ; https://www.hetzner.com/cloud/server (undated)
25. DPA, TOM, sub-processors — https://www.hetzner.com/AV/DPA_en.pdf (v1.1, 10 Feb 2025); https://www.hetzner.com/AV/TOM_en.pdf (v1.3); https://www.hetzner.com/AV/subcontractors.pdf (v1.3, 8 Aug 2024); https://docs.hetzner.com/general/company-and-policy/data-protection-at-hetzner/
26. ISO 27001 — https://www.hetzner.com/unternehmen/zertifizierung (undated)
27. BSI C5 — https://files.hetzner.com/docs/BSI-C52020Typ2_Testat_2026.pdf (2 Mar 2026); https://www.bsi.bund.de/DE/Service-Navi/Presse/Pressemitteilungen/Presse2026/260407_C5_Cloud_Computing.html (7 Apr 2026)
28. Data centres — https://docs.hetzner.com/general/infrastructure-and-availability/data-centers-and-connection/ (8 Jul 2025)
29. US-law exposure — https://cms.law/en/int/legal-updates/white-paper-demystifying-the-debate-on-the-us-cloud-act-vs-european-uk-data-sovereignty-in-the-context-of-cloud-services ; https://www.hetzner.com/blog/digital-sovereignty-what-it-means-and-how-to-achieve-it/ (undated)
30. PostgreSQL — https://www.postgresql.org/about/news/postgresql-19-released-3449/ (19 Nov 2026); https://www.postgresql.org/about/news/postgresql-187-1712-1616-1520-and-1425-released-3442/ (12 Nov 2026)
31. pgvector — https://www.enterprisedb.com/docs/pg_extensions/pgvector/rel_notes/ (0.8.7, 2 Oct 2026); https://ftp.postgresql.org/pub/repos/apt/pool/main/p/pgvector
32. PgBouncer — https://www.pgbouncer.org/changelog.html (1.26.1, 14 Oct 2026); https://www.pgbouncer.org/features.html ; https://aws.amazon.com/blogs/database/understanding-the-differences-between-pgbouncer-and-amazon-rds-proxy-for-postgresql-connection-pooling
33. pgBackRest — https://pgbackrest.org/news.html (2.60.1, 16 Nov 2026); https://www.percona.com/blog/ensuring-postgresql-backup-continuity-a-pgbackrest-update/ (May 2026)
34. Patroni — https://pypi.org/project/patroni/ (4.1.5, 12 Aug 2026)
35. CloudNativePG — https://www.postgresql.org/about/news/cloudnativepg-1310-and-1303-released-3480/ (10 Dec 2026)
36. Ubicloud — https://www.ubicloud.com/use-cases/postgres-and-k8s-on-hetzner ; https://www.ubicloud.com/blog/ubicloud-price-adjustment-2026 (Apr 2026); https://www.ubicloud.com/docs/changelog/2026-08 ; https://www.ubicloud.com/about-ubicloud
37. Managed PostgreSQL in the EU — https://aiven.io/pricing/postgresql ; https://www.nodion.com/en/blog/2611-managed-postgresql-pgvector-europe/ (Nov 2026); https://hoststack.dev/blog/managed-postgresql-europe-buyers-guide (2026)
38. Kamal and server locks — https://rubygems.org/gems/kamal (2.11.0, 18 Mar 2026); https://kamal-deploy.org/docs/upgrading/secrets-changes/ ; https://hboon.com/how-kamal-fits-my-coding-agent-workflow/ ; https://betterstack.com/blog/hetzner-locks-our-servers/ (Dec 2026, one party's account)
39. Self-hosted PostgreSQL lessons — https://rivestack.io/blog/managed-postgresql-vs-self-hosted ; https://github.com/polymatx/hetzner-postgres-ha (2026)
40. Coolify security — https://github.com/coollabsio/coolify/issues/12266 (Oct 2026); https://securityonline.info/coolify-cross-tenant-vulnerabilities-cve-2026-48739/ (Dec 2026); https://bex.co/blog/2026/10/03/coolify-v4-rolling-beta-pinning-security-advisories (3 Oct 2026)
41. Dokploy — https://coolify.io/compare/coolify-vs-dokploy (competitor's page); https://blog.logrocket.com/dokploy-vs-coolify-production/ (2026)
42. hetzner-k3s — https://github.com/vitobotta/hetzner-k3s/releases (v2.27.0, undated)
43. SOPS and OpenBao — https://github.com/containerbase/base/pull/7167 (SOPS 3.13.3, 23 Jul 2026); https://openbao.org/community/release-notes/2-7-0/ (2.7.2, 26 Oct 2026)
44. Registries — https://docs.github.com/en/enterprise-cloud@latest/admin/data-residency/about-github-enterprise-cloud-with-data-residency ; https://www.scaleway.com/en/docs/container-registry/faq/ (Aug 2025)
45. Incidents 2026 — https://status.hetzner.com/ ; https://status.hetzner.com/incident/5517a22b-2040-4ee3-9929-d2f480e7e163 (Object Lock Falkenstein, 10 Nov 2025 – 17 Jan 2026); https://c9group.dev/en/articles/hetzner-european-cloud-review (Oct 2026)
