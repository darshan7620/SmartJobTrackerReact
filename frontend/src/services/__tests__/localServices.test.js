import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage, resetMockStorage } from './testUtils.js'

installMockStorage()

const { initializeStorage } = await import('../storage/storageInitializer.js')
const { clearSession, saveSession, getSession } = await import('../storage/sessionStore.js')
const jobService = await import('../jobService.js')
const applicationService = await import('../applicationService.js')
const dashboardService = await import('../dashboardService.js')
const { STORAGE_KEYS } = await import('../storage/storageKeys.js')
const { storageManager } = await import('../storage/storageManager.js')

function asHr() { saveSession({ userId: 1, role: 'HR', username: 'hrmanager' }) }
function asCandidate() { saveSession({ userId: 2, role: 'CANDIDATE', username: 'janec' }) }

test('jobService local migration supports search/get/create/update/delete and HR ownership', async () => {
  resetMockStorage(); clearSession(); initializeStorage({ now: new Date() })

  const search = await jobService.searchJobs({ keyword: 'backend', location: 'remote', type: 'FULL_TIME', page: 0, size: 9, sort: 'newest' })
  assert.ok(search.totalElements >= 1)
  assert.ok(search.content.some(j => j.title === 'Backend Java Developer'))
  assert.equal(search.content[0].postedByUserId, 1)
  assert.ok(Object.prototype.hasOwnProperty.call(search.content[0], 'company'))

  const publicJob = await jobService.getJob(1)
  assert.equal(publicJob.status, 'PUBLISHED')

  asHr()
  const mine = await jobService.listMyJobs()
  assert.ok(mine.length >= 63)
  const created = await jobService.createJob({ title: 'QA Engineer', company: 'TechNova', description: 'Test', status: 'DRAFT', salaryMin: 1, salaryMax: 2 })
  assert.equal(created.status, 'DRAFT')
  const updated = await jobService.updateJob(created.id, { status: 'PUBLISHED', location: 'Remote' })
  assert.equal(updated.status, 'PUBLISHED')
  assert.equal(updated.location, 'Remote')
  const myJob = await jobService.getMyJob(created.id)
  assert.equal(myJob.id, created.id)
  await jobService.deleteJob(created.id)
  const afterDelete = await jobService.listMyJobs()
  assert.equal(afterDelete.some((j) => j.id === created.id), false)

  // ownership: candidate cannot use HR methods
  asCandidate()
  await assert.rejects(() => jobService.listMyJobs(), (err) => err.status === 403)
})

test('applicationService local migration supports apply/list/withdraw/status and duplicate prevention', async () => {
  resetMockStorage(); clearSession(); initializeStorage({ now: new Date() })

  asCandidate()
  const mine = await applicationService.listMyApplications()
  assert.equal(mine.length, 1)
  assert.equal(mine[0].jobTitle, 'Backend Java Developer')
  assert.equal(mine[0].candidateName, 'Jane Candidate')

  await assert.rejects(() => applicationService.applyToJob(1, { coverLetter: 'again' }), (err) => err.status === 409)

  const created = await applicationService.applyToJob(2, { coverLetter: 'Hi' })
  assert.equal(created.status, 'APPLIED')
  assert.equal(created.jobTitle, 'React Frontend Developer')

  await applicationService.withdrawApplication(created.id)
  const afterWithdraw = await applicationService.listMyApplications()
  assert.equal(afterWithdraw.some((a) => a.id === created.id), false)

  asHr()
  const applicants = await applicationService.listJobApplications(1)
  assert.equal(applicants.length >= 1, true)
  const updated = await applicationService.updateApplicationStatus(1, 'SHORTLISTED')
  assert.equal(updated.status, 'SHORTLISTED')
  // invalid transition
  await assert.rejects(() => applicationService.updateApplicationStatus(1, 'APPLIED'), (err) => err.status === 400)
})

test('dashboardService local migration returns expected shapes and values', async () => {
  resetMockStorage(); clearSession(); initializeStorage({ now: new Date() })

  asCandidate()
  const candidate = await dashboardService.getCandidateDashboard()
  assert.equal(candidate.totalApplications, 1)
  assert.equal(candidate.rejectedApplications, 0)
  assert.equal(Array.isArray(candidate.applicationsByStatus), true)
  assert.equal(candidate.applicationsByStatus.length, 5)
  assert.equal(candidate.recentApplications[0].jobTitle, 'Backend Java Developer')

  asHr()
  const hr = await dashboardService.getHrDashboard()
  assert.ok(hr.totalJobs >= 63)
  assert.equal(hr.totalApplicants, 1)
  assert.equal(Array.isArray(hr.jobsByStatus), true)
  assert.equal(hr.jobsByStatus.length, 3)
  assert.equal(Array.isArray(hr.applicantsPerJob), true)
  assert.equal(Array.isArray(hr.topJobsByApplicants), true)
  assert.equal(hr.recentApplications[0].candidateName, 'Jane Candidate')
})

test('local services persist through storage reload simulation', async () => {
  resetMockStorage(); clearSession(); initializeStorage({ now: new Date() })
  asHr()
  const created = await jobService.createJob({ title: 'Persisted', company: 'X', description: 'D', status: 'PUBLISHED' })
  const rawJobs = storageManager.getCollection(STORAGE_KEYS.jobs, [])
  assert.equal(rawJobs.some((j) => j.id === created.id && j.title === 'Persisted'), true)
  const listed = await jobService.listMyJobs()
  assert.equal(listed.some((j) => j.id === created.id), true)
  assert.ok(getSession())
})
