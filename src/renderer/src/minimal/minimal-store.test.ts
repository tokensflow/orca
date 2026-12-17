// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from 'vitest'
import {
  readMinimalLastActive,
  readMinimalSidebarMode,
  rememberMinimalActiveWorkspace
} from './minimal-store'

afterEach(() => {
  localStorage.clear()
  vi.resetModules()
})

async function freshStore(saved: Record<string, string>) {
  localStorage.clear()
  for (const [key, value] of Object.entries(saved)) {
    localStorage.setItem(key, value)
  }
  vi.resetModules()
  return import('./minimal-store')
}

it('remembers the latest workspace per axis without moving the shown axis', () => {
  const mode = readMinimalSidebarMode()
  rememberMinimalActiveWorkspace('bot', 'folder:neon-home')
  rememberMinimalActiveWorkspace('project', 'repo-a::main')
  rememberMinimalActiveWorkspace('project', 'repo-a::feature')
  expect(readMinimalLastActive('bot')).toBe('folder:neon-home')
  expect(readMinimalLastActive('project')).toBe('repo-a::feature')
  expect(readMinimalSidebarMode()).toBe(mode)
})

it('hides every feature by default once the master switch is on', async () => {
  const store = await freshStore({ 'orca.minimalUi.enabled': 'true' })
  expect(store.minimalHides('statusBar')).toBe(true)
  expect(store.minimalHides('settingsFold')).toBe(true)
  expect(document.documentElement.dataset.orcaMinimalHide?.split(' ')).toContain('chatTimeline')
})

it('keeps saved choices, ignoring unknown keys and non-boolean values', async () => {
  const store = await freshStore({
    'orca.minimalUi.enabled': 'true',
    'orca.minimalUi.features': JSON.stringify({ statusBar: false, retired: true, pet: 'no' })
  })
  expect(store.minimalHides('statusBar')).toBe(false)
  expect(store.minimalHides('pet')).toBe(true)
  store.setMinimalFeatureHidden('chatTimeline', false)
  expect(JSON.parse(localStorage.getItem('orca.minimalUi.features')!)).toMatchObject({
    statusBar: false,
    chatTimeline: false,
    pet: true
  })
  expect(JSON.parse(localStorage.getItem('orca.minimalUi.features')!)).not.toHaveProperty('retired')
  const hide = document.documentElement.dataset.orcaMinimalHide!.split(' ')
  expect(hide).not.toContain('chatTimeline')
  expect(hide).not.toContain('statusBar')
  store.resetMinimalFeatures()
  expect(store.minimalHides('statusBar')).toBe(true)
})

it('falls back to the defaults when the saved JSON is corrupt', async () => {
  const store = await freshStore({
    'orca.minimalUi.enabled': 'true',
    'orca.minimalUi.features': '{not json'
  })
  expect(store.minimalHides('historyArrows')).toBe(true)
})

it('hides nothing while the master switch is off, and keeps the choices for later', async () => {
  const store = await freshStore({ 'orca.minimalUi.enabled': 'false' })
  store.setMinimalFeatureHidden('pet', false)
  expect(store.minimalHides('statusBar')).toBe(false)
  expect(document.documentElement.dataset.orcaMinimalHide).toBe('')
  store.setMinimalUiEnabled(true)
  expect(store.minimalHides('statusBar')).toBe(true)
  expect(store.minimalHides('pet')).toBe(false)
})
