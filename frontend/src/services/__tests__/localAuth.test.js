import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage, resetMockStorage } from './testUtils.js'

installMockStorage()

const { initializeStorage } = await import('../storage/storageInitializer.js')
const { clearSession, getSession, saveSession } = await import('../storage/sessionStore.js')
const { login, register, fetchCurrentUser } = await import('../authService.js')
const { userRepository } = await import('../repositories/userRepository.js')
const { STORAGE_KEYS } = await import('../storage/storageKeys.js')
const { verifyUserPassword } = await import('../passwordAuth.js')

function reset() {
  resetMockStorage()
  clearSession()
  initializeStorage({ now: new Date() })
}

test('candidate can login with username and email; session shape is compatible', async () => {
  reset()
  const byUsername = await login({ username: 'janec', password: 'Candidate@123' })
  assert.equal(byUsername.user.username, 'janec')
  assert.equal(byUsername.user.role, 'CANDIDATE')
  assert.equal(byUsername.token, null)
  saveSession({ userId: byUsername.user.id, role: byUsername.user.role, username: byUsername.user.username })
  const me = await fetchCurrentUser()
  assert.equal(me.email, 'jane@example.com')

  clearSession()
  const byEmail = await login({ username: 'jane@example.com', password: 'Candidate@123' })
  assert.equal(byEmail.user.id, 2)
  assert.equal(byEmail.user.role, 'CANDIDATE')
})

test('HR can login with seeded credentials and wrong password is rejected', async () => {
  reset()
  const hr = await login({ username: 'hrmanager', password: 'Hr@12345' })
  assert.equal(hr.user.role, 'HR')
  assert.equal(hr.user.username, 'hrmanager')
  await assert.rejects(() => login({ username: 'hrmanager', password: 'wrong' }), (err) => err.status === 401)
  await assert.rejects(() => login({ username: 'janec', password: 'wrong' }), (err) => err.status === 401)
})

test('registration creates candidate, hashes password, and rejects duplicates/invalid input', async () => {
  reset()
  const created = await register({
    fullName: 'New Candidate',
    email: 'new@example.com',
    username: 'newcand',
    password: 'Password@123',
    phone: '1234567890',
  })
  assert.equal(created.role, 'CANDIDATE')
  assert.equal(created.username, 'newcand')
  assert.ok(created.id > 2)

  const stored = userRepository.findByUsername('newcand')
  assert.ok(stored.passwordHash.startsWith('pbkdf2_sha256$'))
  assert.notEqual(stored.passwordHash, 'Password@123')
  const verify = await verifyUserPassword(stored, 'Password@123')
  assert.equal(verify.valid, true)

  await assert.rejects(() => register({ fullName: 'Dup', email: 'new@example.com', username: 'other', password: 'Password@123' }), (err) => err.status === 400)
  await assert.rejects(() => register({ fullName: 'Dup2', email: 'other@example.com', username: 'newcand', password: 'Password@123' }), (err) => err.status === 400)
  await assert.rejects(() => register({ fullName: '', email: 'bad', username: 'x', password: 'short' }), (err) => err.status === 400)
})

test('fetchCurrentUser restores session and rejects missing/corrupted/invalid sessions', async () => {
  reset()
  await assert.rejects(() => fetchCurrentUser(), (err) => err.status === 401)

  saveSession({ userId: 2, role: 'CANDIDATE', username: 'janec' })
  const me = await fetchCurrentUser()
  assert.equal(me.username, 'janec')

  // corrupted JSON
  localStorage.setItem(STORAGE_KEYS.session, '{bad')
  assert.equal(getSession(), null)
  await assert.rejects(() => fetchCurrentUser(), (err) => err.status === 401)

  // role mismatch is rejected
  saveSession({ userId: 2, role: 'HR', username: 'janec' })
  await assert.rejects(() => fetchCurrentUser(), (err) => err.status === 401)
})

test('seeded demo credentials migrate safely to PBKDF2 only after successful login', async () => {
  reset()
  const before = userRepository.findByUsername('hrmanager')
  assert.ok(before.passwordHash.startsWith('$2a$'))

  // wrong password should not migrate hash
  await assert.rejects(() => login({ username: 'hrmanager', password: 'bad' }), (err) => err.status === 401)
  const afterFail = userRepository.findByUsername('hrmanager')
  assert.equal(afterFail.passwordHash, before.passwordHash)

  const ok = await login({ username: 'hrmanager', password: 'Hr@12345' })
  assert.equal(ok.user.role, 'HR')
  const afterSuccess = userRepository.findByUsername('hrmanager')
  assert.ok(afterSuccess.passwordHash.startsWith('pbkdf2_sha256$'))
  assert.notEqual(afterSuccess.passwordHash, before.passwordHash)

  // migrated hash still verifies
  const relogin = await login({ username: 'hrmanager', password: 'Hr@12345' })
  assert.equal(relogin.user.username, 'hrmanager')
})
