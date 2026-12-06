import { APPLICATION_STATUS } from './enums.js'
import { toNullableString, toTrimmedString } from './normalization.js'
import { isPastDate } from './dateUtils.js'

export const APPLICATION_TRANSITIONS = Object.freeze({
  APPLIED: ['UNDER_REVIEW', 'SHORTLISTED', 'REJECTED'],
  UNDER_REVIEW: ['SHORTLISTED', 'REJECTED', 'HIRED'],
  SHORTLISTED: ['UNDER_REVIEW', 'REJECTED', 'HIRED'],
  REJECTED: [],
  HIRED: [],
})

export const TERMINAL_APPLICATION_STATUSES = Object.freeze(['REJECTED', 'HIRED'])

export function isTerminalApplicationStatus(status) {
  return TERMINAL_APPLICATION_STATUSES.includes(status)
}

export function nextAllowedStatuses(status) {
  return APPLICATION_TRANSITIONS[status] ? [...APPLICATION_TRANSITIONS[status]] : []
}

export function canTransitionApplicationStatus(fromStatus, toStatus) {
  return nextAllowedStatuses(fromStatus).includes(toStatus)
}

export function validateCreateApplicationRequest(request = {}) {
  const errors = []
  const coverLetter = request.coverLetter
  if (coverLetter !== undefined && coverLetter !== null && String(coverLetter).length > 2000) {
    errors.push('coverLetter: Cover letter must be at most 2000 characters')
  }
  return errors
}

export function normalizeApplicationForCreate({ id, jobId, candidateId, request = {}, now }) {
  return {
    id,
    jobId: Number(jobId),
    candidateId: Number(candidateId),
    coverLetter: toNullableString(request.coverLetter),
    status: APPLICATION_STATUS.APPLIED,
    appliedAt: now,
    updatedAt: now,
  }
}

export function assertJobIsApplyable(job) {
  if (!job) return 'Job not found'
  if (job.status !== 'PUBLISHED') return 'This job is not accepting applications'
  if (job.expiresAt && isPastDate(job.expiresAt)) return 'This job is no longer accepting applications'
  return null
}

export function normalizeCoverLetter(request = {}) {
  return toNullableString(request.coverLetter)
}

export function isOwnedByCandidate(application, candidateId) {
  return Number(application?.candidateId) === Number(candidateId)
}

export function isOwnedByHrJob(job, hrUserId) {
  return Number(job?.postedByUserId) === Number(hrUserId)
}

export function sanitizeApplicationNote(value) {
  return toTrimmedString(value)
}
