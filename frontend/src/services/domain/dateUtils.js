export function todayIsoDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isPastDate(dateString, referenceDate = todayIsoDate()) {
  if (!dateString) return false
  return String(dateString) < String(referenceDate)
}

export function toComparableTimestamp(value) {
  if (!value) return 0
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}
