import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { FormEvent } from 'react'
import { ask } from '../api'
import type { AskResponse } from '../types/api'

export default function AskPanel() {
  const [question, setQuestion] = useState('')
  const [result, setResult] = useState<AskResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmed = question.trim()
    if (trimmed === '') return

    setLoading(true)
    setError(null)

    try {
      const response = await ask(trimmed)
      setResult(response)
    } catch (cause: unknown) {
      setResult(null)
      setError(cause instanceof Error ? cause.message : 'Could not answer the question')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={4}
          placeholder="For example: Laptop LT-1042 will not start. Does the agreement include a loan laptop, and who handles it on Friday evening?"
        />
        <button type="submit" disabled={loading || question.trim() === ''}>
          {loading ? 'Asking...' : 'Ask'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <div className="ask-answer">
          <h3>Answer</h3>
          <p>{result.answer}</p>

          {result.sources.length > 0 && (
            <>
              <h3>Sources</h3>
              <ul className="list">
                {result.sources.map((source) => (
                  <li key={`${source.type}-${source.id}`}>
                    <span className="source-type">{source.type}</span>{' '}
                    {source.link.startsWith('/') ? (
                      <Link to={source.link}>{source.label}</Link>
                    ) : (
                      <a href={source.link} target="_blank" rel="noreferrer">
                        {source.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
