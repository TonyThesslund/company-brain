import AskPanel from '../components/AskPanel'

export default function AskPage() {
  return (
    <div>
      <h2>Ask Company Brain</h2>
      <p className="muted">
        Answers are generated from published guides, agreements and records. Always check the
        sources before acting on an answer.
      </p>
      <AskPanel />
    </div>
  )
}
