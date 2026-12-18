import { presentValue } from '../core/field-value';
import { ActivityItem, LeadDetails } from '../core/models';
import {
  ACTIVE_WINDOW_DAYS,
  DISCOVERY_WINDOW_DAYS,
  ICP_CRITERIA,
  IcpCriterion,
  RECENT_DAYS,
  RULES_VERSION,
  SUMMARY_MAX_WORDS,
} from './rules-v1';

export type SectionStatus = 'ok' | 'no_data' | 'loading';
export type FitResult = 'Match' | 'Partial match' | 'No match' | 'Not available';

export interface SectionState<T> {
  status: SectionStatus;
  message: string;
  payload: T | null;
}

export interface SnapshotField {
  label: string;
  value: string;
  missing: boolean;
}

export interface SnapshotPayload {
  fields: SnapshotField[];
  percent: number;
  filled: number;
  total: number;
  missingNames: string[];
}

export interface FitRow {
  criterion: string;
  leadValue: string;
  missing: boolean;
  weight: string;
  points: string;
  result: FitResult;
}

export interface FitPayload {
  summary: string;
  rows: FitRow[];
  /** Sum of the weights of criteria with data: the score's denominator. */
  assessedWeight: string;
  earnedPoints: string;
  /** Score as a percentage, or '—' when fewer than three criteria have data. */
  score: string;
}

export interface ActivityEntry {
  title: string;
  when: string;
  recent: boolean;
}

export interface ActivityPayload {
  empty: boolean;
  last30: number;
  sinceLabel: string;
  engagement: string;
  items: ActivityEntry[];
}

export interface SummaryPayload {
  text: string;
  words: number;
  source: string;
}

export interface RiskItem {
  tone: 'warn' | 'info';
  title: string;
  detail: string;
}

export interface NextPayload {
  action: string;
  reason: string;
}

export interface AnalysisView {
  id: string;
  name: string;
  company: string;
  rulesVersion: string;
  computedLabel: string;
  snapshot: SectionState<SnapshotPayload>;
  fit: SectionState<FitPayload>;
  activity: SectionState<ActivityPayload>;
  summary: SectionState<SummaryPayload>;
  risks: SectionState<RiskItem[]>;
  next: SectionState<NextPayload>;
  model: string;
}

const NO_DATA = 'No data is available';

const COMPLETENESS: { key: keyof LeadDetails; label: string }[] = [
  { key: 'email', label: 'Email' },
  { key: 'enquirySource', label: 'Enquiry Source' },
  { key: 'rating', label: 'Rating' },
  { key: 'company', label: 'Company Name' },
  { key: 'status', label: 'Status' },
];

export function buildAnalysis(lead: LeadDetails, now = new Date()): AnalysisView {
  const snapshot = buildSnapshot(lead);
  const fit = buildFit(lead);
  const activity = buildActivity(lead, now);
  const summary = buildSummary(lead);
  const risks = buildRisks(lead, fit.payload, activity, now);
  const next = buildNext(lead, now);

  return {
    id: lead.id,
    name: lead.name,
    company: lead.company,
    rulesVersion: RULES_VERSION,
    computedLabel: formatComputed(now),
    snapshot: ok(snapshot),
    fit,
    activity,
    summary,
    risks,
    next,
    model: '',
  };
}

function buildSnapshot(lead: LeadDetails): SnapshotPayload {
  const fields = COMPLETENESS.map((item) => {
    const value = presentValue(lead[item.key]);
    return { label: item.label, value, missing: value.length === 0 };
  });
  const missingNames = fields.filter((field) => field.missing).map((field) => field.label);
  const filled = fields.length - missingNames.length;
  return {
    fields,
    percent: Math.round((filled / fields.length) * 100),
    filled,
    total: fields.length,
    missingNames,
  };
}

function buildFit(lead: LeadDetails): SectionState<FitPayload> {
  const rows = ICP_CRITERIA.map((criterion) =>
    assessCriterion(criterion, presentValue(valueFor(lead, criterion.criterion))),
  );
  const assessed = rows.filter((row) => row.result !== 'Not available');
  const unavailable = rows.filter((row) => row.result === 'Not available');
  // A Not available criterion carries no weight, so the score is earned points / assessed weight.
  const earned = assessed.reduce((total, row) => total + Number(row.points), 0);
  const weight = assessed.reduce((total, row) => total + Number(row.weight.replace('%', '')), 0);
  let summary = `Not enough data to assess fit · ICP rules ${RULES_VERSION}`;
  let score = '—';
  if (assessed.length >= 3 && weight > 0) {
    const percent = Math.round((earned / weight) * 1000) / 10;
    const label = percent >= 70 ? 'Strong fit' : percent >= 40 ? 'Medium fit' : 'Weak fit';
    score = formatPercent(percent);
    summary = `${label} (${score}) · ICP rules ${RULES_VERSION}`;
  }
  if (unavailable.length > 0) {
    summary += ` · ${unavailable.map((row) => `${row.criterion}: Not available`).join(' · ')}`;
  }
  return ok({
    summary,
    rows,
    assessedWeight: `${formatPoints(weight)}%`,
    earnedPoints: formatPoints(earned),
    score,
  });
}

function valueFor(lead: LeadDetails, criterion: string): string {
  switch (criterion) {
    case 'Industry':
      return lead.industry;
    case 'Buyer role':
      // The lead's title (see profileFrom in lead.service.ts).
      return lead.jobTitle;
    case 'Lead source':
      // Enquiry source, then lead source when the enquiry source is empty.
      return presentValue(lead.enquirySource) || presentValue(lead.leadSource);
    case 'Engagement status':
      return lead.status;
    case 'Lead rating':
      return lead.rating;
    default:
      return '';
  }
}

function assessCriterion(criterion: IcpCriterion, value: string): FitRow {
  const leadValue = value.trim();
  const weight = `${criterion.weight}%`;
  if (!leadValue) {
    // Left out of the score, so it has no weight here.
    return { criterion: criterion.criterion, leadValue: '—', missing: true, weight: '—', points: '—', result: 'Not available' };
  }
  const factor = listed(leadValue, criterion.match) ? 1 : listed(leadValue, criterion.partial) ? 0.5 : 0;
  const result: FitResult = factor === 1 ? 'Match' : factor === 0.5 ? 'Partial match' : 'No match';
  return {
    criterion: criterion.criterion,
    leadValue,
    missing: false,
    weight,
    points: formatPoints(criterion.weight * factor),
    result,
  };
}

function listed(value: string, labels: string[]): boolean {
  const text = normalize(value);
  return labels.some((label) => alternatives(label).includes(text));
}

function alternatives(label: string): string[] {
  const parts = label.split('/').map((part) => normalize(part)).filter(Boolean);
  return [...new Set([normalize(label), ...parts])];
}

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function formatPoints(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatPercent(value: number): string {
  return Number.isInteger(value) ? `${value}%` : `${value.toFixed(1)}%`;
}

function buildActivity(lead: LeadDetails, now: Date): SectionState<ActivityPayload> {
  if (!lead.activitiesLoaded) {
    return emptySection(NO_DATA);
  }
  const dated = lead.activities
    .map((item) => ({ item, age: daysSince(item.date, now) }))
    .sort((left, right) => {
      if (left.age === null && right.age === null) {
        return 0;
      }
      if (left.age === null) {
        return 1;
      }
      if (right.age === null) {
        return -1;
      }
      return left.age - right.age;
    });
  const ages = dated.map((entry) => entry.age).filter((age): age is number => age !== null);
  const newest = ages.length > 0 ? Math.min(...ages) : null;
  return ok({
    empty: lead.activities.length === 0,
    last30: ages.filter((age) => age <= ACTIVE_WINDOW_DAYS).length,
    sinceLabel: newest === null ? '—' : `${newest} d`,
    engagement: newest === null ? '' : newest <= RECENT_DAYS ? 'Warm' : 'Cool',
    items: dated.map(({ item, age }) => ({
      title: item.title || 'Activity',
      when: formatAnalysisDate(item.date),
      recent: age !== null && age <= RECENT_DAYS,
    })),
  });
}

function buildSummary(lead: LeadDetails): SectionState<SummaryPayload> {
  const status = lead.status.trim();
  const industry = lead.industry.trim();
  const role = lead.jobTitle.trim();
  const channel = lead.enquirySource.trim() || lead.leadSource.trim();
  const newest = newestFirst(lead.activities).find((item) => item.title.trim());
  let text = '';
  if (industry && role) {
    text = `${status ? `${status} ` : ''}${industry} lead, ${role}`;
  } else if (role || industry || status) {
    text = [status, industry, role].filter(Boolean).join(' ');
  }
  if (channel) {
    text += text ? `, via ${channel}` : `Lead via ${channel}`;
  }
  if (newest) {
    const when = formatAnalysisDate(newest.date);
    const touch = when ? `${newest.title.trim()} on ${when}` : newest.title.trim();
    text += text ? `, latest ${touch}` : `Latest ${touch}`;
  }
  text = capSummaryText(text);
  if (!text) {
    return emptySection(NO_DATA);
  }
  return ok({ text, words: summaryWordCount(text), source: 'Lead fields' });
}

export function summaryWordCount(value: string): number {
  return value.trim().split(/\s+/).filter(Boolean).length;
}

export function capSummaryText(value: string, limit = SUMMARY_MAX_WORDS): string {
  const words = value.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length <= limit) {
    return words.join(' ');
  }
  return words.slice(0, limit).join(' ').replace(/[.,;:]+$/, '');
}

function buildRisks(
  lead: LeadDetails,
  fit: FitPayload | null,
  activity: SectionState<ActivityPayload>,
  now: Date,
): SectionState<RiskItem[]> {
  const items: RiskItem[] = [];
  const unavailable = fit?.rows.filter((row) => row.result === 'Not available') ?? [];
  const assessed = (fit?.rows.length ?? 0) - unavailable.length;
  if (unavailable.length > 0) {
    items.push({
      tone: 'warn',
      title: `${joinList(unavailable.map((row) => row.criterion))} not available`,
      detail: assessed < 3 ? 'Not enough data to assess fit' : 'Left out of the fit score',
    });
  }
  if (!lead.owner.trim()) {
    items.push({
      tone: 'warn',
      title: 'No owner on the lead',
      detail: 'PlayClay has no owner for this lead',
    });
  }
  if (activity.status === 'ok' && activity.payload?.empty) {
    items.push({
      tone: 'warn',
      title: 'No activity yet',
      detail: 'There is no activity on this lead',
    });
  } else if (activity.status === 'ok' && activity.payload) {
    const age = daysSince(newestFirst(lead.activities)[0]?.date ?? '', now);
    if (age !== null && age > RECENT_DAYS) {
      items.push({
        tone: 'warn',
        title: 'Stalled engagement',
        detail: `No activity for ${age} days`,
      });
    }
  }
  return ok(items);
}

function buildNext(lead: LeadDetails, now: Date): SectionState<NextPayload> {
  if (!lead.activitiesLoaded) {
    const missing = COMPLETENESS.some((field) => !String(lead[field.key] ?? '').trim());
    return ok({
      action: missing ? 'Confirm missing profile fields' : 'Make first contact',
      reason:
        'From the agreed action list · activity history is not available, so this step uses the lead record',
    });
  }
  const newest = newestFirst(lead.activities)[0];
  if (!newest) {
    return ok({
      action: 'Make first contact',
      reason: 'From the agreed action list · there is no activity on this lead yet',
    });
  }
  const age = daysSince(newest.date, now);
  if (age !== null && age <= DISCOVERY_WINDOW_DAYS) {
    return ok({
      action: 'Book a discovery call',
      reason: `From the agreed action list · the lead had “${newest.title}” in the last 7 days`,
    });
  }
  if (age !== null && age > RECENT_DAYS) {
    return ok({
      action: 'Re-engage the lead',
      reason: `From the agreed action list · there has been no activity for ${age} days`,
    });
  }
  return ok({
    action: 'Book a discovery call',
    reason: `From the agreed action list · the last recorded activity was “${newest.title}”`,
  });
}

function newestFirst(activities: ActivityItem[]): ActivityItem[] {
  return [...activities].sort((left, right) => {
    const leftTime = Date.parse(left.date);
    const rightTime = Date.parse(right.date);
    const leftOk = !Number.isNaN(leftTime);
    const rightOk = !Number.isNaN(rightTime);
    if (!leftOk && !rightOk) {
      return 0;
    }
    if (!leftOk) {
      return 1;
    }
    if (!rightOk) {
      return -1;
    }
    return rightTime - leftTime;
  });
}

function daysSince(value: string, now: Date): number | null {
  const parsed = Date.parse(value);
  if (!value || Number.isNaN(parsed)) {
    return null;
  }
  const ms = startOfDay(now).getTime() - startOfDay(new Date(parsed)).getTime();
  return Math.max(0, Math.round(ms / 86_400_000));
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatAnalysisDate(value: string): string {
  const parsed = Date.parse(value);
  if (!value || Number.isNaN(parsed)) {
    return '';
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(parsed));
}

export function formatComputed(date: Date): string {
  const day = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const time = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${day}, ${time}`;
}

function joinList(items: string[]): string {
  if (items.length <= 1) {
    return items[0] ?? '';
  }
  if (items.length === 2) {
    return `${items[0]} and ${items[1]}`;
  }
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function ok<T>(payload: T): SectionState<T> {
  return { status: 'ok', message: '', payload };
}

function emptySection<T>(message: string): SectionState<T> {
  return { status: 'no_data', message, payload: null };
}
