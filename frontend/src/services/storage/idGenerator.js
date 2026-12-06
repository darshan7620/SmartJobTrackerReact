import { STORAGE_KEYS } from './storageKeys.js'
import { createDefaultMeta, normalizeMeta } from './storageSchema.js'
import { storageManager, cloneValue } from './storageManager.js'

export function getMeta() {
  const meta = storageManager.getJSON(STORAGE_KEYS.meta, null)
  return normalizeMeta(meta)
}

export function saveMeta(meta) {
  const normalized = normalizeMeta(meta)
  normalized.updatedAt = new Date().toISOString()
  storageManager.setJSON(STORAGE_KEYS.meta, normalized)
  return normalized
}

export function ensureMeta() {
  const existing = storageManager.getJSON(STORAGE_KEYS.meta, null)
  if (!existing) {
    const created = createDefaultMeta()
    storageManager.setJSON(STORAGE_KEYS.meta, created)
    return created
  }
  const normalized = normalizeMeta(existing)
  storageManager.setJSON(STORAGE_KEYS.meta, normalized)
  return normalized
}

export function nextId(collectionName) {
  const meta = ensureMeta()
  const nextIds = { ...(meta.nextIds || {}) }
  const current = Number(nextIds[collectionName]) || 1
  nextIds[collectionName] = current + 1
  const updated = saveMeta({ ...meta, nextIds })
  return { id: current, meta: updated }
}

export function syncNextId(collectionName, records) {
  const meta = ensureMeta()
  const maxId = (Array.isArray(records) ? records : []).reduce((max, record) => {
    const value = Number(record?.id)
    return Number.isInteger(value) && value > max ? value : max
  }, 0)
  const next = Math.max(Number(meta.nextIds?.[collectionName]) || 1, maxId + 1)
  if (next !== meta.nextIds?.[collectionName]) {
    saveMeta({ ...meta, nextIds: { ...meta.nextIds, [collectionName]: next } })
  }
  return next
}

export function readCollection(key) {
  return cloneValue(storageManager.getCollection(key, []))
}
