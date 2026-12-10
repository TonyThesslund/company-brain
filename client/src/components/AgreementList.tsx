import { Link } from 'react-router-dom'
import { loanCoverageLabel, validityLabel } from '../labels'
import type { Agreement } from '../types/api'

interface AgreementListProps {
  /** Newest first, as the API returns them */
  agreements: Agreement[]
  emptyMessage?: string
}

export default function AgreementList({
  agreements,
  emptyMessage = 'No agreements.',
}: AgreementListProps) {
  if (agreements.length === 0) {
    return <p className="muted">{emptyMessage}</p>
  }

  return (
    <ul className="list">
      {agreements.map((agreement) => (
        <li key={agreement.agreement_id}>
          <Link to={`/agreements/${agreement.agreement_id}`}>{agreement.title}</Link>{' '}
          <span className="muted">({agreement.agreement_id})</span>{' '}
          <span className={`flag-${agreement.validity}`}>{validityLabel[agreement.validity]}</span>
          <p className="muted">
            {agreement.support_plan} plan · valid {agreement.valid_from} to {agreement.valid_until}
          </p>
          <p>Loan laptop: {loanCoverageLabel[agreement.loan_coverage]}</p>
        </li>
      ))}
    </ul>
  )
}
