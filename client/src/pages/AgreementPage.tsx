import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { agreementPdfUrl, getAgreement } from '../api'
import PdfViewer from '../components/PdfViewer'
import { loanCoverageLabel, validityLabel } from '../labels'
import type { Agreement } from '../types/api'

export default function AgreementPage() {
  const { agreementId } = useParams<{ agreementId: string }>()
  const [agreement, setAgreement] = useState<Agreement | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!agreementId) return

    let cancelled = false
    setLoading(true)
    setError(null)

    getAgreement(agreementId)
      .then((found) => {
        if (!cancelled) setAgreement(found)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setAgreement(null)
        setError(cause instanceof Error ? cause.message : 'Could not load the agreement')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [agreementId])

  if (loading) return <p>Loading...</p>

  if (error) {
    return (
      <div>
        <p className="error">{error}</p>
        <p>
          <Link to="/">Back to search</Link>
        </p>
      </div>
    )
  }

  if (!agreement) return <p>No agreement found with ID {agreementId}.</p>

  return (
    <div>
      <p>
        <Link to={`/customers/${agreement.customer_id}`}>← {agreement.customer_id}</Link>
      </p>
      <h2>
        {agreement.title}{' '}
        <span className={`flag-${agreement.validity}`}>{validityLabel[agreement.validity]}</span>
      </h2>
      <p className="muted">
        {agreement.agreement_id} · {agreement.support_plan} plan · valid {agreement.valid_from} to{' '}
        {agreement.valid_until}
      </p>
      <p>
        <strong>Loan laptop:</strong> {loanCoverageLabel[agreement.loan_coverage]}
      </p>

      <PdfViewer url={agreementPdfUrl(agreement)} />
    </div>
  )
}
