# LogSift

Log search and triage for small teams.

Entrant / team name: Northloop Studio (@northloop-studio)

We built LogSift so a small team can send its log lines to one place, search them fast, and see what failed first. A lead engineer at a team of 2 to 50 people is the person we had in mind. That person finds failures late today and checks four or five screens to work out what happened.

## What it does

- A public demo workspace with sample data. No sign in needed to look.
- Search with time range, level, service and text filters, plus a detail view for each line.
- An overview with events per hour, the error rate, the top error messages, and events by service.
- One saved search and one alert rule per project, with a firing history in the app.
- A pricing view with a usage estimate, and a waitlist. No payment is taken.

## Live app and demo video

- Live app: [pending, added when the app is deployed]
- Demo video: [pending]

## How we built it

We built LogSift with React and TypeScript on the front end and AWS Amplify Gen 2 on the back end: Amplify Hosting, Amplify Auth for email and password sign in, Amplify Data (AppSync with DynamoDB on demand) for storage, and two Lambda functions, one for ingest and one for the scheduled alert check. The aws-amplify skill from the AWS Agent Toolkit is installed in this repo (.agents/skills and .claude/skills) and was used for a Gen 2 review of the backend definition and the deployment configuration; one authorization change on the LogEvent model came out of that review. The step log and the review are kept in docs/proof/.

Architecture in short:

```text
Browser -> Amplify Hosting serves the React app
Browser -> AppSync for projects, search, saved searches, alerts, waitlist
Browser -> Cognito for sign in sessions
Sender  -> POST /v1/logs with a project key -> Ingest Lambda
             -> hash the key, scrub each event, validate, write
Scheduler (every 5 minutes) -> Alert Lambda
             -> counts matching events, writes a firing when a rule passes
```

No query runs without a project filter. That is the core safety rule of the design.

## Run it locally

Prerequisites: Node 20 or later.

```bash
npm install
npm run dev      # local demo, sample data included, no AWS account needed
npm test         # unit tests for ingest, scrub, search, overview and alerts
npm run build    # type check and production build
```

To work on the Amplify backend sandbox you need an AWS account and the Amplify sandbox command from the Amplify docs. The local demo does not need one.

## Send your first log line

```bash
curl -X POST https://example.invalid/v1/logs \
  -H "Authorization: Bearer YOUR_PROJECT_KEY" \
  -H "Content-Type: application/json" \
  -d '[{"timestamp":"2026-12-24T12:00:00Z","level":"error","service":"api","message":"database write timeout on orders table","fields":{"status":500}}]'
```

A project key is shown once when a project is created. We store a SHA-256 hash of the key and a short prefix for display, never the full key.

## Event shape

| Field | Notes |
|---|---|
| timestamp | ISO 8601 time the event happened |
| level | One of debug, info, warn, error, fatal |
| service | The part of your app that wrote the line |
| message | The log line, up to 8 KB, longer lines are cut and marked |
| fields | Extra key and value pairs, such as status or durationMs |

## Limits and honest notes

- 1 MB per request and 200 events per batch.
- Search runs inside one project and one time range. Text search matches on the message text in the returned set. We do not claim it scales to millions of lines.
- Alert rules check every five minutes on the backend.
- Before storage, we replace common secret shapes in log lines with a fixed marker: bearer tokens, private key blocks, common cloud key shapes, and password or token values. Scrubbing is a safety net, not a promise.
- The demo data is synthetic. We wrote it for a fictional shop app with services called web, api, jobs and mail.
- Running cost at demo volume sits inside the AWS free tier. The full cost table is in the Builder Center article for this entry.

## Licence

MIT. See LICENSE.
