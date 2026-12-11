// Mock data for VITE_USE_MOCK=true. The records are copied from data/ (the sample data
// the API serves after scripts/import_sample_data.py runs), so mock mode and the API
// return the same IDs and field values. Agreement validity is worked out from today's
// date in Helsinki, as the API does (docs/api.md).

import type { Agreement, AgreementValidity, Customer, Guide, Laptop, Ticket } from '../types/api'

export const customers: Customer[] = [
  {
    customer_id: 'CUST-001',
    organisation_name: 'Birchline Design Studio',
    support_email: 'it@birchline.example',
    site: 'Studio Office',
  },
  {
    customer_id: 'CUST-002',
    organisation_name: 'West Quay Accounting',
    support_email: 'it@westquay.example',
    site: 'Central Office',
  },
  {
    customer_id: 'CUST-003',
    organisation_name: 'Harbour Room Events',
    support_email: 'it@harbourroom.example',
    site: 'Event Office',
  },
]

export const laptops: Laptop[] = [
  {
    device_id: 'LT-1031',
    customer_id: 'CUST-001',
    manufacturer: 'Dell',
    model: 'Latitude 5450',
    serial_number: 'EI-SAMPLE-1031',
    operating_system: 'Windows 11 Pro',
    site: 'Studio Office',
    status: 'active',
  },
  {
    device_id: 'LT-1032',
    customer_id: 'CUST-001',
    manufacturer: 'Lenovo',
    model: 'ThinkPad T14',
    serial_number: 'EI-SAMPLE-1032',
    operating_system: 'Windows 11 Pro',
    site: 'Studio Office',
    status: 'active',
  },
  {
    device_id: 'LT-1033',
    customer_id: 'CUST-001',
    manufacturer: 'HP',
    model: 'EliteBook 840',
    serial_number: 'EI-SAMPLE-1033',
    operating_system: 'Windows 11 Pro',
    site: 'Studio Office',
    status: 'retired',
  },
  {
    device_id: 'LT-1034',
    customer_id: 'CUST-001',
    manufacturer: 'Lenovo',
    model: 'ThinkPad T14',
    serial_number: 'EI-SAMPLE-1034',
    operating_system: 'Windows 11 Pro',
    site: 'Studio Office',
    status: 'active',
  },
  {
    device_id: 'LT-1041',
    customer_id: 'CUST-002',
    manufacturer: 'Dell',
    model: 'Latitude 5450',
    serial_number: 'EI-SAMPLE-1041',
    operating_system: 'Windows 11 Pro',
    site: 'Central Office',
    status: 'active',
  },
  {
    device_id: 'LT-1042',
    customer_id: 'CUST-002',
    manufacturer: 'Dell',
    model: 'Latitude 5450',
    serial_number: 'EI-SAMPLE-1042',
    operating_system: 'Windows 11 Pro',
    site: 'Central Office',
    status: 'in_repair',
  },
  {
    device_id: 'LT-1043',
    customer_id: 'CUST-002',
    manufacturer: 'Lenovo',
    model: 'ThinkPad L14',
    serial_number: 'EI-SAMPLE-1043',
    operating_system: 'Windows 11 Pro',
    site: 'Central Office',
    status: 'active',
  },
  {
    device_id: 'LT-1044',
    customer_id: 'CUST-002',
    manufacturer: 'HP',
    model: 'EliteBook 840',
    serial_number: 'EI-SAMPLE-1044',
    operating_system: 'Windows 11 Pro',
    site: 'Central Office',
    status: 'active',
  },
  {
    device_id: 'LT-1051',
    customer_id: 'CUST-003',
    manufacturer: 'Lenovo',
    model: 'ThinkPad L14',
    serial_number: 'EI-SAMPLE-1051',
    operating_system: 'Windows 11 Pro',
    site: 'Event Office',
    status: 'active',
  },
  {
    device_id: 'LT-1052',
    customer_id: 'CUST-003',
    manufacturer: 'Dell',
    model: 'Latitude 5440',
    serial_number: 'EI-SAMPLE-1052',
    operating_system: 'Windows 11 Pro',
    site: 'Event Office',
    status: 'active',
  },
  {
    device_id: 'LT-1053',
    customer_id: 'CUST-003',
    manufacturer: 'HP',
    model: 'EliteBook 840',
    serial_number: 'EI-SAMPLE-1053',
    operating_system: 'Windows 11 Pro',
    site: 'Event Office',
    status: 'active',
  },
  {
    device_id: 'LT-1054',
    customer_id: 'CUST-003',
    manufacturer: 'Lenovo',
    model: 'ThinkPad L14',
    serial_number: 'EI-SAMPLE-1054',
    operating_system: 'Ubuntu 24.04 LTS',
    site: 'Event Office',
    status: 'active',
  },
]

export const tickets: Ticket[] = [
  {
    ticket_id: 'HD-206',
    customer_id: 'CUST-001',
    device_id: 'LT-1032',
    opened_at: '2026-10-28T09:15:00+02:00',
    title: 'External screen stays blank',
    description: 'Display worked when connected directly to the laptop.',
    status: 'resolved',
    resolution: 'Replaced the display cable between the dock and monitor.',
  },
  {
    ticket_id: 'HD-210',
    customer_id: 'CUST-003',
    device_id: null,
    opened_at: '2026-11-03T10:10:00+02:00',
    title: 'Sign-in problem after a phone change',
    description: 'Employee could not use their previous authentication method.',
    status: 'resolved',
    resolution: 'Transferred the case to the account support team, which restored access after identity verification.',
  },
  {
    ticket_id: 'HD-214',
    customer_id: 'CUST-002',
    device_id: 'LT-1043',
    opened_at: '2026-11-09T13:20:00+02:00',
    title: 'USB-C dock disconnects',
    description: 'Keyboard and monitor disconnected when the dock cable moved.',
    status: 'resolved',
    resolution: 'Confirmed the issue with a second dock and replaced the faulty dock.',
  },
  {
    ticket_id: 'HD-218',
    customer_id: 'CUST-002',
    device_id: 'LT-1042',
    opened_at: '2026-11-13T14:05:00+02:00',
    title: 'Laptop will not start',
    description: 'No startup screen and no charging light when docked.',
    status: 'resolved',
    resolution: 'Tested with an approved charger directly. The laptop charged and started. A replacement dock cable resolved the original issue.',
  },
  {
    ticket_id: 'HD-220',
    customer_id: 'CUST-003',
    device_id: 'LT-1051',
    opened_at: '2026-11-16T11:45:00+02:00',
    title: 'Loan laptop setup',
    description: 'The assigned laptop was sent for warranty service.',
    status: 'resolved',
    resolution: 'A loan was approved during staffed hours and returned on the agreed date.',
  },
  {
    ticket_id: 'HD-221',
    customer_id: 'CUST-001',
    device_id: null,
    opened_at: '2026-11-17T08:50:00+02:00',
    title: 'New starter cannot sign in',
    description: 'New employee cannot access the support portal.',
    status: 'resolved',
    resolution: 'Account support corrected the account assignment.',
  },
  {
    ticket_id: 'HD-223',
    customer_id: 'CUST-003',
    device_id: 'LT-1054',
    opened_at: '2026-11-18T15:30:00+02:00',
    title: 'Wi-Fi drops in meeting room',
    description: 'Connection is stable at the desk but drops in a meeting room.',
    status: 'open',
    resolution: null,
  },
  {
    ticket_id: 'HD-226',
    customer_id: 'CUST-001',
    device_id: 'LT-1031',
    opened_at: '2026-11-19T10:40:00+02:00',
    title: 'Laptop charging is intermittent',
    description: 'Charger connects intermittently at the laptop port.',
    status: 'resolved',
    resolution: 'Confirmed the fault with a second compatible charger and scheduled a hardware inspection.',
  },
  {
    ticket_id: 'HD-230',
    customer_id: 'CUST-002',
    device_id: 'LT-1042',
    opened_at: '2026-11-20T17:30:00+02:00',
    title: 'Laptop fails on Friday evening',
    description: 'Laptop stays off with an approved charger connected directly. Customer needs a loan laptop for Monday morning. No loan unit has been allocated.',
    status: 'open',
    resolution: null,
  },
]

/** Validity on a given date. valid_until is inclusive, as in docs/api.md. */
function validity(validFrom: string, validUntil: string, today: string): AgreementValidity {
  if (today < validFrom) return 'upcoming'
  if (today > validUntil) return 'expired'
  return 'current'
}

/** Today's date in Helsinki as YYYY-MM-DD. */
function todayInHelsinki(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Helsinki',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export const agreements: Agreement[] = [
  {
    agreement_id: 'AGR-001-2026',
    customer_id: 'CUST-001',
    title: 'Standard IT support',
    support_plan: 'Standard',
    valid_from: '2026-01-01',
    valid_until: '2026-12-31',
    validity: validity('2026-01-01', '2026-12-31', todayInHelsinki()),
    loan_coverage: 'none',
    pdf_url: '/api/agreements/AGR-001-2026/pdf',
  },
  {
    agreement_id: 'AGR-002-2026A',
    customer_id: 'CUST-002',
    title: 'Business IT support',
    support_plan: 'Business',
    valid_from: '2026-01-01',
    valid_until: '2026-09-30',
    validity: validity('2026-01-01', '2026-09-30', todayInHelsinki()),
    loan_coverage: 'on_request',
    pdf_url: '/api/agreements/AGR-002-2026A/pdf',
  },
  {
    agreement_id: 'AGR-002-2026B',
    customer_id: 'CUST-002',
    title: 'Premium IT support',
    support_plan: 'Premium',
    valid_from: '2026-10-01',
    valid_until: '2027-09-30',
    validity: validity('2026-10-01', '2027-09-30', todayInHelsinki()),
    loan_coverage: 'included',
    pdf_url: '/api/agreements/AGR-002-2026B/pdf',
  },
  {
    agreement_id: 'AGR-003-2026',
    customer_id: 'CUST-003',
    title: 'Business IT support',
    support_plan: 'Business',
    valid_from: '2026-03-01',
    valid_until: '2027-02-28',
    validity: validity('2026-03-01', '2027-02-28', todayInHelsinki()),
    loan_coverage: 'on_request',
    pdf_url: '/api/agreements/AGR-003-2026/pdf',
  },
]

export const guides: Guide[] = [
  {
    guide_id: 'GUIDE-103',
    title: 'After-hours support',
    version: '1.0',
    status: 'published',
    effective_from: '2026-10-01',
    effective_until: null,
    body_md: `## Check the agreement
The Service Desk is staffed from 08:00 to 16:00 on weekdays in Europe/Helsinki. The current customer agreement determines which requests qualify for duty technician handling.

## Escalate eligible cases
Use the internal duty queue. Include the customer ID, device ID if applicable, current impact, callback details and checks already completed. Record who accepted the handover. If the contract directs the case to the next business day, leave a handover note.
`,
  },
  {
    guide_id: 'GUIDE-104',
    title: 'Device replacement checklist',
    version: '1.0',
    status: 'published',
    effective_from: '2026-10-15',
    effective_until: null,
    body_md: `## Before the exchange
Verify the customer's authorisation and check the old and replacement device IDs. Confirm that the approved setup and required applications are ready.

## At handover
Ask the user to confirm that they can sign in and open a work application. Record the exchange and update the asset status. If this is a temporary device, follow the [loan device policy](/guides/GUIDE-101).
`,
  },
  {
    guide_id: 'GUIDE-102',
    title: 'Laptop will not start',
    version: '1.0',
    status: 'published',
    effective_from: '2026-10-19',
    effective_until: null,
    body_md: `## Check power
Ask whether lights or a startup screen appear. If equipment is undamaged and safe to handle, disconnect the dock and external accessories. Try the approved charger directly in a known working power outlet.

## Choose the next step
If the laptop still shows no signs of power, record the checks and open a hardware repair request. Check the customer agreement and follow the [loan device policy](/guides/GUIDE-101) if a loan may be needed.
`,
  },
  {
    guide_id: 'GUIDE-101',
    title: 'Loan device policy',
    version: '2.0',
    status: 'published',
    effective_from: '2026-11-16',
    effective_until: null,
    body_md: `## Eligibility and stock
Check the current support agreement before offering a loan laptop. Confirm stock with the Service Desk or duty technician before promising a unit. An inventory snapshot shows the last recorded status.

## Pickup and return
The current pickup point is **Office B**. Standard pickup hours are Monday to Friday, 08:00–16:00 Europe/Helsinki time. The duty technician can confirm a separate handover arrangement where the agreement permits it. Record the loan unit ID, issue time and agreed return date in the ticket.

## After hours
Follow the [after-hours procedure](/guides/GUIDE-103).
`,
  },
  {
    guide_id: 'GUIDE-106',
    title: 'Sign-in and MFA problems',
    version: '1.0',
    status: 'published',
    effective_from: '2026-10-20',
    effective_until: null,
    body_md: `## Identify the issue
Record the affected service and the exact error message. Check whether the user can access other services and whether their authentication method has changed.

## Route the case
Follow the organisation's identity verification procedure before requesting changes. Route verified account recovery requests to Account Support and record the outcome in the ticket.
`,
  },
  {
    guide_id: 'GUIDE-105',
    title: 'Ticket priority and handover',
    version: '1.0',
    status: 'published',
    effective_from: '2026-10-20',
    effective_until: null,
    body_md: `## Record the impact
Record the number of affected users, the work that is blocked and whether an alternative device is available. Use the customer agreement and the [after-hours procedure](/guides/GUIDE-103) to choose the next owner.

## Close the handover
Record actions already taken, the next action, the responsible team and the expected follow-up time. Distinguish a confirmed booking from an availability check.
`,
  },
]
