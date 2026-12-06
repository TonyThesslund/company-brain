import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchCustomers, searchLaptops } from '../api'
import type { Customer, LaptopWithCustomer } from '../types/api'

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [laptops, setLaptops] = useState<LaptopWithCustomer[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const trimmed = query.trim()

    if (trimmed.length === 0) {
      setCustomers([])
      setLaptops([])
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)

    const timer = setTimeout(() => {
      Promise.all([searchCustomers(trimmed), searchLaptops(trimmed)])
        .then(([foundCustomers, foundLaptops]) => {
          if (cancelled) return
          setCustomers(foundCustomers)
          setLaptops(foundLaptops)
          setError(null)
        })
        .catch((cause: unknown) => {
          if (cancelled) return
          setError(cause instanceof Error ? cause.message : 'Search failed')
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])

  const hasResults = customers.length > 0 || laptops.length > 0

  return (
    <div>
      <h2>Search</h2>
      <p className="muted">Search an organisation, a customer ID, or a device ID.</p>

      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="For example: Coral Bay, CUST-002, or LT-1042"
        autoFocus
      />

      {loading && <p>Searching...</p>}
      {error && <p className="error">Could not search: {error}</p>}

      {!loading && !error && query.trim() !== '' && !hasResults && (
        <p>No customers or laptops match that search.</p>
      )}

      {customers.length > 0 && (
        <>
          <h3>Customers</h3>
          <ul className="list">
            {customers.map((customer) => (
              <li key={customer.customer_id}>
                <Link to={`/customers/${customer.customer_id}`}>{customer.organisation}</Link>{' '}
                <span className="muted">({customer.customer_id}, {customer.site})</span>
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
                <span className="muted">({laptop.status})</span>
                <div>
                  Customer:{' '}
                  {laptop.customer ? (
                    <Link to={`/customers/${laptop.customer.customer_id}`}>
                      {laptop.customer.organisation}
                    </Link>
                  ) : (
                    <span className="muted">unknown</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
