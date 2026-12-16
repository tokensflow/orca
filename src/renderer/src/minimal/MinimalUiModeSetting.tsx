import { useIntlLocale } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SettingsSwitchRow } from '@/components/settings/form-controls/SettingsFormControls'
import { MINIMAL_UI_SEARCH_KEYWORDS, minimalCopy } from './minimal-config'
import { setMinimalUiEnabled, useMinimalUiEnabled } from './minimal-store'

export function MinimalUiModeSetting(): React.JSX.Element | null {
  const locale = useIntlLocale()
  const enabled = useMinimalUiEnabled()
  const title = minimalCopy(locale, 'modeTitle')
  const description = minimalCopy(locale, 'modeDescription')
  const toggle = (): void => {
    setMinimalUiEnabled(!enabled)
    // Rail and layout selectors read the switch during settings updates; a fresh reference re-runs them.
    const { settings } = useAppStore.getState()
    if (settings) {
      useAppStore.setState({ settings: { ...settings } })
    }
  }
  return (
    <SettingsGroup title={minimalCopy(locale, 'modeGroup')}>
      <SearchableSetting
        title={title}
        description={description}
        keywords={[...MINIMAL_UI_SEARCH_KEYWORDS]}
      >
        <SettingsSwitchRow
          label={title}
          description={description}
          checked={enabled}
          onChange={toggle}
        />
      </SearchableSetting>
    </SettingsGroup>
  )
}
