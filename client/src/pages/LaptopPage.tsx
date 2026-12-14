import { Link, useParams } from 'react-router-dom'
import { getLaptop, getLaptopTickets } from '../api'
import TicketList from '../components/TicketList'
import { useKeyedRequest } from '../hooks/useKeyedRequest'
import { laptopStatusLabel } from '../labels'
import type { DeviceId } from '../types/api'

async function loadLaptop(deviceId: DeviceId) {
  const [laptop, tickets] = await Promise.all([getLaptop(deviceId), getLaptopTickets(deviceId)])
  return { laptop, tickets }
}

export default function LaptopPage() {
  const { deviceId } = useParams<{ deviceId: string }>()
  const { data, error, loading } = useKeyedRequest(deviceId, loadLaptop, {
    fallbackError: 'Could not load the laptop',
  })

  if (loading) return <p>Loading...</p>
  if (error) return <p className="error">{error}</p>
  if (!data) return <p>No laptop found with ID {deviceId}.</p>

  const { laptop, tickets } = data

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
