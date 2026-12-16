// @vitest-environment happy-dom

import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { useMinimalSettingsGroups } from './minimal-settings-nav'
import { setMinimalUiEnabled } from './minimal-store'

const page = (id: string) => ({ id, members: [{ id }], children: [] })
const GROUPS = [
  { id: 'top', title: null, pages: [page('general'), page('appearance'), page('git')] },
  { id: 'app', title: 'App', pages: [page('terminal'), page('privacy')] }
]

function Harness({ active }: { active: string }): React.JSX.Element {
  const nav = useMinimalSettingsGroups(GROUPS, active, 2)
  return (
    <div data-testid="nav" data-open={String(nav.moreOpen)}>
      {nav.groups.map((group) => group.pages.map((p) => p.id).join(',')).join('|')}
      {nav.moreToggle}
    </div>
  )
}

beforeEach(() => setMinimalUiEnabled(true))
afterEach(() => {
  cleanup()
  setMinimalUiEnabled(false)
})

it('folds non-core pages and counts the footer extras', () => {
  const view = render(<Harness active="general" />)
  const nav = view.getByTestId('nav')
  expect(nav.dataset.open).toBe('false')
  expect(nav.textContent).toContain('general,appearance,terminal')
  // git and privacy, plus the two footer entries.
  expect(view.container.querySelector('[data-minimal-settings-more]')?.textContent).toContain('(4)')
})

it('collapses and reopens the drawer while a folded page is active', () => {
  const view = render(<Harness active="general" />)
  view.rerender(<Harness active="privacy" />)
  const nav = view.getByTestId('nav')
  const toggle = view.container.querySelector<HTMLButtonElement>('[data-minimal-settings-more]')!
  expect(nav.dataset.open).toBe('true')
  expect(toggle.disabled).toBe(false)
  act(() => fireEvent.click(toggle))
  expect(nav.dataset.open).toBe('false')
  act(() => fireEvent.click(toggle))
  expect(nav.dataset.open).toBe('true')
})

it('a project section opens the drawer once and never locks it', () => {
  const view = render(<Harness active="repo-123" />)
  const nav = view.getByTestId('nav')
  expect(nav.dataset.open).toBe('true')
  act(() =>
    fireEvent.click(
      view.container.querySelector<HTMLButtonElement>('[data-minimal-settings-more]')!
    )
  )
  expect(nav.dataset.open).toBe('false')
  view.rerender(<Harness active="repo-123" />)
  expect(nav.dataset.open).toBe('false')
})
