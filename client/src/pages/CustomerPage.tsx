import { Link, useParams } from 'react-router-dom'
import { getCustomer, getCustomerAgreements, getCustomerLaptops, getCustomerTickets } from '../api'
import AgreementList from '../components/AgreementList'
import TicketList from '../components/TicketList'
import { useKeyedRequest } from '../hooks/useKeyedRequest'
import { laptopStatusLabel } from '../labels'
import type { CustomerId } from '../types/api'

async function loadCustomer(customerId: CustomerId) {
  const [customer, laptops, agreements, tickets] = await Promise.all([
    getCustomer(customerId),
    getCustomerLaptops(customerId),
    getCustomerAgreements(customerId),
    getCustomerTickets(customerId),
  ])
  return { customer, laptops, agreements, tickets }
}

export default function CustomerPage() {
  const { customerId } = useParams<{ customerId: string }>()
  const { data, error, loading } = useKeyedRequest(customerId, loadCustomer, {
    fallbackError: 'Could not load the customer',
  })

  if (loading) return <p>Loading...</p>
  if (error) return <p className="error">{error}</p>
  if (!data) return <p>No customer found with ID {customerId}.</p>

  const { customer, laptops, agreements, tickets } = data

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
