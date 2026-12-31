import { Link } from 'react-router-dom'
import { CredoraMark } from './CredoraMark'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-width site-footer-columns">
        <div>
          <div className="site-name">
            <CredoraMark />
            Credora
          </div>
          <p>Apply for a credit card, see your score and set your own PIN.</p>
        </div>
        <nav aria-label="Footer">
          <h2>Your card</h2>
          <Link to="/">Apply for a card</Link>
          <Link to="/change-pin">Change your PIN</Link>
        </nav>
        <nav aria-label="Project">
          <h2>This project</h2>
          <Link to="/welcome#cards">Our cards</Link>
          <Link to="/welcome#how-it-works">How it works</Link>
          <a href="https://github.com/Siddhartha-Nayak/CC_application">Source code on GitHub</a>
        </nav>
      </div>
      <div className="page-width site-footer-note">Demo project. No real cards are issued.</div>
    </footer>
  )
}
