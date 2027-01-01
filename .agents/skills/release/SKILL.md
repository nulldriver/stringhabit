---
name: release
description: Cut and publish a new StringHabit version. Proposes a SemVer bump from CHANGELOG.md, opens a release PR (version bump and changelog), runs the Copilot review loop via ship-pr, stops for the user to merge, then on a second invocation tags main after confirmation and verifies the GitHub Release and Pages deploy. Use when the user says "release", "cut a release", "publish a new version", or "tag vX.Y.Z". Never merges.
---

# Release

Two-stage release. Pushing a `v*.*.*` tag triggers `.github/workflows/release.yml`, which creates the GitHub Release from the matching `CHANGELOG.md` section and, for stable (non-prerelease) tags, deploys production to GitHub Pages via `pages.yml`.

- **Stage 1 — Prepare:** open a release PR and get it clean. Stop so the user can merge.
- **Stage 2 — Publish:** after the merge, tag `main`, push the tag, verify.

Pick the stage from state: if `package.json` on up-to-date `origin/main` already has a version with no `vX.Y.Z` tag, and `CHANGELOG.md` has a matching `## [X.Y.Z]` heading, go to Stage 2. Otherwise Stage 1.

## Ground rules

- **`gh` auth:** always run `op plugin run -- gh ...` (never bare `gh`, never `gh auth login`), outside the sandbox.
- This repo uses Git's SHA-256 object format; don't assume 40-char SHAs.
- Follow `AGENTS.md`: branch `chore/release-vX.Y.Z` from `main`, Conventional Commit `chore(release): vX.Y.Z`, Keep a Changelog format.
- **Never merge the PR, never force-push, never move, re-create or delete a tag, never skip hooks or bypass failing checks.**

## Stage 1 — Prepare the release PR

### 1a. Pre-flight (stop and report on any failure)

1. `git fetch origin --tags`. Working tree must be clean and based on up-to-date `origin/main`. Otherwise stop.
2. `## [Unreleased]` in `CHANGELOG.md` must have entries. If empty, stop ("nothing to release").
3. CI on the exact `origin/main` commit is green: `op plugin run -- gh run list --branch main --commit $(git rev-parse origin/main) --json name,status,conclusion`. Every run must be `completed` with `success`. If a run is still in progress, wait; if none exist or any failed, stop.

### 1b. Choose the version

Propose a SemVer bump from the `[Unreleased]` categories:

- `Removed`, or anything clearly breaking → **major**
- `Added` → **minor**
- only `Fixed`, `Changed`, `Security`, `Deprecated` → **patch**

Base it on the current `package.json` version. Show the reasoning, then use `ask_question` to confirm or override (recommended option first). Validate that the chosen version is stable SemVer (`X.Y.Z`, no prerelease suffix) and strictly greater than the current `package.json` version, and that tag `vX.Y.Z` doesn't already exist locally or on the remote. Re-ask on any violation. Prereleases are out of scope.

### 1c. Make the changes

1. `git switch main && git merge --ff-only origin/main && git switch -c chore/release-vX.Y.Z`.
2. `npm version X.Y.Z --no-git-tag-version` (updates `package.json` and `package-lock.json`).
3. `CHANGELOG.md`: leave an empty `## [Unreleased]` heading, and insert `## [X.Y.Z] - YYYY-MM-DD` (today's date) above the former unreleased entries. Update the bottom links: `[unreleased]` → `compare/vX.Y.Z...HEAD`, and add `[X.Y.Z]: .../compare/v<previous>...vX.Y.Z`. The heading must match `## [X.Y.Z]` exactly, because release.yml extracts notes by it.
4. Run local checks and fix failures:
   `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`
5. Commit `chore(release): vX.Y.Z`.

### 1d. Ship the PR

First push the branch (`git push -u origin chore/release-vX.Y.Z`), since ship-pr's initial push is in its Phase 1 and is skipped here. Then follow the **ship-pr** skill from Phase 2 onward (open the PR against `main`, Copilot and CI review loop). Mention in the PR body that merging does not publish; tagging does. Never merge.

End Stage 1 by telling the user: the PR URL, and "after you merge, invoke the release skill again to tag and publish vX.Y.Z".

## Stage 2 — Publish

### 2a. Pre-flight

1. `git fetch origin --tags`, then switch to `main` and fast-forward to `origin/main`. Tree must be clean.
2. Read X.Y.Z from `package.json`. It must match a `## [X.Y.Z]` heading in `CHANGELOG.md` with non-empty notes, and tag `vX.Y.Z` must not exist locally or remotely. The release PR must be merged.
3. CI on the `main` HEAD commit is green (same commit-filtered check as Stage 1a: all runs `completed` with `success`).

Any failure: stop and report.

### 2b. Confirm, then tag

Use `ask_question` to show the tag, the commit (`git log -1 --oneline`), and the release notes to be published. Warn that this deploys to production. Proceed only on an explicit yes.

```
git tag -a vX.Y.Z -m "vX.Y.Z"
git push origin vX.Y.Z
```

If the push fails, report it. Don't retry with force.

### 2c. Verify (bounded, ~15 minutes, poll 30s)

1. The "Create GitHub Release" run for the tag succeeds (find it with `op plugin run -- gh run list --workflow release.yml --event push --branch vX.Y.Z --json databaseId,headSha,status,conclusion`, and require `headSha` to equal `git rev-parse vX.Y.Z^{commit}`; then `op plugin run -- gh run view <id>`).
2. The nested Pages deploy job succeeds (production updates only for stable tags).
3. `op plugin run -- gh release view vX.Y.Z` shows the notes from the changelog (not auto-generated).

On failure, show `op plugin run -- gh run view <id> --log-failed` and stop. Suggest the fix and don't retag. Recovery options are re-running the workflow or `workflow_dispatch` with the existing tag. Ask the user first.

### 2d. Report

Release URL, the site URL, and a short summary of what shipped.

## Stop conditions

Stop and report (don't guess) when: pre-flight fails, the version is ambiguous, local checks fail and can't be fixed, the ship-pr loop escalates, or any workflow fails.
