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

## Continuation, 2027-01-02

5. The go-ahead described in step 4 was given on 2027-01-02, so the
   install was completed. The cloned toolkit content from step 3 no
   longer existed on this machine, so the toolkit repository was
   cloned again (aws/agent-toolkit-for-aws, shallow clone) to check
   the skill's source: skills/core-skills/aws-amplify, 99 files
   (SKILL.md plus 98 reference files).

6. Retry of the documented AWS CLI route in the project root:
   `aws agent-toolkit add-skill --skill-name aws-amplify`
   Result: same failure as step 2, the CLI cannot connect through
   this machine's egress proxy. Nothing was installed by this attempt.

7. The alternate route from step 3, this time non-interactive (the
   scope prompt that stopped step 3 is skipped with the project and
   yes flags, and files are copied rather than linked):
   `npx -y skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify -p -y --copy --agent '*'`
   Result: "Installation complete. Installed 1 skill: aws-amplify
   (copied)", into .agents/skills/aws-amplify and
   .claude/skills/aws-amplify in this project.
   Recorded for completeness: the installer's own security scanners
   flagged this skill (a "Critical" rating from one scanner and
   "High" from another) because it gives a coding agent instructions
   for running AWS commands and handling credentials. That is the
   nature of this toolkit, it is why step 4 waited for an explicit
   go-ahead, and the skill was used here only for the local review in
   step 9: no AWS commands from it were run, and no deployment was
   attempted.

8. Verification from disk: both installed copies hold 99 files and
   diff clean against the upstream clone, and `npx skills list`
   shows aws-amplify as a project skill sourced from
   aws/agent-toolkit-for-aws. Full evidence is in
   skill-install-verification.txt in this folder. That text file
   stands in for the screenshots mentioned at the top of this log:
   this install is command line work, so the captured evidence is
   the command output and the file listing rather than pictures.

9. The skill was then used on the project. Its detection step routes
   this repo to Gen 2 (amplify/backend.ts is present), and the
   review followed its Gen 2 hosting reference and its Gen 2
   defaults and pitfalls: backend registration in defineBackend,
   auth shape, data authorization modes, the amplify.yml deployment
   configuration, and committed outputs. One finding changed code:
   the LogEvent model allowed public API key reads on private log
   data, against the skill's Gen 2 authorization defaults and the
   app's own project filter rule, and nothing in this repo reads
   LogEvent through the API key. LogEvent is owner only now. The
   full review, including the checks that passed and the IAM
   service role step that belongs to the deployment session, is in
   skill-review-2027-01-02.md in this folder.

10. After the change: `npm test` passes 13 of 13, `npm run build`
    succeeds, and a separate TypeScript check of the backend files
    passes. Deployment is still blocked by the open AWS account
    case and was not attempted.

## What the skill will drive next

- Deploy path for this app: Amplify Hosting connected to the public GitHub
  repo, main branch, using the amplify.yml committed at the repo root
  (backend phase runs `npx ampx pipeline-deploy`, frontend phase runs
  `npm run build`, artifacts from dist/).
- The frontend ships with a self-contained demo workspace (synthetic data
  bundled in the app), so the live demo does not depend on the backend
  being queried at runtime. The backend definition (Auth, Data, ingest and
  alert-check functions) deploys with the same pipeline.
