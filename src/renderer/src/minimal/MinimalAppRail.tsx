import React, { useEffect, useRef } from 'react'
import { Bot, FolderGit2, Settings } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useAppStore } from '@/store/index'
import { useAppStoreFields, useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { useIntlLocale } from '@/i18n/use-translate'
import { isBotPage } from '@/components/bots/bot-workspace'
import {
  activateListRailItem,
  isWorkspacesRailItemActive,
  navigateFromRail
} from '@/components/app-rail/app-rail-navigation'
import { WORKSPACE_LIST_REGION_ID } from '@/components/app-rail/app-rail-layout'
import { MINIMAL_APP_RAIL_WIDTH, minimalCopy, type MinimalSidebarMode } from './minimal-config'
import {
  readMinimalSidebarMode,
  setMinimalSidebarMode,
  useMinimalSidebarMode
} from './minimal-store'

let rightSidebarClosedThisSession = false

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

/** Opening a workspace from anywhere (palette, notification, history) moves the list to the axis that owns it. */
function useSidebarModeFollowsActiveWorkspace(): void {
  const activeWorktreeId = useAppStoreKey('activeWorktreeId')
  const previous = useRef(activeWorktreeId)
  useEffect(() => {
    if (previous.current === activeWorktreeId) {
      return
    }
    previous.current = activeWorktreeId
    if (activeWorktreeId) {
      setMinimalSidebarMode(isBotPage(activeWorktreeId) ? 'bot' : 'project')
    }
  }, [activeWorktreeId])
}

function activateMode(mode: MinimalSidebarMode): void {
  navigateFromRail(() => {
    const sameMode = readMinimalSidebarMode() === mode
    setMinimalSidebarMode(mode)
    const state = useAppStore.getState()
    // Re-clicking the shown axis toggles the list like upstream Workspaces; switching axis always shows it.
    if (sameMode || !isWorkspacesRailItemActive(state)) {
      // oxlint-disable-next-line app-store-performance/no-wildcard-subscription -- one-shot click navigation, not a subscription.
      activateListRailItem(useAppStore, 'workspaces')
    } else if (!state.sidebarOpen) {
      state.setSidebarOpen(true)
    }
  })
}

function MinimalRailButton({
  icon,
  label,
  active,
  ...props
}: Omit<React.ComponentProps<'button'>, 'children'> & {
  icon: React.ReactNode
  label: string
  active: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      className={cn(
        'flex w-11 flex-col items-center gap-0.5 rounded-md py-1.5 text-[10px] leading-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-muted-foreground',
        active
          ? 'bg-worktree-sidebar-foreground/10 text-foreground'
          : 'text-muted-foreground hover:bg-worktree-sidebar-foreground/6 hover:text-foreground'
      )}
    >
      {icon}
      <span className="max-w-full truncate">{label}</span>
    </button>
  )
}

/** Minimal rail: Bot and Projects pick the sidebar's single axis; Settings sits in the bottom corner. */
export function MinimalAppRail({
  listVisible,
  style
}: {
  listVisible: boolean
  style?: React.CSSProperties
}): React.JSX.Element {
  const locale = useIntlLocale()
  const mode = useMinimalSidebarMode(false)
  const listActive = useAppStoreFields(['activeView', 'sidebarBody'], isWorkspacesRailItemActive)
  useRightSidebarClosedByDefault()
  useSidebarModeFollowsActiveWorkspace()
  const iconProps = { size: 16, strokeWidth: 1.75, 'aria-hidden': true } as const
  const modeButton = (id: MinimalSidebarMode, label: string, icon: React.ReactNode) => (
    <MinimalRailButton
      data-minimal-rail-item={id}
      icon={icon}
      label={label}
      active={listActive && mode === id}
      aria-current={listActive && mode === id ? 'page' : undefined}
      aria-expanded={listActive && mode === id ? listVisible : undefined}
      aria-controls={WORKSPACE_LIST_REGION_ID}
      onClick={() => activateMode(id)}
    />
  )
  return (
    <nav
      aria-label={minimalCopy(locale, 'navigation')}
      data-minimal-app-rail=""
      className={cn(
        'relative flex min-h-0 flex-1 shrink-0 flex-col items-center justify-between bg-worktree-sidebar pt-2 pb-2',
        listVisible &&
          'after:pointer-events-none after:absolute after:top-2.5 after:right-0 after:bottom-2.5 after:w-px after:bg-worktree-sidebar-border'
      )}
      style={{ ...style, width: MINIMAL_APP_RAIL_WIDTH }}
    >
      <div className="flex flex-col items-center gap-1.5">
        {modeButton('bot', minimalCopy(locale, 'bot'), <Bot {...iconProps} />)}
        {modeButton('project', minimalCopy(locale, 'projects'), <FolderGit2 {...iconProps} />)}
      </div>
      <MinimalRailButton
        data-minimal-rail-item="settings"
        icon={<Settings {...iconProps} />}
        label={minimalCopy(locale, 'settings')}
        active={false}
        onClick={() => appStoreActions.openSettingsPage()}
      />
    </nav>
  )
}
