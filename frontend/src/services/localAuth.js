import { getSession, clearSession } from './storage/sessionStore.js'
import { userRepository } from './repositories/userRepository.js'

export function getCurrentAuthIdentity() {
  const session = getSession()
  if (!session) return null
  const userId = Number(session.userId)
  if (!Number.isInteger(userId) || userId <= 0) return null
  return {
    userId,
    username: typeof session.username === 'string' ? session.username : '',
    role: typeof session.role === 'string' ? session.role : null,
    loginAt: session.loginAt || null,
  }
}

export function requireCurrentUser({ role } = {}) {
  const identity = getCurrentAuthIdentity()
  if (!identity) {
    const err = new Error('You must be logged in.')
    err.status = 401
    err.detail = 'You must be logged in.'
    throw err
  }
  const user = userRepository.findById(identity.userId)
  if (!user || user.active === false) {
    clearSession()
    const err = new Error('User not found')
    err.status = 401
    err.detail = 'Your session is no longer valid. Please log in again.'
    throw err
  }
  if (identity.role && identity.role !== user.role) {
    clearSession()
    const err = new Error('Session role mismatch')
    err.status = 401
    err.detail = 'Your session is no longer valid. Please log in again.'
    throw err
  }
  if (role && user.role !== role) {
    const err = new Error('Forbidden')
    err.status = 403
    err.detail = 'You are not allowed to perform this action.'
    throw err
  }
  return user
}
