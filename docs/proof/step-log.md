# Amplify skill proof: step log

Competition rule: install the AWS Agent Toolkit with the AWS Amplify skill
and use it to build the application, with proof. This log records the real
steps, in order, with what each one returned. Screenshots are added to this
folder as they are captured.

## Environment

- Date: 2026-12-29 (America/New_York)
- Machine: Linux build VM, Node v24.22.1, npm with the project dependencies
  already installed.
- AWS account: Free plan account created 2026-12-29 (account ID recorded in
  the team build log, not in this public repo). Zero spend budget set in the
  account before any deployment step, with actual and forecast alerts at
  $0.01.

## Steps

1. AWS CLI v2 installed from the official AWS download
   (awscli.amazonaws.com), version aws-cli/2.44.9. The installer itself
   printed the next step: "Tip: run 'aws configure agent-toolkit' to set up
   AWS skills and the AWS MCP server for your AI coding agent(s)."
   Command: `aws --version`
   Output: `aws-cli/2.44.9 Python/3.14.11 Linux/7.0.0-58-generic exe/x86_64.ubuntu.24`

2. First attempt to add the skill with the documented Agent Toolkit command:
   `aws agent-toolkit add-skill --skill-name aws-amplify`
   Result: the CLI could not connect through this machine's egress proxy
   ("Failed to connect to proxy URL") and stopped before downloading
   anything. No skill files were installed by this attempt.

3. Second attempt with the alternate documented install route:
   `npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify`
   Result: the installer cloned the toolkit repository, reported
   "Found 139 skills" and "Selected 1 skill: aws-amplify", then waited at an
   interactive "Installation scope" prompt and was stopped by a 180 second
   timeout before copying any files. Verified after the fact: no skill
   files exist in this project (no .claude/skills, .agents/skills or
   .gemini skill folders, git status clean).

4. Status at the end of this session: the skill install is NOT complete.
   The cloned toolkit content is held for an explicit go-ahead before it is
   processed further, because third-party skill files run inside the
   coding agent. Once approved, the remaining steps are: finish the
   install, restart the agent, confirm the aws-amplify skill is listed,
   capture the toolkit and in-use screenshots into this folder, and follow
   the skill's deployment guidance for this Gen 2 project
   (amplify/backend.ts present, so the skill's Gen 2 path applies).

## What the skill will drive next

- Deploy path for this app: Amplify Hosting connected to the public GitHub
  repo, main branch, using the amplify.yml committed at the repo root
  (backend phase runs `npx ampx pipeline-deploy`, frontend phase runs
  `npm run build`, artifacts from dist/).
- The frontend ships with a self-contained demo workspace (synthetic data
  bundled in the app), so the live demo does not depend on the backend
  being queried at runtime. The backend definition (Auth, Data, ingest and
  alert-check functions) deploys with the same pipeline.
