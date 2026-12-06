import { STORAGE_KEYS } from './storageKeys.js'
import { storageManager, cloneValue } from './storageManager.js'
import { createDefaultMeta, normalizeMeta } from './storageSchema.js'
import { buildSeedData, SEED_VERSION } from './seedData.js'
import { buildAdditionalDemoJobs, DEMO_JOBS_COUNT, DEMO_JOBS_SEED_VERSION } from './demoJobsSeed.js'
import { syncNextId } from './idGenerator.js'

function hasExistingAppData() {
  return [
    STORAGE_KEYS.meta,
    STORAGE_KEYS.users,
    STORAGE_KEYS.jobs,
    STORAGE_KEYS.applications,
    STORAGE_KEYS.session,
    STORAGE_KEYS.seedApplied,
    STORAGE_KEYS.demoJobsSeedApplied,
  ].some((key) => storageManager.getItem(key) !== null)
}

function ensureCollection(key) {
  const value = storageManager.getJSON(key, null)
  if (Array.isArray(value)) return value
  storageManager.setJSON(key, [])
  return []
}

function maxNumericId(items) {
  return (items || []).reduce((max, item) => {
    const n = Number(item?.id)
    return Number.isInteger(n) && n > max ? n : max
  }, 0)
}

function seedAdditionalDemoJobsIfNeeded({ now = new Date() } = {}) {
  const marker = storageManager.getJSON(STORAGE_KEYS.demoJobsSeedApplied, null)
  if (marker && marker.applied === true && Number(marker.version) === DEMO_JOBS_SEED_VERSION) {
    return { added: 0, alreadyApplied: true }
  }

  const jobs = ensureCollection(STORAGE_KEYS.jobs)
  const existingIds = new Set(jobs.map((j) => Number(j.id)))
  const startId = Math.max(1000, maxNumericId(jobs) + 1)
  const demoJobs = buildAdditionalDemoJobs({ now, postedByUserId: 1, startId })

  // Only add jobs whose IDs do not already exist. Never overwrite or remove existing jobs.
  const toAdd = demoJobs.filter((job) => !existingIds.has(Number(job.id))).slice(0, DEMO_JOBS_COUNT)
  if (toAdd.length === 0 && Array.isArray(jobs) && jobs.length > 0) {
    // Jobs already exist; mark as applied to avoid future duplicates/resurrections.
    storageManager.setJSON(STORAGE_KEYS.demoJobsSeedApplied, {
      applied: true,
      version: DEMO_JOBS_SEED_VERSION,
      appliedAt: (now instanceof Date ? now : new Date(now)).toISOString(),
      addedCount: 0,
      reason: 'jobs-already-present',
    })
    return { added: 0, alreadyApplied: true }
  }

  const nextJobs = [...jobs, ...toAdd]
  storageManager.setJSON(STORAGE_KEYS.jobs, nextJobs)
  syncNextId('jobs', nextJobs)
  storageManager.setJSON(STORAGE_KEYS.demoJobsSeedApplied, {
    applied: true,
    version: DEMO_JOBS_SEED_VERSION,
    appliedAt: (now instanceof Date ? now : new Date(now)).toISOString(),
    addedCount: toAdd.length,
  })
  return { added: toAdd.length, alreadyApplied: false }
}

export function initializeStorage({ now = new Date() } = {}) {
  const existing = hasExistingAppData()
  const meta = storageManager.getJSON(STORAGE_KEYS.meta, null)

  if (!existing) {
    const seed = buildSeedData(now)
    const baseMeta = createDefaultMeta((now instanceof Date ? now : new Date(now)).toISOString())
    baseMeta.seedVersion = SEED_VERSION
    baseMeta.seedAppliedAt = baseMeta.createdAt
    baseMeta.nextIds = {
      users: Math.max(...seed.users.map((u) => u.id), 0) + 1,
      jobs: Math.max(...seed.jobs.map((j) => j.id), 0) + 1,
      applications: Math.max(...seed.applications.map((a) => a.id), 0) + 1,
    }

    storageManager.setJSON(STORAGE_KEYS.meta, baseMeta)
    storageManager.setJSON(STORAGE_KEYS.users, seed.users)
    storageManager.setJSON(STORAGE_KEYS.jobs, seed.jobs)
    storageManager.setJSON(STORAGE_KEYS.applications, seed.applications)
    storageManager.setJSON(STORAGE_KEYS.seedApplied, { applied: true, version: SEED_VERSION, appliedAt: baseMeta.createdAt })

    // Add extra demo jobs once for a realistic public jobs page.
    seedAdditionalDemoJobsIfNeeded({ now })
    return { seeded: true, meta: cloneValue(storageManager.getJSON(STORAGE_KEYS.meta, null)) }
  }

  // Existing data: be non-destructive. Repair missing collections/meta keys only.
  const normalizedMeta = normalizeMeta(meta || createDefaultMeta())
  storageManager.setJSON(STORAGE_KEYS.meta, normalizedMeta)
  const users = ensureCollection(STORAGE_KEYS.users)
  const jobs = ensureCollection(STORAGE_KEYS.jobs)
  const applications = ensureCollection(STORAGE_KEYS.applications)
  syncNextId('users', users)
  syncNextId('jobs', jobs)
  syncNextId('applications', applications)

  // Never overwrite existing collections or recreate deleted records.
  // Only mark seed-applied if absent, so future logic knows we should not auto-seed.
  if (storageManager.getItem(STORAGE_KEYS.seedApplied) === null) {
    storageManager.setJSON(STORAGE_KEYS.seedApplied, { applied: false, version: null, reason: 'existing-data-detected' })
  }

  // Add demo jobs only when marker not applied. Marker prevents re-adding after intentional deletions.
  seedAdditionalDemoJobsIfNeeded({ now })

  return { seeded: false, meta: cloneValue(normalizeMeta(storageManager.getJSON(STORAGE_KEYS.meta, null))) }
}
