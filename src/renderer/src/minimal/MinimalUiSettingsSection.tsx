import { useIntlLocale } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { Button } from '@/components/ui/button'
import { SearchableSetting } from '@/components/settings/section-layout/SearchableSetting'
import { SettingsGroup } from '@/components/settings/section-layout/SettingsGroup'
import { SettingsSection } from '@/components/settings/section-layout/SettingsSection'
import { SettingsSwitchRow } from '@/components/settings/form-controls/SettingsFormControls'
import type { SettingsSearchEntry } from '@/components/settings/search/settings-search'
import type { SettingsRenderContext } from '@/components/settings/page/settings-render-context'
import {
  MINIMAL_FEATURE_GROUPS,
  MINIMAL_FEATURES,
  minimalCopy,
  minimalGroupTitle
} from './minimal-config'
import { MINIMAL_SETTINGS_SECTION_ID, minimalSettingsSearchEntries } from './minimal-settings-page'
import {
  minimalHides,
  resetMinimalFeatures,
  setMinimalFeatureHidden,
  setMinimalUiEnabled,
  showAllMinimalFeatures,
  useMinimalFeatures,
  useMinimalUiEnabled
} from './minimal-store'

/** Rail selectors read the rail switch during settings updates; a fresh reference re-runs them when it flips. */
function applyMinimalChange(change: () => void): void {
  const railHidden = minimalHides('appRail')
  change()
  const { settings } = useAppStore.getState()
  if (settings && minimalHides('appRail') !== railHidden) {
    useAppStore.setState({ settings: { ...settings } })
  }
}

function MinimalUiHeaderActions(): React.JSX.Element {
  const locale = useIntlLocale()
  const enabled = useMinimalUiEnabled()
  return (
    <div className="flex items-center gap-2" data-minimal-settings-actions="">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!enabled}
        onClick={() => applyMinimalChange(resetMinimalFeatures)}
      >
        {minimalCopy(locale, 'restoreDefaults')}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!enabled}
        onClick={() => applyMinimalChange(showAllMinimalFeatures)}
      >
        {minimalCopy(locale, 'showEverything')}
      </Button>
    </div>
  )
}

function MinimalUiSettingsPane(): React.JSX.Element {
  const locale = useIntlLocale()
  const enabled = useMinimalUiEnabled()
  const features = useMinimalFeatures()
  const entries = minimalSettingsSearchEntries(locale)
  return (
    <>
      <SettingsGroup id="minimal-ui-master">
        <SearchableSetting {...entries.master}>
          <SettingsSwitchRow
            label={entries.master.title}
            description={entries.master.description}
            note={
              enabled ? null : (
                <p className="text-xs text-muted-foreground">
                  {minimalCopy(locale, 'masterOffHint')}
                </p>
              )
            }
            checked={enabled}
            onChange={(on) => applyMinimalChange(() => setMinimalUiEnabled(on))}
          />
        </SearchableSetting>
      </SettingsGroup>
      {MINIMAL_FEATURE_GROUPS.map((group) => (
        <SettingsGroup
          key={group}
          id={`minimal-ui-${group}`}
          title={minimalGroupTitle(locale, group)}
        >
          {MINIMAL_FEATURES.filter((feature) => feature.group === group).map(({ id }) => (
            <SearchableSetting key={id} id={`minimal-ui-feature-${id}`} {...entries[id]}>
              <SettingsSwitchRow
                label={entries[id].title}
                description={entries[id].description}
                checked={features[id]}
                disabled={!enabled}
                onChange={(hidden) => applyMinimalChange(() => setMinimalFeatureHidden(id, hidden))}
              />
            </SearchableSetting>
          ))}
        </SettingsGroup>
      ))}
    </>
  )
}

function MinimalUiSettingsSection({
  searchEntries
}: {
  searchEntries: SettingsSearchEntry[]
}): React.JSX.Element {
  const locale = useIntlLocale()
  return (
    <SettingsSection
      id={MINIMAL_SETTINGS_SECTION_ID}
      title={minimalCopy(locale, 'pageTitle')}
      description={minimalCopy(locale, 'pageDescription')}
      searchEntries={searchEntries}
      headerAction={<MinimalUiHeaderActions />}
    >
      <MinimalUiSettingsPane />
    </SettingsSection>
  )
}

export function renderMinimalUiSettingsSection(context: SettingsRenderContext): React.JSX.Element {
  return (
    <MinimalUiSettingsSection
      searchEntries={context.navigation.getSectionSearchEntries(MINIMAL_SETTINGS_SECTION_ID)}
    />
  )
}
