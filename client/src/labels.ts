// Display text for values from the API.

import type { AgreementValidity, LaptopStatus, LoanCoverage, TicketStatus } from './types/api'

export const laptopStatusLabel: Record<LaptopStatus, string> = {
  active: 'Active',
  in_repair: 'In repair',
  retired: 'Retired',
}

export const ticketStatusLabel: Record<TicketStatus, string> = {
  open: 'Open',
  resolved: 'Resolved',
}

export const validityLabel: Record<AgreementValidity, string> = {
  current: 'In force today',
  expired: 'Expired',
  upcoming: 'Not started yet',
}

export const loanCoverageLabel: Record<LoanCoverage, string> = {
  none: 'Not included',
  on_request: 'Possible, needs approval',
  included: 'Included',
}

const helsinkiDateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Helsinki',
  dateStyle: 'medium',
  timeStyle: 'short',
})

/** Format an API timestamp in Helsinki time, e.g. "20 Nov 2026, 17:30". */
export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : helsinkiDateTime.format(date)
}
