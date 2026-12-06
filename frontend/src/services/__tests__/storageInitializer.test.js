import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage, resetMockStorage } from './testUtils.js'

installMockStorage()
const { STORAGE_KEYS } = await import('../storage/storageKeys.js')
const { initializeStorage } = await import('../storage/storageInitializer.js')
const { storageManager } = await import('../storage/storageManager.js')

test('initializeStorage seeds when empty and is idempotent/non-destructive', () => {
  resetMockStorage()
  const first = initializeStorage({ now: new Date('2026-01-01T00:00:00.000Z') })
  assert.equal(first.seeded, true)
  const users = storageManager.getCollection(STORAGE_KEYS.users, [])
  const jobs = storageManager.getCollection(STORAGE_KEYS.jobs, [])
  const applications = storageManager.getCollection(STORAGE_KEYS.applications, [])
  assert.equal(users.length, 2)
  assert.ok(jobs.length >= 63) // 3 baseline + 60 demo jobs
  assert.equal(applications.length, 1)
  assert.equal(users.find(u => u.username === 'hrmanager').role, 'HR')
  assert.equal(users.find(u => u.username === 'janec').role, 'CANDIDATE')
  assert.ok(storageManager.getJSON(STORAGE_KEYS.demoJobsSeedApplied, null)?.applied === true)

  // simulate user-created data
  users.push({ id: 99, fullName: 'New', email: 'n@example.com', username: 'new', role: 'CANDIDATE', active: true, createdAt: '2026-01-02T00:00:00.000Z', passwordHash: null, phone: null })
  storageManager.setCollection(STORAGE_KEYS.users, users)
  storageManager.setCollection(STORAGE_KEYS.jobs, [])
  storageManager.setCollection(STORAGE_KEYS.applications, [])

  const second = initializeStorage({ now: new Date('2026-02-01T00:00:00.000Z') })
  assert.equal(second.seeded, false)
  assert.equal(storageManager.getCollection(STORAGE_KEYS.users, []).length, 3) // preserved
  assert.deepEqual(storageManager.getCollection(STORAGE_KEYS.jobs, []), []) // user-deleted jobs preserved as empty
  assert.deepEqual(storageManager.getCollection(STORAGE_KEYS.applications, []), [])
})

test('initializeStorage repairs missing collections without overwriting existing ones', () => {
  resetMockStorage()
  storageManager.setJSON(STORAGE_KEYS.meta, { schemaVersion: 1, app: 'smart-job-tracker', nextIds: { users: 1, jobs: 1, applications: 1 } })
  storageManager.setJSON(STORAGE_KEYS.users, [{ id: 1, username: 'keep' }])
  // jobs/applications missing
  const result = initializeStorage()
  assert.equal(result.seeded, false)
  assert.deepEqual(storageManager.getCollection(STORAGE_KEYS.users, []), [{ id: 1, username: 'keep' }])
  assert.deepEqual(storageManager.getCollection(STORAGE_KEYS.applications, []), [])
  const jobs = storageManager.getCollection(STORAGE_KEYS.jobs, [])
  // demo jobs may be added once because marker not present; but existing user-created/deleted data not overwritten
  assert.ok(Array.isArray(jobs))
})
