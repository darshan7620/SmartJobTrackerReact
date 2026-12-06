import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage, resetMockStorage } from './testUtils.js'

installMockStorage()
const { STORAGE_KEYS } = await import('../storage/storageKeys.js')
const { initializeStorage } = await import('../storage/storageInitializer.js')
const { storageManager } = await import('../storage/storageManager.js')
const { DEMO_JOBS_COUNT } = await import('../storage/demoJobsSeed.js')

test('initializeStorage seeds baseline + 60 demo jobs once and is non-destructive', () => {
  resetMockStorage()
  const first = initializeStorage({ now: new Date('2026-01-01T00:00:00.000Z') })
  assert.equal(first.seeded, true)
  const users = storageManager.getCollection(STORAGE_KEYS.users, [])
  let jobs = storageManager.getCollection(STORAGE_KEYS.jobs, [])
  const applications = storageManager.getCollection(STORAGE_KEYS.applications, [])
  assert.equal(users.length, 2)
  assert.equal(jobs.length, 3 + DEMO_JOBS_COUNT)
  assert.equal(applications.length, 1)
  assert.equal(users.find(u => u.username === 'hrmanager').role, 'HR')
  assert.equal(users.find(u => u.username === 'janec').role, 'CANDIDATE')
  assert.equal(storageManager.getJSON(STORAGE_KEYS.demoJobsSeedApplied, null)?.applied, true)
  assert.equal(new Set(jobs.map(j => j.id)).size, jobs.length)
  assert.ok(jobs.filter(j => j.status === 'PUBLISHED').length >= 55)

  const idsBefore = jobs.map(j => j.id).sort((a,b)=>a-b)
  const second = initializeStorage({ now: new Date('2026-02-01T00:00:00.000Z') })
  assert.equal(second.seeded, false)
  jobs = storageManager.getCollection(STORAGE_KEYS.jobs, [])
  assert.deepEqual(jobs.map(j => j.id).sort((a,b)=>a-b), idsBefore)

  // simulate intentional deletion + user-created job; rerun init should NOT recreate deleted demo jobs
  const remaining = jobs.filter(j => j.id !== 1000 && j.id !== 1001)
  remaining.push({ id: 2000, title: 'User Created', company: 'X', status: 'DRAFT', description: 'd', postedByUserId: 1, createdAt: '2026-02-01T00:00:00Z', updatedAt: '2026-02-01T00:00:00Z' })
  storageManager.setCollection(STORAGE_KEYS.jobs, remaining)
  initializeStorage({ now: new Date('2026-03-01T00:00:00.000Z') })
  const after = storageManager.getCollection(STORAGE_KEYS.jobs, [])
  assert.equal(after.some(j => j.id === 1000), false)
  assert.equal(after.some(j => j.id === 2000), true)
})
