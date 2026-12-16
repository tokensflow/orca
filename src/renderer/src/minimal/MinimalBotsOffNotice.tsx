import { BotOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useIntlLocale } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { minimalCopy } from './minimal-config'

/** The Bot axis with bots turned off says so, instead of quietly listing Projects. */
export function MinimalBotsOffNotice(): React.JSX.Element {
  const locale = useIntlLocale()
  return (
    <div
      data-minimal-bots-off=""
      className="mx-2 mt-3 flex flex-col items-center gap-2 rounded-md px-3 py-6 text-center"
    >
      <BotOff className="size-5 text-muted-foreground" aria-hidden />
      <p className="text-[13px] font-medium text-worktree-sidebar-foreground">
        {minimalCopy(locale, 'botsOffTitle')}
      </p>
      <p className="text-xs text-muted-foreground">{minimalCopy(locale, 'botsOffBody')}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          appStoreActions.openSettingsPage()
          appStoreActions.openSettingsTarget({ pane: 'bots', repoId: null })
        }}
      >
        {minimalCopy(locale, 'botsOffAction')}
      </Button>
    </div>
  )
}
