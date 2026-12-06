import test from 'node:test'
import assert from 'node:assert/strict'

const { matchJob } = await import('../aiService.js')

test('exact match yields high score and matching skills', async () => {
  const res = await matchJob({ skills: ['Java', 'Spring Boot', 'SQL'], jobDescription: 'Looking for Java developer with Spring Boot and SQL experience.' })
  assert.deepEqual(res.matchingSkills.map(s=>s.toLowerCase()).sort(), ['java','spring boot','sql'].sort())
  assert.equal(res.missingSkills.length, 0)
  assert.ok(res.matchScore >= 90 && res.matchScore <= 100)
  assert.equal(typeof res.matchScoreNote, 'string')
})

test('partial match returns matching and missing skills with mid score', async () => {
  const res = await matchJob({ skills: ['Java', 'Git'], jobDescription: 'Need Java, Spring Boot, SQL, and Docker.' })
  assert.ok(res.matchingSkills.some(s => s.toLowerCase() === 'java'))
  assert.ok(res.missingSkills.some(s => /spring boot/i.test(s)))
  assert.ok(res.missingSkills.some(s => /sql/i.test(s)))
  assert.ok(res.matchScore > 0 && res.matchScore < 100)
  assert.ok(res.improvementSuggestions.length > 0)
})

test('no matching skills returns low score and suggestions', async () => {
  const res = await matchJob({ skills: ['Photoshop'], jobDescription: 'Need Java, Spring Boot, SQL' })
  assert.equal(res.matchingSkills.length, 0)
  assert.ok(res.missingSkills.length >= 1)
  assert.ok(res.matchScore >= 0 && res.matchScore <= 30)
  assert.ok(res.improvementSuggestions.some(s => /spring boot|java|sql/i.test(s)))
})

test('extra skills do not become missing and aliases/case normalize', async () => {
  const res = await matchJob({ skills: ['js', 'ReactJS', 'nodejs', 'AWS'], jobDescription: 'Looking for JavaScript, React, Node.js, AWS, Docker' })
  assert.ok(res.matchingSkills.some(s => /javascript/i.test(s)))
  assert.ok(res.matchingSkills.some(s => /react/i.test(s)))
  assert.ok(res.matchingSkills.some(s => /node/i.test(s)))
  assert.ok(res.missingSkills.some(s => /docker/i.test(s)))
  assert.ok(!res.missingSkills.some(s => /aws/i.test(s)))
})

test('duplicate skills removed and whitespace/case handled', async () => {
  const res = await matchJob({ skills: ['  Java  ', 'java', 'JAVA', 'Spring Boot'], jobDescription: 'Java and Spring Boot required' })
  const javaMatches = res.matchingSkills.filter(s => s.toLowerCase() === 'java')
  assert.equal(javaMatches.length, 1)
})

test('empty/invalid inputs throw validation-style errors', async () => {
  await assert.rejects(() => matchJob({ skills: [], jobDescription: 'desc' }))
  await assert.rejects(() => matchJob({ skills: ['Java'], jobDescription: '' }))
  await assert.rejects(() => matchJob({ skills: [''], jobDescription: 'desc' }))
})

test('score is deterministic and bounded 0-100', async () => {
  const input = { skills: ['Java', 'SQL'], jobDescription: 'Java SQL Docker Kubernetes AWS' }
  const a = await matchJob(input)
  const b = await matchJob(input)
  assert.equal(a.matchScore, b.matchScore)
  assert.ok(a.matchScore >= 0 && a.matchScore <= 100)
})
