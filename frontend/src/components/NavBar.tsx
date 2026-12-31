import { Link, NavLink } from 'react-router-dom'

export function NavBar() {
  return (
    <header className="page-width site-header">
      <Link className="site-name" to="/">
        Tamarind Bank
      </Link>
      <nav className="site-links" aria-label="Main">
        <NavLink to="/" end>
          Apply
        </NavLink>
        <NavLink to="/change-pin">Change PIN</NavLink>
      </nav>
    </header>
  )
}
