import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage } from './testUtils.js'

installMockStorage()
const { validateJobPayload, searchJobsCollection } = await import('../domain/jobRules.js')
const { canTransitionApplicationStatus, nextAllowedStatuses, isTerminalApplicationStatus, validateCreateApplicationRequest, assertJobIsApplyable } = await import('../domain/applicationRules.js')
const { buildCandidateDashboard, buildHrDashboard } = await import('../domain/dashboardRules.js')

test('job rules validate salary/expiry/required fields', () => {
  const errors = validateJobPayload({ title: '', company: '', description: '', salaryMin: 10, salaryMax: 5, expiresAt: '2000-01-01' }, { partial: false })
  assert.ok(errors.some(e => e.startsWith('title:')))
  assert.ok(errors.some(e => e.startsWith('company:')))
  assert.ok(errors.some(e => e.startsWith('description:')))
  assert.ok(errors.some(e => e.includes('Minimum salary cannot exceed maximum salary')))
  assert.ok(errors.some(e => e.startsWith('expiresAt:')))
  assert.deepEqual(validateJobPayload({ title: 'T', company: 'C', description: 'D', salaryMin: 1, salaryMax: 2, status: 'DRAFT' }), [])
})

test('job search filters/sort/pagination preserve published-only behavior', () => {
  const jobs = [
    { id: 1, title: 'Backend Java', company: 'TechNova', location: 'Remote', requiredSkills: 'Java', employmentType: 'FULL_TIME', status: 'PUBLISHED', createdAt: '2026-01-01T00:00:00Z' },
    { id: 2, title: 'Frontend', company: 'TechNova', location: 'Bengaluru', requiredSkills: 'React', employmentType: 'FULL_TIME', status: 'PUBLISHED', createdAt: '2026-01-02T00:00:00Z' },
    { id: 3, title: 'Draft', company: 'TechNova', location: 'Remote', requiredSkills: 'Java', employmentType: 'FULL_TIME', status: 'DRAFT', createdAt: '2026-01-03T00:00:00Z' },
  ]
  const res = searchJobsCollection(jobs, { keyword: 'java', location: 'remote', type: 'FULL_TIME', page: 0, size: 9, sort: 'newest' })
  assert.equal(res.totalElements, 1)
  assert.equal(res.content[0].id, 1)
  const sorted = searchJobsCollection(jobs, { sort: 'oldest' })
  assert.deepEqual(sorted.content.map(j => j.id), [1, 2])
})

test('application rules enforce transitions, terminal statuses, ownership helpers, and validation', () => {
  assert.deepEqual(nextAllowedStatuses('APPLIED'), ['UNDER_REVIEW', 'SHORTLISTED', 'REJECTED'])
  assert.equal(canTransitionApplicationStatus('APPLIED', 'HIRED'), false)
  assert.equal(canTransitionApplicationStatus('UNDER_REVIEW', 'HIRED'), true)
  assert.equal(isTerminalApplicationStatus('REJECTED'), true)
  assert.equal(isTerminalApplicationStatus('HIRED'), true)
  assert.equal(isTerminalApplicationStatus('SHORTLISTED'), false)
  assert.deepEqual(validateCreateApplicationRequest({ coverLetter: 'ok' }), [])
  assert.ok(validateCreateApplicationRequest({ coverLetter: 'x'.repeat(2001) })[0].includes('Cover letter'))
  assert.equal(assertJobIsApplyable({ status: 'DRAFT' }), 'This job is not accepting applications')
  assert.equal(assertJobIsApplyable({ status: 'PUBLISHED', expiresAt: '2000-01-01' }), 'This job is no longer accepting applications')
  assert.equal(assertJobIsApplyable({ status: 'PUBLISHED', expiresAt: '2999-01-01' }), null)
})

test('dashboard rules build zero-filled breakdowns and recent lists', () => {
  const apps = [
    { id: 1, jobId: 1, candidateId: 2, status: 'APPLIED', appliedAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
    { id: 2, jobId: 2, candidateId: 2, status: 'HIRED', appliedAt: '2026-01-02T00:00:00Z', updatedAt: '2026-01-03T00:00:00Z' },
  ]
  const candidate = buildCandidateDashboard(apps)
  assert.equal(candidate.totalApplications, 2)
  assert.equal(candidate.offers, 1)
  assert.equal(candidate.applicationsByStatus.find(s => s.status === 'APPLIED').count, 1)
  assert.equal(candidate.applicationsByStatus.find(s => s.status === 'REJECTED').count, 0)
  assert.equal(candidate.recentApplications[0].id, 2)

  const hr = buildHrDashboard(
    [{ id: 1, title: 'A', status: 'PUBLISHED' }, { id: 2, title: 'B', status: 'DRAFT' }],
    [{ id: 1, jobId: 1, status: 'APPLIED', appliedAt: '2026-01-01T00:00:00Z' }, { id: 2, jobId: 1, status: 'HIRED', appliedAt: '2026-01-02T00:00:00Z' }]
  )
  assert.equal(hr.totalJobs, 2)
  assert.equal(hr.totalApplicants, 2)
  assert.equal(hr.jobsByStatus.find(s => s.status === 'CLOSED').count, 0)
  assert.equal(hr.applicantsPerJob[0].jobId, 1)
  assert.equal(hr.applicantsPerJob[0].applicantCount, 2)
})
