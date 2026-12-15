# Flowstate Production Dashboard

One place where everyone on the Flowstate team can see whether Flowstate is working, how it is growing, and what the system has already fixed for itself. The dashboard watches Flowstate's outside services, records what happens in a standard event log, and alerts the team when something needs a person.

> **Status:** for build. Based on *Requirements v3.0* (16 November 2026), which replaces v1 and v2.
> Specific values (thresholds, timings, alert channel, sign-in method) are starting values, to be confirmed with the team during the build.
>
> **Changes since v3:** no UK or EU data residency rule (NFR-4); days run in Sydney time and times show in each viewer's own time zone (FR-11.3); a tech stack section.
>
> **Hosting decided (2 December 2026):** the dashboard runs on **Google Cloud Run** and stores its data in **Supabase** (Postgres), both in Sydney. See [Hosting: Google Cloud Run + Supabase](#hosting-google-cloud-run--supabase). The earlier prototype code has been removed; the build starts again from this README.
>
> **Visitors from Cloudflare Web Analytics, not GA4 (decided 15 December 2026):** Flowstate has no Google Analytics set up. Cloudflare Web Analytics is free, already on our Cloudflare account, and sets no cookies, so the website needs no consent banner. Its figures arrive within minutes rather than 2 to 48 hours. GA4 can still be added later for marketing analysis without the dashboard depending on it.

## Contents

- [Principles](#principles)
- [Scope](#scope)
- [Glossary](#glossary)
- [Data providers](#data-providers)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Hosting: Google Cloud Run + Supabase](#hosting-google-cloud-run--supabase)
- [Event log: OCEL 2.0](#event-log-ocel-20)
- [Requirement format](#requirement-format)
- [Business requirements](#business-requirements)
- [Functional requirements](#functional-requirements)
- [Non-functional requirements](#non-functional-requirements)
- [Traceability from v1](#traceability-from-v1)

## Principles

| ID  | Principle                                                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P-1 | **Report what was fixed before what is broken.** Problems the system resolved itself are shown first, as reassurance. Only problems that need a person interrupt anyone. |
| P-2 | **Read-only.** The dashboard observes and never changes the systems it watches.                                                                                          |
| P-3 | **Totals, not people.** Only aggregate numbers about customers are collected or shown.                                                                                   |
| P-4 | **Independent.** The dashboard keeps working when Flowstate is down, because that is when it matters most.                                                               |
| P-5 | **Plain words.** Every status and event is readable without technical knowledge.                                                                                         |

## Scope

### In scope

- A main page with status lights, key numbers, a self-healing headline and an events feed.
- Detail pages for Cloudflare (traffic and visitors), Render, GitHub and Clerk.
- A synthetic checker running every minute from outside Flowstate's own infrastructure.
- A dashboard-owned store holding the OCEL 2.0 event log and metric history.
- Alerts when a service goes Red and when it recovers, and a weekly summary email.
- Sign-in for team members on an allow-list.

### Out of scope

| Excluded                                              | Why                                                                                              | Where it goes instead                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Fixing or restarting anything from the dashboard      | The dashboard is read-only (NFR-3). Write access would make it a security risk in its own right. | Render and GitHub consoles                           |
| A full CRM (contacts, pipelines, notes)               | Needs individual customer records, which NFR-4 forbids. A product decision of its own.           | A CRM later, added as a provider (NFR-10)            |
| Data about individual customers                       | Data minimisation under privacy law (NFR-4). Totals answer every question asked.                 | Clerk dashboard, for those with access               |
| In-code performance monitoring (traces, stack traces) | Needs code changes in the app and a different class of tool.                                     | Error tracking or OpenTelemetry later, as a provider |
| Raw log search                                        | High volume and cost. Logs can contain personal data.                                            | Render's log viewer                                  |
| Billing, revenue and payments                         | No payment provider exists yet.                                                                  | Added as a provider when one exists (NFR-10)         |
| Hosting cost monitoring                               | Not requested.                                                                                   | Provider billing pages                               |
| Public status page for customers                      | Different audience and wording.                                                                  | Possible later phase, reusing the same checks        |
| WhatsApp alerts and a mobile app                      | WhatsApp needs a Business API account and approved templates. The web page works on phones.      | Slack or email (FR-12); responsive page (NFR-8)      |
| Data from before go-live                              | Most providers keep limited history.                                                             | History starts when collection starts                |

## Glossary

Every requirement uses these terms with exactly these meanings.

| Term            | Definition                                                                                                                                            |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Team member     | A person on the Flowstate team allow-list. All team members have the same access.                                                                     |
| Service         | Something with its own status light: Website, App and Accounts (Clerk sign-in).                                                                       |
| Component       | A deployable unit on Render (web service, worker, cron job or database). A service can have several.                                                  |
| Provider        | An outside system the dashboard reads from: Cloudflare (including Cloudflare Web Analytics), Render, GitHub, Clerk, plus our own synthetic checker.  |
| Synthetic check | A scripted visit by the dashboard to a page, recording pass or fail and response time, made the way a visitor would.                                  |
| Status          | Green "All good", Amber "Slower than usual", Red "Down", or Grey "Couldn't check right now". Thresholds in FR-1.                                      |
| Incident        | A period during which a service is Amber or Red. It has a start, an end and a resolution.                                                             |
| Self-healed     | An incident that ended without any human action recorded between its start and end (FR-4).                                                            |
| Team-fixed      | An incident that ended after a human action: a manual deploy, a manual restart or a hotfix merge.                                                     |
| Deploy          | A Render deploy of a component. Outcome: live, failed, cancelled or rolled back.                                                                      |
| Uptime          | Percentage of synthetic checks passed in the period. Amber counts as up.                                                                              |
| Visitor         | A visit to the website as counted by Cloudflare Web Analytics. It sets no cookies, so it counts visits, not unique people.                              |
| Sign-up         | A completed account creation in Clerk. A started sign-up is a visit to the sign-up page (Cloudflare Web Analytics).                                   |
| Active user     | A signed-in person who opened the app in the period.                                                                                                  |
| Event           | A single timestamped fact stored in the event log, such as "deploy went live".                                                                        |
| Metric          | A number sampled over time, such as CPU % or requests per minute.                                                                                     |
| Period          | The window chosen in the period picker: today, last 7 days or last 30 days. Days run in Sydney time (Australia/Sydney), the main operating time zone. |

## Data providers

What each provider can deliver decides how it is collected. Webhooks push events to us within seconds; polling means we ask on a timer.

| Provider                 | Data used                                                       | Method                                       | Frequency                         | History kept by provider | Constraints                                                                       |
| ------------------------ | --------------------------------------------------------------- | -------------------------------------------- | --------------------------------- | ------------------------ | --------------------------------------------------------------------------------- |
| Synthetic checker (ours) | Up or down, response time, page content correct                 | We run it                                    | Every 60 s, 2 regions             | n/a (we store it)        | Must run outside Flowstate's infrastructure                                       |
| Render                   | Component status, deploys, restarts, CPU, memory, response time | Webhooks for events; API polling for metrics | Seconds (events); 5 min (metrics) | Limited                  | Webhooks need the Pro plan or higher                                              |
| GitHub                   | PRs opened and merged, merges to the deploy branch, CI results  | Webhooks; API for catch-up                   | Seconds                           | Full repository history  | Read-only token or GitHub App                                                     |
| Clerk                    | Sign-ups, active users                                          | Webhooks (via Svix); API for counts          | Seconds                           | Users kept; events not   | Duplicates possible, so processing must be idempotent. No feed for failed log-ins |
| Cloudflare               | Requests, 5xx errors, delivery time, blocked threats            | GraphQL Analytics API polling                | Every 5 min                       | At least 31 days         | 300 queries per 5 min                                                             |
| Cloudflare Web Analytics | Visits, sources (referrers), top pages, sign-up funnel "started" | GraphQL Analytics API polling (same token)   | Every 5 min                       | Plan-dependent           | Counts visits, not unique people (no cookies). Shares the 300 queries per 5 min   |

### Webhook support

| Service            | Webhooks?                                                         | What it would tell us                                                   | What it takes                                                                   |
| ------------------ | ----------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| GitHub             | Yes, on every plan, including free                                | Code changes opened and merged, merges to the live branch, test results | Someone with admin rights on each repository switches it on                     |
| Clerk              | Yes                                                               | New sign-ups, sign-ins, account changes. Not failed log-ins (FR-9.3).   | Switched on in the Clerk dashboard. No code change in the app.                  |
| Render             | Yes, but only on the Pro plan or higher                           | New versions going live or failing, crashes, restarts, scaling          | Pro plan. If we stay on a lower plan, Render is checked every 1 minute instead. |
| Cloudflare         | Partly. Only for some alerts, such as attacks, depending on plan. | Attack alerts only. Traffic numbers are not sent.                       | Traffic is checked every 5 minutes                                              |
| Cloudflare Web Analytics | No                                                          | n/a                                                                     | Checked every 5 minutes                                                         |

GitHub and Clerk webhooks cost nothing extra. Render webhooks need the Pro plan if we are not already on it.

## Architecture

### Data collection: hybrid

Use **webhooks** wherever a provider offers them (Render, GitHub, Clerk), and **scheduled polling** where it does not (Cloudflare, Render metrics, synthetic checks). Webhooks work like a doorbell: the provider tells us the moment something happens. Polling is like checking a post box: we ask on a timer.

Events (a deploy, a restart) and levels (CPU, traffic) are different things. Webhooks catch events exactly and instantly; polling suits levels and works with any provider. Neither alone covers all five providers.

**Safety net:** each night the dashboard asks every webhook provider for the day's full event list and adds anything it missed. This gives the speed of push with the completeness of pull.

|               | Normal API call (polling)        | Webhook                      |
| ------------- | -------------------------------- | ---------------------------- |
| Who starts it | We ask the service               | The service tells us         |
| When          | On a timer, e.g. every 5 minutes | The moment something happens |
| How fresh     | Up to one timer interval late    | Within seconds               |

Webhook receivers must:

- Live at a permanent, always-on address hosted outside Flowstate (NFR-2), so messages still arrive when Flowstate is down.
- Verify every message's signature and reject any that isn't signed correctly (NFR-3).
- Ignore duplicates (providers sometimes send the same message twice).
- Be backed by the nightly catch-up, in case a message is lost while the dashboard is offline.

### One store, owned by the dashboard

Everything collected goes into the dashboard's own store, a Supabase Postgres database. The page reads only from that store, so opening it never calls a provider (NFR-7). The app runs on Google Cloud Run and the store on Supabase, both outside Flowstate's Render workspace (NFR-2).

```
                    ┌──────────── Google Cloud Run (Sydney) ────────────┐
 Render ─┐ webhooks │                                                   │
 GitHub ─┼─────────►│  Webhook receivers (verify, de-dupe) ──┐          │
 Clerk  ─┘          │                                        │          │
                    │  Pollers: Cloudflare, Render API ──────┤          │     ┌──────────────┐
 Cloud Scheduler ──►│  Synthetic checks (every minute) ──────┼─────────────►│   Supabase   │
 (timer jobs)       │  Nightly catch-up ─────────────────────┘          │     │  Postgres    │
                    │                                                   │     │  (Sydney)    │
                    │  Dashboard page ◄───────────────────────────────────────│ OCEL events  │
                    │  Alerts / weekly email ◄────────────────────────────────│  + metrics   │
                    └───────────────────────────────────────────────────┘     └──────────────┘
```

Cloud Run scales to zero between requests, so there is no always-running worker. Cloud Scheduler calls the app's own collector endpoints on a timer instead (see [Hosting](#hosting-google-cloud-run--supabase)).

## Tech stack

> **Hosting and store decided:** Google Cloud Run + Supabase. The rest of the stack is proposed and to be confirmed with the team before the build starts.

### Approach: match the Flowstate website

The dashboard uses the same languages and framework as the Flowstate website (`flowstate-website`), rather than a separate stack:

- **One language end to end.** The page, webhook receivers, pollers and synthetic checker are all TypeScript on Node. Anyone who works on the website can work on the dashboard, and there is only one set of tooling to maintain.
- **Design system for free (NFR-9).** We can reuse the website's Tailwind config and Design System V2.3 tokens directly, instead of rebuilding them in another framework.
- **Provider SDKs are strongest in TypeScript.** Svix (Clerk webhooks), Octokit (GitHub) and Cloudflare's GraphQL API all have first-class Node support.
- **Nothing in the requirements needs another language.** OCEL 2.0 analysis tools (for example PM4Py, which is Python) read our OCEL JSON export (NFR-11). We don't need to run them inside the dashboard.

We'd only pick a different language if the people building the dashboard are much stronger in it than in TypeScript. Even then, the cost is a second stack to maintain beside the website, and the design system would have to be rebuilt.

### Components

| Layer                | Choice                                                                            | Same as website?      | Notes                                                                                                           |
| -------------------- | --------------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------- |
| Language             | TypeScript 5                                                                      | Yes                   | Strict mode                                                                                                     |
| Web framework        | SvelteKit 2 + Svelte 5 (runes)                                                    | Yes                   | Server routes also host the webhook endpoints                                                                   |
| Styling              | Tailwind CSS 3 + Flowstate Design System V2.3                                     | Yes                   | Share the website's Tailwind config; light and dark modes follow the device setting                             |
| Icons                | Phosphor (`phosphor-svelte`)                                                    | Yes                   | Every status light gets an icon as well as a word (NFR-12)                                                      |
| Charts               | A Svelte-friendly chart library (e.g. LayerChart or Chart.js)                     | New                   | Sign-ups per day, traffic, CPU and memory                                                                       |
| Runtime              | Node 22 LTS (`adapter-node`) in a container                                     | Website is on Node 20 | Node 20 reached end of life in April 2026; the website should move to 22 as well                                |
| Hosting              | **Google Cloud Run**, region `australia-southeast1` (Sydney)                    | Website uses Render   | Decided. Satisfies NFR-2. Settings in [Hosting](#hosting-google-cloud-run--supabase)                            |
| Store                | **Supabase** Postgres (Free plan), region Oceania (Sydney)                        | New                   | Decided. OCEL 2.0 tables for events and objects, plus a time-series table for metrics; kept for at least 90 days (NFR-6) |
| Database access      | Typed query layer (e.g. Drizzle ORM) over Supabase's connection pooler            | New                   | Schema kept in TypeScript beside the code. Use the pooled connection string, since Cloud Run starts and stops instances |
| Collectors           | Collector endpoints in the same Cloud Run service, called by **Cloud Scheduler**  | New                   | No always-on worker (it would cost about $50 a month). At most 3 timer jobs to stay free                        |
| Webhook verification | Svix (Clerk), HMAC signature checks (GitHub, Render)                              | New                   | Reject invalid signatures and ignore duplicates (NFR-3)                                                         |
| Synthetic checker    | Cloud Scheduler job every minute, checking the 3 Flowstate sites from Sydney      | New                   | One location for now; FR-14.1 asks for 2 (open decision). Also keeps Supabase awake                             |
| Sign-in              | Google accounts (`@flowstate.software`) via an Internal OAuth client             | New                   | Suggested, not yet confirmed (FR-13). Separate from Flowstate's customer Clerk instance                         |
| Alerts               | Slack incoming webhook, with email fallback                                       | New                   | Channel still to be confirmed (FR-12)                                                                           |
| Email                | Transactional email provider                                                      | New                   | Weekly summary (FR-5) and alert fallback                                                                        |
| Heartbeat            | External heartbeat monitor                                                        | New                   | Alerts if the checks stop for more than 5 minutes (NFR-2). Must not run on Cloud Run itself                     |

### Things that must differ from the website

- **Hosting.** The website runs on Render. The dashboard must not run in Flowstate's Render workspace (NFR-2), because it has to stay up when Render is the thing that's down. It runs on Google Cloud Run with its data in Supabase instead.
- **Sign-in.** Flowstate's customers sign in with Clerk, and the dashboard's Accounts light watches that sign-in. If the dashboard used the same Clerk instance for team sign-in, a Clerk outage would lock the team out at the moment they need to look. Team sign-in (FR-13) is suggested to use Google accounts on `@flowstate.software`; still to be confirmed.

## Hosting: Google Cloud Run + Supabase

> **Status:** decided, not deployed yet. Cost figures are estimates until a test deployment confirms them.

### Plan

- **App:** one Cloud Run service in Sydney (`australia-southeast1`) serves the page, the webhook receivers and the collector endpoints.
- **Store:** one Supabase Free project in Oceania (Sydney).
- **Timer:** Cloud Scheduler calls the checks once a minute, checking the 3 Flowstate sites and aiming for about 3 seconds per run. This is also the activity that keeps Supabase Free from pausing.
- **Cost:** expected $0 for processor time and $0 for Supabase, plus a small charge for outbound data (Sydney has no free outbound allowance).
- **Protection:** a budget alert on the billing account, plus a Cloud Run spend cap of about $15 that takes the dashboard offline if reached.

### Cloud Run settings

| Setting               | Value                                 | Why                                                                         |
| --------------------- | ------------------------------------- | --------------------------------------------------------------------------- |
| Billing mode          | Request-based (not always-on)         | Always-on, or Cloud Run Jobs every minute, costs about $50 a month or more  |
| Minimum instances     | 0                                     | Keeping an instance warm is charged even when idle                          |
| Maximum instances     | 3                                     | The default of 100 lets a traffic spike run up costs                        |
| CPU                   | 0.5 vCPU                              | A full vCPU costs about $0.20 a month at 3 s per check, or $11 at 10 s      |
| Cloud Scheduler jobs  | At most 3                             | Each job beyond 3 costs $0.10 a month                                       |
| Stored container builds | Under 0.5 GB (clean up old images)  | About $0.10 per GB a month beyond that                                      |
| Build minutes         | Under 2,500 a month                   | $0.006 a minute beyond that                                                 |

Checks stay inside the free allowance up to an average of about 5.7 seconds per run. If every run took 10 seconds all month, it would cost about $3.

Google's free allowance is shared across the whole billing account, including `fs_journal`.

**About the spend cap:** it covers Cloud Run only and counts usage *before* the free allowance is applied (about $2.50 a month for us). Set too low, it would switch the dashboard off even when the real bill is $0.

### Supabase Free

- No overage bill: when a limit is reached, Supabase restricts the service instead of charging.
- Free projects pause after a period of no activity. The every-minute checks keep it active.
- The 500 MB database limit must hold 90 days of events and metrics (NFR-6). Keep metric rows lean and watch database size after go-live.
- If Free isn't enough, the fallback is Supabase Pro (about $25 a month). Neon Free was ruled out: its allowance would run out after about 17 days at this workload.

### Open decisions

1. **Sydney storage.** Some personal data (team allow-list, refused sign-ins, NFR-4) would be stored outside the UK. Is the team happy with that, given the data processing agreements below?
2. **Checking locations.** One location (Sydney) for now, while FR-14.1 asks for 2.
3. **Team sign-in.** Google accounts on `@flowstate.software` are suggested (FR-13).
4. **Supabase owner.** Who owns the Supabase account and organisation?
5. **Paid fallback.** If Supabase Free isn't enough, do we pay for Pro (about $25 a month)?

### Setup checklist

- [ ] Create the Google Cloud project `fs-dashboard-dev` under the `flowstate.software` organisation and link billing.
- [ ] Create a `dashboard-devs` group, add the team, and give it developer access to this project only.
- [ ] Set up an Internal OAuth sign-in client for the dashboard, and company accounts for anyone who needs one.
- [ ] Create the Flowstate Supabase organisation with one free project in Oceania (Sydney), and invite the team.
- [ ] Set a budget alert, and a Cloud Run spend cap of about $15.
- [ ] Put Google's and Supabase's data processing agreements in place (NFR-4).
- [ ] Do a test deployment and confirm the real cost against the estimates above.
- [ ] Turn on Cloudflare Web Analytics for `flowstate.software` (Cloudflare: Analytics & Logs → Web Analytics). This adds a small measuring script to the live website.
- [ ] Create the read-only Cloudflare token: Zone → Analytics → Read, Zone → Firewall Services → Read, and Account → Account Analytics → Read (for Web Analytics), limited to `flowstate.software`. Store it as the `cloudflare-api-token` secret, and note the Zone ID.

### How we use Google Cloud

Project `fs-dashboard-dev-516405`, region `australia-southeast1` (Sydney) for everything that runs or stores data.

**Rule: nothing goes live that can spend money without the team agreeing first.** Every step below is chosen to stay at $0, except the every-minute checks, agreed on 15 December 2026 at an estimated 10 to 20 cents a month for outbound data.

#### Services

| Service | Used for | Why it stays at $0 |
| ------- | -------- | ------------------ |
| Cloud Run | Two services from the same image: `dashboard` (the page, behind Google sign-in) and `dashboard-collect` (timer endpoints, private) | Request-based billing, scale to 0, 0.5 vCPU; free allowance covers our use |
| Identity-Aware Proxy (IAP) | Google sign-in in front of `dashboard`, team only (FR-13, interim) | Free; strangers are stopped before they reach Cloud Run |
| Cloud Build | Builds the container, run in Sydney | Free for the first 2,500 build minutes a month; logs go to Cloud Logging only, so no log bucket |
| Artifact Registry | `dashboard` Docker repository (Sydney) | Cleanup rule keeps the 2 newest images, well under the free 0.5 GB |
| Secret Manager | Database URLs, webhook secrets, API tokens, sign-in client secret | Free for 6 active secret versions and 10,000 reads a month |
| Cloud Scheduler | Calls `/collect/*` on a timer | Free for 3 jobs per billing account. `collect-minute` is live |
| Logging and Monitoring | App logs and error alerts | Free allowance is 50 GiB of logs a month per project |

Not used: Cloud SQL (Supabase is the store), Pub/Sub, BigQuery, always-on instances, Cloud Run Jobs, Container Registry (being retired by Google).

#### Service accounts

| Account | Can do | Used by |
| ------- | ------ | ------- |
| `dashboard-run` | Read the `database-url` secret only | Both Cloud Run services |
| `dashboard-scheduler` | Call `dashboard-collect` only | Cloud Scheduler jobs |

The default compute account has Editor on the whole project, so the dashboard never runs as it.

#### Who can reach what

| Service | Address | Who gets in |
| ------- | ------- | ----------- |
| `dashboard` | https://dashboard-xo6wdb4qoq-ts.a.run.app | Anyone on the IAP access list, after Google sign-in: `dashboard-devs`, Michael, Ian |
| `dashboard-collect` | https://dashboard-collect-xo6wdb4qoq-ts.a.run.app | Only callers with the Cloud Run Invoker role: `dashboard-scheduler` and the project owners |

- **Opening the dashboard:** go to the `dashboard` address in a browser and sign in with your `@flowstate.software` account. Strangers are stopped at Google's sign-in, so they can't add traffic or cost.
- **Adding someone:** add them to the `dashboard-devs` group, or give them the IAP role directly:

  ```powershell
  gcloud iap web add-iam-policy-binding --region australia-southeast1 --resource-type=cloud-run --service=dashboard --member=user:NAME@flowstate.software --role=roles/iap.httpsResourceAccessor
  ```

- **Why two services:** IAP set directly on Cloud Run rejects machine tokens (like Cloud Scheduler's) addressed to the service URL. It only accepts them for an allowlisted OAuth client, which has to be created by hand in the console. A second, private copy without IAP avoids that.
- **IAP needs:** the IAP service agent (`service-228489611248@gcp-sa-iap.iam.gserviceaccount.com`) has Invoker on `dashboard`.
- **Still to come:**
  - **`/webhooks/*`:** provider webhooks can't sign in to Google, so they'll go to `dashboard-collect` made public, protected by signature checks (Svix for Clerk, HMAC for GitHub and Render) and duplicate filtering. At that point `/collect/*` must verify the `dashboard-scheduler` token itself.
  - **Refused sign-ins:** IAP doesn't record these in our database, which FR-13 asks for.

#### Timers: 3 Scheduler jobs at most

| Job | Schedule | Does | State |
| --- | -------- | ---- | ----- |
| `collect-minute` | Every minute (`* * * * *`, Sydney time) | POST `/collect/minute`: synthetic checks of the 3 sites. Later, every minute also Render deploys (FR-7.3); on minutes divisible by 5, also Cloudflare (traffic, threats, Web Analytics), Render metrics and Clerk counts | **Live** |
| `collect-hourly` | Every hour | At 02:00 Sydney time, the nightly catch-up. Mondays at 08:00, the weekly email. Could instead run from `collect-minute` at those times, saving a job | Not created |
| (spare) | | Kept free | |

`collect-minute` calls `dashboard-collect`, signs in as `dashboard-scheduler`, sends `Content-Type: application/json` (SvelteKit rejects form-type POSTs from other sites), and doesn't retry, so a failed run costs nothing extra. Each run sends a little data out of Sydney, which has no free outbound allowance: an estimated 10 to 20 cents a month.

To pause or resume the checks:

```powershell
gcloud scheduler jobs pause collect-minute --location australia-southeast1
```

```powershell
gcloud scheduler jobs resume collect-minute --location australia-southeast1
```

The same checks can still run from a laptop with `npm run checks`. Both use `src/lib/server/checks.js`.

#### Build and deploy

```powershell
gcloud builds submit --region australia-southeast1 --config cloudbuild.yaml --gcs-source-staging-dir gs://fs-dashboard-dev-516405-build-src/source
```

This builds the image in Sydney, pushes it to Artifact Registry and deploys it to both Cloud Run services with the settings above. Both must always run the same image: the cleanup rule keeps only the 2 newest. The staging bucket is in Sydney and deletes uploads after a day. Database migrations are run separately with `DATABASE_MIGRATION_URL`, never when the app starts.

The service reads `DATABASE_URL` from the `database-url` secret. `/health` answers `ok` without touching the database, so a deploy can be checked without a database query.

#### Cost protection

- [ ] Budget alert on the billing account at $1, with emails at 50%, 90% and 100%. **Needs billing access (Ian).**
- [ ] Cloud Run spend cap of about $15, once `dashboard-collect` is made public for webhooks. It counts usage before the free allowance (about $2.50 a month for us), so it can't go much lower.
- [x] Maximum 3 instances (`dashboard`) and 1 (`dashboard-collect`), startup CPU boost off, image cleanup rule, one Scheduler job with no retries.
- Google's free allowance is shared with `fs_journal` on the same billing account. If `fs_journal` uses a lot of Cloud Run or Artifact Registry, our use is no longer free. Ian can check this in Billing.

#### Monitoring

- Cloud Logging for app errors.
- The heartbeat (NFR-2) must run outside Google Cloud, so it still alerts if Google Cloud is down.

## Event log: OCEL 2.0

Every event is stored in [OCEL 2.0](https://www.ocel-standard.org/) (Object-Centric Event Log), the open standard from the process-mining community. Each event is linked to every object it involved, such as a deploy, commit, pull request, component or incident. This lets the log be analysed indefinitely with standard tools, for example "which merges led to incidents?".

Metrics are kept in a separate time-series table. Only threshold crossings, such as "CPU over 90% for 5 minutes", become events.

| Object type                   | Example events                                         |
| ----------------------------- | ------------------------------------------------------ |
| `service`                   | status changed, incident opened, incident closed       |
| `component`                 | server failed, server restarted, scaled                |
| `deploy`                    | deploy started, build failed, deploy live, rolled back |
| `pull_request` / `commit` | PR opened, PR merged, CI passed, CI failed             |
| `check`                     | check passed, check failed                             |
| `incident`                  | opened, self-healed, team-fixed, alert sent            |
| `signup_period`             | sign-ups counted (aggregate only, no individuals)      |

## Requirement format

Each functional requirement has a **user story** (who and why), numbered **EARS** statements (what the system shall do), and a **Gherkin** acceptance scenario (how we prove it). Every statement must be **SMART**: specific, measurable, achievable, relevant and time-bound.

| EARS pattern       | Template                                                                  |
| ------------------ | ------------------------------------------------------------------------- |
| Ubiquitous         | The dashboard shall &lt;response&gt;.                                     |
| Event-driven       | When &lt;trigger&gt;, the dashboard shall &lt;response&gt;.               |
| State-driven       | While &lt;state&gt;, the dashboard shall &lt;response&gt;.                |
| Unwanted behaviour | If &lt;unwanted condition&gt;, then the dashboard shall &lt;response&gt;. |
| Optional feature   | Where &lt;feature is included&gt;, the dashboard shall &lt;response&gt;.  |

## Business requirements

| ID   | Business requirement                                                                              | Measure of success                                                                  |
| ---- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| BR-1 | One page where any team member can see whether Flowstate is working, without technical knowledge. | A team member can answer "is everything OK?" within 10 seconds of opening the page. |
| BR-2 | Find out when something breaks or an update goes wrong before customers notice.                   | Every Red status is alerted within 2 minutes.                                       |
| BR-3 | See how Flowstate is growing: visits, sign-ups and app use.                                       | Trends visible for today, 7 and 30 days, compared with the previous period.         |
| BR-4 | Early warning of suspicious activity, such as attacks or repeated log-in attempts.                | Blocked attacks shown within 15 minutes. Failed log-ins.                            |
| BR-5 | Track potential and actual customers from sign-up data until a CRM is added.                      | Sign-up counts and funnel shown; no individual records held.                        |
| BR-6 | Show what the system fixed by itself, so the team spends effort only where needed.                | Every closed incident classified as self-healed or team-fixed.                      |
| BR-7 | Keep a permanent, analysable record of operational events.                                        | All events stored in OCEL 2.0 and exportable.                                       |

## Functional requirements

### Main page

#### FR-1 Status lights

*As a team member, I want a traffic light for each service, so that I can see at a glance whether Flowstate is working.*

- **FR-1.1** The dashboard shall show one status light for each service: Website, App and Accounts.
- **FR-1.2** When all synthetic checks for a service pass and its response time is within target, the dashboard shall show Green "All good".
- **FR-1.3** When a service's 95th-percentile response time exceeds 2 seconds over 5 minutes, or checks fail from only one region, the dashboard shall show Amber "Slower than usual".
- **FR-1.4** When 3 consecutive checks fail from all regions, the dashboard shall show Red "Down".
- **FR-1.5** The dashboard shall show one plain-English sentence beside each light explaining its status.
- **FR-1.6** If no check result has been received for a service for more than 2 minutes, then the dashboard shall show Grey "Couldn't check right now".

> v1 had a light for "customer tracking". It is not a running service, so it becomes key numbers (FR-2) and the Clerk section (FR-9). The Accounts light covers whether sign-in works.

```gherkin
Feature: Status lights
  Scenario: Website goes down
    Given the Website status is Green
    When 3 consecutive synthetic checks of the Website fail from all regions
    Then the Website light shows Red "Down"
    And the sentence beside it says when the problem started
```

#### FR-2 Key numbers

*As a team member, I want the main numbers in everyday words with a trend, so that I can see whether Flowstate is growing.*

- **FR-2.1** The dashboard shall show: visitors today, new sign-ups this week, active users today, and uptime this month.
- **FR-2.2** The dashboard shall show beside each number its percentage change from the same period last week, with an up or down arrow.
- **FR-2.3** Withdrawn (15 December 2026). It labelled GA4 figures "provisional" while GA4 could still revise them. Cloudflare Web Analytics figures are final within minutes.

```gherkin
Feature: Key numbers
  Scenario: Sign-ups up on last week
    Given 40 sign-ups were recorded last Monday to Wednesday
    And 50 sign-ups have been recorded this Monday to Wednesday
    When a team member opens the main page on Wednesday
    Then "New sign-ups this week" shows 50 with "up 25% on last week"
```

#### FR-3 Events feed

*As a team member, I want a plain-English list of recent events, so that I know what changed and when.*

- **FR-3.1** The dashboard shall list events newest first, each with time, a plain-English sentence and an outcome tag: Fixed automatically, Fixed by team, Open, or Info.
- **FR-3.2** When an event is recorded, the dashboard shall show it in the feed within 1 minute.
- **FR-3.3** The feed shall include deploys, incidents opened and closed, merges to the deploy branch, and blocked-attack spikes.

```gherkin
Feature: Events feed
  Scenario: New version goes live
    Given PR 123 has been merged to the deploy branch
    When Render reports the deploy as live at 14:02
    Then the feed shows "A new version of the app went live at 14:02 (PR 123)" tagged Info
```

#### FR-4 Self-fixed problems headline

*As a team member, I want to see which problems fixed themselves, so that I know where no action is needed and trust the system.*

- **FR-4.1** When an incident closes, the dashboard shall classify it as Self-healed if no human action (manual deploy, manual restart or hotfix merge) was recorded between its start and end, and otherwise as Team-fixed.
- **FR-4.2** The dashboard shall show at the top of the main page a headline for the selected period, such as "3 problems fixed themselves, 0 need attention".
- **FR-4.3** If the same component self-heals more than 3 times in 24 hours, then the dashboard shall raise an Amber warning for that service.
- **FR-4.4** Self-healing is detected for crash restarts, failed deploys that never went live, autoscaling during traffic spikes, blocked attacks and brief check failures.

```gherkin
Feature: Self-healed incidents
  Scenario: App crashes and restarts itself
    Given the App status is Green
    When Render reports "server failed" at 03:12
    And Render reports "server available" at 03:13
    And no team member deployed or restarted anything in between
    Then the incident is classified as Self-healed
    And the feed shows "The app restarted itself after a crash at 03:12. Back in 1 minute."
    And no alert is sent
```

#### FR-5 Weekly summary email

*As a team member, I want a short weekly email, so that I stay informed without opening the dashboard.*

- **FR-5.1** When it is Monday 09:00 Sydney time, the dashboard shall email the weekly summary to the team distribution list.
- **FR-5.2** The summary shall list, in this order: problems fixed automatically, problems still open, key numbers with trends, and number of deploys.

```gherkin
Feature: Weekly summary
  Scenario: Summary is sent
    Given it is Monday 09:00 Sydney time
    Then each person on the distribution list receives the summary
    And its first section is "Fixed automatically this week"
```

### Detail pages

#### FR-6 Website traffic (Cloudflare)

*As a team member, I want to see traffic, errors, speed and blocked attacks, so that I can judge the website's health.*

- **FR-6.1** The dashboard shall show, for the selected period: requests, percentage of responses that were errors (5xx), median delivery time, and number of threats blocked.
- **FR-6.2** The dashboard shall poll Cloudflare every 5 minutes and stay within 300 queries per 5 minutes.
- **FR-6.3** When blocked threats in a 15-minute window exceed 10 times the 7-day average, the dashboard shall add a feed event tagged Fixed automatically.

```gherkin
Feature: Cloudflare traffic
  Scenario: Attack blocked
    Given the 7-day average is 20 blocked threats per 15 minutes
    When 1,240 threats are blocked in 15 minutes
    Then the feed shows "1,240 suspicious requests blocked. Site unaffected." tagged Fixed automatically
```

#### FR-7 Servers and deploys (Render)

*As a team member, I want to see each component's state, its deploy history and its load, so that I can see whether updates worked.*

- **FR-7.1** The dashboard shall show each Render component with its status, CPU %, memory % and response time.
- **FR-7.2** The dashboard shall show deploy history for the selected period with start time, end time, outcome and linked PR.
- **FR-7.3** When Render reports a deploy event, the dashboard shall record it within 1 minute (webhook), or within 2 minutes where Render is polled.

```gherkin
Feature: Deploy history
  Scenario: Failed deploy
    Given component "app-web" is running version A
    When a deploy of version B ends with outcome "failed"
    Then deploy history shows version B as Failed
    And the App light stays Green while version A keeps running
```

#### FR-8 Code changes (GitHub)

*As a team member, I want each deploy linked to the code change behind it, so that I know what changed when something breaks or improves.*

- **FR-8.1** The dashboard shall show, for the selected period, pull requests opened and merged, and merges to the deploy branch.
- **FR-8.2** When a Render deploy starts, the dashboard shall link it to the merged PR with the same commit SHA.
- **FR-8.3** The feed shall show each linked deploy as one event, such as "PR 123 merged, deployed 14:02, healthy".

```gherkin
Feature: Merge-to-deploy link
  Scenario: Merge triggers deploy
    Given PR 123 is merged to the deploy branch as commit abc123
    When Render starts a deploy of commit abc123
    Then the deploy is linked to PR 123
    And the feed shows one combined event for the merge and the deploy
```

#### FR-9 Accounts (Clerk)

*As a team member, I want sign-up and usage numbers, so that I can track growth and potential customers.*

- **FR-9.1** The dashboard shall show, for the selected period: new sign-ups, active users, and sign-ups per day as a chart.
- **FR-9.2** The dashboard shall store sign-ups as counts per period only, never individual users.
- **FR-9.3** Where a source of failed log-in data is agreed, the dashboard shall show failed log-in attempts per hour and flag more than 20 per hour as Amber.

```gherkin
Feature: Sign-ups
  Scenario: New account created
    Given 12 sign-ups have been recorded today
    When Clerk reports a new user created
    Then "new sign-ups today" shows 13
    And no name or email address is stored
```

#### FR-10 Visitors (Cloudflare Web Analytics)

*As a team member, I want to know where visitors come from and how many finish signing up, so that I can see what drives growth.*

- **FR-10.1** The dashboard shall show, for the selected period: top 5 traffic sources, top 10 pages, and the sign-up funnel (started versus completed, with conversion %).
- **FR-10.2** The dashboard shall poll Cloudflare Web Analytics every 5 minutes, within the shared limit of 300 queries per 5 minutes (FR-6.2).

```gherkin
Feature: Sign-up funnel
  Scenario: Funnel conversion
    Given Cloudflare Web Analytics reports 200 visits to the sign-up page in the last 7 days
    And Clerk reports 50 completed sign-ups in the same period
    Then the funnel shows 200 started, 50 completed, 25% conversion
```

### Everywhere

#### FR-11 Period picker

*As a team member, I want to choose the time period, so that I can compare short- and long-term trends.*

- **FR-11.1** The dashboard shall offer three periods: today, last 7 days and last 30 days, defaulting to today.
- **FR-11.2** While a period is selected, every number, chart and list on the page shall use that period.
- **FR-11.3** The dashboard shall show every time in the viewer's own time zone (the team is in Sydney and Bangkok) and label it, for example "14:02 AEDT".

```gherkin
Feature: Period picker
  Scenario: Switch to 30 days
    Given the main page shows today's figures
    When a team member selects "Last 30 days"
    Then all numbers and the feed update to the last 30 days within 1 second
```

#### FR-12 Alerts

*As a team member, I want to be told quickly when a service goes down and when it recovers, so that I can act before customers notice, or stand down if it fixed itself.*

- **FR-12.1** When a service's status changes to Red, the dashboard shall send an alert to the alert channel within 2 minutes of the first failed check.
- **FR-12.2** When a Red service returns to Green, the dashboard shall send a recovery message stating the outage duration and whether it was self-healed.
- **FR-12.3** If an incident self-heals within 5 minutes, then the dashboard shall not alert, and shall record it in the feed and weekly summary.
- **FR-12.4** If the alert channel rejects a message, then the dashboard shall retry for up to 15 minutes, then fall back to email.
- **FR-12.5** While a service remains Red, the dashboard shall send at most one reminder every 30 minutes.

```gherkin
Feature: Alerting
  Scenario: Website down, then recovers by itself
    Given the Website status is Green
    When 3 consecutive synthetic checks of the Website fail
    Then an alert is sent to the alert channel within 2 minutes of the first failure
    When the next check passes and no team member acted
    Then a recovery message says "Recovered by itself after 4 minutes"
```

#### FR-13 Access

*As the team, we want only team members to see the dashboard, so that operational data stays internal.*

- **FR-13.1** The dashboard shall allow sign-in only to people on the team allow-list.
- **FR-13.2** If someone not on the allow-list tries to sign in, then the dashboard shall deny access and record the attempt.
- **FR-13.3** The dashboard shall give every signed-in team member the same read-only access.

```gherkin
Feature: Access
  Scenario: Outsider blocked
    Given "someone@example.com" is not on the allow-list
    When they try to sign in
    Then access is denied
    And the attempt is recorded
```

#### FR-14 Synthetic checks

*As a team member, I want the site and app checked every minute the way a visitor would, so that problems are caught even when no one is using Flowstate.*

- **FR-14.1** The dashboard shall check each monitored URL every 60 seconds from at least 2 regions.
- **FR-14.2** A check shall pass only if the page returns success within 10 seconds and contains its expected content.
- **FR-14.3** The dashboard shall record each check's result and response time as an event.

```gherkin
Feature: Synthetic checks
  Scenario: Page loads but is broken
    Given the expected content for the home page is "Flowstate"
    When the home page returns HTTP 200 without the expected content
    Then the check is recorded as failed
```

## Non-functional requirements

| ID     | Quality                                                    | Requirement (EARS)                                                                                                                                                                                                                                                                                                                                                                                 | How it is measured                                             |
| ------ | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| NFR-1  | Up to date                                                 | The dashboard shall show status lights no more than 60 s old and other numbers no more than 15 min old. Each section shall show "Last updated hh:mm".                                                                                                                                                                                                                 | Age of newest data per section, logged every minute            |
| NFR-2  | Independent                                                | The dashboard shall run on hosting separate from Flowstate's Render workspace. If the dashboard's collector stops for more than 5 minutes, then an external heartbeat monitor shall alert the team.                                                                                                                                                                                                | Test: stop Flowstate staging; dashboard stays up and shows Red |
| NFR-3  | Secure                                                     | The dashboard shall use read-only provider credentials, keep them server-side only, use HTTPS, and reject any webhook with an invalid signature.                                                                                                                                                                                                                                                   | Security review; no secret appears in browser traffic          |
| NFR-4  | Private (UK GDPR; Australian Privacy Act where it applies) | The dashboard shall store and show aggregate customer data only. It shall store no customer names, emails or IP addresses. The only personal data held is the team allow-list and refused sign-in attempts (FR-13.2). Because the business is registered in the UK, storing these outside the UK (in Sydney, on Google Cloud and Supabase) is an international transfer and needs Google's and Supabase's data processing agreements in place. | Data inventory review before go-live                           |
| NFR-5  | Copes with partial failure                                 | If a provider cannot be reached, then only its section shall show "Couldn't check right now" with the time of the last good data, and all other sections shall keep working.                                                                                                                                                                                                                       | Test: revoke one provider token                                |
| NFR-6  | Keeps history                                              | The dashboard shall keep at least 90 days of events and metrics.                                                                                                                                                                                                                                                                                                                                   | Oldest record in store                                         |
| NFR-7  | Light on providers                                         | Opening the page shall make no calls to providers. Polling shall stay within each provider's published rate limits.                                                                                                                                                                                                                                                                                | Provider API usage dashboards                                  |
| NFR-8  | Fast on phones                                             | The page shall load (largest content painted) in under 2 seconds at the 75th percentile, on a mid-range phone over 4G and on desktop broadband.                                                                                                                                                                                                                                                    | Lighthouse and real-user timing                                |
| NFR-9  | Looks like Flowstate                                       | The dashboard shall follow Flowstate Design System V2.3, and offer light and dark modes following the device setting.                                                                                                                                                                                                                                                                              | Design review against the design system                        |
| NFR-10 | Easy to grow                                               | Where a new provider is added, it shall need only a new adapter that writes events and metrics to the store, with no change to existing pages.                                                                                                                                                                                                                                                     | Adding a test provider in 1 day or less                        |
| NFR-11 | Standard event log                                         | The dashboard shall store every event in OCEL 2.0 and shall export the log in OCEL JSON on request.                                                                                                                                                                                                                                                                                                | Export opens in a standard OCEL tool                           |
| NFR-12 | Accessible                                                 | The dashboard shall meet WCAG 2.2 level AA. Status shall never be shown by colour alone: each light shall also carry its word ("All good", "Down") and an icon.                                                                                                                                                                                                                                    | Automated accessibility check; screen-reader test              |
| NFR-13 | Reliable                                                   | The dashboard and its alerting shall be available at least 99.5% of each calendar month. The dashboard shall send a test alert on the first working day of each month to confirm alerts are delivered.                                                                                                                                                                                             | Heartbeat monitor uptime report; monthly test alert received   |

## Traceability from v1

| v1                                                    | Final (v3)                                                |
| ----------------------------------------------------- | --------------------------------------------------------- |
| BR-1 to BR-5                                          | BR-1 to BR-5, reworded with measures of success           |
| (new)                                                 | BR-6 self-fixed problems; BR-7 permanent event record     |
| FR-1, FR-2, FR-3                                      | FR-1, FR-2, FR-3                                          |
| (new)                                                 | FR-4 self-fixed problems headline                         |
| FR-4 weekly email                                     | FR-5                                                      |
| FR-5 Cloudflare, FR-6 Render                          | FR-6, FR-7                                                |
| (new)                                                 | FR-8 GitHub                                               |
| FR-7 Clerk, FR-8 Google Analytics                     | FR-9, FR-10                                               |
| FR-9 period, FR-10 alerts, FR-11 access, FR-12 checks | FR-11, FR-12, FR-13, FR-14                                |
| NFR-1 to NFR-10                                       | NFR-1 to NFR-10, made measurable                          |
| (new)                                                 | NFR-11 OCEL event log; NFR-12 accessible; NFR-13 reliable |
