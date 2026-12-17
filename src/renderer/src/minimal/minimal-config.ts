// Minimal UI (thin fork): every whitelist and constant the subtraction uses lives here.

export const MINIMAL_UI_ENABLED_STORAGE_KEY = 'orca.minimalUi.enabled'
export const MINIMAL_SIDEBAR_MODE_STORAGE_KEY = 'orca.minimalUi.sidebarMode'
export const MINIMAL_FEATURES_STORAGE_KEY = 'orca.minimalUi.features'

export type MinimalFeatureGroup =
  | 'shell'
  | 'sidebar'
  | 'onboarding'
  | 'notifications'
  | 'chat'
  | 'settings'

/** Everything Minimal UI removes, each with its own switch. Order is display order; on means Minimal's behaviour. */
const FEATURE_LIST = [
  ['statusBar', 'shell'],
  ['appRail', 'shell'],
  ['historyArrows', 'shell'],
  ['inspectorClosedOnLaunch', 'shell'],
  ['brandSuffix', 'shell'],
  ['sidebarAxis', 'sidebar'],
  ['botsSearch', 'sidebar'],
  ['setupGuide', 'onboarding'],
  ['onboarding', 'onboarding'],
  ['featureTips', 'onboarding'],
  ['contextualTours', 'onboarding'],
  ['appRailIntro', 'onboarding'],
  ['chatUiHereCard', 'onboarding'],
  ['starNag', 'notifications'],
  ['updateCard', 'notifications'],
  ['agentCliUpdateCard', 'notifications'],
  ['pet', 'notifications'],
  ['chatTimeline', 'chat'],
  ['chatHandOff', 'chat'],
  ['chatSettingsButton', 'chat'],
  ['composerDictation', 'chat'],
  ['composerDraft', 'chat'],
  ['contextRingUntil60', 'chat'],
  ['composerWorkspace', 'chat'],
  ['settingsFold', 'settings']
] as const satisfies readonly (readonly [string, MinimalFeatureGroup])[]

export type MinimalFeatureId = (typeof FEATURE_LIST)[number][0]
export type MinimalFeatureFlags = Readonly<Record<MinimalFeatureId, boolean>>

export const MINIMAL_FEATURE_GROUPS: readonly MinimalFeatureGroup[] = [
  'shell',
  'sidebar',
  'onboarding',
  'notifications',
  'chat',
  'settings'
]

export const MINIMAL_FEATURES: readonly {
  id: MinimalFeatureId
  group: MinimalFeatureGroup
  defaultHidden: boolean
}[] = FEATURE_LIST.map(([id, group]) => ({ id, group, defaultHidden: true }))

/** One value per feature id. */
export function minimalFeatureRecord<T>(
  value: (id: MinimalFeatureId) => T
): Readonly<Record<MinimalFeatureId, T>> {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the entries cover every MinimalFeatureId, since MINIMAL_FEATURES lists them all.
  return Object.fromEntries(MINIMAL_FEATURES.map(({ id }) => [id, value(id)])) as Record<
    MinimalFeatureId,
    T
  >
}

const DEFAULT_HIDDEN = new Map(MINIMAL_FEATURES.map((f) => [f.id, f.defaultHidden]))
export const MINIMAL_FEATURE_DEFAULTS: MinimalFeatureFlags = minimalFeatureRecord(
  (id) => DEFAULT_HIDDEN.get(id) === true
)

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
  'minimal-ui',
  'general',
  'appearance',
  'agents',
  'accounts',
  'mcp-servers',
  'terminal',
  'shortcuts'
]

export const MINIMAL_CORE_SETTINGS_GROUP_ID = 'minimal-core'

/** Low-frequency composer toolbar items Minimal UI can drop. Attach, permissions, model and send always stay. */
const COMPOSER_CONTROL_FEATURES: Readonly<Record<string, MinimalFeatureId>> = {
  dictation: 'composerDictation',
  draft: 'composerDraft',
  context: 'contextRingUntil60'
}

/** The context ring stays out of the way until the window is this full. */
export const MINIMAL_CONTEXT_USAGE_REVEAL_PERCENTAGE = 60

/** The composer's right-hand controls without the hidden ones; the same array when nothing is hidden. */
export function minimalComposerControls<T extends { id: string }>(
  hidden: MinimalFeatureFlags,
  items: T[],
  contextPercentage: number | null
): T[] {
  const hides = (id: string): boolean => {
    const feature = COMPOSER_CONTROL_FEATURES[id]
    if (!feature || !hidden[feature]) {
      return false
    }
    return id !== 'context' || (contextPercentage ?? 0) < MINIMAL_CONTEXT_USAGE_REVEAL_PERCENTAGE
  }
  return items.some((item) => hides(item.id)) ? items.filter((item) => !hides(item.id)) : items
}

/** Extra Settings search terms for the Minimal UI switch, in both supported copy languages. */
export const MINIMAL_UI_SEARCH_KEYWORDS: readonly string[] = [
  'minimal',
  'simple',
  'clean',
  'zen',
  '极简',
  '精简',
  '简洁',
  'hide',
  '隐藏'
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
  | 'pageTitle'
  | 'pageDescription'
  | 'masterOffHint'
  | 'restoreDefaults'
  | 'showEverything'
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
      'Master switch. On hides what you pick below; off restores the full Orca interface.',
    pageTitle: 'Minimal UI',
    pageDescription: 'Pick what Minimal UI hides. Changes apply right away.',
    masterOffHint: 'Turn on Minimal UI Mode to change these.',
    restoreDefaults: 'Restore defaults',
    showEverything: 'Show everything',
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
    modeDescription: '总开关。开启时隐藏下方选中的内容；关闭后恢复 Orca 完整界面。',
    pageTitle: '极简界面',
    pageDescription: '选择极简界面隐藏哪些内容，改动立即生效。',
    masterOffHint: '开启极简界面模式后才能调整以下选项。',
    restoreDefaults: '恢复默认',
    showEverything: '全部显示',
    brandSuffix: 'Minimal',
    botsOffTitle: 'Bot 已关闭',
    botsOffBody: '在设置中开启 Bot 后，它们会显示在这里。',
    botsOffAction: '打开 Bot 设置',
    portsActive: '{{count}} 个端口运行中',
    agentsWorking: '{{count}} 个智能体运行中'
  }
}

const GROUP_COPY: Record<'en' | 'zh', Record<MinimalFeatureGroup, string>> = {
  en: {
    shell: 'Window',
    sidebar: 'Sidebar',
    onboarding: 'Onboarding & tips',
    notifications: 'Prompts & cards',
    chat: 'Chat',
    settings: 'Settings'
  },
  zh: {
    shell: '窗口',
    sidebar: '侧边栏',
    onboarding: '引导与提示',
    notifications: '通知与卡片',
    chat: '聊天',
    settings: '设置'
  }
}

/** [title, one-line description] per feature. */
const FEATURE_COPY: Record<'en' | 'zh', Record<MinimalFeatureId, readonly [string, string]>> = {
  en: {
    statusBar: ['Hide status bar', 'The bar along the bottom of the window.'],
    appRail: [
      'Hide app rail',
      'The icon column on the left. Settings moves to the sidebar footer.'
    ],
    historyArrows: ['Hide back and forward arrows', 'The history arrows in the title bar.'],
    inspectorClosedOnLaunch: [
      'Start with the inspector closed',
      'The right sidebar opens on demand.'
    ],
    brandSuffix: ['Show “Minimal” in the title bar', 'Tells this build apart from official Orca.'],
    sidebarAxis: [
      'Bot / Projects switcher',
      'List bots or projects, one at a time. Off stacks both.'
    ],
    botsSearch: ['Hide Bots search button', 'The sidebar search already finds bots.'],
    setupGuide: ['Hide setup guide', 'The setup checklist in the sidebar and in Settings.'],
    onboarding: ['Hide onboarding', 'The first-run welcome flow.'],
    featureTips: ['Hide feature tips', 'The “what’s new” tips window.'],
    contextualTours: ['Hide guided tours', 'Step-by-step overlays that point at new features.'],
    appRailIntro: ['Hide app rail intro', 'The card that introduces the app rail.'],
    chatUiHereCard: ['Hide “Chat UI is here” card', 'The corner card announcing the chat view.'],
    starNag: ['Hide GitHub star prompt', 'The card asking for a star on GitHub.'],
    updateCard: ['Hide app update card', 'The corner card offering a new Orca version.'],
    agentCliUpdateCard: ['Hide agent CLI update card', 'The card offering agent CLI updates.'],
    pet: ['Hide pet', 'The animated companion over the window.'],
    chatTimeline: ['Hide message timeline', 'The ticks along the right edge of a chat.'],
    chatHandOff: ['Hide hand-off button', 'In the chat header; hand-off stays in the tab menu.'],
    chatSettingsButton: ['Hide chat settings button', 'In the chat header; it stays in Settings.'],
    composerDictation: ['Hide dictation button', 'The microphone in the message box.'],
    composerDraft: ['Hide unsaved-draft icon', 'The warning when a draft could not be saved.'],
    contextRingUntil60: ['Hide context ring below 60%', 'Show context usage once it reaches 60%.'],
    composerWorkspace: ['Hide workspace details', 'The workspace line under the message box.'],
    settingsFold: ['Fold rarely used settings', 'List the essentials; the rest go under More.']
  },
  zh: {
    statusBar: ['隐藏底部状态栏', '窗口底部的状态栏。'],
    appRail: ['隐藏应用导航栏', '窗口左侧的图标栏。设置入口移到侧边栏底部。'],
    historyArrows: ['隐藏前进后退箭头', '标题栏里的历史箭头。'],
    inspectorClosedOnLaunch: ['启动时关闭检查器', '右侧边栏只在需要时打开。'],
    brandSuffix: ['标题栏显示 “Minimal”', '与官方 Orca 区分开。'],
    sidebarAxis: ['Bot / 项目切换', '侧边栏一次只列 Bot 或项目。关闭后两者上下并列。'],
    botsSearch: ['隐藏 Bot 搜索按钮', '侧边栏搜索已能找到 Bot。'],
    setupGuide: ['隐藏设置向导', '侧边栏和设置里的上手清单。'],
    onboarding: ['隐藏新手引导', '首次启动时的欢迎流程。'],
    featureTips: ['隐藏功能提示', '“新功能”提示窗口。'],
    contextualTours: ['隐藏功能导览', '指向新功能的分步浮层。'],
    appRailIntro: ['隐藏导航栏介绍', '介绍应用导航栏的卡片。'],
    chatUiHereCard: ['隐藏聊天界面公告', '宣布聊天视图的角落卡片。'],
    starNag: ['隐藏 GitHub 点星提示', '请你在 GitHub 点星的卡片。'],
    updateCard: ['隐藏应用更新卡片', '提示 Orca 新版本的角落卡片。'],
    agentCliUpdateCard: ['隐藏智能体 CLI 更新卡片', '提示智能体 CLI 更新的卡片。'],
    pet: ['隐藏宠物', '窗口上的动画小伙伴。'],
    chatTimeline: ['隐藏消息时间轴', '聊天右侧边缘的刻度。'],
    chatHandOff: ['隐藏移交按钮', '在聊天标题栏；移交仍在标签菜单中。'],
    chatSettingsButton: ['隐藏聊天设置按钮', '在聊天标题栏；聊天设置仍在设置中。'],
    composerDictation: ['隐藏语音输入按钮', '输入框里的麦克风。'],
    composerDraft: ['隐藏草稿未保存图标', '草稿无法保存时出现的提示。'],
    contextRingUntil60: ['上下文用量 60% 前隐藏', '用到 60% 时才显示上下文用量环。'],
    composerWorkspace: ['隐藏工作区信息', '输入框下方的工作区信息。'],
    settingsFold: ['折叠不常用设置', '只列常用页面，其余收进“更多设置”。']
  }
}

function copyLanguage(intlLocale: string): 'en' | 'zh' {
  return intlLocale.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

/** Minimal-only strings, kept out of the upstream locale catalogs so rebases never touch them. */
export function minimalCopy(
  intlLocale: string,
  key: MinimalCopyKey,
  values?: Record<string, string | number>
): string {
  const text = COPY[copyLanguage(intlLocale)][key]
  return values ? text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(values[name])) : text
}

export function minimalGroupTitle(intlLocale: string, group: MinimalFeatureGroup): string {
  return GROUP_COPY[copyLanguage(intlLocale)][group]
}

export function minimalFeatureCopy(
  intlLocale: string,
  id: MinimalFeatureId
): { title: string; description: string } {
  const [title, description] = FEATURE_COPY[copyLanguage(intlLocale)][id]
  return { title, description }
}
