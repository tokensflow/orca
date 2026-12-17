// Everything the upstream sidebar mounts for Minimal UI, behind one import so its guards stay one-liners.
import type React from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { selectSidebarBotsShown } from '@/components/sidebar/worktree-list/navigation/sidebar-keyboard-cycle-state'
import { PROJECTS_SECTION_GROUP_KEY } from '../../../shared/sidebar-list/sections/group-keys'
import { minimalSidebarContent } from './minimal-config'
import { useMinimalHides, useMinimalSidebarMode } from './minimal-store'
import { MinimalBotsOffNotice } from './MinimalBotsOffNotice'
import { MinimalSidebarFooter } from './MinimalSidebarFooter'

export { useMinimalSidebarMode as useMode }
export { MinimalAxisSwitcher as AxisSwitcher } from './MinimalAxisSwitcher'
export { minimalSidebarContent as content }

/** With the app rail hidden the footer carries Settings and activity pills; otherwise upstream's update pill. */
export function Footer({ fallback }: { fallback: React.ReactNode }): React.ReactNode {
  return useMinimalHides('appRail') ? <MinimalSidebarFooter /> : fallback
}

export function useAxis(setScoped: boolean) {
  const mode = useMinimalSidebarMode(setScoped)
  const botsEnabled = useAppStore((s) => !setScoped && selectSidebarBotsShown(s))
  const content = mode ? minimalSidebarContent(mode, botsEnabled) : null
  const botsOnly = content === 'bots'
  const botsShown = botsEnabled && (!mode || botsOnly)
  const projectsCollapsed = useAppStoreKey('collapsedGroups', (groups) =>
    Boolean(!mode && botsShown && groups.has(PROJECTS_SECTION_GROUP_KEY))
  )
  return { mode, content, botsOnly, botsShown, projectsCollapsed }
}

/** Bots alone, the Bots-off notice, or upstream's sections when minimal mode is off or on Projects. */
export function sections(
  content: ReturnType<typeof minimalSidebarContent> | null,
  botsSection: React.ReactNode,
  upstream: React.ReactNode[]
): React.ReactNode[] {
  if (content === 'bots') {
    return [botsSection]
  }
  return content === 'bots-off' ? [<MinimalBotsOffNotice key="bots-off" />] : upstream
}
