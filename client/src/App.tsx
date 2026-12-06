import { Link, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import AgreementPage from './pages/AgreementPage'
import AskPage from './pages/AskPage'
import CustomerPage from './pages/CustomerPage'
import GuidePage from './pages/GuidePage'
import GuidesPage from './pages/GuidesPage'
import LaptopPage from './pages/LaptopPage'
import SearchPage from './pages/SearchPage'

function NotFound() {
  return (
    <div>
      <h2>Page not found</h2>
      <p>
        <Link to="/">Back to search</Link>
      </p>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<SearchPage />} />
        <Route path="/customers/:customerId" element={<CustomerPage />} />
        <Route path="/laptops/:deviceId" element={<LaptopPage />} />
        <Route path="/agreements/:agreementId" element={<AgreementPage />} />
        <Route path="/guides" element={<GuidesPage />} />
        <Route path="/guides/:guideId" element={<GuidePage />} />
        <Route path="/ask" element={<AskPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
