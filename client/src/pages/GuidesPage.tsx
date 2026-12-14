import { useState } from 'react'
import { Link } from 'react-router-dom'
import { searchGuides } from '../api'
import { useKeyedRequest } from '../hooks/useKeyedRequest'

export default function GuidesPage() {
  const [query, setQuery] = useState('')
  const { data, error, loading } = useKeyedRequest(query.trim(), searchGuides, {
    delayMs: 250,
    fallbackError: 'Could not load guides',
  })
  const guides = data ?? []

  return (
    <div>
      <h2>Support guides</h2>
      <p className="muted">Search published guides by keyword.</p>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="For example: duty, loan, or screen"
        autoFocus
      />

      {loading && <p>Searching...</p>}
      {error && <p className="error">Could not search guides: {error}</p>}

      {!loading && !error && guides.length === 0 && <p>No published guides match that search.</p>}

      {!loading && !error && guides.length > 0 && (
        <ul className="list">
          {guides.map((guide) => (
            <li key={guide.guide_id}>
              <Link to={`/guides/${guide.guide_id}`}>{guide.title}</Link>{' '}
              <span className="muted">
                ({guide.guide_id}, version {guide.version})
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
