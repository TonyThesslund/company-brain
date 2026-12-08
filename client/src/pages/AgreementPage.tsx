import { useParams } from 'react-router-dom'

export default function AgreementPage() {
  const { agreementId } = useParams()
  return (
    <div>
      <h2>Agreement {agreementId}</h2>
      <p>PDF viewer coming next.</p>
    </div>
  )
}
