// Everything the upstream sidebar mounts for Minimal UI, behind one import so its guards stay one-liners.
import type React from 'react'
import { minimalSidebarContent } from './minimal-config'
import { useMinimalHides, useMinimalSidebarMode } from './minimal-store'
import { MinimalAxisSwitcher } from './MinimalAxisSwitcher'
import { MinimalBotsOffNotice } from './MinimalBotsOffNotice'
import { MinimalSidebarFooter } from './MinimalSidebarFooter'
import { SidebarUpdatePillGate } from '@/components/sidebar/updates/SidebarUpdatePillGate'

export { useMinimalSidebarMode as useMode }
export { minimalSidebarContent as content }

/** With the app rail hidden the footer carries Settings and activity pills; otherwise upstream's update pill. */
export function Footer(): React.JSX.Element {
  return useMinimalHides('appRail') ? <MinimalSidebarFooter /> : <SidebarUpdatePillGate />
}

/** The sidebar's list, topped by the Bot/Projects switcher while Minimal UI is on. */
export function WithSwitcher({ mode, children }: { mode: unknown; children: React.ReactNode }) {
  return (
    <>
      {mode ? <MinimalAxisSwitcher /> : null}
      {children}
    </>
  )
}

type SectionsVisible = { projects: boolean; bots: boolean; threads: boolean }

/** Minimal UI's one-axis view on top of upstream's section visibility. On the Bot axis Projects is hidden
 * (Bots fills the sidebar, nothing folds); on the Project axis Bots is. */
export function useAxis(setScoped: boolean, mainList: boolean, visible: SectionsVisible) {
  const mode = useMinimalSidebarMode(setScoped)
  const botsVisible = mainList && visible.bots
  const content = mode ? minimalSidebarContent(mode, botsVisible) : null
  const botsOnly = content === 'bots'
  return {
    mode,
    content,
    botsShown: botsVisible && (!mode || botsOnly),
    projectsHidden: mainList && (!visible.projects || botsOnly)
  }
}

/** Bots alone, the Bots-off notice, or upstream's sections when minimal mode is off or on Projects. */
export function sections<K extends string>(
  content: ReturnType<typeof minimalSidebarContent> | null,
  upstream: Record<K, React.ReactNode> & { bots: React.ReactNode }
): Record<K, React.ReactNode> {
  if (!content || content === 'projects') {
    return upstream
  }
  const only = content === 'bots' ? upstream.bots : <MinimalBotsOffNotice key="bots-off" />
  const hidden = Object.fromEntries(Object.keys(upstream).map((key) => [key, null]))
  return { ...hidden, bots: only } as Record<K, React.ReactNode>
}
