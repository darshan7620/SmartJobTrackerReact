export function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export function toNullableString(value) {
  if (value === undefined || value === null) return null
  const str = String(value)
  return str.trim() === '' ? null : str
}

export function toTrimmedString(value) {
  if (value === undefined || value === null) return ''
  return String(value).trim()
}

export function toNumberOrNull(value) {
  if (value === undefined || value === null || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

export function toIsoOrNull(value) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function nowIso() {
  return new Date().toISOString()
}

export function normalizeEmail(value) {
  return toTrimmedString(value).toLowerCase()
}

export function normalizeUsername(value) {
  return toTrimmedString(value).toLowerCase()
}

export function pickDefined(source, keys) {
  const out = {}
  keys.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      out[key] = source[key]
    }
  })
  return out
}
