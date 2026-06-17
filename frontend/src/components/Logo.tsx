import { Link } from 'react-router-dom'

export function Logo({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="navbar-brand text-decoration-none">
      <i className="fas fa-vial text-primary me-2" />
      <span className="fw-bold">QA-ScenarioHub</span>
    </Link>
  )
}
