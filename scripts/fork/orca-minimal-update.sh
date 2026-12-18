#!/bin/bash
# Orca Minimal auto-updater (tokensflow/orca fork only).
#
#   sync     Rebase the fork branches onto upstream/main and push them. The push of
#            feat/minimal-ui-config makes GitHub Actions (fork-minimal-build.yml) build a release.
#            On a rebase conflict, start an Amp orb to resolve it (once per upstream commit).
#   install  Install the newest minimal-auto-* release into /Applications/Orca Minimal.app.
#   run      sync (at most once a day), then install. launchd runs it daily at 09:00 and again
#            at 10:00, so the release the 09:00 sync started (about 30 min to build) installs the same day.
#   setup    Install the launchd job. uninstall removes it. status prints the current state.
#
# Settings (env or ~/.config/orca-minimal-updater.env): ORCA_REPO, AMP_RESOLVE=0 to never start Amp.
set -euo pipefail

CONFIG_FILE="$HOME/.config/orca-minimal-updater.env"
# shellcheck disable=SC1090
[ -f "$CONFIG_FILE" ] && . "$CONFIG_FILE"

ORCA_REPO="${ORCA_REPO:-$HOME/code/orca}"
AMP_RESOLVE="${AMP_RESOLVE:-1}"
FORK_REPO="tokensflow/orca"
FORK_PUSH_URL="git@github.com:tokensflow/orca.git"
BASE_BRANCH="feat/minimal-ui"
CONFIG_BRANCH="feat/minimal-ui-config"
RELEASE_PREFIX="minimal-auto-"
APP="/Applications/Orca Minimal.app"
STATE_DIR="$HOME/Library/Application Support/orca-minimal-updater"
WORKTREE="$STATE_DIR/rebase-worktree"
LABEL="com.tokensflow.orca-minimal-updater"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG="$HOME/Library/Logs/orca-minimal-updater.log"

mkdir -p "$STATE_DIR"
# Electron exits at once when this leaks in from an agent shell.
unset ELECTRON_RUN_AS_NODE

log() { printf '%s %s\n' "$(date '+%F %T')" "$*"; }
notify() {
  osascript -e "display notification \"$2\" with title \"Orca Minimal\" subtitle \"$1\"" >/dev/null 2>&1 || true
}
state_get() { cat "$STATE_DIR/$1" 2>/dev/null || true; }
state_set() { printf '%s' "$2" >"$STATE_DIR/$1"; }
g() { git -C "$ORCA_REPO" "$@"; }

acquire_lock() {
  if ! mkdir "$STATE_DIR/lock" 2>/dev/null; then
    # A lock older than 3 hours is from a run that died.
    if [ -n "$(find "$STATE_DIR/lock" -maxdepth 0 -mmin +180 2>/dev/null)" ]; then
      rm -rf "$STATE_DIR/lock" && mkdir "$STATE_DIR/lock"
    else
      log "another run is in progress"
      exit 0
    fi
  fi
  trap 'rm -rf "$STATE_DIR/lock"' EXIT
}

# ---------- sync ----------

start_amp_resolver() {
  local upstream_sha="$1"
  if [ "$AMP_RESOLVE" != "1" ]; then
    notify "需要手动解决冲突" "上游 ${upstream_sha:0:9} 与极简分支 rebase 冲突"
    return
  fi
  if [ "$(state_get amp-started-for)" = "$upstream_sha" ]; then
    log "Amp resolver already started for $upstream_sha"
    return
  fi
  local brief
  brief="Repo tokensflow/orca. Read docs/fork/CONTEXT.md on branch ${CONFIG_BRANCH} first and follow its thin-fork rules.
An automatic rebase hit conflicts. Do this:
1. Rebase ${BASE_BRANCH} (currently origin/${BASE_BRANCH}) onto upstream stablyai/orca main at ${upstream_sha}. Resolve conflicts keeping upstream's code and re-applying the fork's one-line guards. Drop local commits whose fix upstream already merged (compare with the upstream PR's final diff).
2. Rebase ${CONFIG_BRANCH} onto the new ${BASE_BRANCH}.
3. Run oxfmt/oxlint on changed files, pnpm run tc:web, and pnpm exec vitest run src/renderer/src/minimal/ (exact paths only, never the full suite).
4. Push ${BASE_BRANCH} and ${CONFIG_BRANCH} to origin with --force-with-lease, and fast-forward origin/main to upstream main. Never push to stablyai/orca.
Pushing ${CONFIG_BRANCH} triggers the fork-minimal-build workflow, which publishes the release; you do not need to build.
Report: new head SHAs, which commits were dropped, and how each conflict was resolved."
  local url
  if url="$(cd "$ORCA_REPO" && timeout 180 amp -ox "$brief" 2>>"$LOG" | tail -1)"; then
    state_set amp-started-for "$upstream_sha"
    log "started Amp resolver: $url"
    notify "上游更新有冲突，已交给 Amp 处理" "$url"
  else
    log "failed to start Amp resolver"
    notify "需要手动解决冲突" "启动 Amp 失败，上游 ${upstream_sha:0:9}"
  fi
}

do_sync() {
  if [ "${1:-}" = "daily" ] && [ "$(state_get last-sync-day)" = "$(date +%F)" ]; then
    log "sync: already synced today"
    return
  fi
  log "sync: fetching"
  # Functions run under `||` lose set -e, so every step that matters checks itself.
  # Explicit refspecs: this clone only tracks origin/main, so a bare branch name would leave
  # origin/feat/* stale and the rebase would replay old upstream history.
  g fetch -q upstream +refs/heads/main:refs/remotes/upstream/main || { log "sync: fetch upstream failed"; return 1; }
  g fetch -q origin +refs/heads/main:refs/remotes/origin/main \
    "+refs/heads/$BASE_BRANCH:refs/remotes/origin/$BASE_BRANCH" \
    "+refs/heads/$CONFIG_BRANCH:refs/remotes/origin/$CONFIG_BRANCH" || { log "sync: fetch origin failed"; return 1; }
  local upstream base cfg
  upstream="$(g rev-parse upstream/main)"
  base="$(g rev-parse "origin/$BASE_BRANCH")"
  cfg="$(g rev-parse "origin/$CONFIG_BRANCH")"

  state_set last-sync-day "$(date +%F)"
  if g merge-base --is-ancestor "$upstream" "$base"; then
    log "sync: $BASE_BRANCH already contains upstream ${upstream:0:9}"
    return
  fi

  if [ ! -e "$WORKTREE/.git" ]; then
    g worktree prune
    g worktree add -q --detach "$WORKTREE" "$base" || return 1
  fi
  local wt=(git -C "$WORKTREE")
  "${wt[@]}" rebase --abort >/dev/null 2>&1 || true
  "${wt[@]}" checkout -q --detach --force "$base" || return 1

  log "sync: rebasing $BASE_BRANCH onto ${upstream:0:9}"
  if ! "${wt[@]}" rebase -q "$upstream" >>"$LOG" 2>&1; then
    "${wt[@]}" rebase --abort || true
    log "sync: conflict rebasing $BASE_BRANCH"
    start_amp_resolver "$upstream"
    return
  fi
  local new_base
  new_base="$("${wt[@]}" rev-parse HEAD)"

  "${wt[@]}" checkout -q --detach --force "$cfg" || return 1
  if ! "${wt[@]}" rebase -q --onto "$new_base" "$base" >>"$LOG" 2>&1; then
    "${wt[@]}" rebase --abort || true
    log "sync: conflict rebasing $CONFIG_BRANCH"
    start_amp_resolver "$upstream"
    return
  fi
  local new_cfg
  new_cfg="$("${wt[@]}" rev-parse HEAD)"

  log "sync: pushing main=${upstream:0:9} $BASE_BRANCH=${new_base:0:9} $CONFIG_BRANCH=${new_cfg:0:9}"
  if ! g push -q --atomic "$FORK_PUSH_URL" \
    "$upstream:refs/heads/main" \
    "--force-with-lease=refs/heads/$BASE_BRANCH:$base" "$new_base:refs/heads/$BASE_BRANCH" \
    "--force-with-lease=refs/heads/$CONFIG_BRANCH:$cfg" "$new_cfg:refs/heads/$CONFIG_BRANCH" >>"$LOG" 2>&1; then
    log "sync: push failed"
    notify "同步失败" "推送到 tokensflow/orca 失败，详见日志"
    return 1
  fi
  g fetch -q origin "+refs/heads/$BASE_BRANCH:refs/remotes/origin/$BASE_BRANCH" \
    "+refs/heads/$CONFIG_BRANCH:refs/remotes/origin/$CONFIG_BRANCH" || true
  notify "已同步上游 ${upstream:0:9}" "云端正在编译新版本，完成后会自动安装"
}

# ---------- install ----------

installed_commit() {
  /usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$APP/Contents/Info.plist" 2>/dev/null |
    sed -E 's/.*\.([0-9a-f]{12})$/\1/'
}

app_running() { pgrep -f "$APP/Contents/MacOS/" >/dev/null 2>&1; }

ask_to_restart() {
  local answer
  answer="$(osascript -e "display dialog \"Orca Minimal 新版本 ($1) 已下载。现在重启更新吗？\" with title \"Orca Minimal\" buttons {\"稍后\", \"现在更新\"} default button \"现在更新\" giving up after 120" 2>/dev/null || true)"
  [[ "$answer" == *"现在更新"* ]]
}

do_install() {
  local tag
  tag="$(gh release list --repo "$FORK_REPO" --limit 30 --json tagName,createdAt \
    --jq "map(select(.tagName | startswith(\"$RELEASE_PREFIX\"))) | sort_by(.createdAt) | last | .tagName // empty")"
  if [ -z "$tag" ]; then
    log "install: no $RELEASE_PREFIX release yet"
    return
  fi
  local commit="${tag#"$RELEASE_PREFIX"}"
  if [ "$(installed_commit)" = "$commit" ]; then
    log "install: $commit already installed"
    return
  fi

  local dir="$STATE_DIR/downloads/$tag"
  if [ ! -f "$dir/verified" ]; then
    log "install: downloading $tag"
    rm -rf "$dir" && mkdir -p "$dir"
    if ! gh release download "$tag" --repo "$FORK_REPO" --dir "$dir" --pattern '*.zip' --pattern '*.sha256' ||
      ! (cd "$dir" && shasum -a 256 -c ./*.sha256 >>"$LOG" 2>&1) ||
      ! ditto -x -k "$dir"/*.zip "$dir/unz"; then
      log "install: download or checksum failed for $tag"
      rm -rf "$dir"
      return 1
    fi
    touch "$dir/verified"
  fi

  local relaunch=0
  if app_running; then
    if [ "$(state_get asked-for)" = "$tag" ]; then
      log "install: $tag waits for Orca Minimal to quit"
      return
    fi
    state_set asked-for "$tag"
    if ! ask_to_restart "$commit"; then
      log "install: postponed; installs on the first run after Orca Minimal quits"
      return
    fi
    osascript -e 'quit app "Orca Minimal"' >/dev/null 2>&1 || true
    for _ in $(seq 1 30); do app_running || break; sleep 1; done
    if app_running; then
      log "install: Orca Minimal did not quit"
      notify "更新未完成" "Orca Minimal 没有退出，下次再试"
      return
    fi
    relaunch=1
  fi

  log "install: installing $tag"
  rm -rf "$STATE_DIR/previous.app"
  if [ -d "$APP" ]; then mv "$APP" "$STATE_DIR/previous.app" || return 1; fi
  ditto "$dir/unz/Orca Minimal.app" "$APP" && xattr -cr "$APP"
  if ! codesign --verify --deep --strict "$APP" >>"$LOG" 2>&1; then
    log "install: signature check failed, restoring previous build"
    rm -rf "$APP"
    [ -d "$STATE_DIR/previous.app" ] && mv "$STATE_DIR/previous.app" "$APP"
    notify "更新失败" "签名校验未通过，已恢复旧版本"
    return
  fi
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$APP" || true
  find "$STATE_DIR/downloads" -mindepth 1 -maxdepth 1 ! -name "$tag" -exec rm -rf {} +
  if [ "$relaunch" = 1 ]; then open "$APP"; fi
  notify "已更新到 $commit" "上一个版本备份在 $STATE_DIR/previous.app"
}

# ---------- launchd ----------

do_setup() {
  local bin="$STATE_DIR/orca-minimal-update.sh"
  # Run a copy so branch switches in the checkout never change or remove the running script.
  cp "$0" "$bin" && chmod +x "$bin"
  mkdir -p "$(dirname "$PLIST")"
  cat >"$PLIST" <<PLISTEOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array><string>$bin</string><string>run</string></array>
  <key>StartCalendarInterval</key>
  <array>
    <dict><key>Hour</key><integer>9</integer><key>Minute</key><integer>0</integer></dict>
    <dict><key>Hour</key><integer>10</integer><key>Minute</key><integer>0</integer></dict>
  </array>
  <key>RunAtLoad</key><false/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>ORCA_REPO</key><string>$ORCA_REPO</string>
    <key>HTTPS_PROXY</key><string>${HTTPS_PROXY:-}</string>
    <key>HTTP_PROXY</key><string>${HTTP_PROXY:-}</string>
    <key>NO_PROXY</key><string>${NO_PROXY:-}</string>
  </dict>
</dict>
</plist>
PLISTEOF
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$PLIST"
  echo "Installed $LABEL (daily 09:00 sync, 09:00 and 10:00 install check). Log: $LOG"
}

do_uninstall() {
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  rm -f "$PLIST"
  echo "Removed $LABEL"
}

do_status() {
  echo "installed commit: $(installed_commit)"
  echo "latest release:   $(gh release list --repo "$FORK_REPO" --limit 30 --json tagName,createdAt \
    --jq "map(select(.tagName | startswith(\"$RELEASE_PREFIX\"))) | sort_by(.createdAt) | last | .tagName // \"none\"")"
  echo "latest build:     $(gh run list --repo "$FORK_REPO" --workflow fork-minimal-build.yml --limit 1 \
    --json status,conclusion,headSha,url --jq '.[0] | "\(.status) \(.conclusion // "") \(.headSha[0:12]) \(.url)"' 2>/dev/null)"
  launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1 && echo "launchd job:      loaded" || echo "launchd job:      not loaded"
  echo "log:              $LOG"
}

case "${1:-run}" in
  sync) acquire_lock; do_sync ;;
  install) acquire_lock; do_install ;;
  run)
    acquire_lock
    do_sync daily || log "sync failed"
    do_install || log "install failed"
    ;;
  setup) do_setup ;;
  uninstall) do_uninstall ;;
  status) do_status ;;
  *) echo "usage: $0 [run|sync|install|setup|uninstall|status]" >&2; exit 2 ;;
esac
