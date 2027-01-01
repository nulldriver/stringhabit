---
name: release
description: Cut and publish a new StringHabit version in one confirmation. Proposes a SemVer bump from CHANGELOG.md, confirms once, opens a metadata-only chore/release-vX.Y.Z PR, waits for CI/verify (skipping Copilot review), squash-merges via admin bypass once CI is green, tags origin/main, and verifies the GitHub Release and production Pages deploy. Supports resuming publish-only if origin/main already has an untagged version. Never merges code PRs. Use when the user says "release", "cut a release", "publish a new version", or "tag vX.Y.Z".
---

# Release

Single-confirmation release flow. Pushing a `v*.*.*` tag triggers `.github/workflows/release.yml`, which creates the GitHub Release from the matching `CHANGELOG.md` section and, for stable (non-prerelease) tags, deploys production to GitHub Pages via `pages.yml`.

- **Full release path:** confirm once → open metadata-only `chore/release-vX.Y.Z` PR → wait for `CI/verify` → squash-merge via admin bypass → wait for `main` CI → tag `origin/main` → push tag → verify release and Pages deploy.
- **Publish-only resume path:** if `package.json` on up-to-date `origin/main` already has a version `X.Y.Z` with a matching non-empty `## [X.Y.Z]` section in `CHANGELOG.md` and no `vX.Y.Z` tag exists locally or remotely, confirm once and jump straight to Step 4 (**Tag & Publish**).

## Ground rules

- **`gh` auth:** run `gh ...` directly (it authenticates from the macOS Keychain, no 1Password required), outside the sandbox when network access is needed. If `gh auth status` fails, stop and ask the user to run `gh auth login`.
- This repo uses Git's SHA-256 object format; always compare full SHAs.
- Follow `AGENTS.md`: branch `chore/release-vX.Y.Z` from `origin/main`, Conventional Commit `chore(release): vX.Y.Z`, Keep a Changelog format.
- **Worktree-safe git commands:** never assume `git switch main` works (it fails when `main` is checked out in another worktree). Always branch from `origin/main` (`git switch -c chore/release-vX.Y.Z origin/main`) and tag `origin/main` directly (`git tag -a vX.Y.Z origin/main -m "vX.Y.Z"`).
- **Merge scope guardrail:** this skill may squash-merge **only** the metadata-only `chore/release-vX.Y.Z` PR (verified to touch only `package.json`, `package-lock.json`, and `CHANGELOG.md`) after explicit user confirmation **and** green `CI/verify`. Never merge code PRs, never force-push, never move, re-create, or delete a tag, never skip hooks, and never bypass failing CI checks.
- **Polling rule:** use bounded polling (30s intervals via the `schedule` tool, never shell `sleep`).

## Pre-flight & state detection (stop and report on any failure)

1. Run `git fetch origin --tags`. Working tree must be clean (`git status --porcelain` empty). Otherwise stop.
2. Read `package.json` and `CHANGELOG.md` from `origin/main` (`git show origin/main:package.json` and `git show origin/main:CHANGELOG.md`).
3. Verify CI on the exact `origin/main` commit:
   `MAIN_SHA=$(git rev-parse origin/main) && gh run list --branch main --commit "$MAIN_SHA" --json name,status,conclusion`
   Every run must be `completed` with `success`. If a run is still in progress or queued, poll every 30s until complete; if none exist or any failed, stop.
4. Pick the path from `origin/main` state:
   - **Publish-only resume path:** `package.json` on `origin/main` has version `X.Y.Z`, `CHANGELOG.md` has a matching non-empty `## [X.Y.Z]` section, and `vX.Y.Z` does not exist locally (`git tag -l vX.Y.Z`) or remotely (`git ls-remote --tags origin refs/tags/vX.Y.Z`). Use `ask_question` showing the tag, commit (`git log -1 --oneline origin/main`), and release notes, and warn that this deploys to production. On explicit yes, jump to Step 4 (**Tag & Publish**).
   - **Full release path:** otherwise, `## [Unreleased]` in `CHANGELOG.md` on `origin/main` must have entries. If empty, stop ("nothing to release").

## Step 1 — Choose version & single upfront confirmation

Propose a SemVer bump from the `[Unreleased]` categories on `origin/main`:

- `Removed`, or anything clearly breaking → **major**
- `Added` → **minor**
- only `Fixed`, `Changed`, `Security`, `Deprecated` → **patch**

Base it on the current `origin/main` `package.json` version. Show:

- reasoning and proposed version (`X.Y.Z`)
- release notes from `## [Unreleased]`
- warning that confirming will open and squash-merge the metadata-only `chore/release-vX.Y.Z` PR once `CI/verify` passes, tag `vX.Y.Z` on `main`, create the GitHub Release, and deploy to production (`https://stringhabit.com/`).

Use `ask_question` (recommended option first, alternate bumps, and a Cancel option). Validate that the chosen version is stable SemVer (`X.Y.Z`, no prerelease suffix), strictly greater than the current `package.json` version, and that tag `vX.Y.Z` does not exist locally (`git tag -l vX.Y.Z`) or remotely (`git ls-remote --tags origin refs/tags/vX.Y.Z`). Re-ask on any violation. Prereleases are out of scope. Stop if cancelled.

## Step 2 — Prepare & open release PR

1. `git switch -c chore/release-vX.Y.Z origin/main`.
2. `npm version X.Y.Z --no-git-tag-version` (updates `package.json` and `package-lock.json`).
3. Update `CHANGELOG.md`: leave an empty `## [Unreleased]` heading, and insert `## [X.Y.Z] - YYYY-MM-DD` (today's date from `date +%Y-%m-%d`) above the former unreleased entries. Update the bottom links: `[unreleased]` → `compare/vX.Y.Z...HEAD`, and add `[X.Y.Z]: .../compare/v<previous>...vX.Y.Z`. The heading must match `## [X.Y.Z]` exactly, because `release.yml` extracts notes by it.
4. Verify changed files are strictly a subset of `{package.json, package-lock.json, CHANGELOG.md}` (`git diff --name-only`). Stop if anything else changed.
5. Run local checks and fix failures:
   `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`
6. Commit `chore(release): vX.Y.Z` and push `git push -u origin chore/release-vX.Y.Z`.
7. Reuse an existing open PR for `chore/release-vX.Y.Z` (`gh pr list --head chore/release-vX.Y.Z --state open --json number,url`) or create one against `main` via `gh pr create --base main --head chore/release-vX.Y.Z`, filling in `.github/PULL_REQUEST_TEMPLATE.md` (`chore` type, checklist ticked for checks actually run; omit Screenshots section).

## Step 3 — Wait for `CI/verify` and squash-merge

1. Poll `gh pr checks <pr> --json name,state,bucket` (30s intervals via `schedule`, bounded ~15 minutes) until `verify` (`CI/verify`) finishes for the PR head SHA. **Skip waiting for Copilot review** on this metadata-only release PR.
2. If `verify` fails, show `gh run view <run-id> --log-failed` and stop.
3. Verify via `gh pr view <pr> --json files` that the PR touches **only** `package.json`, `package-lock.json`, and `CHANGELOG.md`. Stop if any other file is present.
4. Squash-merge and delete the release branch:
   `gh pr merge <pr> --squash --admin --delete-branch`
   (`--admin` bypasses only the review approval requirement on `Protect main`, never a failing `verify` check.)
5. Run `git fetch origin --tags`, verify `git rev-parse origin/main` matches the PR's `mergeCommit.oid`, and wait for `CI` on `origin/main` to complete with `success` (`gh run list --branch main --commit "$(git rev-parse origin/main)" --json name,status,conclusion`, polling every 30s, bounded ~15 minutes). If `CI` fails or none exist, stop without tagging.

## Step 4 — Tag & Publish

1. Confirm tag `vX.Y.Z` does not exist locally (`git tag -l vX.Y.Z`) or remotely (`git ls-remote --tags origin refs/tags/vX.Y.Z`).
2. Tag `origin/main` directly and push:
   ```bash
   git tag -a vX.Y.Z origin/main -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```
   If the push fails, report it and stop. Do not retry with force.

## Step 5 — Verify (bounded, ~15 minutes, poll 30s)

1. Find the `release.yml` run for the tag:
   `gh run list --workflow release.yml --event push --branch vX.Y.Z --json databaseId,headSha,status,conclusion`
   Require `headSha` to equal `git rev-parse vX.Y.Z^{commit}` and poll every 30s via `schedule` until `status` is `completed`.
2. Verify via `gh run view <id> --json status,conclusion,jobs,url` that `release`, `deploy_pages / sync`, and `deploy_pages / publish` all concluded `success`.
3. Verify `gh release view vX.Y.Z --json url,tagName,name,body` shows the notes from `CHANGELOG.md` (not auto-generated).

On failure, show `gh run view <id> --log-failed` and stop. Suggest recovery options (re-running the workflow or `workflow_dispatch` with the existing tag) without retagging, and ask the user first.

## Step 6 — Report

Report the release PR URL (if created in this run), the GitHub Release URL, the site URL (`https://stringhabit.com/`), the workflow run URL, and a short summary of what shipped.

## Stop conditions

Stop and report (do not guess) when: pre-flight fails, the version is ambiguous or cancelled, the PR touches unexpected files, local checks or CI fail, merge or push fails, or any release/deploy workflow fails or times out.
