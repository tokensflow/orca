import { useAppStore } from '@/store/index'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import { readBots, readBotsEnabled } from '@/lib/bot-catalog'
import { findBotByWorkspace, isBotPage } from '@/components/bots/bot-workspace'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import {
  activateListRailItem,
  isWorkspacesRailItemActive,
  navigateFromRail
} from '@/components/app-rail/app-rail-navigation'
import type { MinimalSidebarMode } from './minimal-config'
import {
  readMinimalLastActive,
  readMinimalSidebarMode,
  setMinimalSidebarMode
} from './minimal-store'

function openBotAxis(): void {
  if (!readBotsEnabled()) {
    return
  }
  const bots = readBots()
  const remembered = readMinimalLastActive('bot')
  const bot = (remembered ? findBotByWorkspace(bots, remembered) : null) ?? bots[0]
  if (bot) {
    // The bot row module rides the lazily loaded Bots section; load it only when a switch needs it.
    void import('@/components/bots/BotRow').then(({ openBotFromSidebar }) =>
      openBotFromSidebar(bot, () => {})
    )
  }
}

function openProjectAxis(): void {
  const remembered = readMinimalLastActive('project')
  if (remembered && !isBotPage(remembered) && activateAndRevealWorkspace(remembered)) {
    return
  }
  const state = useAppStore.getState()
  for (const repo of state.repos) {
    const worktree = selectWorktreesByRepo(state)[repo.id]?.find((entry) => !entry.isArchived)
    if (worktree && activateAndRevealWorkspace(worktree.id)) {
      return
    }
  }
}

/**
 * Picks the sidebar's axis and brings that axis's last workspace (or its first) to the center pane.
 * The shown axis is a no-op: collapsing stays with the titlebar toggle and Cmd+B.
 */
export function switchMinimalAxis(mode: MinimalSidebarMode): void {
  navigateFromRail(() => {
    const state = useAppStore.getState()
    if (!isWorkspacesRailItemActive(state)) {
      // oxlint-disable-next-line app-store-performance/no-wildcard-subscription -- one-shot click navigation, not a subscription.
      activateListRailItem(useAppStore, 'workspaces')
    } else if (!state.sidebarOpen) {
      state.setSidebarOpen(true)
    }
    if (readMinimalSidebarMode() === mode) {
      return
    }
    setMinimalSidebarMode(mode)
    if (mode === 'bot') {
      openBotAxis()
    } else {
      openProjectAxis()
    }
  })
}
