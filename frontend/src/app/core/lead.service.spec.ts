import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { daysAsLead, formatDate, initials, LeadService } from './lead.service';

describe('LeadService', () => {
  let leads: LeadService;
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    leads = TestBed.inject(LeadService);
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    auth.login('rep@example.com', 'secret').subscribe();
    TestBed.inject(HttpTestingController).expectOne('/playclay-auth').flush({
      statusCode: 1000,
      statusDescription: 'Success',
      cognitoToken: 'session-token',
      organizationId: 'org-1',
    });
  });

  afterEach(() => http.verify());

  it('requests the current organisation page with the raw token', () => {
    let total = 0;
    leads.list(0, '', '').subscribe((page) => (total = page.total));

    const request = http.expectOne((call) => call.url === '/playclay-leads');
    expect(request.request.headers.get('Authorization')).toBe('session-token');
    expect(request.request.params.get('orgId')).toBe('org-1');
    expect(request.request.params.get('offset')).toBe('0');
    expect(request.request.params.get('limit')).toBe('30');
    expect(request.request.params.get('includeTotal')).toBe('true');
    request.flush({
      statusCode: 1000,
      statusDescription: 'Success',
      total: 2,
      records: [
        leadRecord('lead-1', 'Sam Draft', 'Northwind'),
        leadRecord('lead-2', 'Ada North', 'Contoso'),
      ],
    });

    expect(total).toBe(2);
  });

  it('filters the current page by name without changing the reported total', () => {
    let names: string[] = [];
    let total = 0;
    leads.list(0, 'sam', '').subscribe((page) => {
      names = page.leads.map((lead) => lead.name);
      total = page.total;
    });

    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      total: 2,
      records: [leadRecord('lead-1', 'Sam Draft', 'Northwind'), leadRecord('lead-2', 'Ada North', 'Contoso')],
    });

    expect(names).toEqual(['Sam Draft']);
    expect(total).toBe(2);
  });

  it('loads the lead and its activities together and shows the description', () => {
    let description = '';
    leads.details('lead-1').subscribe((lead) => {
      description = lead.activities[0]?.description ?? '';
      expect(lead.owner).toBe('Jordan Hale');
      expect(lead.activitiesLoaded).toBeTrue();
    });

    const leadCall = http.expectOne(
      (call) => call.url === '/playclay-leads' && call.params.get('leadId') === 'lead-1',
    );
    const activityCall = http.expectOne((call) => call.url === '/playclay-activity');
    expect(leadCall.request.params.get('limit')).toBe('1');
    expect(leadCall.request.headers.get('Authorization')).toBe('session-token');
    expect(activityCall.request.params.get('leadId')).toBe('lead-1');
    expect(activityCall.request.params.get('offset')).toBe('0');
    expect(activityCall.request.params.get('limit')).toBe('100');
    expect(activityCall.request.params.get('includeTotal')).toBe('true');

    activityCall.flush({
      statusCode: 1000,
      records: [{ activity_type: 'Call', description: '  Connect next week  ', created_date: '2026-12-16T10:00:00.000Z' }],
    });
    leadCall.flush({
      statusCode: 1000,
      records: [leadRecord('lead-1', 'Sam Draft', 'Northwind')],
    });

    expect(description).toBe('Connect next week');
  });

  it('copies profile fields that are present and leaves the rest blank', () => {
    let jobTitle = 'x';
    let industry = 'x';
    leads.details('lead-1').subscribe((lead) => {
      jobTitle = lead.jobTitle;
      industry = lead.industry;
    });

    http.expectOne((call) => call.url === '/playclay-activity').flush({ statusCode: 1000, records: [] });
    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      records: [{ ...leadRecord('lead-1', 'Sam Draft', 'Northwind'), job_title: 'Head of Operations' }],
    });

    expect(jobTitle).toBe('Head of Operations');
    expect(industry).toBe('');
  });

  it('reads the buyer role from the lead title, then cf_title', () => {
    const titles: string[] = [];
    for (const extra of [{ title: 'CEO', cf_title: 'VP', designation: 'Intern' }, { cf_title: 'VP', designation: 'Intern' }]) {
      leads.details('lead-1').subscribe((lead) => titles.push(lead.jobTitle));
      http.expectOne((call) => call.url === '/playclay-activity').flush({ statusCode: 1000, records: [] });
      http.expectOne((call) => call.url === '/playclay-leads').flush({
        statusCode: 1000,
        records: [{ ...leadRecord('lead-1', 'Sam Draft', 'Northwind'), ...extra }],
      });
    }
    expect(titles).toEqual(['CEO', 'VP']);
  });

  it('keeps enquiry source, lead source, and rating separate', () => {
    let enquirySource = '';
    let leadSource = '';
    let rating = '';
    let listedSource = '';
    leads.details('lead-1').subscribe((lead) => {
      enquirySource = lead.enquirySource;
      leadSource = lead.leadSource;
      rating = lead.rating;
      listedSource = lead.source;
    });

    http.expectOne((call) => call.url === '/playclay-activity').flush({ statusCode: 1000, records: [] });
    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      records: [
        {
          ...leadRecord('lead-1', 'Sam Draft', 'Northwind'),
          enquiry_source: 'Web form',
          lead_source: 'Webinar',
          rating: 'Hot',
          title: 'Sales Manager',
        },
      ],
    });

    expect(enquirySource).toBe('Web form');
    expect(leadSource).toBe('Webinar');
    expect(rating).toBe('Hot');
    expect(listedSource).toBe('Web form');
  });

  it('treats placeholder and non-text PlayClay values as blank', () => {
    let lead: { company: string; email: string; status: string; rating: string; enquirySource: string } | null = null;
    leads.details('lead-1').subscribe((value) => (lead = value));

    http.expectOne((call) => call.url === '/playclay-activity').flush({ statusCode: 1000, records: [] });
    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      records: [
        {
          ...leadRecord('lead-1', 'Sam Draft', 'Northwind'),
          company: 'null',
          email: ' N/A ',
          lead_status: { name: 'Working' },
          rating: '--Select--',
          enquiry_source: '-',
        },
      ],
    });

    expect(lead).toEqual(
      jasmine.objectContaining({ company: '', email: '', status: '', rating: '', enquirySource: '' }),
    );
  });

  it('keeps the lead when the activity call fails', () => {
    let message = '';
    let name = '';
    leads.details('lead-1').subscribe((lead) => {
      name = lead.name;
      message = lead.activitiesError;
    });

    http
      .expectOne((call) => call.url === '/playclay-activity')
      .flush('unavailable', { status: 500, statusText: 'Server Error' });
    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      records: [leadRecord('lead-1', 'Sam Draft', 'Northwind')],
    });

    expect(name).toBe('Sam Draft');
    expect(message).toBe('Activity could not be loaded');
  });

  it('does not return a lead when the record id does not match', () => {
    let status = 0;
    leads.details('lead-1').subscribe({ error: (error: { status: number }) => (status = error.status) });

    http.expectOne((call) => call.url === '/playclay-activity').flush({ statusCode: 1000, records: [] });
    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      records: [leadRecord('other-lead', 'Sam Draft', 'Northwind')],
    });

    expect(status).toBe(404);
  });
});

describe('lead display helpers', () => {
  it('leaves days blank when the created date is missing', () => {
    expect(daysAsLead('')).toBe('');
  });

  it('returns the original text when a date cannot be parsed', () => {
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });

  it('builds initials from the first two name parts', () => {
    expect(initials('Sam Draft')).toBe('SD');
  });
});

function leadRecord(id: string, name: string, company: string) {
  return {
    _id: id,
    lead_name: name,
    company,
    email: '',
    phone: '',
    lead_source: '',
    lead_status: 'New',
    owner: [{ owner_name: 'Jordan Hale', owner_username: 'owner@example.com' }],
    ownerName: 'owner@example.com',
    created_date: '2026-12-15T15:18:33.597Z',
  };
}
