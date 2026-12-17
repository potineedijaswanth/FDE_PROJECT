import { LeadDetails } from '../core/models';
import {
  capSummaryText,
  AnalysisView,
  NextPayload,
  RiskItem,
  SectionState,
  summaryWordCount,
  SummaryPayload,
} from './analysis-view';
import { SUMMARY_MAX_WORDS } from './rules-v1';

export const AI_ACTIONS = [
  'Book a discovery call',
  'Make first contact',
  'Re-engage the lead',
  'Confirm missing profile fields',
] as const;

export interface AiBrief {
  status: string;
  enquirySource: string;
  leadSource: string;
  industry: string;
  buyerRole: string;
  rating: string;
  ownerPresent: boolean;
  completeness: { filled: number; total: number; missing: string[] };
  fit: { summary: string; rows: { criterion: string; value: string; result: string }[] };
  activity: {
    loaded: boolean;
    empty: boolean;
    last30: number;
    sinceLastTouch: string;
    engagement: string;
    items: { title: string; when: string }[];
  };
}

export interface AiSummary {
  text?: string;
  source?: string;
}

export interface AiResult {
  model?: string;
  summary?: AiSummary | AiSummary[] | string;
  risks?: { title?: string; detail?: string; tone?: string }[];
  next_best_action?: { action?: string; reason?: string };
}

const SOURCE_ROOTS = ['Lead fields', 'Fit', 'Activity', 'Completeness'];

export function aiBrief(lead: LeadDetails, view: AnalysisView): AiBrief {
  const snapshot = view.snapshot.payload;
  const activity = view.activity.payload;
  return {
    status: scrub(lead.status, lead),
    enquirySource: scrub(lead.enquirySource, lead),
    leadSource: scrub(lead.leadSource, lead),
    industry: scrub(lead.industry, lead),
    buyerRole: scrub(lead.jobTitle, lead),
    rating: scrub(lead.rating, lead),
    ownerPresent: lead.owner.trim().length > 0,
    completeness: {
      filled: snapshot?.filled ?? 0,
      total: snapshot?.total ?? 0,
      missing: (snapshot?.missingNames ?? []).map((name) => scrub(name, lead)),
    },
    fit: {
      summary: scrub(view.fit.payload?.summary ?? '', lead),
      rows: (view.fit.payload?.rows ?? []).map((row) => ({
        criterion: row.criterion,
        value: scrub(row.leadValue, lead),
        result: row.result,
      })),
    },
    activity: {
      loaded: lead.activitiesLoaded,
      empty: activity?.empty ?? true,
      last30: activity?.last30 ?? 0,
      sinceLastTouch: activity?.sinceLabel ?? '',
      engagement: activity?.engagement ?? '',
      items: (activity?.items ?? []).map((item) => ({
        title: scrub(item.title, lead),
        when: item.when,
      })),
    },
  };
}

export function loadingAi(view: AnalysisView): AnalysisView {
  const waiting: SectionState<never> = {
    status: 'loading',
    message: 'Generating',
    payload: null,
  };
  return { ...view, summary: waiting, risks: waiting, next: waiting, model: '' };
}

export function failedAi(view: AnalysisView): AnalysisView {
  return {
    ...view,
    model: '',
    summary: { status: 'no_data', message: 'AI summary could not be generated.', payload: null },
    risks: { status: 'no_data', message: 'Risks and gaps could not be generated.', payload: null },
    next: { status: 'no_data', message: 'Next best action could not be generated.', payload: null },
  };
}

export function applyAi(view: AnalysisView, lead: LeadDetails, result: AiResult): AnalysisView {
  const summary = acceptedSummary(result.summary, lead);
  const risks = acceptedRisks(result.risks ?? [], lead);
  const next = acceptedAction(result.next_best_action, lead);
  return {
    ...view,
    model: (result.model ?? '').trim(),
    summary: summary
      ? { status: 'ok', message: '', payload: summary }
      : { status: 'no_data', message: 'No data is available', payload: null },
    risks:
      risks.length > 0
        ? { status: 'ok', message: '', payload: risks }
        : { status: 'no_data', message: 'No data is available', payload: null },
    next: next
      ? { status: 'ok', message: '', payload: next }
      : { status: 'no_data', message: 'No data is available', payload: null },
  };
}

function acceptedSummary(summary: AiResult['summary'], lead: LeadDetails): SummaryPayload | null {
  const item = singleSummary(summary);
  if (!item) {
    return null;
  }
  const raw = item.text ?? '';
  const source = (item.source ?? '').trim();
  const text = capSummaryText(scrub(raw, lead), SUMMARY_MAX_WORDS);
  if (!text || containsSecret(raw, lead) || !sourceAllowed(source) || hasContactPattern(text)) {
    return null;
  }
  return { text, words: summaryWordCount(text), source };
}

function singleSummary(summary: AiResult['summary']): AiSummary | null {
  if (!summary || Array.isArray(summary)) {
    return null;
  }
  if (typeof summary === 'string') {
    return { text: summary };
  }
  return summary;
}

function acceptedRisks(items: { title?: string; detail?: string; tone?: string }[], lead: LeadDetails): RiskItem[] {
  const accepted: RiskItem[] = [];
  for (const item of items) {
    const titleRaw = item.title ?? '';
    const detailRaw = item.detail ?? '';
    if (containsSecret(titleRaw, lead) || containsSecret(detailRaw, lead)) {
      continue;
    }
    const title = scrub(titleRaw, lead);
    const detail = scrub(detailRaw, lead);
    if (!title || !detail) {
      continue;
    }
    accepted.push({ tone: item.tone === 'info' ? 'info' : 'warn', title, detail });
  }
  return accepted;
}

function acceptedAction(
  action: { action?: string; reason?: string } | undefined,
  lead: LeadDetails,
): NextPayload | null {
  const name = (action?.action ?? '').trim();
  const rawReason = action?.reason ?? '';
  const reason = scrub(rawReason, lead);
  if (
    !AI_ACTIONS.includes(name as (typeof AI_ACTIONS)[number]) ||
    !reason ||
    containsSecret(rawReason, lead) ||
    hasContactPattern(reason)
  ) {
    return null;
  }
  return { action: name, reason };
}

function sourceAllowed(source: string): boolean {
  return SOURCE_ROOTS.some((root) => source === root || source.startsWith(`${root} ·`) || source.startsWith(`${root}:`));
}

export function scrub(value: string, lead: LeadDetails): string {
  let text = value ?? '';
  for (const secret of [lead.name, lead.email, lead.phone, lead.company, lead.owner]) {
    const token = secret.trim();
    if (token.length < 3) {
      continue;
    }
    text = text.replace(new RegExp(escapeRegExp(token), 'ig'), '');
  }
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsSecret(value: string, lead: LeadDetails): boolean {
  if (hasContactPattern(value)) {
    return true;
  }
  const text = value.toLowerCase();
  return [lead.name, lead.email, lead.phone, lead.company, lead.owner].some((secret) => {
    const token = secret.trim().toLowerCase();
    return token.length >= 3 && text.includes(token);
  });
}

function hasContactPattern(value: string): boolean {
  return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(value) || /\+?\d[\d\s().-]{7,}\d/.test(value);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
