import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage, resetMockStorage } from './testUtils.js'

installMockStorage()
const { initializeStorage } = await import('../storage/storageInitializer.js')
const { userRepository } = await import('../repositories/userRepository.js')
const { jobRepository } = await import('../repositories/jobRepository.js')
const { applicationRepository } = await import('../repositories/applicationRepository.js')

test('user repository find/create/update', () => {
  resetMockStorage(); initializeStorage({ now: new Date('2026-01-01T00:00:00Z') })
  assert.equal(userRepository.findByUsername('hrmanager').id, 1)
  assert.equal(userRepository.findByEmail('jane@example.com').username, 'janec')
  assert.equal(userRepository.findByUsernameOrEmail('janec').id, 2)
  const created = userRepository.create({ fullName: 'New User', email: 'new@example.com', username: 'newu', passwordHash: null, phone: null, role: 'CANDIDATE', active: true })
  assert.equal(created.id, 3)
  const updated = userRepository.update(3, { phone: '123' })
  assert.equal(updated.phone, '123')
  assert.equal(userRepository.findById(3).fullName, 'New User')
})

test('job repository CRUD, filters, pagination, and cascade delete', () => {
  resetMockStorage(); initializeStorage({ now: new Date() })
  const pub = jobRepository.searchPublished({ keyword: 'backend', location: 'remote', type: 'FULL_TIME', page: 0, size: 9, sort: 'newest' })
  assert.ok(pub.totalElements >= 1)
  assert.ok(pub.content.some((j) => j.title === 'Backend Java Developer'))

  const created = jobRepository.create({ title: 'Draft', company: 'X', description: 'd', status: 'DRAFT' }, 1)
  assert.ok(created.id > 3)
  const updated = jobRepository.update(created.id, { status: 'PUBLISHED', location: 'Remote' })
  assert.equal(updated.status, 'PUBLISHED')
  assert.ok(jobRepository.listByPostedByUserId(1).length >= 64)

  // cascade delete removes related applications
  assert.equal(applicationRepository.listByJobId(1).length, 1)
  const deleted = jobRepository.delete(1)
  assert.equal(deleted, true)
  assert.equal(jobRepository.findById(1), null)
  assert.deepEqual(applicationRepository.listByJobId(1), [])
})

test('application repository create/list/update/delete and duplicate lookup', () => {
  resetMockStorage(); initializeStorage({ now: new Date('2026-01-01T00:00:00Z') })
  const existing = applicationRepository.findByJobIdAndCandidateId(1, 2)
  assert.equal(existing.id, 1)
  const created = applicationRepository.create({ jobId: 2, candidateId: 2, request: { coverLetter: 'Hello' } })
  assert.equal(created.status, 'APPLIED')
  assert.equal(applicationRepository.listByCandidateId(2).length, 2)
  assert.equal(applicationRepository.listByJobId(2).length, 1)
  const updated = applicationRepository.update(created.id, { status: 'UNDER_REVIEW', updatedAt: '2026-01-02T00:00:00Z' })
  assert.equal(updated.status, 'UNDER_REVIEW')
  assert.equal(applicationRepository.delete(created.id), true)
  assert.equal(applicationRepository.findById(created.id), null)
})
