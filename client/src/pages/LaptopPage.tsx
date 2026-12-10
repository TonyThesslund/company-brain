import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getLaptop, getLaptopTickets } from '../api'
import TicketList from '../components/TicketList'
import { laptopStatusLabel } from '../labels'
import type { LaptopWithCustomer, Ticket } from '../types/api'

export default function LaptopPage() {
  const { deviceId } = useParams<{ deviceId: string }>()
  const [laptop, setLaptop] = useState<LaptopWithCustomer | null>(null)
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!deviceId) return

    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.all([getLaptop(deviceId), getLaptopTickets(deviceId)])
      .then(([foundLaptop, foundTickets]) => {
        if (cancelled) return
        setLaptop(foundLaptop)
        setTickets(foundTickets)
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setError(cause instanceof Error ? cause.message : 'Could not load the laptop')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [deviceId])

  if (loading) return <p>Loading...</p>
  if (error) return <p className="error">{error}</p>
  if (!laptop) return <p>No laptop found with ID {deviceId}.</p>

  return (
    <div>
      <h2>{laptop.device_id}</h2>
      <p>
        {laptop.manufacturer} {laptop.model}
      </p>
      <p>Serial number: {laptop.serial_number}</p>
      <p>Operating system: {laptop.operating_system}</p>
      <p>Site: {laptop.site}</p>
      <p>Status: {laptopStatusLabel[laptop.status]}</p>
      <p>
        Customer:{' '}
        <Link to={`/customers/${laptop.customer.customer_id}`}>
          {laptop.customer.organisation_name}
        </Link>{' '}
        <span className="muted">({laptop.customer.customer_id})</span>
      </p>

      <h3>Tickets for this laptop</h3>
      <TicketList tickets={tickets} emptyMessage="No tickets recorded for this laptop." />
    </div>
  )
}
