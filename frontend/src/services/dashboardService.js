import { applicationRepository } from './repositories/applicationRepository.js'
import { jobRepository } from './repositories/jobRepository.js'
import { userRepository } from './repositories/userRepository.js'
import { requireCurrentUser } from './localAuth.js'
import { toLocalApiError } from './localApiError.js'
import { buildCandidateDashboard, buildHrDashboard } from './domain/dashboardRules.js'

function toApplicationResponse(application) {
  if (!application) return null
  const job = jobRepository.findById(application.jobId)
  const candidate = userRepository.findById(application.candidateId)
  return {
    id: application.id,
    jobId: application.jobId,
    jobTitle: job?.title ?? null,
    candidateId: application.candidateId,
    candidateName: candidate?.fullName ?? null,
    coverLetter: application.coverLetter ?? null,
    status: application.status,
    appliedAt: application.appliedAt ?? null,
    updatedAt: application.updatedAt ?? null,
  }
}

function toRecentApplicationResponse(application) {
  const base = toApplicationResponse(application)
  // dashboard shape is same as ApplicationResponse; keep explicit fields
  return base
}

function toJobApplicantCount(item) {
  return {
    jobId: item.jobId,
    jobTitle: item.jobTitle,
    status: item.status,
    applicantCount: item.applicantCount,
  }
}

// GET /api/candidates/dashboard -> CandidateDashboardResponse
export async function getCandidateDashboard() {
  try {
    const candidate = requireCurrentUser({ role: 'CANDIDATE' })
    const applications = applicationRepository.listByCandidateId(candidate.id)
    const dashboard = buildCandidateDashboard(applications)
    return {
      totalApplications: dashboard.totalApplications,
      underReviewApplications: dashboard.underReviewApplications,
      shortlistedApplications: dashboard.shortlistedApplications,
      rejectedApplications: dashboard.applicationsByStatus.find((s) => s.status === 'REJECTED')?.count ?? 0,
      offers: dashboard.offers,
      applicationsByStatus: dashboard.applicationsByStatus,
      recentApplications: (dashboard.recentApplications || []).map(toRecentApplicationResponse),
      recentlyUpdatedApplications: (dashboard.recentlyUpdatedApplications || []).map(toRecentApplicationResponse),
    }
  } catch (error) {
    throw toLocalApiError(error, 'Could not load your dashboard.', error?.status || 400)
  }
}

// GET /api/hr/dashboard -> HrDashboardResponse
export async function getHrDashboard() {
  try {
    const hr = requireCurrentUser({ role: 'HR' })
    const jobs = jobRepository.listByPostedByUserId(hr.id)
    const applications = applicationRepository.listByJobIds(jobs.map((j) => j.id))
    const dashboard = buildHrDashboard(jobs, applications)

    const applicantsPerJob = (dashboard.applicantsPerJob || []).map(toJobApplicantCount)
    const topJobsByApplicants = [...applicantsPerJob]
      .sort((a, b) => {
        if (b.applicantCount !== a.applicantCount) return b.applicantCount - a.applicantCount
        return String(a.jobTitle || '').localeCompare(String(b.jobTitle || ''))
      })
      .slice(0, 5)

    return {
      totalJobs: dashboard.totalJobs,
      draftJobs: dashboard.draftJobs,
      publishedJobs: dashboard.publishedJobs,
      closedJobs: dashboard.closedJobs,
      totalApplicants: dashboard.totalApplicants,
      jobsByStatus: dashboard.jobsByStatus,
      applicationsByStatus: dashboard.applicationsByStatus,
      recentApplications: (dashboard.recentApplications || []).map(toRecentApplicationResponse),
      applicantsPerJob,
      topJobsByApplicants,
    }
  } catch (error) {
    throw toLocalApiError(error, 'Could not load your dashboard.', error?.status || 400)
  }
}
