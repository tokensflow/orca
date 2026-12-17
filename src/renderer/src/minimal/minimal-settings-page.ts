// The "Minimal UI" Settings page: its nav section, page entry and search entries. No React, so the nav metadata
// and page registry can import it without pulling the page into their chunk.
import { EyeOff } from 'lucide-react'
import { getIntlLocale } from '@/i18n/i18n'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import type { SettingsNavSection } from '@/components/settings/navigation/settings-navigation-types'
import {
  MINIMAL_UI_SEARCH_KEYWORDS,
  minimalCopy,
  minimalFeatureCopy,
  minimalFeatureRecord,
  type MinimalFeatureId
} from './minimal-config'

export const MINIMAL_SETTINGS_SECTION_ID = 'minimal-ui'

/** Both languages' page names find the page whichever language the UI shows. */
const PAGE_KEYWORDS = [...MINIMAL_UI_SEARCH_KEYWORDS, 'Minimal UI', '极简界面']

export function minimalSettingsSearchEntries(
  locale: string
): Record<MinimalFeatureId | 'master', SettingsSearchEntry> {
  return {
    master: {
      title: minimalCopy(locale, 'modeTitle'),
      description: minimalCopy(locale, 'modeDescription'),
      keywords: PAGE_KEYWORDS
    },
    ...minimalFeatureRecord((id) => ({
      ...minimalFeatureCopy(locale, id),
      keywords: [
        minimalFeatureCopy('en', id).title,
        minimalFeatureCopy('zh', id).title,
        ...MINIMAL_UI_SEARCH_KEYWORDS
      ]
    }))
  }
}

export function buildMinimalSettingsSections(): SettingsNavSection[] {
  const locale = getIntlLocale()
  return [
    {
      id: MINIMAL_SETTINGS_SECTION_ID,
      title: minimalCopy(locale, 'pageTitle'),
      description: minimalCopy(locale, 'pageDescription'),
      icon: EyeOff,
      searchKeywords: PAGE_KEYWORDS,
      searchEntries: Object.values(minimalSettingsSearchEntries(locale)),
      group: 'interface'
    }
  ]
}

/** Listed first in Settings; the title follows the UI language through the fork's own copy. */
export const MINIMAL_SETTINGS_PAGE = {
  id: MINIMAL_SETTINGS_SECTION_ID,
  group: 'top' as const,
  titleKey: 'minimal.settings.pageTitle',
  get titleDefault(): string {
    return minimalCopy(getIntlLocale(), 'pageTitle')
  },
  members: [MINIMAL_SETTINGS_SECTION_ID]
}
