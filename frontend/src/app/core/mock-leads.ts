import { ActivityItem, LeadListItem } from './models';

const owners = ['Avery Cole', 'Jordan Hale', 'Riley Quinn'];
const companies = ['Northwind', 'Contoso', 'Fabrikam', 'Adventure Works', 'Litware'];
const statuses = ['New', 'Working', 'Contacted'];
const sources = ['Email', 'Web', 'Event', ''];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Fictional session data. Not written to disk or browser storage. */
export function buildMockLeads(): LeadListItem[] {
  const leads: LeadListItem[] = [];
  for (let i = 1; i <= 35; i++) {
    const status = statuses[i % statuses.length];
    leads.push({
      id: `lead-${pad(i)}`,
      name: `Lead ${pad(i)}`,
      company: i % 7 === 0 ? '' : companies[i % companies.length],
      email: i % 5 === 0 ? '' : `lead${pad(i)}@example.com`,
      phone: i % 4 === 0 ? '' : `+1 555 010 ${pad(i)}`,
      source: sources[i % sources.length],
      status,
      owner: i % 6 === 0 ? '' : owners[i % owners.length],
      createdDate: `2026-11-${pad((i % 27) + 1)}T10:00:00.000Z`,
    });
  }
  return leads;
}

export function mockActivities(leadId: string): ActivityItem[] {
  if (leadId === 'lead-02') {
    return [];
  }
  return [
    {
      title: 'Call',
      description: 'Introduced the team',
      date: '2026-12-16',
    },
    {
      title: 'Lead created',
      description: '',
      date: '2026-12-15',
    },
  ];
}
