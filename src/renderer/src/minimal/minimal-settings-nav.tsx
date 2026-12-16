import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useIntlLocale } from '@/i18n/use-translate'
import {
  MINIMAL_CORE_SETTINGS_GROUP_ID,
  MINIMAL_CORE_SETTINGS_SECTION_IDS,
  minimalCopy
} from './minimal-config'
import { useMinimalUiEnabled } from './minimal-store'

type NavPageLike = {
  id: string
  members: readonly { id: string }[]
  children: readonly { id: string }[]
}

type NavGroupLike<P extends NavPageLike> = { id: string; title: string | null; pages: P[] }

function pageHasSection(page: NavPageLike, sectionId: string): boolean {
  return (
    page.id === sectionId ||
    page.members.some((section) => section.id === sectionId) ||
    page.children.some((child) => child.id === sectionId)
  )
}

/**
 * Minimal Settings nav: the whitelisted pages in one flat group, every other page in a folded drawer.
 * Nothing is removed; search and deep links still reach every page, and opening a drawer page unfolds it.
 */
export function useMinimalSettingsGroups<P extends NavPageLike>(
  groups: readonly NavGroupLike<P>[],
  activeSectionId: string
): {
  enabled: boolean
  groups: NavGroupLike<P>[]
  moreOpen: boolean
  moreToggle: React.ReactNode
} {
  const enabled = useMinimalUiEnabled()
  const locale = useIntlLocale()
  const [moreOpenByUser, setMoreOpen] = useState(false)
  if (!enabled) {
    return { enabled, groups: [...groups], moreOpen: true, moreToggle: null }
  }
  const all = groups.flatMap((group) => group.pages)
  const core = MINIMAL_CORE_SETTINGS_SECTION_IDS.flatMap((id) =>
    all.filter((page) => pageHasSection(page, id))
  ).filter((page, index, arr) => arr.indexOf(page) === index)
  const corePages = new Set(core)
  const rest = groups
    .map((group) => ({
      ...group,
      pages: group.pages.filter((page) => !corePages.has(page) && page.id !== 'setup-guide')
    }))
    .filter((group) => group.pages.length > 0)
  const moreCount = rest.reduce((n, group) => n + group.pages.length, 0)
  const activeInMore =
    activeSectionId !== '' &&
    rest.some((group) => group.pages.some((page) => pageHasSection(page, activeSectionId)))
  const moreOpen = moreOpenByUser || activeInMore
  const coreGroup: NavGroupLike<P> = {
    id: MINIMAL_CORE_SETTINGS_GROUP_ID,
    title: minimalCopy(locale, 'coreSettings'),
    pages: core
  }
  const Chevron = moreOpen ? ChevronDown : ChevronRight
  const moreToggle = (
    <button
      type="button"
      data-minimal-settings-more=""
      aria-expanded={moreOpen}
      disabled={activeInMore}
      onClick={() => setMoreOpen((open) => !open)}
      className="flex w-full items-center gap-2 min-h-8 rounded-md px-3 py-1 text-left text-[13px] leading-5 text-worktree-sidebar-foreground/65 outline-none transition-colors hover:bg-worktree-sidebar-accent/70 hover:text-worktree-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring disabled:hover:bg-transparent"
    >
      <Chevron className="size-4 shrink-0" />
      <span>
        {minimalCopy(locale, 'moreSettings')} ({moreCount})
      </span>
    </button>
  )
  return {
    enabled,
    groups: moreOpen ? [coreGroup, ...rest] : [coreGroup],
    moreOpen,
    moreToggle
  }
}
