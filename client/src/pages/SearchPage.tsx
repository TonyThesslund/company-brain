import { useState } from 'react'
import { Link } from 'react-router-dom'
import { searchCustomers, searchLaptops } from '../api'
import { useKeyedRequest } from '../hooks/useKeyedRequest'
import { laptopStatusLabel } from '../labels'

async function searchAll(query: string) {
  const [customers, laptops] = await Promise.all([searchCustomers(query), searchLaptops(query)])
  return { customers, laptops }
}

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  // An empty query sends no request and shows no results.
  const { data, error, loading } = useKeyedRequest(trimmed === '' ? null : trimmed, searchAll, {
    delayMs: 250,
    fallbackError: 'Search failed',
  })
  const customers = data?.customers ?? []
  const laptops = data?.laptops ?? []
  const hasResults = customers.length > 0 || laptops.length > 0

  return (
    <div>
      <h2>Search</h2>
      <p className="muted">Search an organisation, a customer ID, or a device ID.</p>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="For example: West Quay, CUST-002, or LT-1042"
        autoFocus
      />

      {loading && <p>Searching...</p>}
      {error && <p className="error">Could not search: {error}</p>}

      {!loading && !error && trimmed !== '' && !hasResults && (
        <p>No customers or laptops match that search.</p>
      )}

      {customers.length > 0 && (
        <>
          <h3>Customers</h3>
          <ul className="list">
            {customers.map((customer) => (
              <li key={customer.customer_id}>
                <Link to={`/customers/${customer.customer_id}`}>{customer.organisation_name}</Link>{' '}
                <span className="muted">
                  ({customer.customer_id}, {customer.site})
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {laptops.length > 0 && (
        <>
          <h3>Laptops</h3>
          <ul className="list">
            {laptops.map((laptop) => (
              <li key={laptop.device_id}>
                <Link to={`/laptops/${laptop.device_id}`}>{laptop.device_id}</Link>{' '}
                {laptop.manufacturer} {laptop.model}{' '}
                <span className="muted">({laptopStatusLabel[laptop.status]})</span>
                <div>
                  Customer:{' '}
                  <Link to={`/customers/${laptop.customer.customer_id}`}>
                    {laptop.customer.organisation_name}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
