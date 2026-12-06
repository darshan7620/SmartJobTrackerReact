class LocalStorageMock {
  constructor() { this.map = new Map() }
  getItem(key) { return this.map.has(key) ? this.map.get(key) : null }
  setItem(key, value) { this.map.set(String(key), String(value)) }
  removeItem(key) { this.map.delete(String(key)) }
  clear() { this.map.clear() }
}

export function installMockStorage() {
  globalThis.window = { localStorage: new LocalStorageMock() }
  globalThis.localStorage = globalThis.window.localStorage
  return globalThis.localStorage
}

export function resetMockStorage() {
  globalThis.localStorage.clear()
}
