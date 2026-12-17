import { DestroyRef, Component, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { ActionDecision, LeadSession } from '../core/lead-session';
import { LeadService } from '../core/lead.service';
import { LeadDetails } from '../core/models';
import { AiAnalysisService } from './ai-analysis.service';
import { aiBrief, applyAi, failedAi, loadingAi } from './ai-brief';
import { AnalysisView, buildAnalysis } from './analysis-view';
import { SUMMARY_MAX_WORDS } from './rules-v1';

@Component({
  selector: 'app-lead-analysis',
  imports: [RouterLink],
  templateUrl: './analysis.html',
  styleUrl: './analysis.scss',
})
export class LeadAnalysisPage implements OnInit {
  readonly loading = signal(true);
  readonly unavailable = signal(false);
  readonly view = signal<AnalysisView | null>(null);
  readonly decision = signal<ActionDecision | ''>('');
  readonly summaryLimit = SUMMARY_MAX_WORDS;

  private leadId = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly leads: LeadService,
    private readonly session: LeadSession,
    private readonly ai: AiAnalysisService,
    private readonly destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id') ?? '';
          this.leadId = id;
          this.decision.set(this.session.decision(id));
          const passed = passedLead(id) ?? this.session.read(id);
          if (passed) {
            return of(passed);
          }
          if (!id) {
            this.loading.set(false);
            this.unavailable.set(true);
            this.view.set(null);
            return of(null);
          }
          this.loading.set(true);
          this.unavailable.set(false);
          this.view.set(null);
          return this.leads.details(id).pipe(
            catchError(() => {
              this.loading.set(false);
              this.unavailable.set(true);
              this.view.set(null);
              return of(null);
            }),
          );
        }),
        switchMap((lead) => this.generate(lead)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((view) => {
        if (view) {
          this.view.set(view);
        }
      });
  }

  private generate(lead: LeadDetails | null) {
    if (!lead) {
      return of(null);
    }
    this.loading.set(false);
    this.unavailable.set(false);
    this.session.save(lead);
    const waiting = loadingAi(buildAnalysis(lead));
    this.view.set(waiting);
    return this.ai.generate(aiBrief(lead, waiting)).pipe(
      map((result) => applyAi(waiting, lead, result)),
      catchError(() => of(failedAi(waiting))),
    );
  }

  choose(decision: ActionDecision): void {
    if (!this.leadId) {
      return;
    }
    this.session.decide(this.leadId, decision);
    this.decision.set(decision);
  }
}

function passedLead(id: string): LeadDetails | null {
  const state = history.state as { lead?: Partial<LeadDetails> } | null;
  const lead = state?.lead;
  if (!lead || lead.id !== id || typeof lead.name !== 'string' || !Array.isArray(lead.activities)) {
    return null;
  }
  return {
    id: lead.id,
    name: lead.name,
    company: lead.company ?? '',
    email: lead.email ?? '',
    phone: lead.phone ?? '',
    source: lead.source ?? '',
    status: lead.status ?? '',
    owner: lead.owner ?? '',
    createdDate: lead.createdDate ?? '',
    jobTitle: lead.jobTitle ?? '',
    industry: lead.industry ?? '',
    employeeCount: lead.employeeCount ?? '',
    region: lead.region ?? '',
    enquirySource: lead.enquirySource ?? '',
    leadSource: lead.leadSource ?? '',
    rating: lead.rating ?? '',
    activities: lead.activities.map((item) => ({
      title: item?.title ?? '',
      description: item?.description ?? '',
      date: item?.date ?? '',
    })),
    activitiesLoaded: lead.activitiesLoaded === true,
    activitiesError: lead.activitiesError ?? '',
  };
}
