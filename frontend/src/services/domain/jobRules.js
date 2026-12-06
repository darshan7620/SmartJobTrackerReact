import { JOB_STATUS } from './enums.js'
import { toNullableString, toNumberOrNull, toTrimmedString } from './normalization.js'
import { isPastDate } from './dateUtils.js'

export function normalizeJobForCreate(request, { id, postedByUserId, now }) {
  return {
    id,
    title: toTrimmedString(request.title),
    company: toTrimmedString(request.company),
    location: toNullableString(request.location),
    description: String(request.description ?? ''),
    requiredSkills: toNullableString(request.requiredSkills),
    employmentType: toNullableString(request.employmentType),
    salaryMin: toNumberOrNull(request.salaryMin),
    salaryMax: toNumberOrNull(request.salaryMax),
    status: request.status || JOB_STATUS.DRAFT,
    expiresAt: toNullableString(request.expiresAt),
    postedByUserId,
    createdAt: now,
    updatedAt: now,
  }
}

export function validateJobPayload(payload, { partial = false } = {}) {
  const errors = []
  const title = payload.title
  const company = payload.company
  const description = payload.description

  if (!partial || Object.prototype.hasOwnProperty.call(payload, 'title')) {
    if (!toTrimmedString(title)) errors.push('title: Title is required')
    else if (String(title).length > 150) errors.push('title: Title must be at most 150 characters')
  }
  if (!partial || Object.prototype.hasOwnProperty.call(payload, 'company')) {
    if (!toTrimmedString(company)) errors.push('company: Company is required')
    else if (String(company).length > 150) errors.push('company: Company must be at most 150 characters')
  }
  if (!partial || Object.prototype.hasOwnProperty.call(payload, 'description')) {
    if (!String(description ?? '').trim()) errors.push('description: Description is required')
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'location') && payload.location && String(payload.location).length > 150) {
    errors.push('location: Location must be at most 150 characters')
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'requiredSkills') && payload.requiredSkills && String(payload.requiredSkills).length > 1000) {
    errors.push('requiredSkills: Required skills must be at most 1000 characters')
  }
  if (Object.prototype.hasOwnProperty.call(payload, 'employmentType') && payload.employmentType && String(payload.employmentType).length > 50) {
    errors.push('employmentType: Employment type must be at most 50 characters')
  }

  const min = toNumberOrNull(payload.salaryMin)
  const max = toNumberOrNull(payload.salaryMax)
  if (payload.salaryMin !== undefined && payload.salaryMin !== null && payload.salaryMin !== '' && min === null) {
    errors.push('salaryMin: Minimum salary must be a number')
  }
  if (payload.salaryMax !== undefined && payload.salaryMax !== null && payload.salaryMax !== '' && max === null) {
    errors.push('salaryMax: Maximum salary must be a number')
  }
  if (min !== null && min < 0) errors.push('salaryMin: Minimum salary cannot be negative')
  if (max !== null && max < 0) errors.push('salaryMax: Maximum salary cannot be negative')
  if (min !== null && max !== null && min > max) errors.push('salaryMin: Minimum salary cannot exceed maximum salary')

  if (Object.prototype.hasOwnProperty.call(payload, 'expiresAt') && payload.expiresAt) {
    if (isPastDate(payload.expiresAt)) errors.push('expiresAt: Expiry date cannot be in the past')
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'status') && payload.status) {
    const allowed = Object.values(JOB_STATUS)
    if (!allowed.includes(payload.status)) errors.push('status: Invalid job status')
  }

  return errors
}

export function applyJobUpdate(existingJob, request, now) {
  const next = { ...existingJob }
  if (Object.prototype.hasOwnProperty.call(request, 'title')) next.title = toTrimmedString(request.title)
  if (Object.prototype.hasOwnProperty.call(request, 'company')) next.company = toTrimmedString(request.company)
  if (Object.prototype.hasOwnProperty.call(request, 'location')) next.location = toNullableString(request.location)
  if (Object.prototype.hasOwnProperty.call(request, 'description')) next.description = String(request.description ?? '')
  if (Object.prototype.hasOwnProperty.call(request, 'requiredSkills')) next.requiredSkills = toNullableString(request.requiredSkills)
  if (Object.prototype.hasOwnProperty.call(request, 'employmentType')) next.employmentType = toNullableString(request.employmentType)
  if (Object.prototype.hasOwnProperty.call(request, 'salaryMin')) next.salaryMin = toNumberOrNull(request.salaryMin)
  if (Object.prototype.hasOwnProperty.call(request, 'salaryMax')) next.salaryMax = toNumberOrNull(request.salaryMax)
  if (Object.prototype.hasOwnProperty.call(request, 'status') && request.status) next.status = request.status
  if (Object.prototype.hasOwnProperty.call(request, 'expiresAt')) next.expiresAt = toNullableString(request.expiresAt)
  next.updatedAt = now
  return next
}

export function searchJobsCollection(jobs, { keyword, location, type, page = 0, size = 9, sort = 'newest' } = {}) {
  const normalizedKeyword = toTrimmedString(keyword).toLowerCase()
  const normalizedLocation = toTrimmedString(location).toLowerCase()
  const normalizedType = toTrimmedString(type)
  const safePage = Math.max(0, Number(page) || 0)
  const safeSize = Math.min(50, Math.max(1, Number(size) || 9))

  let filtered = (jobs || []).filter((job) => job.status === JOB_STATUS.PUBLISHED)

  if (normalizedKeyword) {
    filtered = filtered.filter((job) => {
      const haystack = [job.title, job.company, job.requiredSkills]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalizedKeyword)
    })
  }

  if (normalizedLocation) {
    filtered = filtered.filter((job) => String(job.location || '').toLowerCase().includes(normalizedLocation))
  }

  if (normalizedType) {
    filtered = filtered.filter((job) => String(job.employmentType || '') === normalizedType)
  }

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt)
    if (sort === 'title') return String(a.title || '').localeCompare(String(b.title || ''))
    if (sort === 'title_desc') return String(b.title || '').localeCompare(String(a.title || ''))
    return new Date(b.createdAt) - new Date(a.createdAt) // newest default
  })

  const totalElements = sorted.length
  const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / safeSize)
  const start = safePage * safeSize
  const content = sorted.slice(start, start + safeSize)

  return {
    content,
    page: safePage,
    size: safeSize,
    totalElements,
    totalPages,
  }
}

export function canHrManageJob(job, hrUserId) {
  return Number(job?.postedByUserId) === Number(hrUserId)
}

export function getJobVisibilityError(job) {
  if (!job) return 'Job not found'
  if (job.status !== JOB_STATUS.PUBLISHED) return 'This job is not available'
  return null
}
