import { userRepository } from './repositories/userRepository.js'
import { storageManager } from './storage/storageManager.js'
import { STORAGE_KEYS } from './storage/storageKeys.js'
import { getSession } from './storage/sessionStore.js'
import { syncNextId } from './storage/idGenerator.js'
import { createLocalApiError } from './localApiError.js'
import { normalizeEmail, normalizeUsername, nowIso } from './domain/normalization.js'
import { getSeededDemoCredentialMatch, hashPassword, isPbkdf2Hash, verifyUserPassword } from './passwordAuth.js'

const LEGACY_AUTH_TOKEN_KEY = 'sjt.auth.token'

function toUserResponse(user) {
  if (!user) return null
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    username: user.username,
    phone: user.phone ?? null,
    role: user.role,
    active: user.active !== false,
  }
}

function validateLoginRequest(credentials = {}) {
  const username = String(credentials.username ?? '').trim()
  const password = String(credentials.password ?? '')
  if (!username) throw createLocalApiError('Username is required', 400)
  if (!password) throw createLocalApiError('Password is required', 400)
  return { username, password }
}

function validateRegisterPayload(payload = {}) {
  const fullName = String(payload.fullName ?? '').trim()
  const email = normalizeEmail(payload.email)
  const username = String(payload.username ?? '').trim()
  const password = String(payload.password ?? '')
  const phone = String(payload.phone ?? '').trim()

  const errors = []
  if (!fullName) errors.push('fullName: Full name is required')
  if (!email) errors.push('email: Email is required')
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('email: Enter a valid email address')
  if (!username) errors.push('username: Username is required')
  else if (username.length < 3 || username.length > 50) errors.push('username: Username must be 3-50 characters')
  if (!password) errors.push('password: Password is required')
  else if (password.length < 8 || password.length > 100) errors.push('password: Password must be 8-100 characters')
  if (phone && phone.length > 15) errors.push('phone: Phone must be at most 15 characters')

  if (errors.length) throw createLocalApiError(errors.join('; '), 400)
  return { fullName, email, username, password, phone: phone || null }
}

function saveUsers(users) {
  storageManager.setCollection(STORAGE_KEYS.users, users)
  syncNextId('users', users)
}

function migrateKnownDemoHashIfNeeded(user, plainPassword) {
  if (isPbkdf2Hash(user?.passwordHash)) return user
  const match = getSeededDemoCredentialMatch(user, plainPassword)
  if (!match) return user
  if (user.passwordHash && user.passwordHash !== match.bcryptHash && user.passwordHash !== match.pbkdf2Hash) {
    return user
  }
  const users = storageManager.getCollection(STORAGE_KEYS.users, [])
  const idx = users.findIndex((u) => Number(u.id) === Number(user.id))
  if (idx === -1) return user
  const updated = { ...users[idx], passwordHash: match.pbkdf2Hash }
  users[idx] = updated
  saveUsers(users)
  return updated
}

function clearLegacyAuthToken() {
  try {
    localStorage.removeItem(LEGACY_AUTH_TOKEN_KEY)
  } catch {
    // ignore
  }
}

// Local login (replaces backend /api/auth/login). Preserves response shape used by AuthContext.
export async function login(credentials) {
  const { username, password } = validateLoginRequest(credentials)
  let user = userRepository.findByUsernameOrEmail(username)
  if (!user || user.active === false) {
    throw createLocalApiError('Incorrect username or password.', 401)
  }

  // Migrate known seeded demo credentials from legacy bcrypt hash to PBKDF2 on successful login only.
  user = migrateKnownDemoHashIfNeeded(user, password)
  const verification = await verifyUserPassword(user, password)

  if (!verification.valid) {
    if (verification.unsupportedLegacyHash) {
      throw createLocalApiError('This account uses an unsupported legacy password format. Please contact support.', 401)
    }
    throw createLocalApiError('Incorrect username or password.', 401)
  }

  if (verification.migratedHash && verification.migratedHash !== user.passwordHash) {
    const users = storageManager.getCollection(STORAGE_KEYS.users, [])
    const idx = users.findIndex((u) => Number(u.id) === Number(user.id))
    if (idx !== -1) {
      users[idx] = { ...users[idx], passwordHash: verification.migratedHash }
      saveUsers(users)
      user = users[idx]
    }
  }

  clearLegacyAuthToken()
  return {
    token: null,
    tokenType: 'LocalSession',
    expiresIn: null,
    user: toUserResponse(user),
  }
}

// Local registration (replaces backend /api/auth/register). Returns UserResponse shape.
export async function register(payload) {
  const data = validateRegisterPayload(payload)
  const users = storageManager.getCollection(STORAGE_KEYS.users, [])
  const usernameTaken = users.some((u) => normalizeUsername(u.username) === normalizeUsername(data.username))
  if (usernameTaken) throw createLocalApiError('Username already taken', 400)
  const emailTaken = users.some((u) => normalizeEmail(u.email) === data.email)
  if (emailTaken) throw createLocalApiError('Email already registered', 400)

  const passwordHash = await hashPassword(data.password)
  const created = userRepository.create({
    fullName: data.fullName,
    email: data.email,
    username: data.username,
    passwordHash,
    phone: data.phone,
    role: 'CANDIDATE',
    active: true,
    createdAt: nowIso(),
  })

  return toUserResponse(created)
}

// Session-based current user restore (replaces /api/auth/me + JWT token).
export async function fetchCurrentUser() {
  const session = getSession()
  if (!session?.userId) throw createLocalApiError('No active session.', 401)
  const user = userRepository.findById(session.userId)
  if (!user || user.active === false) throw createLocalApiError('Your session is no longer valid. Please log in again.', 401)
  // Defensive role consistency check
  if (session.role && session.role !== user.role) throw createLocalApiError('Your session is no longer valid. Please log in again.', 401)
  return toUserResponse(user)
}

export function logoutLocalSession() {
  // session clearing is handled by AuthProvider via sessionStore; this keeps API parity for callers.
  clearLegacyAuthToken()
}

export const __localAuthService = { toUserResponse }
