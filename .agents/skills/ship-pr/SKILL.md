---
name: ship-pr
description: Commit, push, open a PR, then autonomously run the GitHub Copilot review loop (wait for CI and review, triage comments, fix valid ones, reply, push, repeat) until the PR is clean. Use when the user says "ship this", "ship it", or asks to commit, push and open or finish a PR. Never merges.
---

# Ship PR

Take the current local changes from "reviewed locally" to "PR clean and ready for the user to merge", with no further prompting. **Never merge, approve, or enable auto-merge.**

## Ground rules

- **`gh` auth:** always run `op plugin run -- gh ...` (never bare `gh`, never `gh auth login`). It needs network and 1Password IPC, so run it outside the sandbox.
- Follow `AGENTS.md`: branch naming (`<type>/<short-kebab-description>`, branched from `main`), Conventional Commits, and `CHANGELOG.md` under `## [Unreleased]` for user-facing changes.
- Never force-push, never skip hooks, never bypass failing checks.

## Phase 1 — Prepare

1. Inspect `git status` and `git diff`. If on `main` or on an auto-named branch that doesn't match the change, create or rename to `<type>/<short-kebab-description>`.
2. Update `CHANGELOG.md` if the change is user-facing (skip for pure internal chores).
3. Run local checks, and fix failures before continuing:
   `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`
4. If there are pending changes, commit with a Conventional Commit message (skip the commit when the working tree is clean). Then `git push -u origin <branch>`, which also publishes any unpushed commits.

## Phase 2 — Open the PR

First look for an open PR for this branch (`op plugin run -- gh pr list --head <branch> --state open --json number`). If one exists, reuse it. Otherwise create the PR against `main` with `op plugin run -- gh pr create`, filling in `.github/PULL_REQUEST_TEMPLATE.md` (summary, type of change, checklist ticked only for checks you actually ran; note that screenshots are needed for UI changes if you can't provide them). Record the PR number (new or reused). Copilot review normally starts automatically; whether the PR is new or reused, if no Copilot review of the current head SHA has started after ~2 minutes, request one with `op plugin run -- gh pr edit <pr> --add-reviewer @copilot`. If that fails, report that review couldn't be requested.

## Phase 3 — Review loop (max 5 rounds)

Each round:

### 3a. Wait (bounded)

Poll every 30s for the first 10 minutes, then every 60s, up to a **25 minute** maximum (based on PR history: Copilot median ≈3.5 min, p90 ≈9 min, with rare 14–44 min outliers), until **both** are true for the **current head SHA**:

- CI checks have finished (`op plugin run -- gh pr checks <pr>`).
- Copilot has reviewed that SHA. Compare the `commit_id` of Copilot's latest review (`op plugin run -- gh api --paginate repos/{owner}/{repo}/pulls/<pr>/reviews` (paginate so the latest review isn't missed)) to `git rev-parse HEAD`. A review on an older SHA is stale; keep waiting.

If the 25 minute maximum is hit, **stop and report** (see Stop conditions).

### 3b. Collect

- Unresolved review threads: `op plugin run -- gh api graphql` querying `pullRequest.reviewThreads` (`isResolved`, `isOutdated`, `path`, `line`, comments). Paginate with `first: 100` and `pageInfo { hasNextPage endCursor }`, following `after: <endCursor>` until `hasNextPage` is false, so no thread is missed. Only handle unresolved threads.
- Failing CI logs: `op plugin run -- gh run view <run-id> --log-failed`.

### 3c. Triage each thread

| Verdict         | Criteria                                                                                                      | Action                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| **Fix**         | Clear bug, correctness, security, accessibility, or test-coverage gap                                         | Fix it, add or adjust tests where relevant |
| **Decline**     | Pure style or nitpick, conflicts with `AGENTS.md` or project conventions, factually wrong, or already handled | Don't change code                          |
| **Escalate**    | Ambiguous, large, architectural, or scope-changing                                                            | Leave unresolved, don't change code        |
| **Informative** | Observation or suggestion needing no action                                                                   | Leave unresolved, list for the user        |

Verify the suggestion against the actual code before deciding. Copilot can be wrong.

### 3d. Respond

- Reply on every **Decline** thread with a one-line reason and resolve it via the `resolveReviewThread` GraphQL mutation.
- Make the code changes for **Fix** threads, but do **not** reply to or resolve them yet (see 3e).
- Do not resolve **Escalate** or **Informative** threads.
- CI failures not tied to a review comment: diagnose and fix if clearly caused by this change.

### 3e. Push

If any code changed: run the local checks from Phase 1 step 3, make a Conventional Commit (`fix(<scope>): address review feedback`), and push. Only after the push succeeds, reply on each **Fix** thread referencing the pushed commit and resolve it. If Copilot hasn't started reviewing the new SHA after ~2 minutes, request a review as in Phase 2. Then start the next round.

If nothing changed and no Fix items remain, exit the loop. Exit as **Clean** only if CI is green; otherwise hand off as **CI-blocked** (CI failed and can't safely be fixed).

## Stop conditions

Stop the loop and go to Hand-off when any of these occurs:

- **Clean:** CI is green, Copilot has reviewed the latest SHA, and there are no unresolved **Fix** threads.
- **Round cap:** 5 rounds completed.
- **Recurrence:** a comment reappears (same file and concern) after it was fixed.
- **CI stuck:** CI fails twice for the same cause.
- **CI-blocked:** CI failed and the failure can't safely be fixed by the agent.
- **Timeout:** the wait in 3a exceeded 25 minutes.

## Phase 4 — Hand-off

Post a concise summary comment on the PR (`op plugin run -- gh pr comment`) and give the same to the user:

- **Status:** clean, or why it stopped (which stop condition).
- **Fixed:** comments addressed, with commit references.
- **Declined:** comments declined, each with the reason.
- **Needs your decision:** escalated and informative comments, with links.
- **CI:** final check status.
- **Changelog:** updated or intentionally skipped.
- **Preview:** include the GitHub Pages branch preview (`/branches/<slug>/`, branch name sanitized into the slug) only if the Pages workflow's `publish` job concluded `success` (not `skipped`) for the latest SHA (check with `op plugin run -- gh pr checks <pr>`). A successful workflow isn't enough, since `publish` is skipped when deployment is disabled. Otherwise omit this line or say no preview was deployed.

Then stop. The user merges.
