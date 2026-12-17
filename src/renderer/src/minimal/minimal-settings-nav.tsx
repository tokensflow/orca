import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useIntlLocale } from '@/i18n/use-translate'
import {
  MINIMAL_CORE_SETTINGS_GROUP_ID,
  MINIMAL_CORE_SETTINGS_SECTION_IDS,
  minimalCopy
} from './minimal-config'
import { useMinimalHides } from './minimal-store'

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
 * Minimal Settings nav: the whitelisted pages in one flat group, every other page (and the footer's pinned pages and
 * Project Settings, counted in `extraFoldedCount`) in a folded drawer. Nothing is removed: search and deep links
 * still reach every page, landing on a folded page unfolds the drawer once, and the toggle always works.
 */
export function useMinimalSettingsGroups<P extends NavPageLike>(
  groups: readonly NavGroupLike<P>[],
  activeSectionId: string,
  extraFoldedCount = 0
): {
  enabled: boolean
  hideSetupGuide: boolean
  groups: NavGroupLike<P>[]
  moreOpen: boolean
  moreToggle: React.ReactNode
} {
  const enabled = useMinimalHides('settingsFold')
  const hideSetupGuide = useMinimalHides('setupGuide')
  const locale = useIntlLocale()
  const [moreOpen, setMoreOpen] = useState(false)
  const all = groups.flatMap((group) => group.pages)
  const core = MINIMAL_CORE_SETTINGS_SECTION_IDS.flatMap((id) =>
    all.filter((page) => pageHasSection(page, id))
  ).filter((page, index, arr) => arr.indexOf(page) === index)
  const activeInMore =
    enabled && activeSectionId !== '' && !core.some((page) => pageHasSection(page, activeSectionId))
  // Landing on a folded page (search, deep link) unfolds once; the toggle stays the user's afterwards.
  const [seenSectionId, setSeenSectionId] = useState<string | null>(null)
  if (seenSectionId !== activeSectionId) {
    setSeenSectionId(activeSectionId)
    if (activeInMore) {
      setMoreOpen(true)
    }
  }
  const listed = (page: P): boolean => !hideSetupGuide || page.id !== 'setup-guide'
  if (!enabled) {
    const flat = groups.map((group) => ({ ...group, pages: group.pages.filter(listed) }))
    return { enabled, hideSetupGuide, groups: flat, moreOpen: true, moreToggle: null }
  }
  const corePages = new Set(core)
  const rest = groups
    .map((group) => ({
      ...group,
      pages: group.pages.filter((page) => !corePages.has(page) && listed(page))
    }))
    .filter((group) => group.pages.length > 0)
  const moreCount = rest.reduce((n, group) => n + group.pages.length, 0) + extraFoldedCount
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
      onClick={() => setMoreOpen((open) => !open)}
      className="flex w-full items-center gap-2 min-h-8 rounded-md px-3 py-1 text-left text-[13px] leading-5 text-worktree-sidebar-foreground/65 outline-none transition-colors hover:bg-worktree-sidebar-accent/70 hover:text-worktree-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-worktree-sidebar-ring"
    >
      <Chevron className="size-4 shrink-0" />
      <span>
        {minimalCopy(locale, 'moreSettings')} ({moreCount})
      </span>
    </button>
  )
  return {
    enabled,
    hideSetupGuide,
    groups: moreOpen ? [coreGroup, ...rest] : [coreGroup],
    moreOpen,
    moreToggle
  }
}
