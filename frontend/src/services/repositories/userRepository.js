import { STORAGE_KEYS } from '../storage/storageKeys.js'
import { storageManager, cloneValue } from '../storage/storageManager.js'
import { ensureMeta, nextId, syncNextId } from '../storage/idGenerator.js'
import { normalizeEmail, normalizeUsername, nowIso } from '../domain/normalization.js'

function readUsers() {
  return storageManager.getCollection(STORAGE_KEYS.users, [])
}

function writeUsers(users) {
  storageManager.setCollection(STORAGE_KEYS.users, users)
  syncNextId('users', users)
  return users
}

export const userRepository = {
  list() {
    return cloneValue(readUsers())
  },

  findById(id) {
    const numericId = Number(id)
    return cloneValue(readUsers().find((user) => Number(user.id) === numericId) || null)
  },

  findByUsername(username) {
    const normalized = normalizeUsername(username)
    return cloneValue(readUsers().find((user) => normalizeUsername(user.username) === normalized) || null)
  },

  findByEmail(email) {
    const normalized = normalizeEmail(email)
    return cloneValue(readUsers().find((user) => normalizeEmail(user.email) === normalized) || null)
  },

  findByUsernameOrEmail(identifier) {
    const normalized = normalizeUsername(identifier)
    return cloneValue(
      readUsers().find((user) => {
        return normalizeUsername(user.username) === normalized || normalizeEmail(user.email) === normalized
      }) || null,
    )
  },

  create(userInput) {
    ensureMeta()
    const users = readUsers()
    const { id } = nextId('users')
    const now = nowIso()
    const record = {
      id,
      fullName: userInput.fullName,
      email: userInput.email,
      username: userInput.username,
      passwordHash: userInput.passwordHash || null,
      passwordPlain: userInput.passwordPlain || null,
      phone: userInput.phone ?? null,
      role: userInput.role,
      active: userInput.active !== false,
      createdAt: userInput.createdAt || now,
    }
    users.push(record)
    writeUsers(users)
    return cloneValue(record)
  },

  update(id, updates) {
    const numericId = Number(id)
    const users = readUsers()
    const index = users.findIndex((user) => Number(user.id) === numericId)
    if (index === -1) return null
    const next = { ...users[index], ...cloneValue(updates), id: users[index].id }
    users[index] = next
    writeUsers(users)
    return cloneValue(next)
  },
}
