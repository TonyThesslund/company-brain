import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getGuide } from '../api'
import MarkdownContent from '../components/MarkdownContent'
import type { Guide } from '../types/api'

export default function GuidePage() {
  const { guideId } = useParams<{ guideId: string }>()
  const [guide, setGuide] = useState<Guide | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!guideId) return

    let cancelled = false
    setLoading(true)
    setError(null)

    getGuide(guideId)
      .then((found) => {
        if (!cancelled) setGuide(found)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setGuide(null)
        setError(cause instanceof Error ? cause.message : 'Could not load the guide')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [guideId])

  if (loading) return <p>Loading...</p>

  if (error) {
    return (
      <div>
        <p className="error">{error}</p>
        <p>
          <Link to="/guides">Back to guides</Link>
        </p>
      </div>
    )
  }

  if (!guide) return <p>No guide found with ID {guideId}.</p>

  return (
    <div>
      <p>
        <Link to="/guides">← All guides</Link>
      </p>
      <h2>{guide.title}</h2>
      <p className="muted">
        {guide.guide_id} · version {guide.version} · {guide.status}
      </p>
      <MarkdownContent content={guide.content} />
    </div>
  )
}
