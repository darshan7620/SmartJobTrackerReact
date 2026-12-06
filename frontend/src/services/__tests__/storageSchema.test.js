import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage, resetMockStorage } from './testUtils.js'

installMockStorage()
const { STORAGE_KEYS } = await import('../storage/storageKeys.js')
const { createDefaultMeta, isValidMeta, isValidSession, normalizeMeta, sanitizeCollection } = await import('../storage/storageSchema.js')
const { nextId, syncNextId } = await import('../storage/idGenerator.js')
const { storageManager } = await import('../storage/storageManager.js')

test('schema defaults and validation', () => {
  resetMockStorage()
  const meta = createDefaultMeta('2026-01-01T00:00:00.000Z')
  assert.equal(meta.schemaVersion, 1)
  assert.equal(meta.app, 'smart-job-tracker')
  assert.equal(isValidMeta(meta), true)
  assert.equal(isValidMeta({}), false)
  assert.equal(isValidSession(null), true)
  assert.equal(isValidSession({ userId: 2, role: 'CANDIDATE', username: 'janec' }), true)
  assert.equal(isValidSession({ userId: 'x' }), false)
  assert.deepEqual(sanitizeCollection([{ id: 1 }]), [{ id: 1 }])
  assert.deepEqual(sanitizeCollection({}), [])
})

test('normalizeMeta fills missing values safely', () => {
  const normalized = normalizeMeta({ nextIds: { users: 9 } })
  assert.equal(normalized.schemaVersion, 1)
  assert.equal(normalized.nextIds.users, 9)
  assert.equal(normalized.nextIds.jobs, 1)
})

test('id generation increments and syncs from records', () => {
  resetMockStorage()
  const first = nextId('users')
  const second = nextId('users')
  assert.equal(first.id, 1)
  assert.equal(second.id, 2)
  syncNextId('users', [{ id: 10 }, { id: 3 }])
  const third = nextId('users')
  assert.equal(third.id, 11)
  const meta = storageManager.getJSON(STORAGE_KEYS.meta, null)
  assert.equal(meta.nextIds.users, 12)
})
