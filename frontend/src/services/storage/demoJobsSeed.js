const LOCATIONS = ['Hyderabad, India', 'Bengaluru, India', 'Pune, India', 'Mumbai, India', 'Chennai, India', 'Delhi, India', 'Remote']

function pick(arr, i) { return arr[i % arr.length] }
function pad2(n) { return String(n).padStart(2, '0') }
function datePlusDays(now, days) {
  const d = new Date(now instanceof Date ? now : new Date(now))
  d.setHours(0,0,0,0)
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

const ROLE_TEMPLATES = [
  { title: 'Java Developer', company: 'Nimbus Systems', skills: 'Java, OOP, SQL, Git, REST APIs', type: 'FULL_TIME', min: 600000, max: 1200000, desc: 'Develop and maintain Java applications, write clean code, and collaborate with cross-functional teams to deliver reliable features.' },
  { title: 'Spring Boot Developer', company: 'TechNova', skills: 'Java, Spring Boot, REST APIs, MySQL, JPA', type: 'FULL_TIME', min: 800000, max: 1600000, desc: 'Build scalable Spring Boot microservices and REST APIs, integrate databases, and improve application performance.' },
  { title: 'React Developer', company: 'PixelCraft Labs', skills: 'React, JavaScript, HTML, CSS, REST APIs', type: 'FULL_TIME', min: 700000, max: 1500000, desc: 'Create responsive React interfaces, reusable components, and collaborate with backend teams for API integration.' },
  { title: 'Full Stack Developer', company: 'CloudBridge Solutions', skills: 'React, Node.js, Java, SQL, REST APIs', type: 'FULL_TIME', min: 900000, max: 1800000, desc: 'Work across frontend and backend systems to build end-to-end product features and maintain application quality.' },
  { title: 'Python Developer', company: 'DataMinds Analytics', skills: 'Python, Django, SQL, REST APIs, Git', type: 'FULL_TIME', min: 700000, max: 1400000, desc: 'Develop Python backend services, automate workflows, and build data-driven application features.' },
  { title: 'Software Engineer', company: 'InnovaTech', skills: 'Data Structures, Java, Git, SQL, Problem Solving', type: 'FULL_TIME', min: 650000, max: 1300000, desc: 'Design, implement, and test software features while participating in code reviews and agile delivery.' },
  { title: 'QA Engineer', company: 'QualityFirst Labs', skills: 'Manual Testing, Test Cases, SQL, Jira, API Testing', type: 'FULL_TIME', min: 500000, max: 1000000, desc: 'Plan and execute test cases, report defects, and ensure product quality across web application releases.' },
  { title: 'DevOps Engineer', company: 'SkyDeploy', skills: 'Linux, Docker, CI/CD, AWS, Git', type: 'FULL_TIME', min: 900000, max: 1700000, desc: 'Manage CI/CD pipelines, containerized deployments, and cloud infrastructure for reliable application delivery.' },
  { title: 'Data Analyst', company: 'InsightWorks', skills: 'SQL, Excel, Power BI, Data Analysis, Reporting', type: 'FULL_TIME', min: 500000, max: 1100000, desc: 'Analyze datasets, build dashboards, and provide actionable insights to support business decisions.' },
  { title: 'Business Analyst', company: 'BrightPath Consulting', skills: 'Requirement Gathering, SQL, Documentation, Agile, Communication', type: 'FULL_TIME', min: 600000, max: 1200000, desc: 'Gather requirements, document workflows, and work with stakeholders to translate business needs into product features.' },
  { title: 'Junior Java Developer', company: 'CodeHarbor', skills: 'Core Java, SQL, Git, OOP, Debugging', type: 'FULL_TIME', min: 400000, max: 800000, desc: 'Assist in building Java modules, fixing bugs, and learning best practices in a collaborative engineering team.' },
  { title: 'Backend Developer', company: 'StackSphere', skills: 'Node.js, REST APIs, SQL, Docker, Git', type: 'FULL_TIME', min: 800000, max: 1500000, desc: 'Design backend APIs, manage data models, and ensure secure and performant server-side applications.' },
  { title: 'Frontend Developer', company: 'CreativeUI Studio', skills: 'HTML, CSS, JavaScript, React, Responsive Design', type: 'FULL_TIME', min: 600000, max: 1300000, desc: 'Build accessible, responsive user interfaces and improve frontend performance and usability.' },
  { title: 'Python Automation Engineer', company: 'AutoFlow Tech', skills: 'Python, Selenium, Automation Testing, API Testing, Git', type: 'CONTRACT', min: 700000, max: 1300000, desc: 'Develop automated test scripts and improve regression coverage for web and API-based systems.' },
  { title: 'Cloud Support Engineer', company: 'Nimbus Systems', skills: 'AWS, Linux, Networking, Monitoring, Troubleshooting', type: 'FULL_TIME', min: 600000, max: 1200000, desc: 'Support cloud-hosted applications, troubleshoot incidents, and assist with infrastructure operations.' },
  { title: 'UI Developer', company: 'PixelCraft Labs', skills: 'HTML, CSS, JavaScript, React, Figma', type: 'FULL_TIME', min: 550000, max: 1100000, desc: 'Translate UI designs into high-quality web pages and components with strong attention to detail.' },
  { title: 'Software Test Engineer', company: 'QualityFirst Labs', skills: 'Testing, Selenium, Java, Test Cases, Jira', type: 'CONTRACT', min: 500000, max: 950000, desc: 'Execute manual and automated tests, validate business requirements, and support release quality.' },
  { title: 'Machine Learning Intern', company: 'DataMinds Analytics', skills: 'Python, Machine Learning, Pandas, SQL, Statistics', type: 'INTERNSHIP', min: 15000, max: 30000, desc: 'Assist with data preparation, model experiments, and evaluation for practical machine learning use cases.' },
  { title: 'Product Operations Analyst', company: 'BrightPath Consulting', skills: 'Excel, SQL, Reporting, Communication, Problem Solving', type: 'FULL_TIME', min: 450000, max: 900000, desc: 'Support product operations with reporting, process tracking, and cross-team coordination.' },
  { title: 'Site Reliability Engineer', company: 'SkyDeploy', skills: 'Linux, AWS, Docker, Monitoring, CI/CD', type: 'FULL_TIME', min: 1000000, max: 1900000, desc: 'Improve system reliability, observability, and deployment pipelines for production services.' },
]

export function buildAdditionalDemoJobs({ now = new Date(), postedByUserId = 1, startId = 1000 }) {
  const createdAt = (now instanceof Date ? now : new Date(now)).toISOString()
  const jobs = []
  const companyVariants = ['TechNova', 'InnovaTech', 'CloudBridge Solutions', 'Nimbus Systems', 'PixelCraft Labs', 'DataMinds Analytics', 'SkyDeploy', 'QualityFirst Labs', 'InsightWorks', 'BrightPath Consulting', 'CodeHarbor', 'StackSphere', 'CreativeUI Studio', 'AutoFlow Tech', 'NextGen Softwares']
  for (let i = 0; i < 60; i += 1) {
    const t = ROLE_TEMPLATES[i % ROLE_TEMPLATES.length]
    const location = pick(LOCATIONS, i + Math.floor(i / 3))
    const type = i % 11 === 3 ? 'PART_TIME' : i % 11 === 6 ? 'CONTRACT' : i % 11 === 9 ? 'INTERNSHIP' : 'FULL_TIME'
    const company = companyVariants[(i + (t.title.length % 7)) % companyVariants.length]
    const levelPrefix = i % 10 === 0 ? 'Senior ' : i % 10 === 4 ? 'Junior ' : ''
    const title = `${levelPrefix}${t.title}`.trim()
    const expYears = type === 'INTERNSHIP' || levelPrefix === 'Junior ' ? '0-1 years' : levelPrefix === 'Senior ' ? '4-7 years' : '1-3 years'
    const salaryMin = type === 'INTERNSHIP' ? 10000 + (i % 6) * 3000 : t.min + (i % 6) * 50000
    const salaryMax = type === 'INTERNSHIP' ? 25000 + (i % 6) * 3000 : t.max + (i % 6) * 70000
    const remoteTag = location === 'Remote' ? ' Remote collaboration is supported.' : ` Work location: ${location}.`
    const id = startId + i
    jobs.push({
      id,
      title,
      company,
      location,
      description: `${t.desc} Experience: ${expYears}.${remoteTag} Responsibilities include collaborating with team members, delivering quality work, and continuously improving skills.`,
      requiredSkills: t.skills,
      employmentType: type,
      salaryMin,
      salaryMax,
      status: i % 15 === 14 ? 'CLOSED' : 'PUBLISHED', // 56 published, 4 closed
      expiresAt: datePlusDays(now, 15 + (i % 45)),
      postedByUserId,
      createdAt,
      updatedAt: createdAt,
    })
  }
  // ensure uniqueness by title+company+location+type combo; adjust title if duplicate
  const seen = new Set()
  for (const job of jobs) {
    const key = `${job.title}|${job.company}|${job.location}|${job.employmentType}`.toLowerCase()
    if (seen.has(key)) {
      job.title = `${job.title} - ${job.location.split(',')[0]}`
    }
    const key2 = `${job.title}|${job.company}|${job.location}|${job.employmentType}`.toLowerCase()
    if (seen.has(key2)) {
      job.title = `${job.title} #${job.id}`
    }
    seen.add(`${job.title}|${job.company}|${job.location}|${job.employmentType}`.toLowerCase())
  }
  return jobs
}

export const DEMO_JOBS_SEED_VERSION = 1
export const DEMO_JOBS_COUNT = 60
