# 30 — The public website

> **Owner of:** everything a visitor sees before installing — goals and the one conversion; pages and addresses per language; site states and calls to action; landing, pricing, trust and legal pages with German and English copy; the demo and contact flow; comparison pages; brand tokens, technology, findability, budgets, screenshots and the content model; the App Store listing text.
> **Not here:** plans, prices and allowances ([`22-billing.md`](./22-billing.md)); the EU-only statement, the sub-processor register and the measures ([`41-privacy-security.md`](./41-privacy-security.md)); the agreement's rendering and notices ([`15-trust.md`](./15-trust.md)); install and the listing's review ([`10-shopify-app.md`](./10-shopify-app.md)); the five integration sentences ([`20-onboarding.md`](./20-onboarding.md) 7.3); the help centre and developer documentation ([`31-docs.md`](./31-docs.md)); hosting and deploys ([`40-infrastructure.md`](./40-infrastructure.md)); test layers ([`42-quality.md`](./42-quality.md)).

## 1. Purpose and scope

The site turns a shop owner who has never heard of `{{product_name}}` into a demo request while the app is unlisted, and into an install once it is listed. It carries every public document a merchant, a lawyer or Shopify's reviewers check. It is static, sets no cookie, loads nothing from third parties and keeps working when the rest of the platform is down.

| Capability | Phase |
| --- | --- |
| Landing, pricing, trust and legal pages in `de` and `en`; demo and contact flow; state `unlisted`; findability; cookieless counting; budgets; listing text | P1 |
| Customer X-ray, Customers and Desk shown as available; the Desk section | P2 |
| State `listed` with the install button; self-service plan buttons, trial, top-ups, extra shops; annual switch once cleared; comparison pages; text of the public listing | P3 |
| Further site languages; the structure exists from P1, though [`02-product.md`](./02-product.md) 4.5 keeps `de` and `en` | P4 |

## 2. Concepts

| Term | Meaning |
| --- | --- |
| Distribution state | `unlisted` until the public listing (P1–P2), then `listed` (P3) |
| Primary call to action | The one action every page asks for, chosen by the distribution state |
| Site phase | `phase` in `apps/site/site.config.ts`: the latest phase whose capabilities merchants can use |
| Mirror | A site switch that copies a database flag or policy a static build cannot read |
| Claim excerpt | A whole sentence of the EU-only statement; the only allowed form of a data-location sentence |
| Route table | `apps/site/src/routes.ts`: page id → path per language, phase, indexing |

## 3. Requirements

### 3.1 Pages, languages, addresses

- **WEB-001** [P1] `apps/site` must build static Astro output for `www.{{domain}}`, with every page this chapter owns (section 4.2) in `de` and `en`.
- **WEB-002** [P1] German paths must sit at the root and other languages under `/<lang>/`, all from the route table, except the paths [`31`](./31-docs.md) owns.
- **WEB-003** [P1] Every page must carry a canonical URL, `hreflang` links for each language and an `x-default` link to English.
- **WEB-004** [P1] A changed or removed path must answer 301, and CI must fail when a URL of the last production sitemap neither resolves nor redirects.
- **WEB-005** [P1] The site must never redirect by the visitor's language or location, because that would read the device.

### 3.2 States and the one conversion

- **WEB-006** [P1] Every page must show one primary call to action: the demo page while `unlisted`, `install_url` once `listed`.
- **WEB-007** [P1] No page may carry an install link while `unlisted`, because pilots get their link from the platform team ([`20`](./20-onboarding.md) 4.3).
- **WEB-008** [P3] A `listed` build must fail unless `install_url` starts with `https://apps.shopify.com/`.
- **WEB-009** [P1] The build must publish its switches at `/site-state.json`, and `site.state_mismatch` must fire when a mirror has differed from the database for 24 hours.

### 3.3 Copy and claims

- **WEB-010** [P1] Every visible string must come from the catalogs or content files of section 4.15, and CI must fail on an entry in one language only (PRD-019).
- **WEB-011** [P1] A production build must fail on any unresolved `{{…}}` token or `[[` placeholder.
- **WEB-012** [P1] A sentence about where data is stored or processed must be a claim excerpt in a `site.claims.*` key, and the lint of section 4.15 must fail on such words elsewhere (SEC-013).
- **WEB-013** [P1] A result figure or customer quote must appear only when `proof.json` or `testimonials.json` records method, base, period and written permission.
- **WEB-014** [P1] A capability whose phase in [`02`](./02-product.md) section 7 is later than `phase` must be hidden or labelled „In Vorbereitung“ / "In preparation" as section 4.4 says.
- **WEB-015** [P1] German copy must use "Sie" and pass the glossary check (PRD-001).
- **WEB-016** [P1] Running text must name a competitor only on reviewed comparison pages (section 4.9).

### 3.4 Pricing

- **WEB-017** [P1] The pricing page must be built from `packages/plans/plans.json` through `loadPlans()` and from `billing.json`, with no price, allowance or plan name typed elsewhere (BIL-001).
- **WEB-018** [P1] Every price must carry „zzgl. MwSt.“ / "excl. VAT", and the page must say „Nur für Unternehmen“ / "For businesses only".
- **WEB-019** [P1] The comparison table must follow `comparison` and hide every row whose phase is later than `phase`.
- **WEB-020** [P1] The plan helper must compute in the browser with the pure functions of section 4.5 and send no input anywhere.
- **WEB-021** [P1] The helper's visits input must stay hidden while `conversations_per_1000_sessions` is null, because no rate is measured before O4.
- **WEB-022** [P1] Paid plans' buttons must lead to the demo page until the mirror `billing.self_service` is on, then to `install_url`.
- **WEB-023** [P3] Top-ups, trial, extra shops and the yearly price must show only while their mirrors are on.

### 3.5 Trust and legal

- **WEB-024** [P1] The trust page must show the six sentences of `compliance.eu_statement` verbatim, the key the app and the agreement also use.
- **WEB-025** [P1] The sub-processor page must be built from `packages/platform/compliance/subprocessors.json`, with each entry's chain (entity, address, contact, locations, function), announced changes, their dates and an Atom feed.
- **WEB-026** [P1] The measures page must be built from the file that also feeds Annex 2 of the agreement.
- **WEB-027** [P1] Every legal page of section 4.7 must be live before the first pilot goes live, linked in every footer, with version and valid-from date.
- **WEB-028** [P1] A page whose lawyer column in section 4.7 is not "No" must not build for production without a recorded lawyer review.
- **WEB-029** [P1] `/.well-known/security.txt` must name `security@{{domain}}`, the policy URL and an `Expires` date, and CI must fail 30 days before it (SEC-046).
- **WEB-030** [P1] The accessibility statement must be updated with each release and link the current widget and app statements.

### 3.6 Requests

- **WEB-031** [P1] The forms must post only to `POST api.{{domain}}/v1/site/requests`, with an ALTCHA solution and an empty honeypot.
- **WEB-032** [P1] A request must be stored in `site_requests` with its personal fields encrypted, enqueuing `site.request.notify` in the same transaction.
- **WEB-033** [P1] The auto-reply must contain nothing the visitor typed and go at most once per address in 24 hours.
- **WEB-034** [P1] The forms must collect no marketing consent, and a requester must get no mail but the auto-reply and personal replies.
- **WEB-035** [P1] A request must be deleted 12 months after its last activity, spam after 30 days, and on its sender's demand within 30 days.

### 3.7 Technology, privacy, budgets

- **WEB-036** [P1] The site must set no cookie and use no web storage, checked by an end-to-end test.
- **WEB-037** [P1] Pages must load only from `www.{{domain}}` and connect only to it and `api.{{domain}}`, enforced by the content-security policy and a scan of the build output.
- **WEB-038** [P1] Counting must send only path, UTM parameters and referrer origin, and nothing under GPC or DNT.
- **WEB-039** [P1] Every page must meet the budgets of section 4.13 in CI.
- **WEB-040** [P1] Every page must meet WCAG 2.2 AA, pass axe in both languages and colour schemes, and work by keyboard alone.
- **WEB-041** [P1] Every page must show its content without JavaScript, with `noscript` alternatives for the helper, the interval switch and the forms.

### 3.8 Findability

- **WEB-042** [P1] Every page must have a unique title of at most 60 and a description of at most 155 characters per language.
- **WEB-043** [P1] The build must emit a sitemap per language with `hreflang` alternates, excluding `noindex` pages.
- **WEB-044** [P1] Structured data must follow section 4.12 and contain no rating or review.
- **WEB-045** [P1] Every non-production deployment must send `X-Robots-Tag: noindex` and a `robots.txt` that disallows all.

### 3.9 Images, comparison pages, listing

- **WEB-046** [P1] Product screenshots must come from `pnpm docs:shots` on synthetic fixture shops, per language and colour scheme (DOC-007).
- **WEB-047** [P3] Every comparison claim must carry a source and a check date, and a page unchecked for 120 days must leave the build and the sitemap.
- **WEB-048** [P1] The listing text in `de` and `en` must live in `apps/site/src/content/listing/`, derived from the landing copy.

## 4. Behaviour in detail

### 4.1 Goals and the one conversion

| Distribution state | The one conversion | Counted as (section 4.11) |
| --- | --- | --- |
| `unlisted` | A demo request sent | `demo_request_sent` |
| `listed` | A click on the install button | `install_click`; the install itself is counted by [`20`](./20-onboarding.md) |

Supporting goals: lawyers and Shopify's reviewers find every legal document and a support address unasked ([`10`](./10-shopify-app.md) gate 1); installed merchants reach help, status and sign-in in one click. Not on the site, by default: a newsletter sign-up (WEB-034); a live advisor, because the widget needs storage and the edge (WEB-036); chat, call-back tools and gated downloads.

### 4.2 Page inventory

Paths are lower-case ASCII, words joined by `-`, umlauts transliterated (ä → ae), no trailing slash.

| Page | German path | English path | Phase | Indexed |
| --- | --- | --- | --- | --- |
| Home | `/` | `/en` | P1 | yes |
| Pricing | `/preise` | `/en/pricing` | P1 | yes |
| Trust | `/sicherheit` | `/en/security` | P1 | yes |
| Demo · sent | `/demo` · `/demo/danke` | `/en/demo` · `/en/demo/thanks` | P1 | yes · no |
| Contact · sent | `/kontakt` · `/kontakt/danke` | `/en/contact` · `/en/contact/thanks` | P1 | yes · no |
| Legal hub · imprint · privacy policy (website and accounts) | `/rechtliches` · `/impressum` · `/datenschutz` | `/en/legal` · `/en/legal-notice` · `/en/privacy` | P1 | yes |
| Terms (B2B) · data processing agreement | `/agb` · `/avv` | `/en/terms` · `/en/dpa` | P1 | yes |
| Measures · sub-processors (feed: `.xml`) | `/rechtliches/tom` · `/rechtliches/unterauftragsverarbeiter` | `/en/legal/measures` · `/en/legal/subprocessors` | P1 | yes |
| Security policy · accessibility statement | `/rechtliches/sicherheitsrichtlinie` · `/barrierefreiheit` | `/en/legal/security-policy` · `/en/accessibility` | P1 | yes |
| Comparison | `/vergleich/<slug>` | `/en/compare/<slug>` | P3 | yes |
| Not found | `/404` | `/en/404` | P1 | no |
| Help centre, developers | `/hilfe/<slug>` | `/help/<slug>`, `/developers` | [`31`](./31-docs.md) | 31 |
| Machine files | `/.well-known/security.txt`, `/robots.txt`, `/sitemap-index.xml`, `/site-state.json` | — | P1 | no |

`{{domain}}` and `/en/help/*` answer 301 to `www.{{domain}}` and `/help/*`. Header: wordmark, „Produkt“ / "Product", „Preise“ / "Pricing", „Sicherheit“ / "Security", „Hilfe“ / "Help", language switch (same page, other language), „Anmelden“ / "Sign in" or „Zur App“ / "To the app" (4.3), primary call to action. Footer: every legal page, „Kontakt“ / "Contact", „Status“ to `status.{{domain}}`.

### 4.3 Site state and calls to action

`apps/site/site.config.ts` exports one object, validated by a Zod schema when the build starts.

| Key | Default | Mirrors | Drives |
| --- | --- | --- | --- |
| `phase` | `'P1'` | The release plan ([`01`](./01-foundation.md) section 10) | Labels and hidden parts (WEB-014) |
| `distribution` | `'unlisted'` | The listing's visibility ([`10`](./10-shopify-app.md) SHP-001) | The primary call to action |
| `install_url` | `null` | The listing's address | The install button |
| `served_merchant_countries` | `['DE', 'AT']` | Active `jurisdiction_policies` rows for merchants ([`15`](./15-trust.md)) | Country lines; the demo form's reply |
| `billing_flags` | all `false` | `billing.self_service`, `billing.trial`, `billing.extra_shops`, `billing.annual` and later pricing flags ([`22`](./22-billing.md)) | Pricing page parts |
| `conversations_per_1000_sessions` | `null` | The O4 export, later the measured rate of [`18`](./18-proof.md) | The helper's sessions input |
| `standalone_console` | `false` | The flag `auth.standalone_console` ([`21`](./21-auth.md)) | The header's sign-in link |

A change is a pull request. `/site-state.json` holds build id, commit and these values; `platform.alerts.evaluate` ([`40`](./40-infrastructure.md)) compares it hourly with the database. Reason: a static page cannot read flags, and selling a switched-off capability is worse than a stale page.

| Element | `unlisted` | `listed` |
| --- | --- | --- |
| Primary button | „Demo vereinbaren“ / "Book a demo" → demo page | „Im Shopify App Store installieren“ / "Install from the Shopify App Store" → `install_url` |
| Secondary link | „So funktioniert es“ / "How it works" → the steps section | „Demo vereinbaren“ / "Book a demo" |
| Line below | „Pilotphase für Shops mit Sitz in: {countries}. Den Installationslink erhalten Sie nach dem ersten Gespräch.“ / "Pilot phase for shops based in: {countries}. You receive the install link after the first call." | „Kostenloser Tarif ohne Enddatum. Bezahlte Tarife ab {price} je 30 Tage, zzgl. MwSt.“ / "Free plan with no end date. Paid plans from {price} per 30 days, excl. VAT." |

`{countries}` uses the list formatter of `packages/platform/format`; `{price}` is the lowest paid price in `plans.json`. Default: our own button, not Shopify's badge, whose self-hosted use is to verify at build time.

The header shows „Anmelden“ / "Sign in" to `app.{{domain}}` once `standalone_console` is `true`. Before that it shows „Zur App“ / "To the app", linking to `/hilfe/start/install#app-oeffnen` (`/help/…` in English), which tells the merchant to open the app in the Shopify admin ([`31`](./31-docs.md) 4.2).

### 4.4 Landing page

Sections in this order. A section or sentence of a later phase than `phase` is hidden; a module card shows the badge „In Vorbereitung“ / "In preparation" instead.

**1 · Hero.** Text left, shot `home.hero.advisor` right; stacked below 768 px.

| Element | Deutsch | English |
| --- | --- | --- |
| Eyebrow | Für Shopify-Shops mit erklärungsbedürftigen Produkten | For Shopify shops whose products need explaining |
| Heading, P1 | Fachberatung in Ihrem Shop, aus Ihrem eigenen Wissen. | Specialist advice in your shop, from your own knowledge. |
| Heading, from P2 | Fachberatung, die sich an Ihre Stammkunden erinnert – wenn sie zustimmen. | Specialist advice that remembers your returning customers – when they agree. |
| Lead, P1 | {{product_name}} beantwortet Produktfragen aus Ihrem Katalog und Ihren Richtlinien und empfiehlt passende Produkte. | {{product_name}} answers product questions from your catalog and your policies and recommends fitting products. |
| Lead, from P2 | {{product_name}} beantwortet Produktfragen, erinnert sich an wiederkehrende Kunden, die zugestimmt haben, und schlägt Mails vor, die erst nach Ihrer Freigabe hinausgehen. | {{product_name}} answers product questions, remembers returning customers who agreed, and drafts mails that go out only after your approval. |
| Buttons and line | Section 4.3 | Section 4.3 |

The P2 heading is the claim of [`02`](./02-product.md); it waits because the advisor has no memory in P1.

**2 · Problem.**

| Element | Deutsch | English |
| --- | --- | --- |
| Heading | Heute endet Beratung, wenn der Kunde den Shop verlässt. | Today, advice ends when the shopper leaves. |
| Point 1 | Wer nicht weiß, welches Produkt passt, schreibt Ihnen, ruft an – oder geht. | Shoppers who do not know which product fits write to you, call – or leave. |
| Point 2 | Ihr Team beantwortet dieselben Fragen jeden Tag aufs Neue. | Your team answers the same questions again every day. |
| Point 3 | Was ein Kunde im Gespräch verraten hat, fehlt beim nächsten Besuch und in der nächsten Mail. | What a customer said in a conversation is missing on the next visit and in the next mail. |

**3 · How it works, four steps** (anchor `#so-funktioniert-es` / `#how-it-works`).

| Step | Deutsch | English | From |
| --- | --- | --- | --- |
| Heading | So funktioniert es | How it works | P1 |
| 1 Verbinden · Connect | {{product_name}} liest Ihren Katalog und Ihre Richtlinien aus Shopify. | {{product_name}} reads your catalog and your policies from Shopify. | P1 |
| 2 Einarbeiten · Teach | In einer kurzen Einarbeitung beantworten Sie einige Fragen; danach prüfen Sie den Berater in Probeberatungen. | In a short interview you answer a few questions; then you test the advisor in rehearsals. | P1 |
| 3 Beraten · Advise | Der Berater beantwortet Fragen im Shop, empfiehlt passende Produkte und übergibt an Ihr Team, wenn ein Besucher das wünscht. | The advisor answers questions in your shop, recommends fitting products and hands over to your team when a shopper asks. | P1 |
| 4 Nachfassen · Follow up | Der Eingang schlägt persönliche Mails vor; Sie geben jede einzeln frei. | The Desk drafts personal mails; you approve each one. | P2 |
| Note, P1–P2 | In der Pilotphase richten wir das gemeinsam mit Ihnen ein. | During the pilot phase we set this up together with you. | P1 |

**4 · Seven modules as outcomes.** Heading „Was {{product_name}} für Sie erledigt“ / "What {{product_name}} does for you". One card per module, phase from [`02`](./02-product.md) section 7, shot `home.module.<module>`.

| Module | Deutsch | English | From |
| --- | --- | --- | --- |
| Berater · Advisor | Beantwortet Produktfragen in Ihrem Shop aus Ihrem Katalog und verlinkt passende Produkte. | Answers product questions in your shop from your catalog and links fitting products. | P1 |
| Beratungswissen · Brain | Hält fest, was Ihr Berater weiß und wie er berät; jede Änderung sehen Sie, bevor sie gilt. | Holds what your advisor knows and how it advises; you see every change before it applies. | P1 |
| Kunden · Customers | Zeigt jeden Kunden mit Bestellungen, Gesprächen und Mails; die Kundenanalyse zeigt, wer erneut bei Ihnen kauft. | Shows every customer with orders, conversations and mails; the Customer X-ray shows who buys from you again. | P2 |
| Eingang · Desk | Schlägt zum passenden Anlass eine persönliche Mail vor; nichts geht ohne Ihre Freigabe hinaus. | Drafts a personal mail when there is a reason; nothing goes out without your approval. | P2 |
| Kampagnen · Campaigns | Schreibt jedem Empfänger einer Zielgruppe eine eigene Mail, nur an Kunden mit Einwilligung. | Writes each recipient of an audience their own mail, only to customers who consented. | P3 |
| Wirkung · Proof | Zeigt, welche Bestellungen auf Beratung folgten, wie sicher die Zuordnung ist und was es gekostet hat. | Shows which orders followed advice, how certain that link is and what it cost. | P1 |
| Recht & Sicherheit · Trust | Führt Einwilligungen, Löschungen und Nachweise, die Sie jederzeit exportieren können. | Keeps consents, erasures and evidence that you can export at any time. | P1 |

**5 · The Desk in action** (from P2). Shot `home.desk.review` with three numbered markers.

| Element | Deutsch | English |
| --- | --- | --- |
| Heading | Der Eingang: Sie entscheiden, was hinausgeht. | The Desk: you decide what goes out. |
| Marker 1 | Der Anlass steht dabei, zum Beispiel eine Beratung ohne spätere Bestellung. | The reason is shown, for example advice that was not followed by an order. |
| Marker 2 | Jede Mail durchläuft dieselbe Versandprüfung: Einwilligung, Häufigkeit, Preis, Verfügbarkeit, Links. | Every mail passes the same send check: consent, frequency, price, availability, links. |
| Marker 3 | Freigeben, bearbeiten oder überspringen – gesendet wird erst nach Ihrer Freigabe. | Approve, edit or skip – nothing is sent before you approve. |

**6 · Honest proof.** Shot `home.proof.report`.

| Element | Deutsch | English | From |
| --- | --- | --- | --- |
| Heading | Was wirkt, messen wir – und sagen es, wenn wir es nicht messen können. | We measure what works – and say so when we cannot. | P1 |
| Tiers | Jede Bestellung nach einer Beratung bekommt eine Zuordnungsstufe: Direkt, Beraten & gekauft oder Beraten, anderes gekauft. | Every order after advice gets an attribution tier: Direct, Advised and bought, or Advised, bought other. | P1 |
| Control group | Ob {{product_name}} Ihren Umsatz steigert, zeigt nur der Vergleich mit einer Kontrollgruppe. Ist Ihr Shop dafür zu klein, steht im Bericht: „Hier nicht in sinnvoller Zeit messbar“. | Whether {{product_name}} raises your revenue shows only in a comparison with a control group. If your shop is too small for that, the report says: "Not measurable here in useful time". | P2 |
| Results, while `proof.json` is empty | Ergebnisse aus der Pilotphase veröffentlichen wir, sobald sie ein Urteil haben – mit Methode, Zeitraum und Kontrollgruppe. | We publish pilot results once they have a verdict – with method, period and control group. | P1 |

Preview builds show the placeholders `[[ERGEBNIS: proof.json]]` and `[[ZITAT: testimonials.json]]`; production builds fail on them (WEB-011). While `testimonials.json` has no entry with written permission, a production build renders no quote block and no placeholder. From the first entry, one quote renders below the proof part with name, shop and role (WEB-013).

**7 · Built for shops in Europe.** S1–S6 are the six sentences of the statement of [`41`](./41-privacy-security.md) 4.4, from `compliance.eu_statement`; all six always appear together.

| Item | Deutsch | English |
| --- | --- | --- |
| Heading | Für Shops in Europa gebaut | Built for shops in Europe |
| Daten · Data | S1 | S1 |
| Server · Servers | S2 | S2 |
| KI · AI | S3 | S3 |
| E-Mail · E-mail | S4, then: Neue Abonnenten bestätigen standardmäßig per Double-Opt-in; jede Einwilligung wird mit Text und Zeitpunkt nachgewiesen. | S4, then: By default, new subscribers confirm by double opt-in; every consent is recorded with its text and time. |
| Datenschutz eingebaut · Privacy built in | Den Auftragsverarbeitungsvertrag schließen Sie in der App ab. Löschungen, Auskünfte und Exporte erledigt {{product_name}} mit Nachweis. | You conclude the data processing agreement in the app. {{product_name}} handles erasures, access requests and exports with evidence. |
| Was nicht in unserer Hand liegt · Outside our control | S5 and S6, with links „Alle Unterauftragsverarbeiter“ / "All sub-processors" and „Sicherheit im Detail“ / "Security in detail" | S5 and S6, same links |

**8 · Integration.** Heading „Ohne Code eingebunden, in wenigen Tagen live“ / "No code to add, live within days", because install minutes are not measured yet. Body: the five sentences of [`20`](./20-onboarding.md) 7.3 as written, from the catalog entry the app uses; sentence 2 from P2. Sentence 1 is the key that `distribution` selects (4.3). `onboarding.integration.s4` is listed in `apps/site/claims-allow.json` (4.15), because it only points to the EU statement (SEC-013) and claims nothing itself.

**9 · Pricing teaser.** „Preise“ / "Pricing": cards for Free, Start, Grow and Scale with price and conversations from `plans.json`; „Enterprise ab {price}“ / "Enterprise from {price}"; „Alle Preise je 30 Tage, zzgl. MwSt. Nur für Unternehmen.“ / "All prices per 30 days, excl. VAT. For businesses only."; from P2 „Die Kundenanalyse ist in jedem Tarif kostenlos.“ / "The Customer X-ray is free on every plan."; link „Alle Tarife vergleichen“ / "Compare all plans".

**10 · FAQ.** Each entry is a `<details>` element.

| # | Question · answer (Deutsch) | Question · answer (English) | From |
| --- | --- | --- | --- |
| F1 | Brauche ich einen Entwickler? – Nein. Sie schalten den Berater mit einem Klick im Theme-Editor ein; Ihr Theme-Code bleibt unverändert. Bei der Einrichtung prüft {{product_name}} Ihre Shopseiten und zeigt den nächsten Schritt, falls etwas fehlt. | Do I need a developer? – No. You switch the advisor on with one click in the theme editor; your theme code stays unchanged. During set-up, {{product_name}} checks your shop pages and shows the next step if something is missing. | P1 |
| F2 | Was passiert mit den Daten meiner Kunden? – Sie bleiben Verantwortlicher; wir verarbeiten in Ihrem Auftrag nach dem Auftragsverarbeitungsvertrag. Wo das geschieht, steht auf der Seite Sicherheit. Mit den Daten Ihres Shops trainieren wir keine KI-Modelle. | What happens to my customers' data? – You remain the controller; we process on your behalf under the data processing agreement. Where this happens is on the security page. We train no AI models on your shop's data. | P1 |
| F3 | Schickt die KI Mails ohne meine Freigabe? – Nein. Jede persönliche Mail braucht die Freigabe eines Teammitglieds und geht nur an Kunden mit Einwilligung. | Does the AI send mails without my approval? – No. Every personal mail needs a staff member's approval and goes only to customers who consented. | P2; rewritten before P4 |
| F4 | Was, wenn der Berater etwas Falsches sagt? – Er stützt seine Antworten auf Ihren Katalog, Ihre Richtlinien und das Beratungswissen, das Sie veröffentlicht haben. Fehlt ihm eine Antwort, sagt er das und bietet die Übergabe an Ihr Team an. Welche Wünsche offen blieben und nach welchen Produkten gefragt wurde, die Sie nicht führen, zeigt Ihnen der Wochenbericht; jedes Gespräch können Sie nachlesen. From P3: Offene Fragen sammelt {{product_name}} für Sie; Ihre Antwort nutzt der Berater danach. | What if the advisor says something wrong? – It bases its answers on your catalog, your policies and the knowledge you published. If it lacks an answer, it says so and offers a handover to your team. Your weekly digest shows which needs stayed unmet and which products people asked for that you do not carry; you can read every conversation. From P3: {{product_name}} collects open questions for you; the advisor then uses your answer. | P1 |
| F5 | Ersetzt {{product_name}} mein Newsletter-Tool? – Nein. Newsletter bleiben in Ihrem Newsletter-Tool; {{product_name}} sendet einzelne, persönliche Mails nach Ihrer Freigabe. From P3: Zielgruppen und Ereignisse kann es an Ihr Newsletter-Tool übergeben. | Does {{product_name}} replace my e-mail tool? – No. Newsletters stay in your tool; {{product_name}} sends single personal mails after your approval. From P3: it can hand audiences and events to your tool. | P2 |
| F6 | Welche Sprachen und Länder? – Der Berater spricht Deutsch und Englisch. `unlisted`: In der Pilotphase richten wir Shops mit Sitz in diesen Ländern ein: {countries}. `listed`: {{product_name}} steht Shops mit Sitz in diesen Ländern offen: {countries}. Weitere Länder folgen, sobald ihre Rechtstexte geprüft sind. | Which languages and countries? – The advisor speaks German and English. `unlisted`: during the pilot phase we set up shops based in these countries: {countries}. `listed`: {{product_name}} is open to shops based in these countries: {countries}. Further countries follow once their legal texts are reviewed. | P1 |
| F7 | Wie schnell bin ich startklar? – Den Berater sehen Sie in wenigen Tagen in Ihrem Shop. From P2: Die Kundenanalyse sehen Sie am Tag der Installation. Mails an Kunden gehen erst, wenn Sie die Rechtstexte bestätigt haben. | How soon can I start? – You see the advisor in your shop within days. From P2: you see the Customer X-ray on the day you install. Mails to customers start only after you confirm the legal texts. | P1 |
| F8 | Kann ich kündigen und meine Daten mitnehmen? – Ja. Sie wechseln jederzeit in den kostenlosen Tarif oder deinstallieren die App; bezahlte Tarife laufen je 30 Tage. Den Export erhalten Sie in jedem Tarif kostenlos. 28 Tage nach der Deinstallation löschen wir die Daten Ihres Shops. Sicherungskopien laufen danach innerhalb von 35 Tagen aus. | Can I cancel and take my data with me? – Yes. You can move to the Free plan or uninstall the app at any time; paid plans run per 30 days. Export is free on every plan. 28 days after uninstalling, we delete your shop's data. Backup copies then expire within 35 days. | P1 |

**11 · Final call to action.**

| State | Deutsch | English |
| --- | --- | --- |
| `unlisted` | Sehen Sie {{product_name}} mit Ihrem eigenen Sortiment. · 30 Minuten per Video, auf Deutsch oder Englisch. · Button „Demo vereinbaren“ | See {{product_name}} with your own catalog. · 30 minutes by video, in German or English. · Button "Book a demo" |
| `listed` | Installieren Sie {{product_name}} und sehen Sie, wie oft Ihre Kunden erneut bei Ihnen kaufen. · Primary and secondary button of section 4.3 | Install {{product_name}} and see how often your customers buy from you again. · Primary and secondary button of section 4.3 |

### 4.5 Pricing page

Parts in order (WEB-017):

| # | Part | Source | Shown |
| --- | --- | --- | --- |
| 1 | Heading „Preise“ / "Pricing"; „Ein fester Preis je Tarif, ohne Umsatzbeteiligung. Alle Preise je 30 Tage, zzgl. MwSt. Nur für Unternehmen.“ / "One fixed price per plan, no revenue share. All prices per 30 days, excl. VAT. For businesses only." | `site.json` | Always |
| 2 | Interval switch „Je 30 Tage · Jährlich“ / "Per 30 days · Yearly": a radio group; without JavaScript both prices show | `annual` | `billing.annual` |
| 3 | Plan cards Free, Start, Grow, Scale, Enterprise: name, revenue band in the form of `billing.band` („Für 500.000 € bis 3 Mio. € Jahresumsatz (netto)“ / "For €500,000 to €3M yearly revenue (net)"), price, conversations, AI mails, button | `plans.json`, `billing.json` | Always |
| 4 | „Kostenlos: Ihre Kundenanalyse“ / "Free: your Customer X-ray" – „Die Kundenanalyse wertet Ihre eigenen Bestellungen aus und zeigt, wie oft Ihre Kunden erneut bei Ihnen kaufen. Sie ist in jedem Tarif enthalten.“ / "The Customer X-ray analyses your own orders and shows how often your customers buy from you again. It is included in every plan." Shot `pricing.xray` | `site.json` | From P2 |
| 5 | Plan helper | Below | Always |
| 6 | Comparison table | `comparison` | Always |
| 7 | The definition of a conversation (`billing.conversation_definition`) and the limit steps (`billing.limit_steps`) | `billing.json` ([`22`](./22-billing.md) 7) | Always |
| 8 | Top-ups: size, price, limit per plan | `top_ups`, `top_up_limits` | `billing.self_service` |
| 9 | FAQ, then the final call to action of section 4.4 | `site.json` | Always |

Prices use the money formatter („149 €“, "€149"; „ab 2.000 €“, "from €2,000"). No savings percentage, because 30-day cycles against a year invite miscounting; no "most popular" badge, because no data supports one.

| Plan button | Before `billing.self_service` | After |
| --- | --- | --- |
| Free | Primary button of section 4.3 | Install button |
| Start, Grow, Scale | „Demo vereinbaren“ / "Book a demo" | „{plan} wählen“ / "Choose {plan}" → `install_url`; the plan is chosen in the app |
| Enterprise | „Enterprise anfragen“ / "Ask about Enterprise" → contact page, topic `enterprise` | Same |

**Comparison table.** A `<table>` with row headers; labels from `billing.features.*` and `billing.allowances.*`; ✓ and „–“ carry hidden text „enthalten“ / "included" and „nicht enthalten“ / "not included". Below 1,024 px it scrolls sideways with a sticky first column. Rows come from a pure `comparisonTable(plans, { phase, interval })` in `packages/plans`, shared with the plan screen and help centre; an allowance row takes the phase of the feature that uses it.

**Plan helper.** A script island over pure functions in `packages/plans` (WEB-020):

1. `planForYearlyRevenue(revenueMinor, currency, plans)`: the self-service plan whose `revenue_band_eur` holds the value; below every band Start with `below_bands`; above Scale's band Scale with `enterprise_hint`. [`20`](./20-onboarding.md)'s `recommendPlan` calls it after annualising.
2. `planForConversations(perPeriod, plans)`: the lowest self-service plan whose conversations allowance covers `visits × rate / 1,000`; above Scale, Scale with `enterprise_hint`.
3. The result is the later of both plans in `plans.json` order.

| Element | Deutsch | English |
| --- | --- | --- |
| Heading | Welcher Tarif passt zu meinem Shop? | Which plan fits my shop? |
| Input 1 | Jahresumsatz Ihres Shops in Euro, netto | Your shop's yearly revenue in euros, net |
| Input 2, only with a rate | Besuche pro Monat | Visits per month |
| Result | Empfehlung: {plan} für {price} je 30 Tage, zzgl. MwSt. | Recommendation: {plan} at {price} per 30 days, excl. VAT. |
| Reason | Ihr Umsatz liegt im Bereich, für den {plan} gedacht ist. · Ihre Besuche brauchen voraussichtlich das Kontingent von {plan}. | Your revenue is in the range {plan} is made for. · Your visits will probably need the allowance of {plan}. |
| `below_bands` | Start ist für Shops ab {min} Jahresumsatz gedacht; Sie können auch mit dem kostenlosen Tarif beginnen. | Start is made for shops from {min} a year; you can also begin on the Free plan. |
| `enterprise_hint` | Ab {max} Jahresumsatz sprechen Sie uns auf Enterprise an. · „Enterprise anfragen“ | From {max} a year, ask us about Enterprise. · "Ask about Enterprise" |
| Note | Ihre Angaben bleiben in Ihrem Browser. | Your entries stay in your browser. |
| `noscript` | Den Umsatzbereich jedes Tarifs zeigt die Tabelle. | The table shows each plan's revenue range. |

**FAQ.** Values in braces come from `plans.json` and `billing.json`: `{definition}` is `billing.conversation_definition`, `{free_features}` is `billing.free_features.<phase>` ([`22`](./22-billing.md) 7).

| # | Deutsch | English | Shown |
| --- | --- | --- | --- |
| P1 | Wie wird abgerechnet? – Über Ihre Shopify-Rechnung, je 30 Tage; ein eigenes Zahlungsmittel brauchen Sie nicht. Alle Preise verstehen sich zzgl. MwSt. | How am I billed? – Through your Shopify bill, per 30 days; you need no separate payment method. All prices are excl. VAT. | Always (O7 d) |
| P2 | Was zählt als Gespräch? – {definition} Nicht als Gespräche gezählt werden Tests, erkannte automatische Zugriffe und „Ausprobieren“ in der App. Probeberatungen haben in jedem Tarif ein eigenes Kontingent (siehe Tabelle). | What counts as a conversation? – {definition} Not counted as conversations: tests, detected automated traffic and "Try it" in the app. Rehearsals have their own allowance on every plan (see table). | Always |
| P3 | Was passiert, wenn das Kontingent aufgebraucht ist? – Bei {notice} sagen wir Bescheid. Bei 100 % antwortet der Berater weiter jedem, spricht aber niemanden von sich aus an. Es folgt ein Puffer von {grace}, den wir nie berechnen. Danach erhalten neue Besucher nur die Übergabe an Ihr Team; laufende Gespräche gehen weiter. | What happens when the allowance is used up? – At {notice} we tell you. At 100 % the advisor keeps answering everyone but starts no conversation itself. A buffer of {grace} follows, which we never charge. After it, new visitors get only a handover to your team; open conversations continue. | Always |
| P4 | Was ist eine KI-Mail? – Eine Mail an einen Kunden, deren Text {{product_name}} geschrieben hat und die der Versanddienst angenommen hat. Entwürfe, Testmails, abgelehnte und selbst geschriebene Mails zählen nicht; Letztere senden Sie auch nach Verbrauch weiter. | What is an AI mail? – A mail to a customer whose text {{product_name}} wrote and that the sending service accepted. Drafts, test mails, refused mails and mails you write yourself do not count; you can send your own even when AI mails are used up. | From P2 |
| P5 | Kann ich aufstocken? – Ja, in der App: {size} Gespräche für {price} oder {size} KI-Mails für {price}, auf Wunsch automatisch mit einer Obergrenze pro Monat. | Can I top up? – Yes, in the app: {size} conversations for {price} or {size} AI mails for {price}, automatically if you wish, with a monthly cap. | `billing.self_service` |
| P6 | Kann ich den Tarif wechseln? – Ja, jederzeit in der App. Beim Wechsel in einen kleineren Tarif werden keine Daten gelöscht. | Can I change plans? – Yes, at any time in the app. Moving to a smaller plan deletes no data. | Always |
| P7 | Was ist kostenlos? – Der kostenlose Tarif hat kein Enddatum. Er enthält {free_features}. | What is free? – The Free plan has no end date. It includes {free_features}. | Always |
| P8 | Gibt es eine Testphase? – Ja. Bei der Inbetriebnahme testen Sie {plan} {days} Tage lang, mit bis zu {conversations} Gesprächen und {ai_mails} KI-Mails, einmal je Shop. | Is there a trial? – Yes. When you go live, you try {plan} for {days} days, with up to {conversations} conversations and {ai_mails} AI mails, once per shop. | `billing.trial` |
| P9 | Was bietet Enterprise? – Enterprise ist für Shops ab {min} Jahresumsatz oder mit eigenen Anforderungen an Vertrag und Betrieb, ab {price} je 30 Tage nach Vereinbarung. | What does Enterprise offer? – Enterprise is for shops from {min} a year or with their own contract and operating needs, from {price} per 30 days by agreement. | Always |
| P10 | Ich habe mehrere Shops. – Wie viele Shops ein Tarif umfasst, zeigt die Tabelle. Jeder weitere Shop kostet {share} des Tarifpreises; Kontingente werden nicht zusammengelegt. | I run several shops. – The table shows how many shops a plan covers. Each further shop costs {share} of the plan price; allowances are not pooled. | `billing.extra_shops` |

### 4.6 Trust page

| Part | Content | Source |
| --- | --- | --- |
| Statement | S1–S6 verbatim and a diagram: shop → servers → AI → mail, with the boundary „Nicht in unserer Hand“ / "Outside our control" | `compliance.eu_statement`, register |
| Sub-processors · measures | Company, role and locations per active entry; one line per measure; links to both pages | Register, measures file |
| Certificates | Providers' certificates only, with holder, scope, check date and the label „Zertifikat des Anbieters“ / "Provider's certificate" | Register field `certificates` |
| AI | AI label for shoppers; no training on shop data (PRD-004); no storage at the AI provider (SEC-014) | `site.json` |
| Your rights | Agreement in the app; free export; no exit fee; purge 28 days after uninstall; 30 days' notice of changes with a right to object (TRU-063) | `site.json` |
| Not claimed · contact | The list below · `security@{{domain}}` and the security policy | `site.json`, `company.json` |

| Not claimed | Deutsch | English |
| --- | --- | --- |
| 1 | Wir haben keine eigene Zertifizierung. | We hold no certification of our own. |
| 2 | Wir behaupten nicht, dass kein US-Unternehmen beteiligt ist. | We do not claim that no US company is involved. |
| 3 | Über Shopify, Ihre eigenen Werkzeuge und die Postfächer Ihrer Kunden sagen wir nichts zu. | We promise nothing about Shopify, your own tools or your customers' mailboxes. |
| 4 | Wir geben keine Rechtsberatung. | We give no legal advice. |
| 5 | Eine Umsatzwirkung nennen wir nur, wenn eine Kontrollgruppe sie zeigt. | We state an effect on revenue only when a control group shows it. |

The parts AI and Your rights (`site.json`; reviewed by the lawyer with the terms, 4.7):

| Part | Deutsch | English |
| --- | --- | --- |
| AI | Besucher Ihres Shops sehen in jedem Gespräch, dass sie mit einer KI sprechen. Mit den Daten Ihres Shops trainieren wir keine KI-Modelle. Der KI-Anbieter speichert keine Gesprächsinhalte und trainiert nicht damit. | Visitors to your shop see in every conversation that they are talking to an AI. We train no AI models on your shop's data. The AI provider keeps no conversation content and does not train on it. |
| Your rights | Den Vertrag zur Auftragsverarbeitung schließen Sie in der App. Ihre Daten exportieren Sie jederzeit kostenlos; eine Gebühr für den Ausstieg gibt es nicht. 28 Tage nach der Deinstallation löschen wir die Daten Ihres Shops; Sicherungskopien laufen nach spätestens 35 Tagen aus. Einen neuen Vertragsstand oder einen neuen Unterauftragsverarbeiter kündigen wir 30 Tage vorher an; Sie können widersprechen. | You conclude the data processing agreement in the app. You can export your data at any time free of charge; there is no exit fee. 28 days after you uninstall, we delete your shop's data; backup copies expire after 35 days at the latest. We announce a new agreement version or a new sub-processor 30 days before it applies; you can object. |

### 4.7 Legal pages

Every version of a contract document (terms, processing agreement, measures, sub-processor list) stays online at `<page path>/v<N>` with the comparison „Was sich ändert“ / "What changes"; the current page links its archive ([`31-docs.md`](./31-docs.md) 4.13).

| Page | Required content | Source | Lawyer |
| --- | --- | --- | --- |
| Imprint | § 5 DDG: company, legal form, address, representatives, e-mail and a second fast contact, register and number, VAT id (field list to verify) | `company.json` | Once, before P1 |
| Privacy policy (website and accounts) | Controller `{{company}}`, `privacy@{{domain}}`; delivery without request logs; cookieless counting; requests (fields, purpose, basis, retention, mail senders); security reports; staff accounts, memberships, sign-in and sessions ([`21-auth.md`](./21-auth.md): data, basis Art. 6(1)(b), retention, `audit_log` 24 months, IP-hash rotation); billing state via Shopify; support requests and the support mailbox provider ([`31-docs.md`](./31-docs.md)); AI-literacy acknowledgements (TRU-067); notification and incident mails; security logs and incident handling; recipients from the register; rights, among them the objection to processing under Art. 6(1)(f); supervisory authority (O36 d) | Site document | Yes |
| Terms (B2B) | Scope, plans by reference to the pricing page, billing through Shopify, availability, acceptable use and the right to pause sending or suspend the service for a breach, with notice and reason ([`17-messaging.md`](./17-messaging.md) 4.11, [`10-shopify-app.md`](./10-shopify-app.md) section 5), liability, Data Act switching, law, binding language; drafted by the lawyer | Contract document | Yes |
| Data processing agreement | The generic version [`15`](./15-trust.md) renders; concluded in the app (TRU-062) | Contract document | Yes |
| Measures · sub-processors | [`41`](./41-privacy-security.md) 4.7 from the Annex 2 file · active and planned entries, announced changes with both dates, version history, Atom feed | Measures file · register | With the agreement |
| Security policy | Scope, contact, acknowledgement within 3 working days, publication after the fix and within 90 days, safe harbour, no bounty ([`41`](./41-privacy-security.md) 4.18) | Site document | Yes, safe harbour |
| Accessibility statement | WCAG 2.2 AA status, known gaps, contact, date; links to the widget and app statements (DOC-022) | Site document | No |

Contract documents are versions in `packages/modules/trust/legal/` (DOC-032 to DOC-034); the site renders the current one and links the archive. Site documents live in `apps/site/src/content/legal/<lang>/` with `version`, `valid_from` and `lawyer_review` front matter. Default: German is binding, and English pages say so (to verify with the lawyer).

### 4.8 Demo and contact flow

| Field | Demo | Contact |
| --- | --- | --- |
| Name; business e-mail | Required | Required |
| Shop URL | Required | Optional |
| Company's country: served countries or „Anderes Land“ / "Other country" | Required | — |
| Revenue band (from `plans.json`); what you sell; e-mail tool; preferred times | Optional | — |
| First interest (advisor, follow-up mails, both, unsure); call language | Required | — |
| Topic: sales, enterprise, privacy, security, press, partnership, other | — | Required |
| Message, at most 2,000 characters | Optional | Required |
| Honeypot, hidden from people and assistive technology | Empty | Empty |

| Form copy | Deutsch | English |
| --- | --- | --- |
| Name; e-mail; shop URL | Name · Geschäftliche E-Mail-Adresse · Adresse Ihres Shops (URL) | Name · Business e-mail address · Your shop's address (URL) |
| Country | Sitz Ihres Unternehmens · the served countries · Anderes Land | Where your company is based · the served countries · Other country |
| Revenue band | Jahresumsatz (netto) · Unter {min} · one option per plan band in the form of `billing.band` ([`22`](./22-billing.md) 7) | Yearly revenue (net) · Below {min} · one option per plan band |
| What you sell; times | Was verkaufen Sie? · Wunschtermine | What do you sell? · Preferred times |
| E-mail tool | Ihr Newsletter-Tool · Klaviyo · Shopify Email · Mailchimp · Brevo · CleverReach · rapidmail · Anderes · Keines | Your e-mail tool · Klaviyo · Shopify Email · Mailchimp · Brevo · CleverReach · rapidmail · Other · None |
| First interest; call language | Was interessiert Sie zuerst? · Berater · Persönliche Mails · Beides · Noch offen · Sprache des Gesprächs · Deutsch · Englisch | What interests you first? · Advisor · Personal mails · Both · Not sure yet · Language of the call · German · English |
| Topic | Thema · Vertrieb · Enterprise · Datenschutz · Sicherheit · Presse · Partnerschaft · Sonstiges | Topic · Sales · Enterprise · Privacy · Security · Press · Partnership · Other |
| Message; optional fields; button | Nachricht (höchstens 2.000 Zeichen) · (optional) · Anfrage senden | Message (at most 2,000 characters) · (optional) · Send request |

No consent box, no newsletter. Under the button: „Wir verwenden Ihre Angaben nur, um Ihre Anfrage zu beantworten. Details: Datenschutz.“ / "We use your details only to answer your request. Details: privacy policy."

1. On first focus the form fetches a challenge and solves it in a worker.
2. `edge` checks contract, solution and buckets; a filled honeypot gets `202` and nothing is stored.
3. `site.submitRequest` runs under the internal shop (`shops.is_internal`), encrypts the personal fields with its key, stores `email_hash` and enqueues `site.request.notify`.
4. The answer is `202 { ref }`; the thank-you path carries no personal data.
5. The job sends `site_request_ack`, skipped when one went to the same `email_hash` within 24 hours, and `site_request_team` with reference and console link only.
6. An operator replies from `hello@{{domain}}` and sets the status in the ops console.

| Auto-reply | Deutsch | English |
| --- | --- | --- |
| Subject | Ihre Anfrage bei {{product_name}} ({ref}) | Your request to {{product_name}} ({ref}) |
| Body | Guten Tag, vielen Dank für Ihre Anfrage. Wir antworten Ihnen innerhalb eines Arbeitstags (Montag bis Freitag) von der Adresse hello@{{domain}}. | Hello, thank you for your request. We will reply within one business day (Monday to Friday) from hello@{{domain}}. |
| Demo | Im ersten Gespräch zeigen wir {{product_name}} mit Ihrem Sortiment und klären, ob es zu Ihrem Shop passt. | In the first call we show {{product_name}} with your catalog and check whether it fits your shop. |
| Country not served | Für Shops aus Ihrem Land ist {{product_name}} noch nicht verfügbar; Ihre Fragen beantworten wir trotzdem gern. | {{product_name}} is not yet available for shops from your country; we are still glad to answer your questions. |
| Closing | Freundliche Grüße – Ihr {{product_name}}-Team | Kind regards – the {{product_name}} team |

The reply uses the page's language and the service footer of [`17`](./17-messaging.md). It never repeats name or message, so a forged request cannot carry someone else's text. Questions about an installed shop are pointed to „Support kontaktieren“ in the app (DOC-041).

### 4.9 Comparison pages [P3]

Default: first „{{product_name}} oder ein allgemeiner KI-Chat?“ / "{{product_name}} or a general AI chat?"; a page per named product only after a lawyer has reviewed comparative-advertising rules (to verify). Each cell has a public source and check date; „Stand: {date}“ / "As of {date}" is visible; the other product's strengths are named; no logos. Front matter: `checked_at`, `sources`, `lawyer_review`, `review_due` (90 days); WEB-047 drops a page after 120 days.

### 4.10 Brand tokens

OPEN (owner, O5): name, logo, domain. Default: tokens. `packages/ui/tokens/brand.json` holds `product_name`; `wordmark` (SVG, light and dark); `mark` (SVG on a 24 × 24 grid: favicon and the widget's product mark, WGT-034); `app_icon`; light and dark colours (`bg`, `surface`, `surface-2`, `text`, `text-muted`, `border`, `accent`, `accent-contrast`, `focus`, `success`, `warning`, `danger`), text pairs at least 4.5:1 in CI; `font.sans`, one self-hosted variable WOFF2 under the SIL Open Font License (Default: Inter, by ADR); radius, spacing and type scale; the social-image template. Until O5 the wordmark is the name in `font.sans` with a neutral blue accent.

### 4.11 Technology and counting

- Astro, static output; Starlight and Pagefind only for the paths of [`31`](./31-docs.md). Islands are plain TypeScript; ALTCHA loads only on form pages.
- The `site` container of [`40`](./40-infrastructure.md) serves files, logs no requests and answers `/readyz`. Hashed assets are cached for a year; HTML is revalidated.
- Headers on `www`: `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.{{domain}}; worker-src 'self' blob:; form-action 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'`; HSTS; `Referrer-Policy: strict-origin-when-cross-origin`; `X-Content-Type-Options: nosniff`; a `Permissions-Policy` denying camera, microphone and geolocation; never `Set-Cookie`.
- Counting: an own script under 1 KB sends `path`, `utm_source`, `utm_medium`, `utm_campaign`, `referrer_origin` and, for events, `event` and `placement` by `sendBeacon` to `www.{{domain}}/a/`, which Caddy forwards to Umami ([`40`](./40-infrastructure.md)). It is silent under `navigator.globalPrivacyControl` or `doNotTrack`; Caddy drops requests with `Sec-GPC: 1` or `DNT: 1`. Events: `install_click`, `demo_click`, `demo_request_sent`, `contact_request_sent`; placements: `header`, `hero`, `pricing_card`, `helper`, `faq`, `final`.

### 4.12 Findability

Titles read „{page} · {{product_name}}“. `x-default` points to English, the language of visitors outside German-speaking countries. JSON-LD: `Organization` and `WebSite` everywhere; `SoftwareApplication` with one `Offer` per plan (`priceCurrency` EUR, `valueAddedTaxIncluded: false`) on home and pricing; `FAQPage`; `BreadcrumbList` on legal and comparison pages; never `Review` or `AggregateRating`. Social images (1200 × 630) come from the brand template. Production `robots.txt` allows all and names the sitemap index.

### 4.13 Budgets

| Measure (mobile, simulated, in CI) | Budget |
| --- | --- |
| Lighthouse performance · accessibility · best practices · findability | ≥ 95 · 100 · ≥ 95 · 100 |
| Largest contentful paint · layout shift · blocking time | ≤ 1.8 s · ≤ 0.02 · ≤ 100 ms |
| JavaScript per page, compressed | ≤ 15 KB; form pages ≤ 40 KB |
| CSS · fonts · home first view | ≤ 25 KB · ≤ 2 files and 120 KB · ≤ 500 KB |
| Requests to other hosts | 0 |

Accessibility: WCAG 2.2 AA; keyboard tests for header, switches, helper, forms and FAQ; targets at least 24 × 24 px; reduced motion honoured; colour scheme from `prefers-color-scheme` only, so nothing is stored. Tooling: [`42`](./42-quality.md).

### 4.14 Screenshots

`docShot` takes them in end-to-end tests on the fixture shops of `packages/testing` (DOC-007, DOC-008), as `apps/site/src/assets/shots/<id>/<lang>-<scheme>.png` with a manifest; the build serves AVIF and WebP in `<picture>` with dark sources and fixed dimensions. Ids: `home.hero.advisor`, `home.module.<module>` (seven), `home.desk.review`, `home.proof.report`, `pricing.xray`, `listing.<n>`. Alt texts are catalog keys.

### 4.15 Content model and copy changes

| Content | Where | Checks |
| --- | --- | --- |
| Short copy | `packages/i18n/<lang>/site.json`, keys `site.<page>.<section>.<element>` | Parity, glossary, ICU syntax, tokens |
| Claim excerpts | `site.claims.*`, whole sentences of `compliance.eu_statement` | Verbatim match |
| Site documents · contract documents | `apps/site/src/content/legal/<lang>/` · `packages/modules/trust/legal/` | Front matter · DOC-032 |
| Comparison pages | `apps/site/src/content/compare/<lang>/<slug>.md` | WEB-047 |
| Data | `apps/site/src/data/{company,proof,testimonials,redirects}.json` | Zod schemas |
| Listing | `apps/site/src/content/listing/<lang>.md` | Length limits |

Claims lint (WEB-012) words: „Deutschland“, „EU“, „Europ“, „Server“, „Rechenzentr“, „gehostet“, „DSGVO-konform“, „US“, „Drittland“; "Germany", "EU", "Europe", "server", "data centre", "hosted", "GDPR-compliant", "US", "third country". Other keys may contain them only when `apps/site/claims-allow.json` lists them with reviewer and date, such as „Für Shops in Europa gebaut“ and the "not claimed" list. A second lint refuses a figure with % or a currency in `site.home.*`, `site.trust.*` and `site.compare.*`.

A change is a pull request with both languages; a model may draft, a fluent person reviews. CI runs lints, budgets, axe, links and the sitemap diff; staging shows a `noindex` preview; the founder approves, plus the lawyer where section 4.7 says so; production deploys the same image.

### 4.16 App Store listing

`apps/site/src/content/listing/{en,de}.md`: name, tagline, description, features, screenshot captions, screencast script, support address, privacy-policy URL. Derived from the landing copy; claims only `de`, `en` and the served countries. Field limits, image sizes and plan display are to verify at build time; review rules: [`10`](./10-shopify-app.md).

### 4.17 PoC reference

The PoC had no public site. Rules it taught: format numbers and dates through one formatter, never ad hoc; hand-made screenshots drift, so generate them; a privacy text must describe the processing that happens, and a contact mailbox needs a rule for deadlines and access. Files: `src/lib/admin-format.mjs`, `src/lib/admin-datetime.mjs`, `docs/screenshots/`, `docs/ANWALTSDOSSIER.md` (F-05).

## 5. Data

**`site_requests`** — a tenant table whose rows belong only to the internal shop, so encryption, RLS and erasure work unchanged: `shop_id`, `id`, `ref` (8 characters), `kind` (`demo`, `contact`), `locale`; `name`, `email`, `message`, `sells`, `preferred_times` (pii, encrypted); `email_hash`, `shop_url`, `country_code`, `revenue_band` (`below`, `start`, `grow`, `scale`, `enterprise`), `email_tool` (`klaviyo`, `shopify_email`, `mailchimp`, `brevo`, `cleverreach`, `rapidmail`, `other`, `none`; both the default of section 10, O43 h), `interest`, `call_language`, `topic`; `status` (`new`, `answered`, `closed`, `spam`); `operator_note` (no personal data); `created_at`, `last_activity_at`. Retention (WEB-035) runs in the nightly `site.retention.run`; `erasePerson` finds rows by `email_hash`. Counters: `rate_limit_buckets` ([`21`](./21-auth.md)). All else is files (section 4.15).

## 6. Interfaces

| Interface | Rule |
| --- | --- |
| `GET api.{{domain}}/v1/site/challenge` | `edge`; CORS only for `https://www.{{domain}}`; bucket `site.challenge` (`ip_hash`, 30 per hour); an ALTCHA challenge |
| `POST api.{{domain}}/v1/site/requests` | `edge`; same CORS; contract `SiteRequest` in `packages/contracts`; buckets `site.request` (`ip_hash`, 5 per hour, 20 per day) and `site.request.email` (`email_hash`, 3 per day); `202 { ref }`; errors `validation_failed`, `challenge_required`, `rate_limited` |
| Module `packages/modules/site` | `submitRequest`, `listRequests`, `getRequest`, `setRequestStatus`, `eraseRequests` |
| Jobs · event | `site.request.notify`, `site.retention.run` · `site.request.received` (`kind`, `locale`, `country_code`) |
| Templates ([`17`](./17-messaging.md)) | `site_request_ack` (service footer); `site_request_team` (staff, no personal data) |
| Ops console ([`19`](./19-admin-app.md)) | `/requests`: a list without personal data; a detail needs a typed reason and is audited (ADM-046) as `data.personal.read` in `platform_audit_log`, target `site_request` |
| Alert · files · commands | `site.state_mismatch` · `/site-state.json`, `/a/` · `pnpm site:build`, `pnpm site:check` (the lints of section 4.15), `pnpm docs:shots` |

## 7. User interface

The pages of section 4 are the interface, tested at 360, 768, 1,024 and 1,440 px in light and dark.

| State | Deutsch | English |
| --- | --- | --- |
| Sending | Wird gesendet … | Sending … |
| Thank-you page | Danke. Wir antworten Ihnen innerhalb eines Arbeitstags (Montag bis Freitag); eine Bestätigung ist unterwegs. | Thank you. We will reply within one business day (Monday to Friday); a confirmation is on its way. |
| Invalid address | Bitte geben Sie eine gültige E-Mail-Adresse ein. | Please enter a valid e-mail address. |
| Required field | Bitte füllen Sie dieses Feld aus. | Please fill in this field. |
| Invalid shop URL | Bitte geben Sie die Adresse Ihres Shops an, zum Beispiel ihr-shop.de. | Please enter your shop's address, for example your-shop.com. |
| Message too long | Höchstens 2.000 Zeichen. | At most 2,000 characters. |
| `rate_limited` | Zu viele Anfragen. Bitte versuchen Sie es später erneut oder schreiben Sie an hello@{{domain}}. | Too many requests. Please try again later or write to hello@{{domain}}. |
| API unreachable; `noscript` | Das Formular ist gerade nicht verfügbar. Schreiben Sie uns an hello@{{domain}}. | The form is not available right now. Write to us at hello@{{domain}}. |
| 404 | Diese Seite gibt es nicht. · Startseite · Preise · Hilfe | This page does not exist. · Home · Pricing · Help |

## 8. Privacy, security and failure behaviour

- **Visitors.** `{{company}}` is controller for the site. No cookie, storage, third-party request or fingerprint; counting keeps no address and honours GPC and DNT. The lawyer words the legal bases.
- **Requests.** Few fields, encrypted, deleted on schedule; no personal data in the team mail, logs, metrics or URLs; operator access is audited.
- **Security.** The headers of section 4.11; ALTCHA, honeypot and buckets on both routes; CI scans the build output for key patterns; `security.txt` (WEB-029).

| Failure | Behaviour |
| --- | --- |
| `api` or database down | Pages work; forms show the mail fallback of section 7 |
| Mail provider down | `site.request.notify` retries ([`17`](./17-messaging.md)); the request stays `new` |
| Umami down | Counts are lost; pages are unaffected |
| Invalid `plans.json`; missing translation, shot or lawyer review | The build fails; the last site stays live |
| A mirror differs from the database | `site.state_mismatch` after 24 hours |

## 9. Acceptance checks

1. A production build fails on an unresolved token, a one-language key, a missing shot, a `[[` placeholder, a missing lawyer review and a claims-lint hit.
2. An `unlisted` build contains no `apps.shopify.com` link; a `listed` build with another `install_url` fails.
3. Every page answers 200 in both languages with canonical and `hreflang` links; a path dropped from the last sitemap answers 301.
4. An end-to-end run over all pages records no cookie, storage write or request to another host.
5. A changed price in a test `plans.json` changes cards, teaser, table, JSON-LD and helper with no other edit.
6. With `phase: 'P1'` the Desk section, F3, F5, the X-ray block and integration sentence 2 are absent; with `'P2'` they appear.
7. The helper answers Start with the `below_bands` note for €80,000, Grow for €1.2M and Scale with the Enterprise hint for €20M, without a network request.
8. A valid request stores one encrypted row and one job; a repeat within 24 hours gets no second auto-reply; a honeypot hit stores nothing; a sixth request from one address in an hour gets `rate_limited`.
9. The auto-reply body holds neither name nor message; the team mail holds no address.
10. Landing and trust page show the six statement sentences verbatim; a changed `compliance.eu_statement` changes both.
11. Under `Sec-GPC: 1` nothing reaches `/a/`.
12. Every page meets section 4.13 in both languages and colour schemes.
13. A database `billing.trial` that differs from the site for 24 hours raises `site.state_mismatch`.

## 10. Open points

- OPEN (owner, O5): name, logo, domain, company. Default: tokens (section 4.10).
- OPEN (owner): prices public during the pilot phase. Default: yes, because [`22`](./22-billing.md) fixes them and cost is the first question.
- OPEN (owner, O14): the reply promise. Default: one business day.
- OPEN (owner): a hosted EU scheduler for demo slots. Default: none; one would first need a register entry and an ADR.
- OPEN (owner): the options of the demo form's revenue band and e-mail tool (`site_requests.revenue_band`, `email_tool`). Default: the key of the plan whose `revenue_band_eur` holds the band (`start`, `grow`, `scale`, `enterprise`) or `below`; `klaviyo`, `shopify_email`, `mailchimp`, `brevo`, `cleverreach`, `rapidmail`, `other`, `none`.
- OPEN (owner): pilot results and quotes. Default: only with a verdict and written permission.
- OPEN (owner): „in fünf Minuten“ in the integration heading. Default: not before [`20`](./20-onboarding.md) measures the median install time.
- OPEN (owner, with the lawyer): German as binding language; the comparison pages.

Changes other chapters must make:

- [`20`](./20-onboarding.md): replace „alle Daten bleiben in der EU“ / "all data stays in the EU" in 7.3 sentence 4 (SEC-013); hold the five sentences as catalog keys; call `planForYearlyRevenue`.
- [`22`](./22-billing.md): own `comparisonTable`, `planForYearlyRevenue` and `planForConversations` in `packages/plans`; map each allowance to the feature that sets its phase.
- [`41`](./41-privacy-security.md): the catalog key `compliance.eu_statement`; the measures as a data file; register field `certificates`; a processing record for website requests; a register entry for the `hello@{{domain}}` mailbox before first use (O36 b).
- [`15`](./15-trust.md): a render of the generic agreement for `/avv`. [`31`](./31-docs.md): terms, agreement, measures and sub-processors among its legal documents.
- [`17`](./17-messaging.md): the two templates. [`19`](./19-admin-app.md): ops screen `/requests`. [`21`](./21-auth.md): a `www` column in the header table; CORS and buckets for `/v1/site/*`.
- [`40`](./40-infrastructure.md): rule `site.state_mismatch`; Caddy drops `/a/` under GPC or DNT; `{{domain}}` → `www`.
- [`01`](./01-foundation.md): registry entries for surface `site`, the module, `site_requests`, jobs and event. [`12`](./12-widget.md): the product mark's link target. [`10`](./10-shopify-app.md): `install_url` and listing fields.

Foundation conflicts: the English help centre sits at `/help`, outside the `/en/` prefix (DOC-001), solved by a redirect; a static site cannot read database flags, solved by mirrors and an alert.

To verify at build time: the listing URL and limited visibility; Shopify's badge rules; listing limits and plan display; UTM parameters in listing analytics; Umami's reduced payload with GeoIP off; ALTCHA's accessibility and size; VAT wording on Shopify's bill; the § 5 DDG field list; comparative-advertising rules.
