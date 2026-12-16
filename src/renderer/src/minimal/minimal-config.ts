// Minimal UI (thin fork): every whitelist and constant the subtraction uses lives here.

export const MINIMAL_UI_ENABLED_STORAGE_KEY = 'orca.minimalUi.enabled'
export const MINIMAL_SIDEBAR_MODE_STORAGE_KEY = 'orca.minimalUi.sidebarMode'

export type MinimalSidebarMode = 'bot' | 'project'
export const DEFAULT_MINIMAL_SIDEBAR_MODE: MinimalSidebarMode = 'bot'

/** The minimal rail is wider than the upstream 40px rail so each button carries a text label. */
export const MINIMAL_APP_RAIL_WIDTH = 52

/** Settings pages listed flat; every other page folds into the "More settings" drawer. Order is display order. */
export const MINIMAL_CORE_SETTINGS_SECTION_IDS: readonly string[] = [
  'general',
  'appearance',
  'agents',
  'accounts',
  'mcp-servers',
  'terminal',
  'shortcuts'
]

export const MINIMAL_CORE_SETTINGS_GROUP_ID = 'minimal-core'

/** Low-frequency composer toolbar items dropped in minimal mode. Attach, permissions, model and send stay. */
export const MINIMAL_HIDDEN_COMPOSER_CONTROL_IDS: ReadonlySet<string> = new Set([
  'dictation',
  'context',
  'draft'
])

/** Extra Settings search terms for the Minimal UI switch, in both supported copy languages. */
export const MINIMAL_UI_SEARCH_KEYWORDS: readonly string[] = [
  'minimal',
  'simple',
  'clean',
  'zen',
  '极简',
  '精简',
  '简洁'
]

type MinimalCopyKey =
  | 'bot'
  | 'projects'
  | 'settings'
  | 'navigation'
  | 'coreSettings'
  | 'moreSettings'
  | 'modeTitle'
  | 'modeDescription'
  | 'modeGroup'

const COPY: Record<'en' | 'zh', Record<MinimalCopyKey, string>> = {
  en: {
    bot: 'Bot',
    projects: 'Projects',
    settings: 'Settings',
    navigation: 'App navigation',
    coreSettings: 'Essentials',
    moreSettings: 'More settings',
    modeTitle: 'Minimal UI Mode',
    modeDescription:
      'Show only Bots, Projects and Settings. Hides the status bar, tips, update prompts and the inspector. Turn off to restore the full Orca interface.',
    modeGroup: 'Minimal UI'
  },
  zh: {
    bot: 'Bot',
    projects: '项目',
    settings: '设置',
    navigation: '应用导航',
    coreSettings: '常用',
    moreSettings: '更多设置',
    modeTitle: '极简界面模式',
    modeDescription:
      '只保留 Bot、项目与设置入口，隐藏底部状态栏、提示、更新弹窗与右侧检查器。关闭后恢复 Orca 完整界面。',
    modeGroup: '极简界面'
  }
}

/** Minimal-only strings, kept out of the upstream locale catalogs so rebases never touch them. */
export function minimalCopy(intlLocale: string, key: MinimalCopyKey): string {
  return COPY[intlLocale.toLowerCase().startsWith('zh') ? 'zh' : 'en'][key]
}
