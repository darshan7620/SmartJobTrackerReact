import { STORAGE_KEYS } from '../storage/storageKeys.js'
import { storageManager, cloneValue } from '../storage/storageManager.js'
import { ensureMeta, nextId, syncNextId } from '../storage/idGenerator.js'
import { nowIso } from '../domain/normalization.js'
import { applyJobUpdate, normalizeJobForCreate, searchJobsCollection, validateJobPayload } from '../domain/jobRules.js'

function readJobs() {
  return storageManager.getCollection(STORAGE_KEYS.jobs, [])
}
function writeJobs(jobs) {
  storageManager.setCollection(STORAGE_KEYS.jobs, jobs)
  syncNextId('jobs', jobs)
  return jobs
}
function readApplications() {
  return storageManager.getCollection(STORAGE_KEYS.applications, [])
}
function writeApplications(applications) {
  storageManager.setCollection(STORAGE_KEYS.applications, applications)
  syncNextId('applications', applications)
  return applications
}

export const jobRepository = {
  list() {
    return cloneValue(readJobs())
  },

  findById(id) {
    const numericId = Number(id)
    return cloneValue(readJobs().find((job) => Number(job.id) === numericId) || null)
  },

  listByPostedByUserId(userId) {
    const numericId = Number(userId)
    return cloneValue(readJobs().filter((job) => Number(job.postedByUserId) === numericId))
  },

  searchPublished(filters = {}) {
    return searchJobsCollection(readJobs(), filters)
  },

  create(request, postedByUserId) {
    const errors = validateJobPayload(request, { partial: false })
    if (errors.length) {
      const error = new Error(errors.join('; '))
      error.code = 'VALIDATION_ERROR'
      error.details = errors
      throw error
    }
    ensureMeta()
    const jobs = readJobs()
    const { id } = nextId('jobs')
    const record = normalizeJobForCreate(request, { id, postedByUserId: Number(postedByUserId), now: nowIso() })
    jobs.push(record)
    writeJobs(jobs)
    return cloneValue(record)
  },

  update(id, request) {
    const jobs = readJobs()
    const numericId = Number(id)
    const index = jobs.findIndex((job) => Number(job.id) === numericId)
    if (index === -1) return null
    const errors = validateJobPayload(request, { partial: true })
    if (errors.length) {
      const error = new Error(errors.join('; '))
      error.code = 'VALIDATION_ERROR'
      error.details = errors
      throw error
    }
    const updated = applyJobUpdate(jobs[index], request, nowIso())
    jobs[index] = updated
    writeJobs(jobs)
    return cloneValue(updated)
  },

  delete(id) {
    const numericId = Number(id)
    const jobs = readJobs()
    const index = jobs.findIndex((job) => Number(job.id) === numericId)
    if (index === -1) return false
    jobs.splice(index, 1)
    writeJobs(jobs)

    // Mirror DB cascade: deleting a job removes its applications.
    const applications = readApplications()
    const remaining = applications.filter((app) => Number(app.jobId) !== numericId)
    if (remaining.length !== applications.length) writeApplications(remaining)
    return true
  },
}
