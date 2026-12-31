import { Link, NavLink } from 'react-router-dom'
import { CredoraMark } from './CredoraMark'

export function NavBar() {
  return (
    <header className="site-header">
      <div className="page-width site-header-row">
        <Link className="site-name" to="/welcome">
          <CredoraMark />
          Credora
        </Link>
        <nav className="site-links" aria-label="Main">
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
