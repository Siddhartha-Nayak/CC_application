import { Link, NavLink } from 'react-router-dom'
import { CredoraMark } from './CredoraMark'

export function NavBar() {
  return (
    <header className="site-header">
      <div className="page-width site-header-row">
        <div className="site-brand">
          <Link className="site-name" to="/welcome">
            <CredoraMark />
            Credora
          </Link>
          <p className="site-tagline">Credit cards with the decision while you wait</p>
        </div>
        <nav className="site-links" aria-label="Main">
          <Link className="site-link site-link-wide" to="/welcome#cards">
            Our cards
          </Link>
          <Link className="site-link site-link-wide" to="/welcome#how-it-works">
            How it works
          </Link>
          <NavLink className="site-link" to="/change-pin">
            Change PIN
          </NavLink>
          <NavLink className="btn btn-primary" to="/" end>
            Apply now
          </NavLink>
        </nav>
      </div>
    </header>
  )
}
