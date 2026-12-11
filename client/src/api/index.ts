import type {
  Agreement,
  AskResponse,
  Customer,
  CustomerId,
  DeviceId,
  Guide,
  GuideSummary,
  Laptop,
  LaptopWithCustomer,
  Ticket,
} from '../types/api'
import { apiUrl, getJson, postJson } from './client'
import * as mock from './mock'

export const isMockMode = import.meta.env.VITE_USE_MOCK === 'true'

function includes(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase())
}

function byNewestOpened(a: Ticket, b: Ticket): number {
  return b.opened_at.localeCompare(a.opened_at)
}

function withCustomer(laptop: Laptop): LaptopWithCustomer {
  const customer = mock.customers.find((c) => c.customer_id === laptop.customer_id)
  if (!customer) throw new Error(`Mock laptop ${laptop.device_id} has no customer`)
  return { ...laptop, customer }
}

function toSummary(guide: Guide): GuideSummary {
  const { guide_id, title, version, effective_from } = guide
  return { guide_id, title, version, effective_from }
}

export async function searchCustomers(query: string): Promise<Customer[]> {
  if (isMockMode) {
    return mock.customers.filter(
      (c) => includes(c.customer_id, query) || includes(c.organisation_name, query),
    )
  }
  return getJson<Customer[]>(`/api/customers?q=${encodeURIComponent(query)}`)
}

export async function searchLaptops(query: string): Promise<LaptopWithCustomer[]> {
  if (isMockMode) {
    return mock.laptops
      .filter(
        (l) =>
          includes(l.device_id, query) ||
          includes(l.serial_number, query) ||
          includes(l.manufacturer, query) ||
          includes(l.model, query),
      )
      .map(withCustomer)
  }
  return getJson<LaptopWithCustomer[]>(`/api/laptops?q=${encodeURIComponent(query)}`)
}

export async function getCustomer(id: CustomerId): Promise<Customer> {
  if (isMockMode) {
    const customer = mock.customers.find((c) => c.customer_id === id)
    if (!customer) throw new Error(`No customer found with ID ${id}`)
    return customer
  }
  return getJson<Customer>(`/api/customers/${encodeURIComponent(id)}`)
}

export async function getLaptop(id: DeviceId): Promise<LaptopWithCustomer> {
  if (isMockMode) {
    const laptop = mock.laptops.find((l) => l.device_id === id)
    if (!laptop) throw new Error(`No laptop found with ID ${id}`)
    return withCustomer(laptop)
  }
  return getJson<LaptopWithCustomer>(`/api/laptops/${encodeURIComponent(id)}`)
}

export async function getCustomerLaptops(id: CustomerId): Promise<Laptop[]> {
  if (isMockMode) return mock.laptops.filter((l) => l.customer_id === id)
  return getJson<Laptop[]>(`/api/customers/${encodeURIComponent(id)}/laptops`)
}

/** Newest first (by valid_from). */
export async function getCustomerAgreements(id: CustomerId): Promise<Agreement[]> {
  if (isMockMode) {
    return mock.agreements
      .filter((a) => a.customer_id === id)
      .sort((a, b) => b.valid_from.localeCompare(a.valid_from))
  }
  return getJson<Agreement[]>(`/api/customers/${encodeURIComponent(id)}/agreements`)
}

/** Newest first (by opened_at). */
export async function getCustomerTickets(id: CustomerId): Promise<Ticket[]> {
  if (isMockMode) return mock.tickets.filter((t) => t.customer_id === id).sort(byNewestOpened)
  return getJson<Ticket[]>(`/api/customers/${encodeURIComponent(id)}/tickets`)
}

/** Newest first (by opened_at). */
export async function getLaptopTickets(id: DeviceId): Promise<Ticket[]> {
  if (isMockMode) return mock.tickets.filter((t) => t.device_id === id).sort(byNewestOpened)
  return getJson<Ticket[]>(`/api/laptops/${encodeURIComponent(id)}/tickets`)
}

export async function getAgreement(id: string): Promise<Agreement> {
  if (isMockMode) {
    const agreement = mock.agreements.find((a) => a.agreement_id === id)
    if (!agreement) throw new Error(`No agreement found with ID ${id}`)
    return agreement
  }
  return getJson<Agreement>(`/api/agreements/${encodeURIComponent(id)}`)
}

/** Full URL of an agreement's PDF, from its pdf_url. */
export function agreementPdfUrl(agreement: Agreement): string {
  if (isMockMode) return '/agreements/sample-agreement.pdf'
  return apiUrl(agreement.pdf_url)
}

/**
 * Search published guides. Every word in the query must appear in the title or content.
 * An empty query returns all published guides. Sorted by title.
 */
export async function searchGuides(query: string): Promise<GuideSummary[]> {
  if (isMockMode) {
    const words = query.split(/\s+/).filter(Boolean)
    return mock.guides
      .filter(
        (g) =>
          g.status === 'published' &&
          words.every((word) => includes(g.title, word) || includes(g.body_md, word)),
      )
      .sort((a, b) => a.title.localeCompare(b.title))
      .map(toSummary)
  }
  return getJson<GuideSummary[]>(`/api/guides?q=${encodeURIComponent(query)}`)
}

/** The published version of a guide. */
export async function getGuide(id: string): Promise<Guide> {
  if (isMockMode) {
    const guide = mock.guides.find((g) => g.guide_id === id && g.status === 'published')
    if (!guide) throw new Error(`No published guide found with ID ${id}`)
    return guide
  }
  return getJson<Guide>(`/api/guides/${encodeURIComponent(id)}`)
}

/** Pending #42: the API doesn't implement POST /api/ask yet, so outside mock mode this fails. */
export async function ask(question: string): Promise<AskResponse> {
  if (isMockMode) {
    return {
      answer:
        'LT-1042 belongs to West Quay Accounting. The Premium IT support agreement (AGR-002-2026B) is valid from 2026-10-01 to 2027-09-30 and includes a loan laptop. Outside regular hours the duty technician handles the request and logs a ticket.',
      sources: [
        { type: 'laptop', id: 'LT-1042', label: 'Laptop LT-1042', link: '/laptops/LT-1042' },
        {
          type: 'agreement',
          id: 'AGR-002-2026B',
          label: 'Premium IT support (AGR-002-2026B)',
          link: '/agreements/AGR-002-2026B',
        },
        {
          type: 'guide',
          id: 'GUIDE-103',
          label: 'Guide: After-hours support (version 1.0)',
          link: '/guides/GUIDE-103',
        },
      ],
    }
  }
  return postJson<AskResponse>('/api/ask', { question })
}
