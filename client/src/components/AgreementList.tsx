import { Link } from 'react-router-dom'
import type { Agreement } from '../types/api'

function isInForce(agreement: Agreement, today = new Date()): boolean {
  const from = new Date(`${agreement.valid_from}T00:00:00`)
  const to = new Date(`${agreement.valid_to}T23:59:59`)
  return from <= today && today <= to
}

interface AgreementListProps {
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

  const byMostRecent = [...agreements].sort((a, b) => b.valid_from.localeCompare(a.valid_from))

  return (
    <ul className="list">
      {byMostRecent.map((agreement) => {
        const inForce = isInForce(agreement)
        return (
          <li key={agreement.agreement_id}>
            <Link to={`/agreements/${agreement.agreement_id}`}>{agreement.title}</Link>{' '}
            <span className="muted">({agreement.agreement_id})</span>{' '}
            <span className={inForce ? 'flag-current' : 'flag-expired'}>
              {inForce ? 'In force today' : 'Expired'}
            </span>
            <p className="muted">
              Valid {agreement.valid_from} to {agreement.valid_to}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
