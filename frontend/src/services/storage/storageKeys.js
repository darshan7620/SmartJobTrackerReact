export const STORAGE_NAMESPACE = 'sjt'
export const SCHEMA_VERSION = 1

export const STORAGE_KEYS = Object.freeze({
  meta: `${STORAGE_NAMESPACE}:v${SCHEMA_VERSION}:meta`,
  users: `${STORAGE_NAMESPACE}:v${SCHEMA_VERSION}:users`,
  jobs: `${STORAGE_NAMESPACE}:v${SCHEMA_VERSION}:jobs`,
  applications: `${STORAGE_NAMESPACE}:v${SCHEMA_VERSION}:applications`,
  session: `${STORAGE_NAMESPACE}:v${SCHEMA_VERSION}:session`,
  seedApplied: `${STORAGE_NAMESPACE}:v${SCHEMA_VERSION}:seed-applied`,
  demoJobsSeedApplied: `${STORAGE_NAMESPACE}:v${SCHEMA_VERSION}:demo-jobs-seed-applied`,
  legacyToken: 'sjt.auth.token',
})

export const COLLECTION_KEYS = Object.freeze({
  users: STORAGE_KEYS.users,
  jobs: STORAGE_KEYS.jobs,
  applications: STORAGE_KEYS.applications,
})
