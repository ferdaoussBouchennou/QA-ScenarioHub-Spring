export type UserRole = 'ADMIN' | 'MANAGER' | 'TESTEUR_JUNIOR'
export type ValidationStatus = 'PENDING' | 'VALIDATED' | 'REJECTED'
export type CampaignStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
export type ExecutionStatus = 'PASSED' | 'FAILED' | 'BLOCKED' | 'SKIPPED'
export type BugStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'REOPENED'
export type BugSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type BugPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export interface ApiResponse<T> {
  success: boolean
  message: string
  data?: T
}

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  isActive: boolean
  emailVerifiedAt?: string
  createdAt?: string
  updatedAt?: string
}

export interface TesterSummary {
  id: number
  name: string
  email: string
}

export interface Project {
  id: number
  name: string
  description?: string
  createdBy?: number
  creatorName?: string
  creatorEmail?: string
  status: string
  version?: string
  startDate?: string
  endDate?: string
  createdAt?: string
  updatedAt?: string
  testers?: TesterSummary[]
  manager?: TesterSummary
  scenariosCount?: number
  modules?: Module[]
}

export interface Module {
  id: number
  name: string
  projectId: number
  createdAt?: string
}

export interface TestScenario {
  id: number
  title: string
  description?: string
  projectId: number
  projectName?: string
  moduleId?: number
  moduleName?: string
  createdBy?: number
  creatorName?: string
  creatorEmail?: string
  validationStatus: ValidationStatus
  validatedBy?: number
  validatorName?: string
  validatorEmail?: string
  validatedAt?: string
  rejectionReason?: string
  createdAt?: string
  updatedAt?: string
  testCasesCount?: number
}

export interface TestStep {
  id?: number
  testCaseId?: number
  stepNumber: number
  action: string
  expectedResult?: string
}

export interface TestCase {
  id: number
  title: string
  description?: string
  testScenarioId: number
  moduleId?: number
  moduleName?: string
  createdBy?: number
  creatorName?: string
  creatorEmail?: string
  preconditions?: string
  expectedResult?: string
  steps?: TestStep[]
  stepsCount?: number
  createdAt?: string
}

export interface TestCampaign {
  id: number
  name: string
  description?: string
  projectId: number
  projectName?: string
  createdBy?: number
  creatorName?: string
  status: CampaignStatus
  startDate?: string
  endDate?: string
  startedAt?: string
  completedAt?: string
  createdAt?: string
  testCaseIds?: number[]
}

export interface CampaignAssignment {
  id: number
  campaignId: number
  testCaseId: number
  userId: number
  assignedBy?: number
  assignedAt?: string
}

export interface TestStepExecution {
  stepNumber: number
  testStepId?: number
  status: ExecutionStatus
  actualResult?: string
  notes?: string
  executionTime?: number
  issues?: string
  attachments?: string
  executedAt?: string
}

export interface TestExecution {
  id: number
  testCaseId: number
  testCaseTitle?: string
  campaignId?: number
  campaignName?: string
  testerId?: number         // alias for executedBy
  executedBy: number
  executedAt?: string
  executionDate?: string    // alias for executedAt
  status: ExecutionStatus
  notes?: string
  executionTime?: number
  environmentInfo?: string
  stepExecutions?: TestStepExecution[]
  createdAt?: string
}

export interface TesterExecutionResultStep {
  stepNumber?: number
  testStepId?: number
  status: ExecutionStatus
  actualResult?: string
  notes?: string
  executionTime?: number
  issues?: string
  attachments?: string
  executedAt?: string
}

export interface TesterExecutionResult {
  id: number
  testCaseId: number
  testCaseTitle?: string
  scenarioId?: number
  scenarioTitle?: string
  projectId?: number
  projectName?: string
  campaignId?: number
  campaignName?: string
  executedBy: number
  executedAt?: string
  status: ExecutionStatus
  notes?: string
  executionTime?: number
  environmentInfo?: string
  favorite?: boolean
  totalSteps: number
  passedSteps: number
  failedSteps: number
  blockedSteps: number
  skippedSteps: number
  stepExecutions: TesterExecutionResultStep[]
}

export interface Bug {
  id: number
  title: string
  description?: string
  severity: BugSeverity
  priority: BugPriority
  status: BugStatus
  stepsToReproduce?: string
  expectedBehavior?: string
  actualBehavior?: string
  testCaseId?: number
  testExecutionId?: number
  campaignId?: number
  reportedBy?: number
  assignedTo?: number
  createdAt?: string
}

export interface ExecutionStatsSummary {
  totalExecutions: number
  passedExecutions: number
  failedExecutions: number
  blockedExecutions: number
  skippedExecutions: number
  successRate: number
}

export interface ExecutionsChartData {
  labels: string[]
  data: { date: string; total: number; passed: number; failed: number }[]
}

export interface DashboardAlert {
  type: string
  icon: string
  title: string
  message: string
  action: string
  url: string
}

export interface DashboardStats {
  totalProjects: number
  activeProjects?: number
  totalUsers: number
  totalCampaigns: number
  activeCampaignsCount?: number
  totalScenarios: number
  totalBugs: number
  openBugs?: number
  totalTestCases?: number
  totalExecutions?: number
  criticalBugs?: number
  roleDistribution?: Record<string, number>
  userStats?: Record<string, any>
  bugStats?: Record<string, any>
  alerts?: DashboardAlert[]
  executionStats?: ExecutionStatsSummary & { executionsToday?: number, executionsThisWeek?: number }
  bugsBySeverity?: Record<string, number>
  bugsByPriority?: Record<string, number>
  executionsChart?: ExecutionsChartData
  recentProjects?: any[]
  recentUsers?: any[]
  recentActivity?: any[]
  activeCampaigns?: any[]
}
