import { APPLICATION_STATUS, JOB_STATUS } from './enums.js'
import { toComparableTimestamp } from './dateUtils.js'

function zeroStatusCounts(statusEnum) {
  return Object.values(statusEnum).reduce((acc, status) => {
    acc[status] = 0
    return acc
  }, {})
}

export function buildStatusBreakdown(statusEnum, items, getStatus) {
  const counts = zeroStatusCounts(statusEnum)
  for (const item of items || []) {
    const status = getStatus(item)
    if (Object.prototype.hasOwnProperty.call(counts, status)) {
      counts[status] += 1
    }
  }
  return Object.values(statusEnum).map((status) => ({ status, count: counts[status] }))
}

export function buildCandidateDashboard(applications) {
  const list = Array.isArray(applications) ? [...applications] : []
  const byAppliedDesc = [...list].sort((a, b) => toComparableTimestamp(b.appliedAt) - toComparableTimestamp(a.appliedAt))
  const byUpdatedDesc = [...list]
    .filter((item) => item.updatedAt)
    .sort((a, b) => toComparableTimestamp(b.updatedAt) - toComparableTimestamp(a.updatedAt))

  const totalApplications = list.length
  const underReviewApplications = list.filter((a) => a.status === APPLICATION_STATUS.UNDER_REVIEW).length
  const shortlistedApplications = list.filter((a) => a.status === APPLICATION_STATUS.SHORTLISTED).length
  const offers = list.filter((a) => a.status === APPLICATION_STATUS.HIRED).length

  return {
    totalApplications,
    underReviewApplications,
    shortlistedApplications,
    offers,
    applicationsByStatus: buildStatusBreakdown(APPLICATION_STATUS, list, (a) => a.status),
    recentApplications: byAppliedDesc.slice(0, 5),
    recentlyUpdatedApplications: byUpdatedDesc.slice(0, 5),
  }
}

export function buildHrDashboard(jobs, applications) {
  const jobList = Array.isArray(jobs) ? [...jobs] : []
  const appList = Array.isArray(applications) ? [...applications] : []

  const totalJobs = jobList.length
  const publishedJobs = jobList.filter((j) => j.status === JOB_STATUS.PUBLISHED).length
  const draftJobs = jobList.filter((j) => j.status === JOB_STATUS.DRAFT).length
  const closedJobs = jobList.filter((j) => j.status === JOB_STATUS.CLOSED).length
  const totalApplicants = appList.length

  const appsByJob = new Map()
  for (const app of appList) {
    const count = appsByJob.get(Number(app.jobId)) || 0
    appsByJob.set(Number(app.jobId), count + 1)
  }

  const applicantsPerJob = jobList
    .map((job) => ({
      jobId: job.id,
      jobTitle: job.title,
      status: job.status,
      applicantCount: appsByJob.get(Number(job.id)) || 0,
    }))
    .sort((a, b) => {
      if (b.applicantCount !== a.applicantCount) return b.applicantCount - a.applicantCount
      return String(a.jobTitle || '').localeCompare(String(b.jobTitle || ''))
    })

  const recentApplications = [...appList]
    .sort((a, b) => toComparableTimestamp(b.appliedAt) - toComparableTimestamp(a.appliedAt))
    .slice(0, 5)

  return {
    totalJobs,
    publishedJobs,
    draftJobs,
    closedJobs,
    totalApplicants,
    jobsByStatus: buildStatusBreakdown(JOB_STATUS, jobList, (j) => j.status),
    applicationsByStatus: buildStatusBreakdown(APPLICATION_STATUS, appList, (a) => a.status),
    applicantsPerJob,
    recentApplications,
  }
}
