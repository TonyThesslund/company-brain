import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCustomer, getCustomerAgreements, getCustomerLaptops, getCustomerTickets } from '../api'
import AgreementList from '../components/AgreementList'
import TicketList from '../components/TicketList'
import { laptopStatusLabel } from '../labels'
import type { Agreement, Customer, Laptop, Ticket } from '../types/api'

export default function CustomerPage() {
  const { customerId } = useParams<{ customerId: string }>()
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [laptops, setLaptops] = useState<Laptop[]>([])
  const [agreements, setAgreements] = useState<Agreement[]>([])
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!customerId) return

    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.all([
      getCustomer(customerId),
      getCustomerLaptops(customerId),
      getCustomerAgreements(customerId),
      getCustomerTickets(customerId),
    ])
      .then(([foundCustomer, foundLaptops, foundAgreements, foundTickets]) => {
        if (cancelled) return
        setCustomer(foundCustomer)
        setLaptops(foundLaptops)
        setAgreements(foundAgreements)
        setTickets(foundTickets)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(cause instanceof Error ? cause.message : 'Could not load the customer')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [customerId])

  if (loading) return <p>Loading...</p>
  if (error) return <p className="error">{error}</p>
  if (!customer) return <p>No customer found with ID {customerId}.</p>

  return (
    <div>
      <h2>{customer.organisation_name}</h2>
      <p>Customer ID: {customer.customer_id}</p>
      <p>
        Support contact: <a href={`mailto:${customer.support_email}`}>{customer.support_email}</a>
      </p>
      <p>Site: {customer.site}</p>

      <h3>Laptops</h3>
      {laptops.length === 0 ? (
        <p className="muted">No laptops recorded.</p>
      ) : (
        <ul className="list">
          {laptops.map((laptop) => (
            <li key={laptop.device_id}>
              <Link to={`/laptops/${laptop.device_id}`}>{laptop.device_id}</Link>{' '}
              {laptop.manufacturer} {laptop.model}{' '}
              <span className="muted">
                ({laptopStatusLabel[laptop.status]}, {laptop.operating_system})
              </span>
            </li>
          ))}
        </ul>
      )}

      <h3>Support agreements</h3>
      <AgreementList agreements={agreements} emptyMessage="No agreements recorded." />

      <h3>Support tickets</h3>
      <TicketList tickets={tickets} emptyMessage="No tickets recorded." />
    </div>
  )
}
