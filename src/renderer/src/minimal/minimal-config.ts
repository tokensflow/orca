// Minimal UI (thin fork): every whitelist and constant the subtraction uses lives here.

export const MINIMAL_UI_ENABLED_STORAGE_KEY = 'orca.minimalUi.enabled'
export const MINIMAL_SIDEBAR_MODE_STORAGE_KEY = 'orca.minimalUi.sidebarMode'

export type MinimalSidebarMode = 'bot' | 'project'
export const DEFAULT_MINIMAL_SIDEBAR_MODE: MinimalSidebarMode = 'bot'

/** What the minimal sidebar lists for an axis: never Projects while Bot is picked. */
export function minimalSidebarContent(
  mode: MinimalSidebarMode,
  botsEnabled: boolean
): 'bots' | 'bots-off' | 'projects' {
  if (mode === 'project') {
    return 'projects'
  }
  return botsEnabled ? 'bots' : 'bots-off'
}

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
const MINIMAL_HIDDEN_COMPOSER_CONTROL_IDS: ReadonlySet<string> = new Set(['dictation', 'draft'])

/** The context ring stays out of the way until the window is this full. */
export const MINIMAL_CONTEXT_USAGE_REVEAL_PERCENTAGE = 60

export function minimalHidesComposerControl(id: string, contextPercentage: number | null): boolean {
  if (id === 'context') {
    return (contextPercentage ?? 0) < MINIMAL_CONTEXT_USAGE_REVEAL_PERCENTAGE
  }
  return MINIMAL_HIDDEN_COMPOSER_CONTROL_IDS.has(id)
}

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
  | 'brandSuffix'
  | 'botsOffTitle'
  | 'botsOffBody'
  | 'botsOffAction'
  | 'portsActive'
  | 'agentsWorking'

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
    modeGroup: 'Minimal UI',
    brandSuffix: 'Minimal',
    botsOffTitle: 'Bots are turned off',
    botsOffBody: 'Turn bots on in Settings to list them here.',
    botsOffAction: 'Open Bot settings',
    portsActive: '{{count}} open ports',
    agentsWorking: '{{count}} agents working'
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
    modeGroup: '极简界面',
    brandSuffix: 'Minimal',
    botsOffTitle: 'Bot 已关闭',
    botsOffBody: '在设置中开启 Bot 后，它们会显示在这里。',
    botsOffAction: '打开 Bot 设置',
    portsActive: '{{count}} 个端口运行中',
    agentsWorking: '{{count}} 个智能体运行中'
  }
}

/** Minimal-only strings, kept out of the upstream locale catalogs so rebases never touch them. */
export function minimalCopy(
  intlLocale: string,
  key: MinimalCopyKey,
  values?: Record<string, string | number>
): string {
  const text = COPY[intlLocale.toLowerCase().startsWith('zh') ? 'zh' : 'en'][key]
  return values ? text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(values[name])) : text
}
