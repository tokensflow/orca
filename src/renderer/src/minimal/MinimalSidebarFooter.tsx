import React from 'react'
import { Activity, Settings } from 'lucide-react'
import { useIntlLocale } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { lazyWithRetry } from '@/app-shell/startup/lazy-with-retry'
import { getWorkspacePortGroups } from '@/lib/workspace-ports/workspace-port-groups'
import { useAgentBucketCounts } from '@/components/dashboard/bucket-counts/useAgentBucketCounts'
import { minimalCopy } from './minimal-config'

const PortsStatusSegment = lazyWithRetry(() =>
  import('@/components/status-bar/host-connections/PortsStatusSegment').then((module) => ({
    default: module.PortsStatusSegment
  }))
)

const PILL_CLASS =
  'inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] tabular-nums text-muted-foreground transition-colors hover:bg-worktree-sidebar-foreground/6 hover:text-foreground'

/** Settings, plus pills that appear only while something runs: open ports and working agents. */
export function MinimalSidebarFooterContent({
  portCount,
  workingCount
}: {
  portCount: number
  workingCount: number
}): React.JSX.Element {
  const locale = useIntlLocale()
  return (
    <div
      data-minimal-sidebar-footer=""
      className="flex items-center justify-between gap-1 border-t border-worktree-sidebar-border px-2 py-1.5"
    >
      <button
        type="button"
        data-minimal-settings=""
        onClick={() => appStoreActions.openSettingsPage()}
        className="inline-flex h-6 items-center gap-1.5 rounded-md px-1.5 text-[12px] text-worktree-sidebar-foreground/70 transition-colors hover:bg-worktree-sidebar-foreground/6 hover:text-worktree-sidebar-foreground"
      >
        <Settings className="size-3.5" aria-hidden />
        {minimalCopy(locale, 'settings')}
      </button>
      <div className="flex items-center gap-0.5">
        {workingCount > 0 ? (
          <button
            type="button"
            data-minimal-activity="agents"
            aria-label={minimalCopy(locale, 'agentsWorking', { count: workingCount })}
            title={minimalCopy(locale, 'agentsWorking', { count: workingCount })}
            onClick={() => appStoreActions.openActivityPage()}
            className={PILL_CLASS}
          >
            <Activity className="size-3" aria-hidden />
            {workingCount}
          </button>
        ) : null}
        {portCount > 0 ? (
          // The status bar's own Ports popover, so the list, refresh and open-in-browser stay upstream's.
          <span data-minimal-activity="ports" className="text-[11px]">
            <React.Suspense fallback={null}>
              <PortsStatusSegment />
            </React.Suspense>
          </span>
        ) : null}
      </div>
    </div>
  )
}

export function MinimalSidebarFooter(): React.JSX.Element {
  const portCount = useAppStoreKey('workspacePortScansByKey', (scansByKey) =>
    getWorkspacePortGroups(scansByKey).reduce((n, group) => n + group.ports.length, 0)
  )
  const workingCount = useAgentBucketCounts().working
  return <MinimalSidebarFooterContent portCount={portCount} workingCount={workingCount} />
}
