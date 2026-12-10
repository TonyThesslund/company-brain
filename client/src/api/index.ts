export async function getAgreement(id: string): Promise<Agreement> {
  if (isMockMode) {
    const agreement = mock.agreements.find((a) => a.agreement_id === id)
    if (!agreement) throw new Error(`No agreement found with ID ${id}`)
    return agreement
  }
  return getJson<Agreement>(`/api/agreements/${id}`)
}

import type {
  Agreement,
  AskResponse,
  Customer,
  CustomerId,
  DeviceId,
  Guide,
  LaptopWithCustomer,
  Ticket,
} from '../types/api'
import { getJson, postJson } from './client'
import { runtime } from '../config/runtime'
import * as mock from './mock'

export const isMockMode = import.meta.env.VITE_USE_MOCK === 'true'

function includes(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase())
}

function attachCustomer(deviceId: DeviceId): LaptopWithCustomer {
  const laptop = mock.laptops.find((l) => l.device_id === deviceId)
  if (!laptop) throw new Error(`No laptop found with ID ${deviceId}`)
  const customer = mock.customers.find((c) => c.customer_id === laptop.customer_id) ?? null
  return { ...laptop, customer }
}

export async function searchCustomers(query: string): Promise<Customer[]> {
  if (isMockMode) {
    return mock.customers.filter(
      (c) => includes(c.customer_id, query) || includes(c.organisation, query),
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
      .map((l) => {
        const customer = mock.customers.find((c) => c.customer_id === l.customer_id) ?? null
        return { ...l, customer }
      })
  }
  return getJson<LaptopWithCustomer[]>(`/api/laptops?q=${encodeURIComponent(query)}`)
}

export async function getCustomer(id: CustomerId): Promise<Customer> {
  if (isMockMode) {
    const customer = mock.customers.find((c) => c.customer_id === id)
    if (!customer) throw new Error(`No customer found with ID ${id}`)
    return customer
  }
  return getJson<Customer>(`/api/customers/${id}`)
}

export async function getLaptop(id: DeviceId): Promise<LaptopWithCustomer> {
  if (isMockMode) return attachCustomer(id)
  return getJson<LaptopWithCustomer>(`/api/laptops/${id}`)
}

export async function getCustomerLaptops(id: CustomerId): Promise<LaptopWithCustomer[]> {
  if (isMockMode) {
    return mock.laptops
      .filter((l) => l.customer_id === id)
      .map((l) => ({ ...l, customer: mock.customers.find((c) => c.customer_id === id) ?? null }))
  }
  return getJson<LaptopWithCustomer[]>(`/api/customers/${id}/laptops`)
}

export async function getCustomerAgreements(id: CustomerId): Promise<Agreement[]> {
  if (isMockMode) return mock.agreements.filter((a) => a.customer_id === id)
  return getJson<Agreement[]>(`/api/customers/${id}/agreements`)
}

export async function getCustomerTickets(id: CustomerId): Promise<Ticket[]> {
  if (isMockMode) return mock.tickets.filter((t) => t.customer_id === id)
  return getJson<Ticket[]>(`/api/customers/${id}/tickets`)
}

export async function getLaptopTickets(id: DeviceId): Promise<Ticket[]> {
  if (isMockMode) return mock.tickets.filter((t) => t.device_id === id)
  return getJson<Ticket[]>(`/api/laptops/${id}/tickets`)
}

export async function searchGuides(query: string): Promise<Guide[]> {
  if (isMockMode) {
    return mock.guides.filter(
      (g) =>
        g.status === 'published' &&
        (includes(g.title, query) || includes(g.content, query)),
    )
  }
  return getJson<Guide[]>(`/api/guides?q=${encodeURIComponent(query)}`)
}

export async function getGuide(id: string): Promise<Guide> {
  if (isMockMode) {
    const guide = mock.guides.find((g) => g.guide_id === id && g.status === 'published')
    if (!guide) throw new Error(`No published guide found with ID ${id}`)
    return guide
  }
  return getJson<Guide>(`/api/guides/${id}`)
}

export async function ask(question: string): Promise<AskResponse> {
  if (isMockMode) {
    return {
      answer:
        'LT-1042 belongs to Coral Bay Accounting. The Premium Support Agreement (AGR-001) is valid from 2026-01-01 to 2026-12-31 and includes a loan laptop. Outside regular hours the duty technician handles the request and logs a ticket.',
      sources: [
        { type: 'laptop', id: 'LT-1042', label: 'Laptop LT-1042', link: '/laptops/LT-1042' },
        {
          type: 'agreement',
          id: 'AGR-001',
          label: 'Premium Support Agreement (AGR-001)',
          link: '/agreements/AGR-001',
        },
        {
          type: 'guide',
          id: 'G-001',
          label: 'Guide: After-hours support (version 3)',
          link: '/guides/G-001',
        },
      ],
    }
  }
  return postJson<AskResponse>('/api/ask', { question })
}

export function agreementPdfUrl(agreementId: string): string {
  if (isMockMode) return '/agreements/sample-agreement.pdf'
  return `${runtime.apiBaseUrl()}/api/agreements/${agreementId}/pdf`
}
