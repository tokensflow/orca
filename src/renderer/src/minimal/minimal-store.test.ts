import { expect, it } from 'vitest'
import {
  readMinimalLastActive,
  readMinimalSidebarMode,
  rememberMinimalActiveWorkspace
} from './minimal-store'

it('remembers the latest workspace per axis without moving the shown axis', () => {
  const mode = readMinimalSidebarMode()
  rememberMinimalActiveWorkspace('bot', 'folder:neon-home')
  rememberMinimalActiveWorkspace('project', 'repo-a::main')
  rememberMinimalActiveWorkspace('project', 'repo-a::feature')
  expect(readMinimalLastActive('bot')).toBe('folder:neon-home')
  expect(readMinimalLastActive('project')).toBe('repo-a::feature')
  expect(readMinimalSidebarMode()).toBe(mode)
})
