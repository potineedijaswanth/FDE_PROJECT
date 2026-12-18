import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { forkJoin, Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { presentValue } from './field-value';
import { ActivityItem, LeadDetails, LeadListItem, LeadPage } from './models';

const PAGE_SIZE = 30;

interface PlayClayLead {
  _id?: string;
  lead_name?: string;
  first_name?: string;
  last_name?: string;
  company?: string;
  email?: string;
  phone?: string | number;
  mobile_phone?: string | number;
  lead_source?: string;
  enquiry_source?: string;
  lead_status?: string;
  owner?: { owner_name?: string }[];
  ownerName?: string;
  created_date?: string;
  job_title?: string;
  title?: string;
  cf_title?: string;
  designation?: string;
  industry?: string;
  rating?: string;
  lead_rating?: string;
  employee_count?: string | number;
  employees?: string | number;
  no_of_employees?: string | number;
  region?: string;
  country?: string;
}

interface LeadProfile {
  jobTitle: string;
  industry: string;
  employeeCount: string;
  region: string;
  enquirySource: string;
  leadSource: string;
  rating: string;
}

interface PlayClayActivity {
  subject?: string;
  title?: string;
  activity_type?: string;
  description?: string;
  created_date?: string;
  date?: string;
  activity_date?: string;
}

interface PlayClayEnvelope {
  statusCode?: number;
  records?: PlayClayLead[];
  total?: number;
}

interface PlayClayActivityEnvelope {
  statusCode?: number;
  records?: PlayClayActivity[];
}

@Injectable({ providedIn: 'root' })
export class LeadService {
  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService,
  ) {}

  list(offset: number, name: string, company: string): Observable<LeadPage> {
    const params = new HttpParams()
      .set('orgId', this.auth.organizationId())
      .set('offset', String(offset))
      .set('limit', String(PAGE_SIZE))
      .set('includeTotal', 'true')
      .set('leadStage', '')
      .set('enquiryCategory', '')
      .set('enquirySource', '')
      .set('leadStatus', '')
      .set('startDate', '')
      .set('endDate', '');

    return this.http
      .get<PlayClayEnvelope>(environment.leadsUrl, {
        params,
        headers: this.auth.authHeaders(),
      })
      .pipe(
        map((response) => {
          if (response.statusCode !== 1000) {
            throw { status: 502 };
          }
          const leads = (response.records ?? []).map(toLead);
          return this.filterPage(
            {
              leads,
              total: response.total ?? leads.length,
              limit: PAGE_SIZE,
              offset,
            },
            name,
            company,
          );
        }),
      );
  }

  details(id: string): Observable<LeadDetails> {
    if (!id) {
      return throwError(() => ({ status: 404 }));
    }
    const headers = this.auth.authHeaders().set('Content-Type', 'application/json');
    const leadParams = new HttpParams()
      .set('orgId', this.auth.organizationId())
      .set('offset', '0')
      .set('limit', '1')
      .set('leadId', id);
    const activityParams = new HttpParams()
      .set('orgId', this.auth.organizationId())
      .set('leadId', id)
      .set('offset', '0')
      .set('limit', '100')
      .set('includeTotal', 'true');

    const leadRequest = this.http
      .get<PlayClayEnvelope>(environment.leadsUrl, { params: leadParams, headers })
      .pipe(
        map((response) => {
          const record = response.records?.[0];
          if (response.statusCode !== 1000 || !record || record._id !== id) {
            throw { status: 404 };
          }
          return { list: toLead(record), profile: profileFrom(record) };
        }),
      );

    const activityRequest = this.http
      .get<PlayClayActivityEnvelope>(environment.activityUrl, { params: activityParams, headers })
      .pipe(
        map((response) => {
          if (response.statusCode !== undefined && response.statusCode !== 1000) {
            return { records: [] as PlayClayActivity[], error: 'Activity could not be loaded' };
          }
          return { records: response.records ?? [], error: '' };
        }),
        catchError(() => of({ records: [] as PlayClayActivity[], error: 'Activity could not be loaded' })),
      );

    return forkJoin({ lead: leadRequest, activity: activityRequest }).pipe(
      map(({ lead, activity }) => toDetails(lead.list, lead.profile, activity.records, activity.error)),
    );
  }

  private filterPage(page: LeadPage, name: string, company: string): LeadPage {
    const nameQuery = name.trim().toLowerCase();
    const companyQuery = company.trim().toLowerCase();
    if (!nameQuery && !companyQuery) {
      return page;
    }
    return {
      ...page,
      leads: page.leads.filter((lead) => {
        const nameOk = !nameQuery || lead.name.toLowerCase().includes(nameQuery);
        const companyOk = !companyQuery || lead.company.toLowerCase().includes(companyQuery);
        return nameOk && companyOk;
      }),
    };
  }
}

function toLead(record: PlayClayLead): LeadListItem {
  const name =
    firstText(record.lead_name) ||
    [firstText(record.first_name), firstText(record.last_name)].filter(Boolean).join(' ');
  return {
    id: record._id ?? '',
    name,
    company: firstText(record.company),
    email: firstText(record.email),
    phone: firstText(record.phone, record.mobile_phone),
    source: firstText(record.enquiry_source, record.lead_source),
    status: firstText(record.lead_status),
    owner: firstText(record.owner?.[0]?.owner_name),
    createdDate: record.created_date ?? '',
  };
}

function profileFrom(record: PlayClayLead): LeadProfile {
  return {
    // Buyer role is the lead's title: title, then the cf_title custom field, then older names.
    jobTitle: firstText(record.title, record.cf_title, record.job_title, record.designation),
    industry: firstText(record.industry),
    employeeCount: firstText(record.employee_count, record.employees, record.no_of_employees),
    region: firstText(record.region, record.country),
    enquirySource: firstText(record.enquiry_source),
    leadSource: firstText(record.lead_source),
    rating: firstText(record.rating, record.lead_rating),
  };
}

function toDetails(
  lead: LeadListItem,
  profile: LeadProfile,
  records: PlayClayActivity[],
  error: string,
): LeadDetails {
  return {
    ...lead,
    ...profile,
    activities: error ? [] : records.map(toActivity),
    activitiesLoaded: !error,
    activitiesError: error,
  };
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    const rendered = text(value).trim();
    if (rendered) {
      return rendered;
    }
  }
  return '';
}

function toActivity(record: PlayClayActivity): ActivityItem {
  return {
    title: record.subject || record.title || record.activity_type || 'Activity',
    description: readDescription(record),
    date: record.created_date || record.date || record.activity_date || '',
  };
}

function readDescription(record: PlayClayActivity): string {
  const source = record as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(source)) {
    if (key.toLowerCase() === 'description' && typeof value === 'string') {
      return value.trim();
    }
  }
  return '';
}

/** PlayClay sends "null", "N/A", "-" and similar for empty fields: treat those as blank. */
function text(value: unknown): string {
  return presentValue(value);
}

export function daysAsLead(createdDate: string): string {
  if (!createdDate) {
    return '';
  }
  const created = new Date(createdDate);
  if (Number.isNaN(created.getTime())) {
    return '';
  }
  const ms = Date.now() - created.getTime();
  return String(Math.max(0, Math.floor(ms / 86_400_000)));
}

export function formatDate(value: string): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  });
}

export function initials(name: string): string {
  const parts = name.split(' ').filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
