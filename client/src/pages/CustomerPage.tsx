import { useParams } from 'react-router-dom'

export default function CustomerPage() {
  const { customerId } = useParams()
  return (
    <div>
      <h2>Customer {customerId}</h2>
      <p>Customer record coming next.</p>
    </div>
  )
}
