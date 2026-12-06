import { StorageError, isQuotaError } from './storageErrors.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null
    },
    setItem(key, value) {
      map.set(key, String(value))
    },
    removeItem(key) {
      map.delete(key)
    },
    clear() {
      map.clear()
    },
  }
}

function detectStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const testKey = '__sjt_storage_test__'
      window.localStorage.setItem(testKey, '1')
      window.localStorage.removeItem(testKey)
      return { storage: window.localStorage, persistent: true }
    }
  } catch {
    // fall back to memory
  }
  return { storage: createMemoryStorage(), persistent: false }
}

const detected = detectStorage()
const storage = detected.storage

export const storageManager = {
  isPersistent() {
    return detected.persistent
  },

  getItem(key) {
    try {
      return storage.getItem(key)
    } catch (error) {
      throw new StorageError(`Unable to read storage key: ${key}`, { code: 'READ_FAILED', key, cause: error })
    }
  },

  setItem(key, value) {
    try {
      storage.setItem(key, value)
    } catch (error) {
      const code = isQuotaError(error) ? 'QUOTA_EXCEEDED' : 'WRITE_FAILED'
      throw new StorageError(`Unable to write storage key: ${key}`, { code, key, cause: error })
    }
  },

  removeItem(key) {
    try {
      storage.removeItem(key)
    } catch (error) {
      throw new StorageError(`Unable to remove storage key: ${key}`, { code: 'REMOVE_FAILED', key, cause: error })
    }
  },

  getJSON(key, fallback = null) {
    const raw = this.getItem(key)
    if (raw === null || raw === undefined || raw === '') return fallback
    try {
      return JSON.parse(raw)
    } catch (error) {
      console.warn(`[storage] Corrupted JSON for ${key}; using fallback.`, error)
      return fallback
    }
  },

  setJSON(key, value) {
    const serialized = JSON.stringify(value)
    this.setItem(key, serialized)
    return value
  },

  getCollection(key, fallback = []) {
    const value = this.getJSON(key, fallback)
    return Array.isArray(value) ? value : fallback
  },

  setCollection(key, collection) {
    const safe = Array.isArray(collection) ? collection : []
    this.setJSON(key, safe)
    return safe
  },

  updateCollection(key, updater, fallback = []) {
    const current = this.getCollection(key, fallback)
    const next = updater(Array.isArray(current) ? [...current] : [])
    return this.setCollection(key, next)
  },

  clearSession(sessionKey) {
    this.removeItem(sessionKey)
  },
}

export function cloneValue(value) {
  if (value === undefined) return value
  return JSON.parse(JSON.stringify(value))
}
