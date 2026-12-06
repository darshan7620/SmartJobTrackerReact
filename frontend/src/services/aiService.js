import { matchSkillsToJobDescription } from './aiMatcher.js'

// Local deterministic matcher (Phase 5) - no backend/Ollama dependency.
// The score returned is an approximate estimate, not a hiring probability.
export async function matchJob({ skills, jobDescription }) {
  return matchSkillsToJobDescription({ skills, jobDescription })
}
