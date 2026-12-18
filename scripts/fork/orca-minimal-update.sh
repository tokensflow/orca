#!/bin/bash
# Orca Minimal updater (tokensflow/orca fork only). The Mac only downloads and installs.
#
# The cloud does the rest: fork-upstream-sync.yml rebases the fork onto upstream daily and
# fork-minimal-build.yml publishes a minimal-auto-* release.
#
#   install  Install the newest minimal-auto-* release into /Applications/Orca Minimal.app,
#            and notify once when the latest cloud sync or build failed. (What launchd runs.)
#   setup    Install the launchd job. uninstall removes it. status prints the current state.
set -euo pipefail

CONFIG_FILE="$HOME/.config/orca-minimal-updater.env"
# shellcheck disable=SC1090
[ -f "$CONFIG_FILE" ] && . "$CONFIG_FILE"

FORK_REPO="tokensflow/orca"
RELEASE_PREFIX="minimal-auto-"
APP="/Applications/Orca Minimal.app"
STATE_DIR="$HOME/Library/Application Support/orca-minimal-updater"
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

# ---------- cloud health ----------

notify_cloud_failures() {
  local wf run
  for wf in fork-upstream-sync.yml fork-minimal-build.yml; do
    run="$(gh run list --repo "$FORK_REPO" --workflow "$wf" --limit 1 \
      --json databaseId,conclusion,url --jq '.[0] | select(.conclusion == "failure") | "\(.databaseId) \(.url)"' 2>/dev/null || true)"
    [ -z "$run" ] && continue
    if [ "$(state_get "failed-$wf")" != "${run%% *}" ]; then
      state_set "failed-$wf" "${run%% *}"
      log "cloud: $wf failed: ${run#* }"
      if [ "$wf" = fork-upstream-sync.yml ]; then
        notify "上游同步有冲突" "需要手动或交给 Agent 处理：${run#* }"
      else
        notify "云端编译失败" "${run#* }"
      fi
    fi
  done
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
  <key>ProgramArguments</key><array><string>$bin</string><string>install</string></array>
  <key>StartCalendarInterval</key>
  <array>
    <dict><key>Hour</key><integer>10</integer><key>Minute</key><integer>0</integer></dict>
    <dict><key>Hour</key><integer>14</integer><key>Minute</key><integer>0</integer></dict>
    <dict><key>Hour</key><integer>19</integer><key>Minute</key><integer>0</integer></dict>
  </array>
  <key>RunAtLoad</key><false/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>HTTPS_PROXY</key><string>${HTTPS_PROXY:-}</string>
    <key>HTTP_PROXY</key><string>${HTTP_PROXY:-}</string>
    <key>NO_PROXY</key><string>${NO_PROXY:-}</string>
  </dict>
</dict>
</plist>
PLISTEOF
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$PLIST"
  echo "Installed $LABEL (install check daily at 10:00, 14:00, 19:00). Log: $LOG"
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
  echo "latest sync:      $(gh run list --repo "$FORK_REPO" --workflow fork-upstream-sync.yml --limit 1 \
    --json status,conclusion,createdAt,url --jq '.[0] | "\(.status) \(.conclusion // "") \(.createdAt) \(.url)"' 2>/dev/null)"
  echo "latest build:     $(gh run list --repo "$FORK_REPO" --workflow fork-minimal-build.yml --limit 1 \
    --json status,conclusion,headSha,url --jq '.[0] | "\(.status) \(.conclusion // "") \(.headSha[0:12]) \(.url)"' 2>/dev/null)"
  launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1 && echo "launchd job:      loaded" || echo "launchd job:      not loaded"
  echo "log:              $LOG"
}

case "${1:-install}" in
  install | run)
    acquire_lock
    notify_cloud_failures
    do_install || log "install failed"
    ;;
  setup) do_setup ;;
  uninstall) do_uninstall ;;
  status) do_status ;;
  *) echo "usage: $0 [install|setup|uninstall|status]" >&2; exit 2 ;;
esac
