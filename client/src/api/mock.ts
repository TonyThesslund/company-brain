import type { Agreement, Customer, Guide, Laptop, Ticket } from '../types/api'

export const customers: Customer[] = [
  {
    customer_id: 'CUST-001',
    organisation: 'Harbour Dental Clinic',
    contact_email: 'it@harbourdental.example',
    site: 'Port Office',
  },
  {
    customer_id: 'CUST-002',
    organisation: 'Coral Bay Accounting',
    contact_email: 'support@coralbay.example',
    site: 'Main Street',
  },
  {
    customer_id: 'CUST-003',
    organisation: 'Lighthouse Primary School',
    contact_email: 'admin@lighthouse.example',
    site: 'North Campus',
  },
]

export const laptops: Laptop[] = [
  {
    device_id: 'LT-1042',
    customer_id: 'CUST-002',
    manufacturer: 'Lenovo',
    model: 'ThinkPad T14',
    serial_number: 'PF3K9A2',
    operating_system: 'Windows 11 Pro',
    site: 'Main Street',
    status: 'active',
  },
  {
    device_id: 'LT-1043',
    customer_id: 'CUST-002',
    manufacturer: 'Dell',
    model: 'Latitude 5440',
    serial_number: '7HX2M13',
    operating_system: 'Windows 11 Pro',
    site: 'Main Street',
    status: 'active',
  },
  {
    device_id: 'LT-1088',
    customer_id: 'CUST-001',
    manufacturer: 'Lenovo',
    model: 'ThinkPad L14',
    serial_number: 'PF4M7B9',
    operating_system: 'Windows 11 Pro',
    site: 'Port Office',
    status: 'active',
  },
  {
    device_id: 'LT-1091',
    customer_id: 'CUST-001',
    manufacturer: 'HP',
    model: 'EliteBook 840 G10',
    serial_number: '5CG3K1Q',
    operating_system: 'Windows 11 Pro',
    site: 'Port Office',
    status: 'retired',
  },
  {
    device_id: 'LT-1077',
    customer_id: 'CUST-003',
    manufacturer: 'HP',
    model: 'ProBook 450',
    serial_number: '5CD1234XYZ',
    operating_system: 'Windows 10 Pro',
    site: 'North Campus',
    status: 'in repair',
  },
  {
    device_id: 'LT-1078',
    customer_id: 'CUST-003',
    manufacturer: 'Acer',
    model: 'TravelMate P2',
    serial_number: 'NXVB8AA',
    operating_system: 'Windows 11 Pro',
    site: 'North Campus',
    status: 'active',
  },
]

export const tickets: Ticket[] = [
  {
    ticket_id: 'TCK-2001',
    customer_id: 'CUST-002',
    device_id: 'LT-1042',
    date_opened: '2026-11-27',
    title: 'Laptop will not start',
    description: 'Power light blinks, no display output.',
    status: 'open',
    resolution: null,
  },
  {
    ticket_id: 'TCK-2002',
    customer_id: 'CUST-002',
    device_id: null,
    date_opened: '2026-10-14',
    title: 'Password reset for payroll portal',
    description: 'User locked out after too many attempts.',
    status: 'resolved',
    resolution: 'Password reset and account unlocked.',
  },
  {
    ticket_id: 'TCK-2005',
    customer_id: 'CUST-002',
    device_id: 'LT-1043',
    date_opened: '2026-12-01',
    title: 'Battery drains within an hour',
    description: 'Battery health reported at 61 percent.',
    status: 'in progress',
    resolution: null,
  },
  {
    ticket_id: 'TCK-2003',
    customer_id: 'CUST-003',
    device_id: 'LT-1077',
    date_opened: '2026-09-30',
    title: 'Cracked screen',
    description: 'Screen cracked after a fall.',
    status: 'resolved',
    resolution: 'Screen replaced.',
  },
  {
    ticket_id: 'TCK-2004',
    customer_id: 'CUST-001',
    device_id: 'LT-1088',
    date_opened: '2026-11-05',
    title: 'Docking station not detected',
    description: 'External monitors do not wake from sleep.',
    status: 'resolved',
    resolution: 'Replaced USB-C dock cable.',
  },
]

export const agreements: Agreement[] = [
  {
    agreement_id: 'AGR-001',
    customer_id: 'CUST-002',
    title: 'Premium Support Agreement',
    valid_from: '2026-01-01',
    valid_to: '2026-12-31',
  },
  {
    agreement_id: 'AGR-002',
    customer_id: 'CUST-002',
    title: 'Standard Support Agreement',
    valid_from: '2025-01-01',
    valid_to: '2025-12-31',
  },
  {
    agreement_id: 'AGR-003',
    customer_id: 'CUST-003',
    title: 'Standard Support Agreement',
    valid_from: '2026-03-01',
    valid_to: '2027-02-28',
  },
  {
    agreement_id: 'AGR-004',
    customer_id: 'CUST-001',
    title: 'Premium Support Agreement',
    valid_from: '2026-08-01',
    valid_to: '2027-07-31',
  },
]

export const guides: Guide[] = [
  {
    guide_id: 'G-001',
    title: 'After-hours support',
    version: 3,
    status: 'published',
    content: `# After-hours support

Regular support hours are Monday to Friday, 08:00 to 17:00.

## Who handles requests

Outside regular hours, the **duty technician** handles urgent requests.

1. Check the customer's support agreement for hardware cover.
2. Call the duty phone on +358 40 123 4567.
3. Log a ticket for the request.

## Loan devices

If the customer's agreement includes a loan laptop, follow the [Loan laptops](/guides/G-002) guide.
`,
  },
  {
    guide_id: 'G-002',
    title: 'Loan laptops',
    version: 2,
    status: 'published',
    content: `# Loan laptops

Some support agreements include a loan laptop while a device is being repaired.

## Before handing one out

- Confirm the agreement is valid today.
- Confirm a loan laptop is in stock.
- Record the loan in the customer's ticket.

## Returning the device

The loan device must come back within five working days of the repair being completed.

Background reading: [Example IT site](https://example.com).
`,
  },
  {
    guide_id: 'G-003',
    title: 'Printer troubleshooting',
    version: 1,
    status: 'draft',
    content: `# Printer troubleshooting

This guide is not finished yet.
`,
  },
]
