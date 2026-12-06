import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage, resetMockStorage } from './testUtils.js'

installMockStorage()
const { STORAGE_KEYS } = await import('../storage/storageKeys.js')
const { saveSession, getSession, clearSession, restoreSession } = await import('../storage/sessionStore.js')

test('session store saves/restores/clears session', () => {
  resetMockStorage()
  assert.equal(getSession(), null)
  const saved = saveSession({ userId: 2, role: 'CANDIDATE', username: 'janec' })
  assert.equal(saved.userId, 2)
  assert.equal(saved.role, 'CANDIDATE')
  assert.deepEqual(restoreSession(), { userId: 2, role: 'CANDIDATE', username: 'janec', loginAt: saved.loginAt })
  clearSession()
  assert.equal(getSession(), null)
})

test('session store handles corrupted session data safely', () => {
  resetMockStorage()
  localStorage.setItem(STORAGE_KEYS.session, '{bad')
  assert.equal(getSession(), null)
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({ userId: 'x', role: 'CANDIDATE' }))
  assert.equal(getSession(), null)
  // invalid structured session removed by store
  assert.equal(localStorage.getItem(STORAGE_KEYS.session), null)
})
