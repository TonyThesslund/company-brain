import { NavLink, Outlet } from 'react-router-dom'
import { isMockMode } from '../api'

export default function AppShell() {
  return (
    <div className="shell">
      <header className="shell-header">
        <h1>
          <NavLink to="/">Company Brain</NavLink>
        </h1>
        <nav>
          <NavLink to="/" end>
            Search
          </NavLink>
          <NavLink to="/guides">Guides</NavLink>
          <NavLink to="/ask">Ask</NavLink>
        </nav>
        {isMockMode && <span className="badge">mock data</span>}
      </header>
      <main className="shell-main">
        <Outlet />
      </main>
    </div>
  )
}
