import type {
  ApiResponse,
  Bug,
  CampaignAssignment,
  CampaignStatus,
  DashboardStats,
  ExecutionStatus,
  Module,
  Project,
  TestCampaign,
  TestCase,
  TestExecution,
  TestScenario,
  TestStep,
  TesterExecutionResult,
  User,
} from '../types/models'
import { apiClient } from './client'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8086'

async function unwrap<T>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const { data } = await promise
  if (!data.success) throw new Error(data.message)
  return data.data as T
}

export const projectsApi = {
  list: () => unwrap(apiClient.get<ApiResponse<Project[]>>('/api/projects')),
  get: (id: number) => unwrap(apiClient.get<ApiResponse<Project>>(`/api/projects/${id}`)),
  create: (body: Partial<Project> & { testerIds?: number[] }) =>
    unwrap(apiClient.post<ApiResponse<Project>>('/api/projects', body)),
  update: (id: number, body: Partial<Project> & { testerIds?: number[] }) =>
    unwrap(apiClient.put<ApiResponse<Project>>(`/api/projects/${id}`, body)),
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<void>>(`/api/projects/${id}`)),
  addTester: (projectId: number, testerId: number) =>
    unwrap(apiClient.post<ApiResponse<Project>>(`/api/projects/${projectId}/testers`, null, { params: { testerId } })),
  removeTester: (projectId: number, testerId: number) =>
    unwrap(apiClient.delete<ApiResponse<Project>>(`/api/projects/${projectId}/testers/${testerId}`)),
}

export const modulesApi = {
  byProject: (projectId: number) =>
    unwrap(apiClient.get<ApiResponse<Module[]>>(`/api/modules/project/${projectId}`)),
  get: (id: number) => unwrap(apiClient.get<ApiResponse<Module>>(`/api/modules/${id}`)),
  create: (body: { name: string; projectId: number; description?: string }) =>
    unwrap(apiClient.post<ApiResponse<Module>>('/api/modules', body)),
  update: (id: number, body: { name: string; description?: string }) =>
    unwrap(apiClient.put<ApiResponse<Module>>(`/api/modules/${id}`, body)),
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<void>>(`/api/modules/${id}`)),
}

export const scenariosApi = {
  list: () => unwrap(apiClient.get<ApiResponse<TestScenario[]>>('/api/test-scenarios')),
  byProject: (projectId: number) =>
    unwrap(apiClient.get<ApiResponse<TestScenario[]>>(`/api/test-scenarios/project/${projectId}`)),
  get: (id: number) => unwrap(apiClient.get<ApiResponse<TestScenario>>(`/api/test-scenarios/${id}`)),
  create: (body: Record<string, unknown>) =>
    unwrap(apiClient.post<ApiResponse<TestScenario>>('/api/test-scenarios', body)),
  update: (id: number, body: Record<string, unknown>) =>
    unwrap(apiClient.put<ApiResponse<TestScenario>>(`/api/test-scenarios/${id}`, body)),
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<void>>(`/api/test-scenarios/${id}`)),
  validate: (id: number) =>
    unwrap(apiClient.post<ApiResponse<TestScenario>>(`/api/test-scenarios/${id}/validate`)),
  reject: (id: number, reason: string) =>
    unwrap(
      apiClient.post<ApiResponse<TestScenario>>(`/api/test-scenarios/${id}/reject`, null, { params: { reason } }),
    ),
  bulkAction: (action: string, scenarioIds: number[], rejectionReason?: string) =>
    unwrap(
      apiClient.post<ApiResponse<{ count: number }>>('/api/test-scenarios/bulk-action', {
        action,
        scenarioIds,
        rejectionReason,
      }),
    ),
}

export const testCasesApi = {
  list: (params?: { projectId?: number; scenarioId?: number }) =>
    unwrap(
      apiClient.get<ApiResponse<TestCase[]>>('/api/test-cases', {
        params: {
          projectId: params?.projectId,
          scenarioId: params?.scenarioId,
        },
      }),
    ),
  byScenario: (scenarioId: number) =>
    unwrap(apiClient.get<ApiResponse<TestCase[]>>(`/api/test-cases/scenario/${scenarioId}`)),
  get: (id: number) => unwrap(apiClient.get<ApiResponse<TestCase>>(`/api/test-cases/${id}`)),
  create: (body: Record<string, unknown>) =>
    unwrap(apiClient.post<ApiResponse<TestCase>>('/api/test-cases', body)),
  update: (id: number, body: Record<string, unknown>) =>
    unwrap(apiClient.put<ApiResponse<TestCase>>(`/api/test-cases/${id}`, body)),
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<void>>(`/api/test-cases/${id}`)),
  duplicate: (id: number) => unwrap(apiClient.post<ApiResponse<TestCase>>(`/api/test-cases/${id}/duplicate`)),
}

export const testStepsApi = {
  byTestCase: (testCaseId: number) =>
    unwrap(apiClient.get<ApiResponse<TestStep[]>>(`/api/test-steps/test-case/${testCaseId}`)),
  get: (id: number) => unwrap(apiClient.get<ApiResponse<TestStep>>(`/api/test-steps/${id}`)),
  create: (body: Record<string, unknown>) =>
    unwrap(apiClient.post<ApiResponse<TestStep>>('/api/test-steps', body)),
  update: (id: number, body: Record<string, unknown>) =>
    unwrap(apiClient.put<ApiResponse<TestStep>>(`/api/test-steps/${id}`, body)),
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<void>>(`/api/test-steps/${id}`)),
  reorder: (steps: { id: number; step_number: number }[]) =>
    unwrap(apiClient.post<ApiResponse<{ success: boolean }>>('/api/test-steps/reorder', { steps })),
  nextNumber: (testCaseId: number) =>
    unwrap(
      apiClient.get<ApiResponse<{ nextStepNumber: number }>>(`/api/test-steps/test-case/${testCaseId}/next-number`),
    ),
}

export const authApi = {
  confirmPassword: (password: string) =>
    unwrap(apiClient.post<ApiResponse<boolean>>('/api/auth/confirm-password', { password })),
}

export const campaignsApi = {
  list: () => unwrap(apiClient.get<ApiResponse<TestCampaign[]>>('/api/test-campaigns')),
  byProject: (projectId: number) =>
    unwrap(apiClient.get<ApiResponse<TestCampaign[]>>(`/api/test-campaigns/project/${projectId}`)),
  get: (id: number) => unwrap(apiClient.get<ApiResponse<TestCampaign>>(`/api/test-campaigns/${id}`)),
  create: (body: Record<string, unknown>) =>
    unwrap(apiClient.post<ApiResponse<TestCampaign>>('/api/test-campaigns', body)),
  update: (id: number, body: Record<string, unknown>) =>
    unwrap(apiClient.put<ApiResponse<TestCampaign>>(`/api/test-campaigns/${id}`, body)),
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<void>>(`/api/test-campaigns/${id}`)),
  start: (id: number) => unwrap(apiClient.post<ApiResponse<TestCampaign>>(`/api/test-campaigns/${id}/start`)),
  complete: (id: number) => unwrap(apiClient.post<ApiResponse<TestCampaign>>(`/api/test-campaigns/${id}/complete`)),
  cancel: (id: number) => unwrap(apiClient.post<ApiResponse<TestCampaign>>(`/api/test-campaigns/${id}/cancel`)),
  assignments: (id: number) =>
    unwrap(apiClient.get<ApiResponse<CampaignAssignment[]>>(`/api/test-campaigns/${id}/assignments`)),
  assign: (campaignId: number, testCaseId: number, testerId: number) =>
    unwrap(
      apiClient.post<ApiResponse<CampaignAssignment>>(`/api/test-campaigns/${campaignId}/assign`, null, {
        params: { testCaseId, testerId },
      }),
    ),
  unassign: (campaignId: number, testCaseId: number, testerId: number) =>
    unwrap(
      apiClient.delete<ApiResponse<void>>(`/api/test-campaigns/${campaignId}/assign`, {
        params: { testCaseId, testerId },
      }),
    ),
}

export async function downloadExecutionsExport(
  paramsOrFormat?: { campaignId?: number; projectId?: number; format?: string } | string,
  campaignId?: number
) {
  let params: { campaignId?: number; projectId?: number; format?: string } = {}
  if (typeof paramsOrFormat === 'string') {
    params = { format: paramsOrFormat, campaignId }
  } else if (paramsOrFormat) {
    params = paramsOrFormat
  }
  const response = await apiClient.get('/api/test-executions/export', {
    params: { campaignId: params.campaignId, projectId: params.projectId, format: params.format },
    responseType: 'blob',
  })
  const ext = params.format === 'pdf' ? 'pdf' : params.format === 'excel' ? 'xlsx' : 'csv'
  const blob = new Blob([response.data], { type: ext === 'pdf' ? 'application/pdf' : 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `executions_${new Date().toISOString().slice(0, 10)}.${ext}`
  a.click()
  URL.revokeObjectURL(url)
}

export const executionsApi = {
  list: () => unwrap(apiClient.get<ApiResponse<TestExecution[]>>('/api/test-executions')),
  byProject: (projectId: number) =>
    unwrap(apiClient.get<ApiResponse<TestExecution[]>>(`/api/test-executions/project/${projectId}`)),
  byCampaign: (campaignId: number) =>
    unwrap(apiClient.get<ApiResponse<TestExecution[]>>(`/api/test-executions/campaign/${campaignId}`)),
  byTestCase: (testCaseId: number) =>
    unwrap(apiClient.get<ApiResponse<TestExecution[]>>(`/api/test-executions/test-case/${testCaseId}`)),
  get: (id: number) => unwrap(apiClient.get<ApiResponse<TestExecution>>(`/api/test-executions/${id}`)),
  reExecute: (id: number) =>
    unwrap(apiClient.post<ApiResponse<TestExecution>>(`/api/test-executions/${id}/re-execute`)),
  create: (body: Record<string, unknown>) =>
    unwrap(apiClient.post<ApiResponse<TestExecution>>('/api/test-executions', body)),
  update: (id: number, body: Record<string, unknown>) =>
    unwrap(apiClient.put<ApiResponse<TestExecution>>(`/api/test-executions/${id}`, body)),
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<void>>(`/api/test-executions/${id}`)),
}

export const bugsApi = {
  list: () => unwrap(apiClient.get<ApiResponse<Bug[]>>('/api/bugs')),
  active: () => unwrap(apiClient.get<ApiResponse<Bug[]>>('/api/bugs/active')),
  byProject: (projectId: number) =>
    unwrap(apiClient.get<ApiResponse<Bug[]>>(`/api/bugs/project/${projectId}`)),
  byCampaign: (campaignId: number) =>
    unwrap(apiClient.get<ApiResponse<Bug[]>>(`/api/bugs/campaign/${campaignId}`)),
  get: (id: number) => unwrap(apiClient.get<ApiResponse<Bug>>(`/api/bugs/${id}`)),
  create: (body: Record<string, unknown>) => unwrap(apiClient.post<ApiResponse<Bug>>('/api/bugs', body)),
  update: (id: number, body: Record<string, unknown>) =>
    unwrap(apiClient.put<ApiResponse<Bug>>(`/api/bugs/${id}`, body)),
  resolve: (id: number) => unwrap(apiClient.post<ApiResponse<Bug>>(`/api/bugs/${id}/resolve`)),
  reopen: (id: number) => unwrap(apiClient.post<ApiResponse<Bug>>(`/api/bugs/${id}/reopen`)),
  assign: (id: number, userId: number) =>
    unwrap(apiClient.post<ApiResponse<Bug>>(`/api/bugs/${id}/assign`, null, { params: { userId } })),
  remove: (id: number) => unwrap(apiClient.delete<ApiResponse<void>>(`/api/bugs/${id}`)),
}

export async function downloadAdminStatsExport(period = 'month', format = 'csv') {
  const response = await apiClient.get('/api/admin/dashboard/export', {
    params: { period, format },
    responseType: 'blob',
  })
  const blob = new Blob([response.data])
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `admin_stats_${period}.${format === 'pdf' ? 'pdf' : 'csv'}`
  a.click()
  URL.revokeObjectURL(url)
}

export const adminApi = {
  dashboardStats: () => unwrap(apiClient.get<ApiResponse<DashboardStats>>('/api/admin/dashboard/stats')),
  dashboardRealtime: () =>
    unwrap(
      apiClient.get<
        ApiResponse<{
          executionsToday: number
          newBugsToday: number
          activeUsers: number
          activeCampaigns: number
        }>
      >('/api/admin/dashboard/realtime'),
    ),
  users: {
    list: (params?: { search?: string; role?: string; active?: boolean }) =>
      unwrap(apiClient.get<ApiResponse<User[]>>('/api/admin/users', { params: params || {} })),
    get: (id: number) => unwrap(apiClient.get<ApiResponse<User>>(`/api/admin/users/${id}`)),
    stats: () =>
      unwrap(
        apiClient.get<
          ApiResponse<{
            totalUsers: number
            managerCount: number
            testerCount: number
            adminCount: number
            newUsersThisMonth: number
          }>
        >('/api/admin/users/stats'),
      ),
  },
}

export const managerApi = {
  dashboardStats: () => unwrap(apiClient.get<ApiResponse<Record<string, unknown>>>('/api/manager/dashboard/stats')),
  testers: {
    list: (projectId?: number, search?: string, assignmentStatus?: string) =>
      unwrap(
        apiClient.get<ApiResponse<User[]>>('/api/manager/testers', {
          params: {
            projectId: projectId || undefined,
            search: search || undefined,
            assignmentStatus: assignmentStatus || undefined,
          },
        }),
      ),
    get: (id: number) =>
      unwrap(
        apiClient.get<
          ApiResponse<{
            tester: User
            assignedProjects?: { id: number; name: string; status?: string }[]
            availableProjects?: { id: number; name: string; status?: string }[]
          }>
        >(`/api/manager/testers/${id}`),
      ),
    assign: (projectId: number, testerId: number) =>
      unwrap(
        apiClient.post<ApiResponse<Project>>('/api/manager/testers/assign', {
          projectId,
          testerId,
        }),
      ),
    bulkAssign: (projectId: number, testerIds: number[]) =>
      unwrap(apiClient.post<ApiResponse<void>>('/api/manager/testers/bulk-assign', { projectId, testerIds })),
    bulkUnassign: (projectId: number, testerIds: number[]) =>
      unwrap(apiClient.post<ApiResponse<void>>('/api/manager/testers/bulk-unassign', { projectId, testerIds })),
    unassign: (projectId: number, testerId: number) =>
      unwrap(
        apiClient.post<ApiResponse<void>>('/api/manager/testers/unassign', {
          projectId,
          testerId,
        }),
      ),
  },
}

export const testeurApi = {
  dashboardStats: () => unwrap(apiClient.get<ApiResponse<Record<string, unknown>>>('/api/testeur/dashboard/stats')),
  results: {
    list: () => unwrap(apiClient.get<ApiResponse<TesterExecutionResult[]>>('/api/testeur/results')),
    get: (id: number) => unwrap(apiClient.get<ApiResponse<TesterExecutionResult>>(`/api/testeur/results/${id}`)),
  },
}

export const chatbotApi = {
  ask: (question: string, opts?: { projectId?: number; context?: string }) =>
    unwrap(
      apiClient.post<ApiResponse<string>>('/api/chatbot/ask', {
        question,
        projectId: opts?.projectId ?? null,
        context: opts?.context ?? null,
      }),
    ),
  suggestions: () => unwrap(apiClient.get<ApiResponse<string[]>>('/api/chatbot/suggestions')),
}

export async function downloadCampaignReport(campaignId: number, format: 'pdf' | 'excel') {
  const token = localStorage.getItem('qa_token')
  const res = await fetch(`${baseURL}/api/reports/campaign/${campaignId}/${format}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new Error('Échec du téléchargement')
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `campaign-${campaignId}.${format === 'pdf' ? 'pdf' : 'xlsx'}`
  a.click()
  URL.revokeObjectURL(url)
}

export const LABELS = {
  validationStatus: { PENDING: 'En attente', VALIDATED: 'Validé', REJECTED: 'Rejeté' },
  campaignStatus: { PLANNED: 'Planifiée', IN_PROGRESS: 'En cours', COMPLETED: 'Terminée', CANCELLED: 'Annulée' },
  executionStatus: { PASSED: 'Réussi', FAILED: 'Échoué', BLOCKED: 'Bloqué', SKIPPED: 'Ignoré' },
} as const

export type { TestStep, CampaignStatus, ExecutionStatus, User }
