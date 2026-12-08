export type CustomerId = string
export type DeviceId = string

export interface Customer {
  customer_id: CustomerId
  organisation: string
  contact_email: string
  site: string
}

export interface Laptop {
  device_id: DeviceId
  customer_id: CustomerId
  manufacturer: string
  model: string
  serial_number: string
  operating_system: string
  site: string
  status: 'active' | 'in repair' | 'retired'
}

export interface LaptopWithCustomer extends Laptop {
  customer: Customer | null
}

export interface Ticket {
  ticket_id: string
  customer_id: CustomerId
  device_id: DeviceId | null
  date_opened: string
  title: string
  description: string
  status: 'open' | 'in progress' | 'resolved' | 'closed'
  resolution: string | null
}

export interface Agreement {
  agreement_id: string
  customer_id: CustomerId
  title: string
  valid_from: string
  valid_to: string
}

export interface Guide {
  guide_id: string
  title: string
  version: number
  status: 'draft' | 'published'
  content: string
}

export interface AskSource {
  type: 'customer' | 'laptop' | 'ticket' | 'agreement' | 'guide'
  id: string
  label: string
  link: string
}

export interface AskResponse {
  answer: string
  sources: AskSource[]
}
