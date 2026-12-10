// Types for the API responses. Field names and values follow docs/api.md.

export type CustomerId = string
export type DeviceId = string

export interface Customer {
  customer_id: CustomerId
  organisation_name: string
  support_email: string
  site: string
}

export type LaptopStatus = 'active' | 'in_repair' | 'retired'

export interface Laptop {
  device_id: DeviceId
  customer_id: CustomerId
  manufacturer: string
  model: string
  serial_number: string
  operating_system: string
  site: string
  status: LaptopStatus
}

/** Every laptop belongs to a customer, so `customer` is never null. */
export interface LaptopWithCustomer extends Laptop {
  customer: Customer
}

export type TicketStatus = 'open' | 'resolved'

export interface Ticket {
  ticket_id: string
  customer_id: CustomerId
  /** null for tickets with no laptop, e.g. sign-in problems */
  device_id: DeviceId | null
  /** ISO 8601 timestamp with offset, e.g. 2026-11-20T17:30:00+02:00 */
  opened_at: string
  title: string
  description: string
  status: TicketStatus
  /** null while the ticket is open */
  resolution: string | null
}

/** Worked out by the API from today's date in Helsinki. */
export type AgreementValidity = 'current' | 'expired' | 'upcoming'

export type LoanCoverage = 'none' | 'on_request' | 'included'

export interface Agreement {
  agreement_id: string
  customer_id: CustomerId
  title: string
  support_plan: string
  /** YYYY-MM-DD */
  valid_from: string
  /** YYYY-MM-DD, inclusive */
  valid_until: string
  validity: AgreementValidity
  loan_coverage: LoanCoverage
  /** Path to the PDF, e.g. /api/agreements/AGR-002-2026B/pdf. Prefix the API base URL. */
  pdf_url: string
}

/** A guide search result. */
export interface GuideSummary {
  guide_id: string
  title: string
  /** Text, e.g. "2.0" */
  version: string
  effective_from: string | null
}

/** The published version of a guide. */
export interface Guide {
  guide_id: string
  title: string
  version: string
  status: 'draft' | 'published' | 'archived'
  effective_from: string | null
  effective_until: string | null
  /** Markdown without the "# Title" line. Links to other guides are /guides/{guide_id}. */
  body_md: string
}

// POST /api/ask is pending #42: not implemented by the API yet.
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
