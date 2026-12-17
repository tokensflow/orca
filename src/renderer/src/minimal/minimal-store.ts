import { create } from 'zustand'
import {
  DEFAULT_MINIMAL_SIDEBAR_MODE,
  MINIMAL_FEATURE_DEFAULTS,
  MINIMAL_FEATURES,
  MINIMAL_FEATURES_STORAGE_KEY,
  MINIMAL_SIDEBAR_MODE_STORAGE_KEY,
  MINIMAL_UI_ENABLED_STORAGE_KEY,
  minimalCopy,
  minimalFeatureRecord,
  type MinimalFeatureFlags,
  type MinimalFeatureId,
  type MinimalSidebarMode
} from './minimal-config'
import { useIntlLocale } from '@/i18n/use-translate'
import './minimal.css'

type MinimalUiState = {
  minimalUiEnabled: boolean
  /** The saved per-feature choices, kept while the master switch is off. */
  features: MinimalFeatureFlags
  /** What is hidden right now: master on and the feature's switch on. One reference per change. */
  hidden: MinimalFeatureFlags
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

/** Saved choices over the defaults: unknown keys and non-boolean values are ignored. */
function readFeatures(): MinimalFeatureFlags {
  const features: Record<MinimalFeatureId, boolean> = { ...MINIMAL_FEATURE_DEFAULTS }
  let stored: unknown = null
  try {
    stored = JSON.parse(readStorage(MINIMAL_FEATURES_STORAGE_KEY) ?? 'null')
  } catch {
    // Corrupt JSON reads as no saved choices.
  }
  if (stored && typeof stored === 'object') {
    for (const { id } of MINIMAL_FEATURES) {
      const value: unknown = Reflect.get(stored, id)
      if (typeof value === 'boolean') {
        features[id] = value
      }
    }
  }
  return features
}

function deriveHidden(enabled: boolean, features: MinimalFeatureFlags): MinimalFeatureFlags {
  return minimalFeatureRecord((id) => enabled && features[id])
}

function syncDocumentFlags(enabled: boolean, hidden: MinimalFeatureFlags): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement
    root.dataset.orcaMinimal = enabled ? 'true' : 'false'
    // minimal.css hides by feature: :root[data-orca-minimal-hide~='<id>'].
    root.dataset.orcaMinimalHide = MINIMAL_FEATURES.filter(({ id }) => hidden[id])
      .map(({ id }) => id)
      .join(' ')
  }
}

const initialEnabled = typeof window === 'undefined' ? DEFAULT_ENABLED : readEnabled()
const initialFeatures = typeof window === 'undefined' ? MINIMAL_FEATURE_DEFAULTS : readFeatures()

const useMinimalUiStore = create<MinimalUiState>(() => ({
  minimalUiEnabled: initialEnabled,
  features: initialFeatures,
  hidden: deriveHidden(initialEnabled, initialFeatures),
  sidebarMode: typeof window === 'undefined' ? DEFAULT_MINIMAL_SIDEBAR_MODE : readSidebarMode(),
  lastActiveByMode: {}
}))

function applyFlags(minimalUiEnabled: boolean, features: MinimalFeatureFlags): void {
  const hidden = deriveHidden(minimalUiEnabled, features)
  useMinimalUiStore.setState({ minimalUiEnabled, features, hidden })
  syncDocumentFlags(minimalUiEnabled, hidden)
}

syncDocumentFlags(initialEnabled, useMinimalUiStore.getState().hidden)

if (typeof window !== 'undefined') {
  // Every Orca window shares this storage; follow a toggle made in another window.
  window.addEventListener('storage', (event) => {
    if (
      event.key === MINIMAL_UI_ENABLED_STORAGE_KEY ||
      event.key === MINIMAL_FEATURES_STORAGE_KEY ||
      event.key === MINIMAL_SIDEBAR_MODE_STORAGE_KEY
    ) {
      useMinimalUiStore.setState({ sidebarMode: readSidebarMode() })
      applyFlags(readEnabled(), readFeatures())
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
  applyFlags(enabled, useMinimalUiStore.getState().features)
}

/** True when Minimal UI is on and hides this feature. */
export function useMinimalHides(id: MinimalFeatureId): boolean {
  return useMinimalUiStore((s) => s.hidden[id])
}

/** Every feature's hidden state, for upstream files with several guards. */
export function useMinimalHidden(): MinimalFeatureFlags {
  return useMinimalUiStore((s) => s.hidden)
}

export function minimalHides(id: MinimalFeatureId): boolean {
  return useMinimalUiStore.getState().hidden[id]
}

/** The saved per-feature choices, which the Settings page shows even while the master switch is off. */
export function useMinimalFeatures(): MinimalFeatureFlags {
  return useMinimalUiStore((s) => s.features)
}

function saveFeatures(features: MinimalFeatureFlags): void {
  writeStorage(MINIMAL_FEATURES_STORAGE_KEY, JSON.stringify(features))
  applyFlags(useMinimalUiStore.getState().minimalUiEnabled, features)
}

export function setMinimalFeatureHidden(id: MinimalFeatureId, hidden: boolean): void {
  saveFeatures({ ...useMinimalUiStore.getState().features, [id]: hidden })
}

export function resetMinimalFeatures(): void {
  saveFeatures(MINIMAL_FEATURE_DEFAULTS)
}

/** Keeps Minimal UI on but shows every feature. */
export function showAllMinimalFeatures(): void {
  saveFeatures(deriveHidden(false, MINIMAL_FEATURE_DEFAULTS))
}

/** Null when the Bot/Projects switcher is off or the window has its own scoped sidebar. */
export function useMinimalSidebarMode(scopedWindow: boolean): MinimalSidebarMode | null {
  return useMinimalUiStore((s) => (s.hidden.sidebarAxis && !scopedWindow ? s.sidebarMode : null))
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

/** The titlebar brand suffix that tells this build from official Orca; null when it is switched off. */
export function useMinimalBrandSuffix(): string | null {
  const enabled = useMinimalHides('brandSuffix')
  const locale = useIntlLocale()
  return enabled ? minimalCopy(locale, 'brandSuffix') : null
}
