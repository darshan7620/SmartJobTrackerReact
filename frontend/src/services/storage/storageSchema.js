import { SCHEMA_VERSION } from './storageKeys.js'

export const EMPTY_COLLECTIONS = Object.freeze({
  users: [],
  jobs: [],
  applications: [],
})

export function createDefaultMeta(now = new Date().toISOString()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    app: 'smart-job-tracker',
    createdAt: now,
    updatedAt: now,
    nextIds: {
      users: 1,
      jobs: 1,
      applications: 1,
    },
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function isValidMeta(value) {
  return (
    isObject(value) &&
    value.schemaVersion === SCHEMA_VERSION &&
    value.app === 'smart-job-tracker' &&
    isObject(value.nextIds)
  )
}

export function isValidCollection(value) {
  return Array.isArray(value)
}

export function isValidSession(value) {
  if (value === null) return true
  return (
    isObject(value) &&
    (value.userId === null || Number.isInteger(Number(value.userId))) &&
    typeof value.role === 'string' &&
    typeof value.username === 'string'
  )
}

export function normalizeMeta(meta) {
  const now = new Date().toISOString()
  const base = createDefaultMeta(now)
  if (!isObject(meta)) return base
  return {
    ...base,
    ...meta,
    schemaVersion: SCHEMA_VERSION,
    app: 'smart-job-tracker',
    createdAt: meta.createdAt || base.createdAt,
    updatedAt: meta.updatedAt || now,
    nextIds: {
      users: Number(meta?.nextIds?.users) > 0 ? Number(meta.nextIds.users) : base.nextIds.users,
      jobs: Number(meta?.nextIds?.jobs) > 0 ? Number(meta.nextIds.jobs) : base.nextIds.jobs,
      applications:
        Number(meta?.nextIds?.applications) > 0
          ? Number(meta.nextIds.applications)
          : base.nextIds.applications,
    },
  }
}

export function sanitizeCollection(value) {
  return isValidCollection(value) ? value : []
}
