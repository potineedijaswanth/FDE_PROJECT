/** ICP rules v1.0. An empty lead field is Not available. A value that is not listed is No match. */
export const RULES_VERSION = 'v1.0.0';

export interface IcpCriterion {
  criterion: string;
  weight: number;
  match: string[];
  partial: string[];
  none: string[];
}

export const ICP_CRITERIA: IcpCriterion[] = [
  {
    criterion: 'Industry',
    weight: 25,
    match: ['Wholesale/distribution', 'Manufacturing', 'Professional services', 'Financial services', 'Technology'],
    partial: ['Retail', 'Healthcare', 'Education'],
    none: ['Government', 'Non-profit', 'Personal/individual'],
  },
  {
    criterion: 'Buyer role',
    weight: 25,
    match: ['Owner', 'CEO', 'Director', 'VP', 'Head of Sales', 'CIO/IT Head'],
    partial: ['Sales Manager', 'IT Manager', 'Operations Manager'],
    none: ['Executive', 'Intern', 'Student', 'Consultant'],
  },
  {
    criterion: 'Lead source',
    weight: 20,
    match: ['Referral', 'Partner', 'Demo request'],
    partial: ['Webinar', 'Trade show', 'Web form'],
    none: ['Purchased list', 'Cold call'],
  },
  {
    criterion: 'Engagement status',
    weight: 15,
    match: ['Working', 'Contacted'],
    partial: ['Open/New'],
    none: ['Unqualified', 'Not interested'],
  },
  {
    criterion: 'Lead rating',
    weight: 15,
    match: ['Hot'],
    partial: ['Warm'],
    none: ['Cold'],
  },
];

export const RECENT_DAYS = 14;
export const ACTIVE_WINDOW_DAYS = 30;
export const DISCOVERY_WINDOW_DAYS = 7;

/** AI summary is one precise lead summary. 120 words is a hard rule. */
export const SUMMARY_MAX_WORDS = 120;
