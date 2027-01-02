---
name: release
description: Cut and publish a new StringHabit version in one confirmation. Proposes a SemVer bump from CHANGELOG.md, confirms once, opens a metadata-only chore/release-vX.Y.Z PR, validates the diff and CI/verify (skipping Copilot review), squash-merges via admin bypass with --match-head-commit, tags the verified commit SHA, and verifies the GitHub Release and production Pages deploy. Supports resuming publish-only if main already has an untagged version. Never merges code PRs. Use when the user says "release", "cut a release", "publish a new version", or "tag vX.Y.Z".
---

# Release

Single-confirmation release flow. Pushing a `v*.*.*` tag triggers `.github/workflows/release.yml`, which creates the GitHub Release from the matching `CHANGELOG.md` section and, for stable (non-prerelease) tags, deploys production to GitHub Pages via `pages.yml`.

- **Full release path:** confirm once → reuse or open metadata-only `chore/release-vX.Y.Z` PR → verify diff content and `CI/verify` on captured `PR_HEAD_SHA` → squash-merge via admin bypass with `--match-head-commit` → wait for `ci.yml` on `RELEASE_SHA` → tag `RELEASE_SHA` → push tag → verify release and Pages deploy.
- **Publish-only resume path:** if `package.json` on the captured `MAIN_SHA` already has version `X.Y.Z` with a matching non-empty `## [X.Y.Z]` section in `CHANGELOG.md` and no `vX.Y.Z` tag exists locally or remotely, confirm once and jump straight to Step 4 (**Tag & Publish**) using `RELEASE_SHA="$MAIN_SHA"`.

## Ground rules

- **`gh` auth:** run `gh ...` directly (it authenticates from the macOS Keychain, no 1Password required), outside the sandbox when network access is needed. If `gh auth status` fails, stop and ask the user to run `gh auth login`.
- This repo uses Git's SHA-256 object format; always compare full SHAs.
- Follow `AGENTS.md`: branch `chore/release-vX.Y.Z` from the captured `MAIN_SHA`, Conventional Commit `chore(release): vX.Y.Z`, Keep a Changelog format.
- **Worktree-safe git commands:** never assume `git switch main` works (it fails when `main` is checked out in another worktree) and never use `gh pr merge --delete-branch` (it switches to `main` locally before deleting the branch). Always resolve an immutable SHA (`MAIN_SHA` / `RELEASE_SHA`) rather than tagging mutable `origin/main` directly (`git tag -a vX.Y.Z "$RELEASE_SHA" -m "vX.Y.Z"`).
- **Merge scope guardrail:** this skill may squash-merge **only** the metadata-only `chore/release-vX.Y.Z` PR after explicit user confirmation, full diff inspection proving only expected release-version fields and confirmed changelog entries changed, and an explicit `SUCCESS` result for `CI/verify` on that exact `PR_HEAD_SHA`. Never merge code PRs, never force-push, never move, re-create, or delete a tag, never skip hooks, and never bypass failing, cancelled, or skipped CI checks.
- **Polling rule:** use bounded polling (30s intervals via the `schedule` tool, never shell `sleep`).

## Pre-flight & state detection (stop and report on any failure)

1. Run `git fetch origin --tags`. Working tree must be clean (`git status --porcelain` empty). Otherwise stop.
2. Capture an immutable commit SHA: `MAIN_SHA=$(git rev-parse origin/main)`.
3. Read `package.json` and `CHANGELOG.md` from `$MAIN_SHA` (`git show "$MAIN_SHA:package.json"` and `git show "$MAIN_SHA:CHANGELOG.md"`).
4. Verify CI on the exact `$MAIN_SHA` commit:
   `gh run list --workflow ci.yml --branch main --commit "$MAIN_SHA" --json name,status,conclusion`
   Wait for at least one `ci.yml` run to appear (polling every 30s within the ~15-minute window), and require every run to be `completed` with `success`. Stop on any non-success conclusion or timeout.
5. Pick the path from `$MAIN_SHA` state:
   - **Publish-only resume path:** `package.json` at `$MAIN_SHA` has version `X.Y.Z`, `CHANGELOG.md` at `$MAIN_SHA` has a matching non-empty `## [X.Y.Z]` section, `vX.Y.Z` does not exist locally (`git tag -l vX.Y.Z`) or remotely (`git ls-remote --tags origin refs/tags/vX.Y.Z`), **and** `## [Unreleased]` at `$MAIN_SHA` is empty. (If `vX.Y.Z` is untagged **and** `## [Unreleased]` already has entries, stop and report so stale notes are never tagged and versions aren't silently double-bumped.) Use `ask_question` showing the tag, commit (`git log -1 --oneline "$MAIN_SHA"`), and release notes, and warn that this deploys to production. On explicit yes, set `RELEASE_SHA="$MAIN_SHA"` and jump to Step 4 (**Tag & Publish**).
   - **Full release path:** otherwise, `## [Unreleased]` in `CHANGELOG.md` at `$MAIN_SHA` must have entries. If empty, stop ("nothing to release").

## Step 1 — Choose version & single upfront confirmation

Propose a SemVer bump from the `[Unreleased]` categories at `$MAIN_SHA`:

- `Removed`, or anything clearly breaking → **major**
- `Added` → **minor**
- only `Fixed`, `Changed`, `Security`, `Deprecated` → **patch**

Base it on the `package.json` version at `$MAIN_SHA`. Show:

- reasoning and proposed version (`X.Y.Z`)
- release notes from `## [Unreleased]`
- warning that confirming will open (or reuse) and squash-merge the metadata-only `chore/release-vX.Y.Z` PR once diff scope and `CI/verify` pass, tag `vX.Y.Z` on the merged commit, create the GitHub Release, and deploy to production (`https://stringhabit.com/`).

Use `ask_question` (recommended option first, alternate bumps, and a Cancel option). Validate that the chosen version is stable SemVer (`X.Y.Z`, no prerelease suffix), strictly greater than the version at `$MAIN_SHA`, and that tag `vX.Y.Z` does not exist locally (`git tag -l vX.Y.Z`) or remotely (`git ls-remote --tags origin refs/tags/vX.Y.Z`). Re-ask on any violation. Prereleases are out of scope. Stop if cancelled.

## Step 2 — Prepare or reuse release PR

1. Check for an existing open PR **before** creating or pushing the branch:
   `gh pr list --base main --head chore/release-vX.Y.Z --state open --json number,url,headRefOid,headRefName,baseRefName,isCrossRepository,headRepositoryOwner`
   - Filter to same-repository PRs targeting `main` (`isCrossRepository == false`, `headRepositoryOwner.login == "nulldriver"`, `baseRefName == "main"`, `headRefName == "chore/release-vX.Y.Z"`). Stop if any cross-repository/fork PR or more than one matching PR exists.
   - If a unique matching open PR exists, **do not** recreate the branch or rewrite its history. Record its number/URL and jump straight to Step 3 to validate its diff content and resume its checks.
2. Otherwise, create the branch from the captured immutable `$MAIN_SHA`:
   `git switch -c chore/release-vX.Y.Z "$MAIN_SHA"`
   (If a local `chore/release-vX.Y.Z` branch already exists with no open PR, stop and ask before deleting or reusing it.)
3. `npm version X.Y.Z --no-git-tag-version` (updates `package.json` and `package-lock.json`).
4. Update `CHANGELOG.md`: leave an empty `## [Unreleased]` heading, and insert `## [X.Y.Z] - YYYY-MM-DD` (today's date from `date +%Y-%m-%d`) above the former unreleased entries. Update the bottom links: `[unreleased]` → `compare/vX.Y.Z...HEAD`, and add `[X.Y.Z]: .../compare/v<previous>...vX.Y.Z`. The heading must match `## [X.Y.Z]` exactly, because `release.yml` extracts notes by it.
5. Inspect `git diff` to verify only the expected version fields and confirmed changelog entries changed (no scripts, dependencies, or other files). Stop if anything else changed.
6. Run local checks and fix failures:
   `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`
7. Commit `chore(release): vX.Y.Z` and push `git push -u origin chore/release-vX.Y.Z`.
8. Open the PR against `main` via `gh pr create --base main --head chore/release-vX.Y.Z`, filling in `.github/PULL_REQUEST_TEMPLATE.md` (`chore` type, checklist ticked for checks actually run; omit Screenshots section).

## Step 3 — Validate diff, wait for `CI/verify`, and squash-merge

1. Capture the exact PR head SHA:
   `PR_HEAD_SHA=$(gh pr view <pr> --json headRefOid --jq .headRefOid)`
2. Poll the check runs for `$PR_HEAD_SHA` (`gh api "repos/nulldriver/stringhabit/commits/$PR_HEAD_SHA/check-runs" --jq '.check_runs[] | {name, status, conclusion}'`, 30s intervals via `schedule`, bounded ~15 minutes) until a check named `verify` appears and completes. **Skip waiting for Copilot review** on this metadata-only release PR.
   - Require `conclusion == "success"`. Stop on failure (show `gh run view <run-id> --log-failed`), cancellation, skipped, or timeout.
3. Inspect the PR file list (`gh pr view <pr> --json files`) **and** full diff (`gh pr diff <pr>`) to prove the change is strictly metadata-only:
   - Only `package.json`, `package-lock.json`, and `CHANGELOG.md` are touched.
   - `package.json` changes **only** its top-level `"version"` field to `X.Y.Z` (no `scripts`, `dependencies`, `devDependencies`, or other fields).
   - `package-lock.json` changes **only** its top-level `"version"` and `packages[""].version` fields to `X.Y.Z`.
   - `CHANGELOG.md` moves **only** the confirmed `[Unreleased]` entries under `## [X.Y.Z] - YYYY-MM-DD` and updates only the bottom comparison links.
   - Stop immediately if any unexpected diff hunk is present.
4. Re-verify:
   - `gh pr view <pr> --json headRefOid,headRefName,baseRefName,isCrossRepository,headRepositoryOwner` still matches `headRefOid == $PR_HEAD_SHA`, `headRefName == "chore/release-vX.Y.Z"`, `baseRefName == "main"`, `isCrossRepository == false`, and `headRepositoryOwner.login == "nulldriver"`.
   - Fetch `origin` (`git fetch origin main`) and confirm `git rev-parse origin/main` still equals `$MAIN_SHA` (stop if `main` advanced so unconfirmed changes are never included in the squash commit).
   - Then squash-merge **without** `--delete-branch`:
     `gh pr merge <pr> --squash --admin --match-head-commit "$PR_HEAD_SHA"`
     (`--admin` bypasses review approval on `Protect main`; the explicit check in step 2 and `--match-head-commit` guarantee `CI/verify` passed on this exact SHA.)
5. Clean up only the same-repository remote release branch if it still exists:
   `git ls-remote --exit-code --heads origin refs/heads/chore/release-vX.Y.Z >/dev/null 2>&1 && git push origin --delete chore/release-vX.Y.Z || true`
6. Capture the immutable merge commit SHA from the merged PR:
   `RELEASE_SHA=$(gh pr view <pr> --json mergeCommit --jq .mergeCommit.oid)`
   Run `git fetch origin --tags` so `$RELEASE_SHA` is available locally, and verify its parent equals `$MAIN_SHA` (`test "$(git rev-parse "${RELEASE_SHA}^")" = "$MAIN_SHA"`). Stop without tagging if the parent does not match.
7. Poll `gh run list --workflow ci.yml --branch main --commit "$RELEASE_SHA" --json databaseId,name,status,conclusion` (30s intervals via `schedule`, bounded ~15 minutes). Wait for the `ci.yml` run to appear asynchronously after merge and reach `status == "completed"`. Require `conclusion == "success"`. If it fails or times out, stop without tagging.

## Step 4 — Tag & Publish

1. Confirm tag `vX.Y.Z` does not exist locally (`git tag -l vX.Y.Z`) or remotely (`git ls-remote --tags origin refs/tags/vX.Y.Z`).
2. Tag the verified immutable `$RELEASE_SHA` and push:
   ```bash
   git tag -a vX.Y.Z "$RELEASE_SHA" -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```
   If the push fails, report it and stop. Do not retry with force.

## Step 5 — Verify (bounded, ~15 minutes, poll 30s)

1. Find the `release.yml` run for the tag:
   `gh run list --workflow release.yml --event push --branch vX.Y.Z --json databaseId,headSha,status,conclusion`
   Require `headSha` to equal `git rev-parse vX.Y.Z^{commit}` (and `$RELEASE_SHA`), and poll every 30s via `schedule` until `status` is `completed`.
2. Verify via `gh run view <id> --json status,conclusion,jobs,url` that `release`, `deploy_pages / sync`, and `deploy_pages / publish` all concluded `success`.
3. Verify `gh release view vX.Y.Z --json url,tagName,name,body` shows the notes from `CHANGELOG.md` (not auto-generated).

On failure, show `gh run view <id> --log-failed` and stop. Suggest recovery options (re-running the workflow or `workflow_dispatch` with the existing tag) without retagging, and ask the user first.

## Step 6 — Report

Report the release PR URL (if created or reused in this run), the GitHub Release URL, the site URL (`https://stringhabit.com/`), the workflow run URL, and a short summary of what shipped.

## Stop conditions

Stop and report (do not guess) when: pre-flight fails, the version is ambiguous or cancelled, a local branch conflicts with no open PR, the PR diff contains unexpected changes, local checks or CI fail/cancel/skip, merge or push fails, or any release/deploy workflow fails or times out.
