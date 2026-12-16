import { Bot, FolderGit2 } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useIntlLocale } from '@/i18n/use-translate'
import { minimalCopy, type MinimalSidebarMode } from './minimal-config'
import { useMinimalSidebarMode } from './minimal-store'
import { switchMinimalAxis } from './minimal-axis'

/** Equal-width `[ Bot | Projects ]` segmented control at the top of the minimal sidebar. */
export function MinimalAxisSwitcher(): React.JSX.Element {
  const locale = useIntlLocale()
  const mode = useMinimalSidebarMode(false)
  const segment = (id: MinimalSidebarMode, label: string, icon: React.ReactNode) => {
    const active = mode === id
    return (
      <button
        type="button"
        role="radio"
        aria-checked={active}
        data-minimal-axis={id}
        onClick={() => switchMinimalAxis(id)}
        className={cn(
          'flex h-6 flex-1 items-center justify-center gap-1.5 rounded-[5px] text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-worktree-sidebar-ring',
          active
            ? 'bg-background text-foreground shadow-xs'
            : 'text-worktree-sidebar-foreground/60 hover:text-worktree-sidebar-foreground'
        )}
      >
        {icon}
        {label}
      </button>
    )
  }
  return (
    <div className="px-2 pt-2">
      <div
        role="radiogroup"
        aria-label={minimalCopy(locale, 'navigation')}
        className="flex gap-0.5 rounded-md bg-worktree-sidebar-foreground/6 p-0.5"
      >
        {segment('bot', minimalCopy(locale, 'bot'), <Bot className="size-3.5" aria-hidden />)}
        {segment(
          'project',
          minimalCopy(locale, 'projects'),
          <FolderGit2 className="size-3.5" aria-hidden />
        )}
      </div>
    </div>
  )
}
