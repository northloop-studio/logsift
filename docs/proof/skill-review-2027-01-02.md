# Amplify skill in use: Gen 2 review of the backend and deployment setup

Date: 2027-01-02 (America/New_York). Reviewer: Northloop Studio.
Skill used: aws-amplify, from the AWS Agent Toolkit, installed in this
repo at .claude/skills/aws-amplify and .agents/skills/aws-amplify
(install evidence: skill-install-verification.txt in this folder).

## How the skill routed the work

The skill's first step is generation detection. This project has
amplify/backend.ts and @aws-amplify/backend in package.json, so it is a
Gen 2 project, and only the skill's Gen 2 material applies (its
references/gen2.md index, then the task files it names). The review
followed the two files the index names for this work:
references/gen2-hosting.md for the deployment configuration and the
Gen 2 defaults and pitfalls in references/gen2.md for the backend
definition.

## Checks run, with results

1. Backend registration. The skill's Gen 2 pitfalls list calls out a
   resource missing from defineBackend(). amplify/backend.ts registers
   all four resources: auth, data, ingest, alertCheck. Pass.

2. Auth shape. defineAuth with email login only, which matches the
   README. Pass.

3. Data authorization. The skill's Gen 2 defaults: prefer signed-in
   access, defaultAuthorizationMode 'userPool', allow.owner() for
   private models, and allow.publicApiKey() only for data meant to be
   public. This project already defaults to userPool and uses
   allow.owner() throughout, with two public API key exceptions:
   - WaitlistEntry allows publicApiKey create only. That is a public
     waitlist form writing new rows and reading nothing back. Kept on
     purpose; it is data meant to be public.
   - LogEvent allowed publicApiKey reads on top of owner access. Log
     lines are private project data, and the app's own core rule is
     that no query runs without a project filter. The shipped front
     end makes no data client calls at all (it carries synthetic demo
     data), and the ingest handler is written against a store
     interface, so nothing in this repo reads LogEvent through the
     API key. Finding: the public access was wider than the skill's
     guidance and the app's own rule. Fixed in this session: LogEvent
     is owner only now, with the reason recorded in a comment in
     amplify/data/resource.ts. If a deployed ingest wrapper is added
     later it must write through an authorized mode, not a public key.

4. Deployment configuration. The skill's gen2-hosting.md gives the
   amplify.yml shape: backend phase runs npm ci and then
   npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID,
   and baseDirectory must match the framework (Vite: dist) or the site
   deploys as a blank page. This repo's amplify.yml matches: same
   pipeline-deploy command with both variables, baseDirectory dist.
   One difference from the template: the front end phase does not
   repeat npm ci, because the backend phase already ran it in the
   same build environment. Reviewed and left as is.
   The same file's hosting flow starts from an IAM service role for
   the app. No Amplify app exists yet (creation is blocked by the
   open AWS account case), so the service role step belongs to the
   deployment session, not this one. Recorded here so it is not
   skipped when deployment unblocks.

5. Committed outputs. The skill's pitfalls list calls out a committed
   amplify_outputs.json. .gitignore covers amplify_outputs.json and
   .env*, and git ls-files confirms neither is tracked. Pass.

6. Prerequisites named by the skill: Node ^18.19.0 || ^20.6.0 || >=22
   (this machine runs v24.22.1, pass). A credentials check
   (aws sts get-caller-identity) was not run: the AWS CLI cannot
   connect through this machine's egress proxy (see the step log),
   and deployment is blocked by the account case in any event.

## After the fix

- npm test: 13 of 13 tests pass.
- npm run build: succeeds (tsc and vite build, dist output produced).
- A separate TypeScript check of amplify/backend.ts and
  amplify/data/resource.ts passes with no errors.

No deployment was attempted in this session. The AWS account case is
still open, and deploying is a separate, later step.
