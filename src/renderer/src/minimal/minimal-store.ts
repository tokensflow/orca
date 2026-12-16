import { create } from 'zustand'
import {
  DEFAULT_MINIMAL_SIDEBAR_MODE,
  MINIMAL_SIDEBAR_MODE_STORAGE_KEY,
  MINIMAL_UI_ENABLED_STORAGE_KEY,
  minimalCopy,
  type MinimalSidebarMode
} from './minimal-config'
import { useIntlLocale } from '@/i18n/use-translate'
import './minimal.css'

type MinimalUiState = {
  minimalUiEnabled: boolean
  sidebarMode: MinimalSidebarMode
  /** The workspace last active on each axis, so switching axis brings its world back. Session only. */
  lastActiveByMode: Partial<Record<MinimalSidebarMode, string>>
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Private or full storage: the switch still applies for this session.
  }
}

// On by default; unit tests keep testing upstream behaviour unless they opt in.
const DEFAULT_ENABLED = import.meta.env.MODE !== 'test'

function readEnabled(): boolean {
  const stored = readStorage(MINIMAL_UI_ENABLED_STORAGE_KEY)
  return stored === null ? DEFAULT_ENABLED : stored === 'true'
}

function readSidebarMode(): MinimalSidebarMode {
  const stored = readStorage(MINIMAL_SIDEBAR_MODE_STORAGE_KEY)
  return stored === 'bot' || stored === 'project' ? stored : DEFAULT_MINIMAL_SIDEBAR_MODE
}

function syncDocumentFlag(enabled: boolean): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.orcaMinimal = enabled ? 'true' : 'false'
  }
}

const useMinimalUiStore = create<MinimalUiState>(() => ({
  minimalUiEnabled: typeof window === 'undefined' ? DEFAULT_ENABLED : readEnabled(),
  sidebarMode: typeof window === 'undefined' ? DEFAULT_MINIMAL_SIDEBAR_MODE : readSidebarMode(),
  lastActiveByMode: {}
}))

syncDocumentFlag(useMinimalUiStore.getState().minimalUiEnabled)

if (typeof window !== 'undefined') {
  // Every Orca window shares this storage; follow a toggle made in another window.
  window.addEventListener('storage', (event) => {
    if (
      event.key === MINIMAL_UI_ENABLED_STORAGE_KEY ||
      event.key === MINIMAL_SIDEBAR_MODE_STORAGE_KEY
    ) {
      const minimalUiEnabled = readEnabled()
      useMinimalUiStore.setState({ minimalUiEnabled, sidebarMode: readSidebarMode() })
      syncDocumentFlag(minimalUiEnabled)
    }
  })
}

export function isMinimalUiEnabled(): boolean {
  return useMinimalUiStore.getState().minimalUiEnabled
}

export function useMinimalUiEnabled(): boolean {
  return useMinimalUiStore((s) => s.minimalUiEnabled)
}

export function setMinimalUiEnabled(enabled: boolean): void {
  writeStorage(MINIMAL_UI_ENABLED_STORAGE_KEY, String(enabled))
  useMinimalUiStore.setState({ minimalUiEnabled: enabled })
  syncDocumentFlag(enabled)
}

/** Null when minimal mode is off or the window has its own scoped sidebar. */
export function useMinimalSidebarMode(scopedWindow: boolean): MinimalSidebarMode | null {
  return useMinimalUiStore((s) => (s.minimalUiEnabled && !scopedWindow ? s.sidebarMode : null))
}

export function readMinimalSidebarMode(): MinimalSidebarMode {
  return useMinimalUiStore.getState().sidebarMode
}

export function setMinimalSidebarMode(sidebarMode: MinimalSidebarMode): void {
  writeStorage(MINIMAL_SIDEBAR_MODE_STORAGE_KEY, sidebarMode)
  useMinimalUiStore.setState({ sidebarMode })
}

export function rememberMinimalActiveWorkspace(
  mode: MinimalSidebarMode,
  workspaceId: string
): void {
  const { lastActiveByMode } = useMinimalUiStore.getState()
  if (lastActiveByMode[mode] !== workspaceId) {
    useMinimalUiStore.setState({ lastActiveByMode: { ...lastActiveByMode, [mode]: workspaceId } })
  }
}

export function readMinimalLastActive(mode: MinimalSidebarMode): string | undefined {
  return useMinimalUiStore.getState().lastActiveByMode[mode]
}

/** The titlebar brand suffix that tells this build from official Orca; null when minimal mode is off. */
export function useMinimalBrandSuffix(): string | null {
  const enabled = useMinimalUiEnabled()
  const locale = useIntlLocale()
  return enabled ? minimalCopy(locale, 'brandSuffix') : null
}
