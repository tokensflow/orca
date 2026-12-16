// @vitest-environment happy-dom

import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { useAppStore } from '@/store/index'
import { minimalSidebarContent } from './minimal-config'
import { MinimalSidebarFooterContent } from './MinimalSidebarFooter'
import { MinimalAxisSwitcher } from './MinimalAxisSwitcher'
import { setMinimalSidebarMode, setMinimalUiEnabled } from './minimal-store'

afterEach(() => {
  cleanup()
  setMinimalUiEnabled(false)
})

it('shows only Settings while nothing runs, and a pill per running kind', () => {
  const idle = render(<MinimalSidebarFooterContent portCount={0} workingCount={0} />)
  expect(idle.container.querySelector('[data-minimal-settings]')).not.toBeNull()
  expect(idle.container.querySelectorAll('[data-minimal-activity]')).toHaveLength(0)
  cleanup()
  const busy = render(<MinimalSidebarFooterContent portCount={2} workingCount={3} />)
  expect(busy.container.querySelector('[data-minimal-activity="agents"]')?.textContent).toBe('3')
  expect(busy.container.querySelector('[data-minimal-activity="ports"]')).not.toBeNull()
})

it('never lists Projects while the Bot axis is picked', () => {
  expect(minimalSidebarContent('bot', true)).toBe('bots')
  expect(minimalSidebarContent('bot', false)).toBe('bots-off')
  expect(minimalSidebarContent('project', false)).toBe('projects')
})

it('re-clicking the shown axis keeps the sidebar open', async () => {
  setMinimalUiEnabled(true)
  setMinimalSidebarMode('project')
  useAppStore.setState({ activeView: 'terminal', sidebarBody: 'workspaces', sidebarOpen: true })
  const view = render(<MinimalAxisSwitcher />)
  const project = view.container.querySelector<HTMLButtonElement>('[data-minimal-axis="project"]')!
  expect(project.getAttribute('aria-checked')).toBe('true')
  fireEvent.click(project)
  fireEvent.click(project)
  await Promise.resolve()
  expect(useAppStore.getState().sidebarOpen).toBe(true)
})
