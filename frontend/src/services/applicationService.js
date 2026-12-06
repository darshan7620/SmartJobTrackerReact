import { applicationRepository } from './repositories/applicationRepository.js'
import { jobRepository } from './repositories/jobRepository.js'
import { userRepository } from './repositories/userRepository.js'
import { requireCurrentUser } from './localAuth.js'
import { createLocalApiError, toLocalApiError } from './localApiError.js'
import {
  assertJobIsApplyable,
  canTransitionApplicationStatus,
  isTerminalApplicationStatus,
  validateCreateApplicationRequest,
} from './domain/applicationRules.js'
import { nowIso } from './domain/normalization.js'

function toApplicationResponse(application) {
  if (!application) return null
  const job = jobRepository.findById(application.jobId)
  const candidate = userRepository.findById(application.candidateId)
  return {
    id: application.id,
    jobId: application.jobId,
    jobTitle: job?.title ?? null,
    candidateId: application.candidateId,
    candidateName: candidate?.fullName ?? null,
    coverLetter: application.coverLetter ?? null,
    status: application.status,
    appliedAt: application.appliedAt ?? null,
    updatedAt: application.updatedAt ?? null,
  }
}

function requireCandidate() {
  return requireCurrentUser({ role: 'CANDIDATE' })
}
function requireHr() {
  return requireCurrentUser({ role: 'HR' })
}

function requireOwnedApplicationForCandidate(applicationId, candidate) {
  const application = applicationRepository.findById(applicationId)
  if (!application) throw createLocalApiError('Application not found', 404)
  if (Number(application.candidateId) !== Number(candidate.id)) {
    throw createLocalApiError('You can only access your own applications', 403)
  }
  return application
}

function requireOwnedApplicationForHr(applicationId, hrUser) {
  const application = applicationRepository.findById(applicationId)
  if (!application) throw createLocalApiError('Application not found', 404)
  const job = jobRepository.findById(application.jobId)
  if (!job) throw createLocalApiError('Job not found', 404)
  if (Number(job.postedByUserId) !== Number(hrUser.id)) {
    throw createLocalApiError('You can only manage applications for jobs you created', 403)
  }
  return { application, job }
}

// POST /api/jobs/{jobId}/applications -> ApplicationResponse
export async function applyToJob(jobId, payload = {}) {
  try {
    const candidate = requireCandidate()
    const job = jobRepository.findById(jobId)
    const applyError = assertJobIsApplyable(job)
    if (applyError) {
      const status = applyError === 'Job not found' ? 404 : 400
      throw createLocalApiError(applyError, status)
    }
    const validationErrors = validateCreateApplicationRequest(payload)
    if (validationErrors.length) throw createLocalApiError(validationErrors.join('; '), 400)

    const existing = applicationRepository.findByJobIdAndCandidateId(jobId, candidate.id)
    if (existing) {
      throw createLocalApiError('You have already applied to this job', 409)
    }

    const created = applicationRepository.create({ jobId, candidateId: candidate.id, request: payload })
    return toApplicationResponse(created)
  } catch (error) {
    throw toLocalApiError(error, 'Could not submit your application.', error?.status || 400)
  }
}

// GET /api/applications/{id} -> ApplicationResponse (candidate owner or job's HR)
export async function getApplication(id) {
  try {
    const identity = requireCurrentUser()
    const application = applicationRepository.findById(id)
    if (!application) throw createLocalApiError('Application not found', 404)
    const job = jobRepository.findById(application.jobId)
    if (!job) throw createLocalApiError('Job not found', 404)

    const isCandidateOwner = identity.role === 'CANDIDATE' && Number(application.candidateId) === Number(identity.id)
    const isJobHrOwner = identity.role === 'HR' && Number(job.postedByUserId) === Number(identity.id)
    if (!isCandidateOwner && !isJobHrOwner) {
      throw createLocalApiError('You are not allowed to view this application', 403)
    }
    return toApplicationResponse(application)
  } catch (error) {
    throw toLocalApiError(error, 'Could not load this application.', error?.status || 400)
  }
}

// DELETE /api/applications/{id}
export async function withdrawApplication(id) {
  try {
    const candidate = requireCandidate()
    const application = requireOwnedApplicationForCandidate(id, candidate)
    if (isTerminalApplicationStatus(application.status)) {
      throw createLocalApiError('Cannot withdraw an application that has already been decided', 400)
    }
    applicationRepository.delete(id)
  } catch (error) {
    throw toLocalApiError(error, 'Could not withdraw this application.', error?.status || 400)
  }
}

// GET /api/candidates/applications -> ApplicationResponse[]
export async function listMyApplications() {
  try {
    const candidate = requireCandidate()
    return applicationRepository
      .listByCandidateId(candidate.id)
      .sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0))
      .map(toApplicationResponse)
  } catch (error) {
    throw toLocalApiError(error, 'Could not load your applications.', error?.status || 400)
  }
}

// GET /api/hr/jobs/{jobId}/applications -> ApplicationResponse[]
export async function listJobApplications(jobId) {
  try {
    const hr = requireHr()
    const job = jobRepository.findById(jobId)
    if (!job) throw createLocalApiError('Job not found', 404)
    if (Number(job.postedByUserId) !== Number(hr.id)) {
      throw createLocalApiError('You can only view applications for jobs you created', 403)
    }
    return applicationRepository
      .listByJobId(jobId)
      .sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0))
      .map(toApplicationResponse)
  } catch (error) {
    throw toLocalApiError(error, 'Could not load applicants.', error?.status || 400)
  }
}

// PATCH /api/hr/applications/{id}/status -> ApplicationResponse
export async function updateApplicationStatus(id, status) {
  try {
    const hr = requireHr()
    const { application } = requireOwnedApplicationForHr(id, hr)
    if (!status) throw createLocalApiError('Status is required', 400)
    if (application.status === status) {
      return toApplicationResponse(application)
    }
    if (!canTransitionApplicationStatus(application.status, status)) {
      throw createLocalApiError(`Cannot change application status from ${application.status} to ${status}`, 400)
    }
    const updated = applicationRepository.update(id, { status, updatedAt: nowIso() })
    if (!updated) throw createLocalApiError('Application not found', 404)
    return toApplicationResponse(updated)
  } catch (error) {
    throw toLocalApiError(error, 'Could not update this application.', error?.status || 400)
  }
}
