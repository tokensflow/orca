import { useEffect, useRef } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { isBotPage } from '@/components/bots/bot-workspace'
import { BOTS_GROUP_KEY } from '../../../shared/sidebar-list/sections/group-keys'
import { rememberMinimalActiveWorkspace, setMinimalSidebarMode } from './minimal-store'

let rightSidebarClosedThisSession = false

/** Minimal UI lists Bots alone with no fold control, so a Bots fold saved in the full UI is opened. */
function useBotsUnfolded(): void {
  const botsFolded = useAppStoreKey('collapsedGroups', (groups) => groups.has(BOTS_GROUP_KEY))
  useEffect(() => {
    if (botsFolded) {
      appStoreActions.toggleCollapsedGroup(BOTS_GROUP_KEY)
    }
  }, [botsFolded])
}

/** Minimal mode starts each session with the inspector closed; Cmd+Shift+E and the titlebar toggle still open it. */
function useRightSidebarClosedByDefault(): void {
  const persistedUIReady = useAppStoreKey('persistedUIReady')
  useEffect(() => {
    if (persistedUIReady && !rightSidebarClosedThisSession) {
      rightSidebarClosedThisSession = true
      appStoreActions.setRightSidebarOpen(false)
    }
  }, [persistedUIReady])
}

/**
 * Remembers each axis's latest workspace, and moves the list to the axis that owns a workspace opened from
 * anywhere (palette, notification, history). The startup workspace is remembered without moving the saved axis.
 */
function useSidebarModeFollowsActiveWorkspace(): void {
  const activeWorktreeId = useAppStoreKey('activeWorktreeId')
  const previous = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    const first = previous.current === undefined
    if (previous.current === activeWorktreeId) {
      return
    }
    previous.current = activeWorktreeId
    if (!activeWorktreeId) {
      return
    }
    const mode = isBotPage(activeWorktreeId) ? 'bot' : 'project'
    rememberMinimalActiveWorkspace(mode, activeWorktreeId)
    if (!first) {
      setMinimalSidebarMode(mode)
    }
  }, [activeWorktreeId])
}

/** Session hooks for Minimal UI; renders nothing, so the old 52px rail column is gone. */
export function MinimalShellHost(): null {
  useRightSidebarClosedByDefault()
  useSidebarModeFollowsActiveWorkspace()
  useBotsUnfolded()
  return null
}
