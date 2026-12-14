import { Link, useParams } from 'react-router-dom'
import { getGuide } from '../api'
import MarkdownContent from '../components/MarkdownContent'
import { useKeyedRequest } from '../hooks/useKeyedRequest'

export default function GuidePage() {
  const { guideId } = useParams<{ guideId: string }>()
  const {
    data: guide,
    error,
    loading,
  } = useKeyedRequest(guideId, getGuide, { fallbackError: 'Could not load the guide' })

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
      <MarkdownContent content={guide.body_md} />
    </div>
  )
}
