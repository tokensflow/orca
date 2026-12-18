# tokensflow/orca fork: context for new threads

Read this before working in this checkout. It covers what this fork is, how its branches relate, and how to
build, install and contribute upstream. Upstream's own rules in [AGENTS.md](../../AGENTS.md) still apply.

The PR table in "Status" is a snapshot. Refresh it before you rely on it (command below the table).

## What this fork is

- `stablyai/orca` (remote `upstream`) is official Orca. `tokensflow/orca` (remote `origin`) is this fork.
- The fork adds **Minimal UI**: a renderer-only mode that hides low-frequency chrome, plus a Settings page
  (极简界面 / Minimal UI) with a master switch and one switch per hidden item.
- The fork is built as a side-by-side app, `/Applications/Orca Minimal.app` (`CFBundleIdentifier=com.stablyai.orca.local`).
  Official `/Applications/Orca.app` stays installed and untouched.

## Thin-fork rules

- All fork code lives in `src/renderer/src/minimal/` (plus `docs/fork/`, `docs/minimal-ui-preview/`, `.kiro/`).
- Upstream files get one-line guards only, such as `useMinimalHides('statusBar')` or one registration line.
  Never refactor upstream code for the fork. Rebases onto `upstream/main` must stay cheap.
- Fork-only strings live in `COPY` in `minimal-config.ts`, never in upstream locale catalogs.
- The feature registry is `MINIMAL_FEATURES` in `minimal-config.ts`. The store is `minimal-store.ts`
  (localStorage `orca.minimalUi.enabled`, `orca.minimalUi.features`). The Settings page is `MinimalUiSettingsSection.tsx`.
  CSS hides key on `:root[data-orca-minimal-hide~='<id>']` in `minimal.css`.
- `src/renderer/src/components/sidebar/index.tsx` sits at the 400-line lint cap. Put new logic in `minimal-sidebar-slots.tsx`.
- Orca's plugin system cannot do this: plugins run in sandboxed frames or workers, themes only set color tokens,
  and the host API has no way to hide built-in UI. A native plugin would need a new upstream contribution point.

## Branches

| Branch                   | Base                      | Purpose                                                                  |
| ------------------------ | ------------------------- | ------------------------------------------------------------------------ |
| `main`                   | mirror of `upstream/main` | sync target only, no fork commits                                        |
| `feat/minimal-ui`        | `upstream/main`           | Minimal UI v2 and the still-open `#71031` sign-in strip fix              |
| `feat/minimal-ui-config` | `feat/minimal-ui`         | per-feature settings page and this doc. **This is the installed build.** |
| `fix/*`                  | `upstream/main`           | one branch per upstream PR (see Status)                                  |

Order when upstream moves: sync `main`, rebase `feat/minimal-ui` onto `upstream/main`, then rebase
`feat/minimal-ui-config` onto `feat/minimal-ui`. Drop local cherry-picks that upstream has merged.

## Status (snapshot 2026-12-17)

Upstream PRs by `tokensflow`:

| PR                                                    | Branch                                      | Issue                                                   | State             |
| ----------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------- | ----------------- |
| [#71041](https://github.com/stablyai/orca/pull/71041) | `fix/antigravity-probe-startup-auth-race`   | agy 1.5.31 startup race, false signed-out               | merged 2026-12-16 |
| [#71031](https://github.com/stablyai/orca/pull/71031) | `fix/dismiss-antigravity-signin-strip`      | dismiss advisory Antigravity sign-in strip              | open              |
| [#71847](https://github.com/stablyai/orca/pull/71847) | `fix/claude-managed-account-strip-auth-env` | [#71800](https://github.com/stablyai/orca/issues/71800) | open              |
| [#71850](https://github.com/stablyai/orca/pull/71850) | `fix/bot-list-offline-paired-server`        | [#71817](https://github.com/stablyai/orca/issues/71817) | open              |
| [#71856](https://github.com/stablyai/orca/pull/71856) | `fix/native-chat-retry-uses-switched-model` | [#71816](https://github.com/stablyai/orca/issues/71816) | open              |
| [#71858](https://github.com/stablyai/orca/pull/71858) | `fix/sidebar-header-titlebar-protrusion`    | [#71809](https://github.com/stablyai/orca/issues/71809) | open              |

All open PRs had passed CodeRabbit with no blocking findings and waited on maintainer review. Fork PR CI only
runs after a maintainer approves it.

Refresh:

```bash
gh pr list --repo stablyai/orca --author @me --state all --json number,state,headRefName,title \
  --jq '.[]|[.number,.state,.headRefName,.title]|@tsv'
```

Installed build: `feat/minimal-ui-config@c5f7ae7f71be`, release
[minimal-config-c5f7ae7f71be](https://github.com/tokensflow/orca/releases/tag/minimal-config-c5f7ae7f71be).

## Upstream PR workflow

1. Pick an unclaimed `[Bug]` issue with no competing PR. Skip issues whose author says they will fix it.
2. Branch from fresh `upstream/main`, never from a fork branch: `git switch -c fix/<slug> upstream/main`.
3. Fix the root cause in upstream style. Add a test only where AGENTS.md allows one.
4. Before pushing: `oxfmt` and `oxlint` on changed files, the matching `pnpm tc:node|tc:web|tc:cli`,
   exact-path Vitest, then `pnpm check:changed` once.
5. Push the branch to `origin`, open the PR against `stablyai/orca:main`, reference the issue, and link the PR in the thread.
6. Address every valid CodeRabbit finding, then wait for the maintainer.
7. Switch the checkout back to the fork branch afterwards.

What the maintainer changed after merging #71041 (commit `b40ba65d3`), so do this up front:

- Every wait or retry loop takes an `AbortSignal` and stops on timeout, process exit or connection close.
- An exit in the middle of a retry reports "no answer" (`AcpConnectionClosedError`), not a signed-out state.
- Reuse shared constants (`ACP_AUTH_REQUIRED_CODE` from `acp-auth-error-classifier`) instead of redefining them.
- Compute shared values such as the child env once.
- Test at the layer that owns the logic (fake timers at the probe boundary), not one layer up.

## Automatic updates

Sync and build run in the cloud. The Mac only downloads and installs.

- Amp thread [T-01a28731](https://ampcode.com/threads/T-01a28731-1d54-763d-a2d9-47e3c528764e) has a daily
  automation (09:00 Asia/Shanghai). Amp's orb connects to GitHub, rebases `feat/minimal-ui` and then
  `feat/minimal-ui-config` onto upstream `main`, resolves conflicts itself, runs the fork checks, and pushes
  `main` plus both branches atomically with `--force-with-lease`. It replies "Nothing new" when upstream has not
  moved, and unsnoozes the thread when it needs a decision. Change or pause the schedule by talking to that thread.
- [`.github/workflows/fork-minimal-build.yml`](../../.github/workflows/fork-minimal-build.yml): every push to
  `feat/minimal-ui-config` runs typecheck and the fork tests on a free `macos-15` runner, builds the side-by-side
  app, and uploads it with a `.sha256` as the run artifact `orca-minimal-arm64-<commit12>` (kept 30 days). It does
  not create releases: `GITHUB_TOKEN` got HTTP 403 creating release tags.
- Someone or something outside this machine disabled workflows in `tokensflow/orca` on 2026-12-18 (Fork Minimal
  Build twice, plus Warm shared CI platform caches and Rust native checks). The daily Amp run re-enables Fork
  Minimal Build if it finds it disabled and reports it.
- [`scripts/fork/orca-minimal-update.sh`](../../scripts/fork/orca-minimal-update.sh), run by launchd
  (`com.tokensflow.orca-minimal-updater`) daily at 10:00, 14:00 and 19:00: downloads the newest successful build's
  artifact, checks its SHA-256, and installs it. If Orca Minimal is running it asks once whether to restart now;
  otherwise it installs at a later check when the app is closed. The previous build is kept as `previous.app` in
  `~/Library/Application Support/orca-minimal-updater/`. It also notifies once when the latest sync or build failed.
  `status` shows everything; `setup` / `uninstall` manage the job. Log: `~/Library/Logs/orca-minimal-updater.log`.
- After a cloud rebase, local `feat/minimal-ui*` branches are behind the force-pushed remote. Before working on
  them, run `git fetch origin +refs/heads/feat/minimal-ui-config:refs/remotes/origin/feat/minimal-ui-config` and
  `git reset --keep origin/feat/minimal-ui-config` (with no local changes). This clone's `origin` only tracks `main`
  by default, so always fetch fork branches with explicit refspecs.

## Manual build and install (Amp orb)

The user wants builds done in the cloud and only downloaded locally.

1. Push the branch to `origin`.
2. Start an Amp orb: `amp -ox "<brief>"` from this checkout. Follow the recipe in thread
   `T-01a281f9-f64b-715c-849a-836ce2339f27`: Mac Satellite `mac.large`, `CPLUS_INCLUDE_PATH="$(xcrun --show-sdk-path)/usr/include/c++/v1"`,
   `pnpm install --frozen-lockfile`, `build:desktop:assets`, `build:native`, `ensure:electron-runtime`,
   `electron-builder --mac --arm64 --dir`. Then copy the app to `Orca Minimal.app`, set `CFBundleIdentifier=com.stablyai.orca.local`
   and `CFBundleDisplayName=Orca Minimal`, keep `CFBundleName=Orca` (Electron finds `Orca Helper.app` by it),
   run `xattr -cr`, ad-hoc `codesign`, `ditto` zip, and publish a GitHub prerelease on `tokensflow/orca`.
3. Check progress with `amp threads markdown <thread-id>`.
4. Install locally:

```bash
gh release download <tag> --repo tokensflow/orca --pattern '*.zip'
shasum -a 256 Orca-Minimal-arm64-*.zip           # compare with the orb's report
ditto -x -k Orca-Minimal-arm64-*.zip ./unz
osascript -e 'quit app "Orca Minimal"'
mv "/Applications/Orca Minimal.app" <backup-dir>/   # keep the previous build
ditto "unz/Orca Minimal.app" "/Applications/Orca Minimal.app"
xattr -cr "/Applications/Orca Minimal.app"
codesign --verify --deep --strict "/Applications/Orca Minimal.app"
env -u ELECTRON_RUN_AS_NODE open "/Applications/Orca Minimal.app"
```

## Gotchas

- Agent shells here may export `ELECTRON_RUN_AS_NODE=1`. Any Electron app started from them exits at once
  with no output. Launch with `env -u ELECTRON_RUN_AS_NODE`.
- `pnpm test -- <path>` drops the path and runs all ~6,900 test files. Use `pnpm test <path> --maxWorkers=2`
  or `pnpm exec vitest run --project node <path>`.
- Vitest spends about a minute collecting configs before the first test runs. That is normal.
- HTTPS pushes fail for branches touching `.github/workflows` (token lacks `workflow` scope). Push over SSH
  (`git push git@github.com:tokensflow/orca.git <branch>`). SSH goes through the proxy at `127.0.0.1:7893`.
- `gh repo sync` has returned 404 for this fork. Sync `main` with `git fetch upstream` and a push instead.
- Full `git fetch upstream` can be slow or time out through the proxy. Fetch one ref at a time, or use `gh api`.
- The machine is shared with other agents. Never run the full test suite, and start test apps with `ORCA_BACKGROUND_LAUNCH=1`.

## Working in parallel threads

- Give each thread its own worktree. Fork work: base `feat/minimal-ui-config`. Upstream fixes: base `upstream/main`.
- A worktree created from `upstream/main` does not contain this file. Read it from
  `/Users/a58/code/orca/docs/fork/CONTEXT.md`, the main checkout.
- Only one thread at a time should rebase or force-push `feat/minimal-ui*`.
- When a thread changes a fact above (a PR merges, a new release is installed), update this file on `feat/minimal-ui-config`.
