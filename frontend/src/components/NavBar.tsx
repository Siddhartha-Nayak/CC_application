import { Link, NavLink } from 'react-router-dom'

export function NavBar() {
  return (
    <nav className="navbar navbar-expand bg-primary" data-bs-theme="dark" aria-label="Main">
      <div className="container">
        <Link className="navbar-brand" to="/">
          Credit card
        </Link>
        <div className="navbar-nav">
          <NavLink className="nav-link" to="/" end>
            Apply
          </NavLink>
          <NavLink className="nav-link" to="/change-pin">
            Change PIN
          </NavLink>
        </div>
      </div>
    </nav>
  )
}
