import { useParams } from 'react-router-dom'

export default function GuidePage() {
  const { guideId } = useParams()
  return (
    <div>
      <h2>Guide {guideId}</h2>
      <p>Markdown rendering coming next.</p>
    </div>
  )
}
