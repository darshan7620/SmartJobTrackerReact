import { jobRepository } from './repositories/jobRepository.js'
import { userRepository } from './repositories/userRepository.js'
import { requireCurrentUser } from './localAuth.js'
import { createLocalApiError, toLocalApiError } from './localApiError.js'
import { canHrManageJob, getJobVisibilityError } from './domain/jobRules.js'

function toJobResponse(job) {
  if (!job) return null
  const owner = userRepository.findById(job.postedByUserId)
  return {
    id: job.id,
    title: job.title ?? '',
    company: job.company ?? '',
    location: job.location ?? null,
    description: job.description ?? '',
    requiredSkills: job.requiredSkills ?? null,
    employmentType: job.employmentType ?? null,
    salaryMin: job.salaryMin ?? null,
    salaryMax: job.salaryMax ?? null,
    status: job.status,
    expiresAt: job.expiresAt ?? null,
    postedByUserId: job.postedByUserId ?? null,
    postedByName: owner?.fullName ?? null,
    createdAt: job.createdAt ?? null,
    updatedAt: job.updatedAt ?? null,
  }
}

function toPagedResponse(pageResult) {
  return {
    content: (pageResult.content || []).map(toJobResponse),
    page: pageResult.page,
    size: pageResult.size,
    totalElements: pageResult.totalElements,
    totalPages: pageResult.totalPages,
  }
}

function requireHrUser() {
  return requireCurrentUser({ role: 'HR' })
}

function ensureOwnedJob(jobId, hrUser) {
  const job = jobRepository.findById(jobId)
  if (!job) throw createLocalApiError('Job not found', 404)
  if (!canHrManageJob(job, hrUser.id)) {
    throw createLocalApiError('You can only manage jobs that you created', 403)
  }
  return job
}

// GET /api/jobs (and /api/jobs/search) -> PagedResponse<JobResponse>
export async function searchJobs({ keyword, location, type, page = 0, size = 9, sort = 'newest' } = {}) {
  try {
    const result = jobRepository.searchPublished({ keyword, location, type, page, size, sort })
    return toPagedResponse(result)
  } catch (error) {
    throw toLocalApiError(error, 'Could not load jobs.')
  }
}

// GET /api/jobs/{id} -> JobResponse (published jobs only)
export async function getJob(id) {
  try {
    const job = jobRepository.findById(id)
    const visibilityError = getJobVisibilityError(job)
    if (visibilityError) {
      const status = visibilityError === 'Job not found' ? 404 : 403
      throw createLocalApiError(visibilityError, status)
    }
    return toJobResponse(job)
  } catch (error) {
    throw toLocalApiError(error, error?.status === 404 ? 'Job not found' : 'Could not load this job.', error?.status || 400)
  }
}

// GET /api/hr/jobs -> JobResponse[]
export async function listMyJobs() {
  try {
    const hr = requireHrUser()
    return jobRepository
      .listByPostedByUserId(hr.id)
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .map(toJobResponse)
  } catch (error) {
    throw toLocalApiError(error, 'Could not load your job postings.', error?.status || 400)
  }
}

// GET /api/hr/jobs/{id} -> JobResponse (any status, owner only)
export async function getMyJob(id) {
  try {
    const hr = requireHrUser()
    const job = ensureOwnedJob(id, hr)
    return toJobResponse(job)
  } catch (error) {
    throw toLocalApiError(error, 'Could not load this posting.', error?.status || 400)
  }
}

// POST /api/jobs -> JobResponse
export async function createJob(payload) {
  try {
    const hr = requireHrUser()
    const created = jobRepository.create(payload, hr.id)
    return toJobResponse(created)
  } catch (error) {
    if (error?.code === 'VALIDATION_ERROR') {
      const err = createLocalApiError((error.details || [error.message]).join('; '), 400)
      throw err
    }
    throw toLocalApiError(error, 'Could not save this posting.', error?.status || 400)
  }
}

// PUT /api/jobs/{id} -> JobResponse
export async function updateJob(id, payload) {
  try {
    const hr = requireHrUser()
    ensureOwnedJob(id, hr)
    const updated = jobRepository.update(id, payload)
    if (!updated) throw createLocalApiError('Job not found', 404)
    return toJobResponse(updated)
  } catch (error) {
    if (error?.code === 'VALIDATION_ERROR') {
      throw createLocalApiError((error.details || [error.message]).join('; '), 400)
    }
    throw toLocalApiError(error, 'Could not update this posting.', error?.status || 400)
  }
}

// DELETE /api/jobs/{id}
export async function deleteJob(id) {
  try {
    const hr = requireHrUser()
    ensureOwnedJob(id, hr)
    const deleted = jobRepository.delete(id)
    if (!deleted) throw createLocalApiError('Job not found', 404)
  } catch (error) {
    throw toLocalApiError(error, 'Could not delete this posting.', error?.status || 400)
  }
}

export const __localJobService = { toJobResponse }
