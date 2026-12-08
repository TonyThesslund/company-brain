import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchGuides } from '../api'
import type { Guide } from '../types/api'

export default function GuidesPage() {
  const [query, setQuery] = useState('')
  const [guides, setGuides] = useState<Guide[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    const timer = setTimeout(() => {
      searchGuides(query.trim())
        .then((found) => {
          if (cancelled) return
          setGuides(found)
          setError(null)
        })
        .catch((cause: unknown) => {
          if (cancelled) return
          setError(cause instanceof Error ? cause.message : 'Could not load guides')
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])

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

      {!loading && !error && guides.length === 0 && (
        <p>No published guides match that search.</p>
      )}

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
