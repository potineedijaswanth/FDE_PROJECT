import { Injectable } from '@angular/core';
import { LeadDetails } from './models';

export type ActionDecision = 'accepted' | 'dismissed';

/** Session-only handoff from Lead Details to Lead Analysis. Not browser storage. */
@Injectable({ providedIn: 'root' })
export class LeadSession {
  private readonly leads = new Map<string, LeadDetails>();
  private readonly decisions = new Map<string, ActionDecision>();

  save(lead: LeadDetails): void {
    this.leads.set(lead.id, cloneLead(lead));
  }

  read(id: string): LeadDetails | null {
    const lead = this.leads.get(id);
    return lead ? cloneLead(lead) : null;
  }

  decide(id: string, decision: ActionDecision): void {
    this.decisions.set(id, decision);
  }

  decision(id: string): ActionDecision | '' {
    return this.decisions.get(id) ?? '';
  }

  clear(): void {
    this.leads.clear();
    this.decisions.clear();
  }
}

function cloneLead(lead: LeadDetails): LeadDetails {
  return {
    ...lead,
    activities: lead.activities.map((item) => ({ ...item })),
  };
}
