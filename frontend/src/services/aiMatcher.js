import { createLocalApiError } from './localApiError.js'

export const AI_MATCH_SCORE_NOTE =
  'matchScore is an approximate, AI-generated estimate of how well your skills cover the job description. It is not an objective probability of being hired and is not used for hiring decisions.'

const MAX_DESCRIPTION_LENGTH = 4000
const MAX_SKILLS = 50
const MAX_SKILL_LENGTH = 100

const SKILL_ALIASES = new Map([
  ['js', 'javascript'],
  ['ts', 'typescript'],
  ['reactjs', 'react'],
  ['react.js', 'react'],
  ['react js', 'react'],
  ['node', 'node js'],
  ['nodejs', 'node js'],
  ['node.js', 'node js'],
  ['node js', 'node js'],
  ['springboot', 'spring boot'],
  ['spring-boot', 'spring boot'],
  ['rest', 'rest apis'],
  ['rest api', 'rest apis'],
  ['rest apis', 'rest apis'],
  ['restful api', 'rest apis'],
  ['restful apis', 'rest apis'],
  ['sql db', 'sql'],
  ['postgres', 'postgresql'],
  ['postgre', 'postgresql'],
  ['mongo', 'mongodb'],
  ['k8s', 'kubernetes'],
  ['ci cd', 'ci cd'],
  ['cicd', 'ci cd'],
  ['ci-cd', 'ci cd'],
  ['ci/cd', 'ci cd'],
  ['ml', 'machine learning'],
  ['ai', 'artificial intelligence'],
  ['py', 'python'],
  ['java script', 'javascript'],
  ['type script', 'typescript'],
  ['html5', 'html'],
  ['css3', 'css'],
  ['amazon web services', 'aws'],
  ['google cloud platform', 'gcp'],
  ['dotnet', 'dot net'],
  ['.net', 'dot net'],
  ['dot net', 'dot net'],
  ['asp.net', 'asp net'],
  ['asp net', 'asp net'],
  ['c#', 'c sharp'],
  ['c sharp', 'c sharp'],
  ['c++', 'c plus plus'],
  ['c plus plus', 'c plus plus'],
])

const CANONICAL_DISPLAY = new Map([
  ['javascript', 'JavaScript'],
  ['typescript', 'TypeScript'],
  ['react', 'React'],
  ['node js', 'Node.js'],
  ['spring boot', 'Spring Boot'],
  ['rest apis', 'REST APIs'],
  ['sql', 'SQL'],
  ['postgresql', 'PostgreSQL'],
  ['mongodb', 'MongoDB'],
  ['kubernetes', 'Kubernetes'],
  ['ci cd', 'CI/CD'],
  ['machine learning', 'Machine Learning'],
  ['artificial intelligence', 'Artificial Intelligence'],
  ['python', 'Python'],
  ['html', 'HTML'],
  ['css', 'CSS'],
  ['aws', 'AWS'],
  ['gcp', 'GCP'],
  ['java', 'Java'],
  ['mysql', 'MySQL'],
  ['docker', 'Docker'],
  ['git', 'Git'],
  ['c plus plus', 'C++'],
  ['c sharp', 'C#'],
  ['dot net', '.NET'],
  ['jpa', 'JPA'],
  ['power bi', 'Power BI'],
  ['numpy', 'NumPy'],
])

const SKILL_WEIGHTS = new Map([
  ['java', 10], ['spring boot', 10], ['python', 10], ['javascript', 9], ['typescript', 9], ['react', 9],
  ['sql', 9], ['mysql', 8], ['postgresql', 8], ['mongodb', 7], ['node js', 9], ['aws', 8], ['docker', 8],
  ['kubernetes', 8], ['rest apis', 8], ['microservices', 8], ['git', 5], ['html', 5], ['css', 5],
  ['selenium', 7], ['testing', 6], ['automation testing', 7], ['devops', 8], ['linux', 6], ['jira', 4],
  ['power bi', 6], ['tableau', 6], ['excel', 4], ['data analysis', 7], ['machine learning', 9], ['c plus plus', 8],
  ['c sharp', 8], ['angular', 8], ['vue', 8], ['django', 8], ['flask', 7], ['hibernate', 7], ['jpa', 7],
  ['dot net', 8], ['azure', 8], ['gcp', 8], ['spring', 7],
])

function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[()]/g, ' ')
    .replace(/[+]/g, ' plus ')
    .replace(/[.#/_-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function canonicalSkill(value) {
  const raw = String(value ?? '').trim().toLowerCase()
  if (!raw) return ''
  const aliasDirect = SKILL_ALIASES.get(raw)
  if (aliasDirect) return aliasDirect
  const normalized = normalizeText(raw)
  if (!normalized) return ''
  return SKILL_ALIASES.get(normalized) || normalized
}

function displayForCanonical(canonical, fallback = '') {
  return CANONICAL_DISPLAY.get(canonical) || fallback || canonical
}

function displaySkill(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ')
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function containsWholeTerm(haystack, needle) {
  if (!haystack || !needle) return false
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(needle)}([^a-z0-9]|$)`, 'i')
  return pattern.test(haystack)
}

function parseAndValidateSkills(skills) {
  if (!Array.isArray(skills) || skills.length === 0) {
    throw createLocalApiError('skills: Add at least one skill', 400)
  }
  if (skills.length > MAX_SKILLS) {
    throw createLocalApiError(`skills: Please provide at most ${MAX_SKILLS} skills`, 400)
  }
  const seen = new Set()
  const result = []
  for (const raw of skills) {
    if (raw === null || raw === undefined || String(raw).trim() === '') {
      throw createLocalApiError('skills: Skills cannot be blank', 400)
    }
    const display = displaySkill(raw)
    if (display.length > MAX_SKILL_LENGTH) {
      throw createLocalApiError(`skills: Each skill must be at most ${MAX_SKILL_LENGTH} characters`, 400)
    }
    const canonical = canonicalSkill(display)
    if (!canonical || seen.has(canonical)) continue
    seen.add(canonical)
    result.push({ display: CANONICAL_DISPLAY.get(canonical) || display, canonical, weight: SKILL_WEIGHTS.get(canonical) || 5 })
  }
  if (result.length === 0) {
    throw createLocalApiError('skills: Add at least one skill', 400)
  }
  return result
}

function validateDescription(jobDescription) {
  if (jobDescription === null || jobDescription === undefined || String(jobDescription).trim() === '') {
    throw createLocalApiError('jobDescription: Job description is required', 400)
  }
  const description = String(jobDescription)
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    throw createLocalApiError(`jobDescription: Job description must be at most ${MAX_DESCRIPTION_LENGTH} characters`, 400)
  }
  return description
}

const DESCRIPTION_SKILL_CATALOG = [
  { display: 'Java', canonical: 'java' },
  { display: 'Spring Boot', canonical: 'spring boot' },
  { display: 'Spring', canonical: 'spring' },
  { display: 'Hibernate', canonical: 'hibernate' },
  { display: 'JPA', canonical: 'jpa' },
  { display: 'Microservices', canonical: 'microservices' },
  { display: 'REST APIs', canonical: 'rest apis' },
  { display: 'SQL', canonical: 'sql' },
  { display: 'MySQL', canonical: 'mysql' },
  { display: 'PostgreSQL', canonical: 'postgresql' },
  { display: 'MongoDB', canonical: 'mongodb' },
  { display: 'JavaScript', canonical: 'javascript' },
  { display: 'TypeScript', canonical: 'typescript' },
  { display: 'React', canonical: 'react' },
  { display: 'Angular', canonical: 'angular' },
  { display: 'Vue', canonical: 'vue' },
  { display: 'HTML', canonical: 'html' },
  { display: 'CSS', canonical: 'css' },
  { display: 'Node.js', canonical: 'node js' },
  { display: 'Python', canonical: 'python' },
  { display: 'Django', canonical: 'django' },
  { display: 'Flask', canonical: 'flask' },
  { display: 'C++', canonical: 'c plus plus' },
  { display: 'C#', canonical: 'c sharp' },
  { display: '.NET', canonical: 'dot net' },
  { display: 'AWS', canonical: 'aws' },
  { display: 'Azure', canonical: 'azure' },
  { display: 'GCP', canonical: 'gcp' },
  { display: 'Docker', canonical: 'docker' },
  { display: 'Kubernetes', canonical: 'kubernetes' },
  { display: 'Jenkins', canonical: 'jenkins' },
  { display: 'CI/CD', canonical: 'ci cd' },
  { display: 'Linux', canonical: 'linux' },
  { display: 'Git', canonical: 'git' },
  { display: 'Maven', canonical: 'maven' },
  { display: 'Gradle', canonical: 'gradle' },
  { display: 'Testing', canonical: 'testing' },
  { display: 'Automation Testing', canonical: 'automation testing' },
  { display: 'Selenium', canonical: 'selenium' },
  { display: 'Cypress', canonical: 'cypress' },
  { display: 'JUnit', canonical: 'junit' },
  { display: 'Postman', canonical: 'postman' },
  { display: 'Agile', canonical: 'agile' },
  { display: 'Jira', canonical: 'jira' },
  { display: 'Data Analysis', canonical: 'data analysis' },
  { display: 'Power BI', canonical: 'power bi' },
  { display: 'Tableau', canonical: 'tableau' },
  { display: 'Excel', canonical: 'excel' },
  { display: 'Machine Learning', canonical: 'machine learning' },
  { display: 'Pandas', canonical: 'pandas' },
  { display: 'NumPy', canonical: 'numpy' },
  { display: 'Communication', canonical: 'communication' },
  { display: 'Problem Solving', canonical: 'problem solving' },
]

function extractKnownSkillsFromDescription(description) {
  const normalized = normalizeText(description)
  const found = []
  const seen = new Set()
  for (const skill of DESCRIPTION_SKILL_CATALOG) {
    const canonical = canonicalSkill(skill.canonical || skill.display)
    if (!canonical || seen.has(canonical)) continue
    if (containsWholeTerm(normalized, canonical)) {
      seen.add(canonical)
      found.push({ display: skill.display, canonical, weight: SKILL_WEIGHTS.get(canonical) || 5 })
    }
  }
  return found.filter((s) => {
    if (s.canonical === 'spring' && seen.has('spring boot')) return false
    if (s.canonical === 'testing' && (seen.has('automation testing') || seen.has('selenium') || seen.has('cypress') || seen.has('junit') || seen.has('postman'))) return false
    return true
  })
}

function suggestionForSkill(skill) {
  const s = skill.canonical
  const name = skill.display || displayForCanonical(s, s)
  if (s === 'spring boot') return 'Build a small REST API with Spring Boot to practice controllers, services, and configuration.'
  if (s === 'java') return 'Strengthen core Java fundamentals (collections, OOP, and exception handling) with small practice projects.'
  if (s === 'react') return 'Create a small React app with forms, routing, and API integration to improve hands-on experience.'
  if (s === 'sql' || s === 'mysql' || s === 'postgresql') return `Practice ${name} queries (joins, filtering, and aggregation) using a sample database.`
  if (s === 'docker') return 'Containerize a simple app with Docker to learn images, containers, and basic workflows.'
  if (s === 'kubernetes') return 'Learn Kubernetes basics by deploying a sample containerized app and exploring pods/services.'
  if (s === 'aws' || s === 'azure' || s === 'gcp') return `Complete a beginner ${name} hands-on lab and deploy a small demo project.`
  if (s === 'testing' || s === 'automation testing' || s === 'selenium' || s === 'cypress') return `Practice ${name} by writing test cases for a small web application.`
  if (s === 'rest apis') return 'Practice designing and consuming REST APIs, including status codes and JSON request/response handling.'
  if (s === 'git') return 'Use Git daily for branching, commits, and pull-request workflows in a sample repository.'
  return `Build a small project or tutorial focused on ${name} to close this gap.`
}

function dedupeByCanonical(items, toCanonical = canonicalSkill) {
  const seen = new Set()
  const out = []
  for (const item of items) {
    const key = toCanonical(item)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

export function matchSkillsToJobDescription({ skills, jobDescription }) {
  const candidateSkills = parseAndValidateSkills(skills)
  const description = validateDescription(jobDescription)
  const normalizedDescription = normalizeText(description)

  const candidateCanonical = new Set(candidateSkills.map((s) => s.canonical))
  const descriptionSkills = extractKnownSkillsFromDescription(description)

  const matchingSkills = []
  const missingSkills = []
  let matchedWeight = 0
  let totalWeight = 0

  for (const req of descriptionSkills) {
    totalWeight += req.weight
    if (candidateCanonical.has(req.canonical)) {
      matchedWeight += req.weight
      matchingSkills.push(displayForCanonical(req.canonical, req.display))
    } else {
      missingSkills.push(req.display)
    }
  }

  // Also count direct candidate skills that appear in text but were not in catalog.
  for (const skill of candidateSkills) {
    const inDescription = containsWholeTerm(normalizedDescription, skill.canonical)
    if (inDescription && !matchingSkills.some((m) => canonicalSkill(m) === skill.canonical)) {
      matchingSkills.push(displayForCanonical(skill.canonical, skill.display))
      if (descriptionSkills.length === 0) {
        matchedWeight += skill.weight
        totalWeight += skill.weight
      }
    }
  }

  const uniqueMatching = dedupeByCanonical(matchingSkills)
  const uniqueMissing = dedupeByCanonical(missingSkills)

  let matchScore
  if (totalWeight === 0) {
    const directMatches = candidateSkills.filter((s) => containsWholeTerm(normalizedDescription, s.canonical)).length
    matchScore = directMatches === 0 ? 10 : Math.min(85, 35 + directMatches * 10)
  } else {
    matchScore = Math.round((matchedWeight / totalWeight) * 100)
  }
  matchScore = Math.max(0, Math.min(100, matchScore))

  const improvementSuggestions = uniqueMissing.slice(0, 5).map((skill) => suggestionForSkill({ display: skill, canonical: canonicalSkill(skill) }))
  if (uniqueMissing.length === 0 && uniqueMatching.length > 0) {
    improvementSuggestions.push('Highlight measurable project outcomes for your matching skills in your resume and application.')
  } else if (uniqueMatching.length === 0 && uniqueMissing.length === 0) {
    improvementSuggestions.push('Add more specific technical skills and tailor them to the job description keywords.')
  }

  const summary = uniqueMatching.length === 0 && uniqueMissing.length === 0
    ? 'No clear skill overlap was detected from the provided skills and job description. Add more specific skills or a more detailed job description for a better comparison.'
    : `Matched ${uniqueMatching.length} skill${uniqueMatching.length === 1 ? '' : 's'} from your profile against the job description${uniqueMissing.length ? `, with ${uniqueMissing.length} key gap${uniqueMissing.length === 1 ? '' : 's'} identified` : ' with no major gaps identified from the detected requirements'}. This estimate is based on explicit skill overlap only.`

  return {
    matchingSkills: uniqueMatching,
    missingSkills: uniqueMissing,
    improvementSuggestions: dedupeByCanonical(improvementSuggestions).slice(0, 5),
    summary,
    matchScore,
    matchScoreNote: AI_MATCH_SCORE_NOTE,
  }
}
