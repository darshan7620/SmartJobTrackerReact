import { STORAGE_KEYS } from './storageKeys.js'
import { storageManager, cloneValue } from './storageManager.js'

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function getSession() {
  const session = storageManager.getJSON(STORAGE_KEYS.session, null)
  if (session === null) return null
  if (!isObject(session)) {
    storageManager.removeItem(STORAGE_KEYS.session)
    return null
  }
  const userId = Number(session.userId)
  if (!Number.isInteger(userId) || userId <= 0 || typeof session.role !== 'string') {
    storageManager.removeItem(STORAGE_KEYS.session)
    return null
  }
  return cloneValue({
    userId,
    role: session.role,
    username: typeof session.username === 'string' ? session.username : '',
    loginAt: typeof session.loginAt === 'string' ? session.loginAt : null,
  })
}

export function saveSession(session) {
  if (!isObject(session)) {
    throw new Error('Session must be an object')
  }
  const normalized = {
    userId: Number(session.userId),
    role: String(session.role || ''),
    username: String(session.username || ''),
    loginAt: session.loginAt || new Date().toISOString(),
  }
  if (!Number.isInteger(normalized.userId) || normalized.userId <= 0 || !normalized.role) {
    throw new Error('Session requires a valid userId and role')
  }
  storageManager.setJSON(STORAGE_KEYS.session, normalized)
  return cloneValue(normalized)
}

export function clearSession() {
  storageManager.removeItem(STORAGE_KEYS.session)
  // Keep legacy token cleanup as a harmless compatibility measure; do not touch other keys.
  storageManager.removeItem(STORAGE_KEYS.legacyToken)
}

export function restoreSession() {
  return getSession()
}
