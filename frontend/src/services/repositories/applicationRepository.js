import { STORAGE_KEYS } from '../storage/storageKeys.js'
import { storageManager, cloneValue } from '../storage/storageManager.js'
import { ensureMeta, nextId, syncNextId } from '../storage/idGenerator.js'
import { nowIso } from '../domain/normalization.js'
import { normalizeApplicationForCreate, validateCreateApplicationRequest } from '../domain/applicationRules.js'

function readApplications() {
  return storageManager.getCollection(STORAGE_KEYS.applications, [])
}
function writeApplications(applications) {
  storageManager.setCollection(STORAGE_KEYS.applications, applications)
  syncNextId('applications', applications)
  return applications
}

export const applicationRepository = {
  list() {
    return cloneValue(readApplications())
  },

  findById(id) {
    const numericId = Number(id)
    return cloneValue(readApplications().find((app) => Number(app.id) === numericId) || null)
  },

  findByJobIdAndCandidateId(jobId, candidateId) {
    return cloneValue(
      readApplications().find(
        (app) => Number(app.jobId) === Number(jobId) && Number(app.candidateId) === Number(candidateId),
      ) || null,
    )
  },

  listByCandidateId(candidateId) {
    const numericId = Number(candidateId)
    return cloneValue(readApplications().filter((app) => Number(app.candidateId) === numericId))
  },

  listByJobId(jobId) {
    const numericId = Number(jobId)
    return cloneValue(readApplications().filter((app) => Number(app.jobId) === numericId))
  },

  listByJobIds(jobIds) {
    const set = new Set((jobIds || []).map((id) => Number(id)))
    return cloneValue(readApplications().filter((app) => set.has(Number(app.jobId))))
  },

  create({ jobId, candidateId, request = {} }) {
    const errors = validateCreateApplicationRequest(request)
    if (errors.length) {
      const error = new Error(errors.join('; '))
      error.code = 'VALIDATION_ERROR'
      error.details = errors
      throw error
    }
    ensureMeta()
    const applications = readApplications()
    const { id } = nextId('applications')
    const record = normalizeApplicationForCreate({ id, jobId, candidateId, request, now: nowIso() })
    applications.push(record)
    writeApplications(applications)
    return cloneValue(record)
  },

  update(id, updates) {
    const numericId = Number(id)
    const applications = readApplications()
    const index = applications.findIndex((app) => Number(app.id) === numericId)
    if (index === -1) return null
    const next = { ...applications[index], ...cloneValue(updates), id: applications[index].id }
    applications[index] = next
    writeApplications(applications)
    return cloneValue(next)
  },

  delete(id) {
    const numericId = Number(id)
    const applications = readApplications()
    const index = applications.findIndex((app) => Number(app.id) === numericId)
    if (index === -1) return false
    applications.splice(index, 1)
    writeApplications(applications)
    return true
  },
}
