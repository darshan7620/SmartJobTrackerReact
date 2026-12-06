import test from 'node:test'
import assert from 'node:assert/strict'
import { installMockStorage, resetMockStorage } from './testUtils.js'

installMockStorage()
const { storageManager } = await import('../storage/storageManager.js')
const { STORAGE_KEYS } = await import('../storage/storageKeys.js')

test('storageManager returns fallback for missing JSON and handles corrupted JSON safely', () => {
  resetMockStorage()
  assert.equal(storageManager.getJSON('missing', null), null)
  localStorage.setItem('bad', '{not-json')
  const value = storageManager.getJSON('bad', { ok: true })
  assert.deepEqual(value, { ok: true })
  // corrupted value is not deleted automatically (non-destructive)
  assert.equal(localStorage.getItem('bad'), '{not-json')
})

test('storageManager collection helpers default safely', () => {
  resetMockStorage()
  assert.deepEqual(storageManager.getCollection(STORAGE_KEYS.users, []), [])
  storageManager.setCollection(STORAGE_KEYS.users, [{ id: 1 }])
  assert.deepEqual(storageManager.getCollection(STORAGE_KEYS.users, []), [{ id: 1 }])
  localStorage.setItem(STORAGE_KEYS.jobs, JSON.stringify({ nope: true }))
  assert.deepEqual(storageManager.getCollection(STORAGE_KEYS.jobs, []), [])
})
