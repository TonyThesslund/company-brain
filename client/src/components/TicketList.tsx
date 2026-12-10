import { Link } from 'react-router-dom'
import { formatDateTime, ticketStatusLabel } from '../labels'
import type { Ticket } from '../types/api'

interface TicketListProps {
  /** Newest first, as the API returns them */
  tickets: Ticket[]
  emptyMessage?: string
}

export default function TicketList({ tickets, emptyMessage = 'No tickets.' }: TicketListProps) {
  if (tickets.length === 0) {
    return <p className="muted">{emptyMessage}</p>
  }

  return (
    <ul className="list">
      {tickets.map((ticket) => (
        <li key={ticket.ticket_id}>
          <strong>{ticket.ticket_id}</strong> — {ticket.title}{' '}
          <span className="muted">
            ({ticketStatusLabel[ticket.status]}, opened {formatDateTime(ticket.opened_at)})
          </span>
          <p>{ticket.description}</p>
          {ticket.device_id && (
            <p>
              Laptop: <Link to={`/laptops/${ticket.device_id}`}>{ticket.device_id}</Link>
            </p>
          )}
          {ticket.resolution && <p>Resolution: {ticket.resolution}</p>}
        </li>
      ))}
    </ul>
  )
}
