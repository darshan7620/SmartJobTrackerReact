import { toIsoOrNull } from '../domain/normalization.js'

function isoDatePlusDays(days, from = new Date()) {
  const date = new Date(from)
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + days)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function buildSeedData(now = new Date()) {
  const createdAt = toIsoOrNull(now) || new Date().toISOString()
  // Stable seed timestamps/IDs preserve relationships and match documented seed records.
  const users = [
    {
      id: 1,
      fullName: 'Hiring Manager',
      email: 'hr@smartjobtracker.com',
      username: 'hrmanager',
      passwordHash: '$2a$10$XQQ041ckd8zeW6y7XtbkzOV8pnw68FO1K76zCfXZjcZk/ui9gMkJm',
      phone: '+10000000001',
      role: 'HR',
      active: true,
      createdAt,
    },
    {
      id: 2,
      fullName: 'Jane Candidate',
      email: 'jane@example.com',
      username: 'janec',
      passwordHash: '$2a$10$BR9RtugQc/Rkwybh7XRgq.YGU6B42EvFScr0hE/.6G3OdTnGv6Ome',
      phone: '+10000000002',
      role: 'CANDIDATE',
      active: true,
      createdAt,
    },
  ]

  const jobs = [
    {
      id: 1,
      title: 'Backend Java Developer',
      company: 'TechNova',
      location: 'Remote',
      description: 'Build and maintain Spring Boot services and REST APIs for our hiring platform.',
      requiredSkills: 'Java, Spring Boot, JPA, MySQL, REST',
      employmentType: 'FULL_TIME',
      salaryMin: 70000,
      salaryMax: 110000,
      status: 'PUBLISHED',
      expiresAt: isoDatePlusDays(30, now),
      postedByUserId: 1,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 2,
      title: 'React Frontend Developer',
      company: 'TechNova',
      location: 'Bengaluru, India',
      description: 'Develop responsive React interfaces and integrate them with REST APIs.',
      requiredSkills: 'JavaScript, React, Vite, CSS, REST',
      employmentType: 'FULL_TIME',
      salaryMin: 60000,
      salaryMax: 95000,
      status: 'PUBLISHED',
      expiresAt: isoDatePlusDays(21, now),
      postedByUserId: 1,
      createdAt,
      updatedAt: createdAt,
    },
    {
      id: 3,
      title: 'QA Engineer Intern',
      company: 'TechNova',
      location: 'Hybrid',
      description: 'Assist the QA team with manual and automated testing of web applications.',
      requiredSkills: 'Testing, Selenium, SQL, Attention to detail',
      employmentType: 'INTERNSHIP',
      salaryMin: null,
      salaryMax: null,
      status: 'DRAFT',
      expiresAt: isoDatePlusDays(45, now),
      postedByUserId: 1,
      createdAt,
      updatedAt: createdAt,
    },
  ]

  const applications = [
    {
      id: 1,
      jobId: 1,
      candidateId: 2,
      coverLetter:
        'I have built several Spring Boot REST services and would love to contribute to the hiring platform.',
      status: 'APPLIED',
      appliedAt: createdAt,
      updatedAt: createdAt,
    },
  ]

  return { users, jobs, applications }
}

export const SEED_VERSION = 1
