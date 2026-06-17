import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '../components/AppLayout'
import { ProtectedRoute } from '../components/ProtectedRoute'
import { AdminDashboard } from '../pages/admin/AdminDashboard'
import { AdminUsersPage } from '../pages/admin/AdminUsersPage'
import { AdminUserShowPage } from '../pages/admin/AdminUserShowPage'
import { AdminUserCreatePage } from '../pages/admin/AdminUserCreatePage'
import { AdminUserEditPage } from '../pages/admin/AdminUserEditPage'
import { ChatbotPage } from '../pages/ChatbotPage'
import { DashboardRedirect } from '../pages/DashboardRedirect'
import { ConfirmPasswordPage } from '../pages/ConfirmPasswordPage'
import { EmailVerifiedRoute } from '../components/EmailVerifiedRoute'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { VerifyEmailPage } from '../pages/VerifyEmailPage'
import { LoginPage } from '../pages/LoginPage'
import { ManagerDashboard } from '../pages/manager/ManagerDashboard'
import { ManagerTestersPage } from '../pages/manager/ManagerTestersPage'
import { ManagerTesterShowPage } from '../pages/manager/ManagerTesterShowPage'
import { ProfilePage } from '../pages/ProfilePage'
import { RegisterPage } from '../pages/RegisterPage'
import { ResetPasswordPage } from '../pages/ResetPasswordPage'
import { CampaignDetailPage } from '../pages/shared/campaigns/CampaignDetailPage'
import { CampaignFormPage } from '../pages/shared/campaigns/CampaignFormPage'
import { CampaignsListPage } from '../pages/shared/campaigns/CampaignsListPage'
import { ExecutionDetailPage } from '../pages/shared/executions/ExecutionDetailPage'
import { ExecutionFormPage } from '../pages/shared/executions/ExecutionFormPage'
import { ExecutionsListPage } from '../pages/shared/executions/ExecutionsListPage'
import { ProjectDetailPage } from '../pages/shared/projects/ProjectDetailPage'
import { ProjectFormPage } from '../pages/shared/projects/ProjectFormPage'
import { ProjectsListPage } from '../pages/shared/projects/ProjectsListPage'
import { ScenarioDetailPage } from '../pages/shared/scenarios/ScenarioDetailPage'
import { ScenarioFormPage } from '../pages/shared/scenarios/ScenarioFormPage'
import { ScenariosListPage } from '../pages/shared/scenarios/ScenariosListPage'
import { TesteurDashboard } from '../pages/testeur/TesteurDashboard'
import { TesterResultDetailPage } from '../pages/testeur/TesterResultDetailPage'
import { TesterResultsPage } from '../pages/testeur/TesterResultsPage'
import { BugDetailPage } from '../pages/shared/bugs/BugDetailPage'
import { BugsListPage } from '../pages/shared/bugs/BugsListPage'
import { TestCaseDetailPage } from '../pages/shared/testcases/TestCaseDetailPage'
import { TestCaseFormPage } from '../pages/shared/testcases/TestCaseFormPage'
import { TestCasesListPage } from '../pages/shared/testcases/TestCasesListPage'
import { TestStepsListPage } from '../pages/shared/testcases/TestStepsListPage'
import { TestStepFormPage } from '../pages/shared/testcases/TestStepFormPage'
import { WelcomePage } from '../pages/WelcomePage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RootErrorPage } from '../pages/RootErrorPage'

function sharedRoutes(prefix: string) {
  return [
    { path: `${prefix}/projects`, element: <ProjectsListPage /> },
    { path: `${prefix}/projects/create`, element: <ProjectFormPage /> },
    { path: `${prefix}/projects/:id`, element: <ProjectDetailPage /> },
    { path: `${prefix}/projects/:id/edit`, element: <ProjectFormPage /> },
    { path: `${prefix}/scenarios`, element: <ScenariosListPage /> },
    { path: `${prefix}/scenarios/create`, element: <ScenarioFormPage /> },
    { path: `${prefix}/scenarios/new`, element: <Navigate to={`${prefix}/scenarios/create`} replace /> },
    { path: `${prefix}/scenarios/:id`, element: <ScenarioDetailPage /> },
    { path: `${prefix}/scenarios/:id/edit`, element: <ScenarioFormPage /> },
    { path: `${prefix}/campaigns`, element: <CampaignsListPage /> },
    { path: `${prefix}/campaigns/create`, element: <CampaignFormPage /> },
    { path: `${prefix}/campaigns/:id`, element: <CampaignDetailPage /> },
    { path: `${prefix}/campaigns/:id/edit`, element: <CampaignFormPage /> },
    { path: `${prefix}/executions`, element: <ExecutionsListPage /> },
    { path: `${prefix}/executions/create`, element: <ExecutionFormPage /> },
    { path: `${prefix}/executions/:id`, element: <ExecutionDetailPage /> },
    { path: `${prefix}/executions/:id/edit`, element: <ExecutionFormPage /> },
    { path: `${prefix}/test-cases`, element: <TestCasesListPage /> },
    { path: `${prefix}/test-cases/create`, element: <TestCaseFormPage /> },
    { path: `${prefix}/test-cases/:id`, element: <TestCaseDetailPage /> },
    { path: `${prefix}/test-cases/:id/edit`, element: <TestCaseFormPage /> },
    { path: `${prefix}/test-cases/:testCaseId/steps`, element: <TestStepsListPage /> },
    { path: `${prefix}/test-cases/:testCaseId/steps/create`, element: <TestStepFormPage /> },
    { path: `${prefix}/test-steps/:id/edit`, element: <TestStepFormPage /> },
  ]
}

function bugRoutes(prefix: string) {
  return [
    { path: `${prefix}/bugs`, element: <BugsListPage /> },
    { path: `${prefix}/bugs/:id`, element: <BugDetailPage /> },
  ]
}

function adminExtraRoutes() {
  return bugRoutes('/admin')
}

function managerExtraRoutes() {
  return bugRoutes('/manager')
}

export const router = createBrowserRouter([
  { path: '/', element: <WelcomePage />, errorElement: <RootErrorPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: '/verify-email', element: <VerifyEmailPage /> },
      { path: '/confirm-password', element: <ConfirmPasswordPage /> },
      {
        element: <EmailVerifiedRoute />,
        children: [
      { path: '/dashboard', element: <DashboardRedirect /> },
      {
        element: <AppLayout />,
        children: [
          { path: '/chatbot', element: <ChatbotPage /> },
          { path: '/profile', element: <ProfilePage /> },
          {
            element: <ProtectedRoute roles={['ADMIN']} />,
            children: [
              { path: '/admin/dashboard', element: <AdminDashboard /> },
              { path: '/admin/users', element: <AdminUsersPage /> },
              { path: '/admin/users/create', element: <AdminUserCreatePage /> },
              { path: '/admin/users/:id', element: <AdminUserShowPage /> },
              { path: '/admin/users/:id/edit', element: <AdminUserEditPage /> },
              ...adminExtraRoutes(),
              ...sharedRoutes('/admin'),
            ],
          },
          {
            element: <ProtectedRoute roles={['MANAGER']} />,
            children: [
              { path: '/manager/dashboard', element: <ManagerDashboard /> },
              { path: '/manager/testers', element: <ManagerTestersPage /> },
              { path: '/manager/testers/:id', element: <ManagerTesterShowPage /> },
              ...managerExtraRoutes(),
              ...sharedRoutes('/manager'),
            ],
          },
          {
            element: <ProtectedRoute roles={['TESTEUR_JUNIOR']} />,
            children: [
              { path: '/testeur/dashboard', element: <TesteurDashboard /> },
              { path: '/testeur/results', element: <TesterResultsPage /> },
              { path: '/testeur/results/:id', element: <TesterResultDetailPage /> },
              ...sharedRoutes('/testeur'),
            ],
          },
        ],
      },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
