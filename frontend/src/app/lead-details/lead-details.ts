import { DestroyRef, Component, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { of } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { LeadSession } from '../core/lead-session';
import { daysAsLead, formatDate, initials, LeadService } from '../core/lead.service';
import { ActivityItem, LeadDetails } from '../core/models';

@Component({
  selector: 'app-lead-details',
  imports: [RouterLink],
  templateUrl: './lead-details.html',
  styleUrl: './lead-details.scss',
})
export class LeadDetailsPage implements OnInit {
  readonly lead = signal<LeadDetails | null>(null);
  readonly unavailable = signal(false);
  readonly loading = signal(false);
  readonly showEmpty = signal(false);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly leadService: LeadService,
    private readonly session: LeadSession,
    private readonly destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id') ?? '';
          this.lead.set(null);
          this.unavailable.set(false);
          this.loading.set(true);
          this.showEmpty.set(false);
          return this.leadService.details(id).pipe(
            catchError(() => {
              this.unavailable.set(true);
              this.loading.set(false);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((lead) => {
        this.loading.set(false);
        this.lead.set(lead);
        if (lead) {
          this.session.save(lead);
        }
      });
  }

  initials(): string {
    return initials(this.lead()?.name ?? '');
  }

  ownerInitials(): string {
    return initials(this.lead()?.owner ?? '');
  }

  days(): string {
    return daysAsLead(this.lead()?.createdDate ?? '');
  }

  created(): string {
    return formatDate(this.lead()?.createdDate ?? '');
  }

  statusClass(status: string): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }

  openCount(): string {
    const lead = this.lead();
    if (!lead?.activitiesLoaded) {
      return '—';
    }
    return String(lead.activities.length);
  }

  lastWhen(): string {
    const lead = this.lead();
    if (!lead?.activitiesLoaded) {
      return '—';
    }
    const item = newest(lead.activities);
    if (!item) {
      return 'No activity';
    }
    return activityWhen(item);
  }

  lastTitle(): string {
    const lead = this.lead();
    if (!lead?.activitiesLoaded) {
      return lead?.activitiesError ?? '';
    }
    const item = newest(lead.activities);
    if (!item || activityWhen(item) === item.title) {
      return '';
    }
    return item.title;
  }

  activityWhen(activity: ActivityItem): string {
    return activityWhen(activity);
  }
}

function newest(activities: ActivityItem[]): ActivityItem | null {
  if (activities.length === 0) {
    return null;
  }
  const dated = activities.filter((item) => !Number.isNaN(Date.parse(item.date)));
  if (dated.length === 0) {
    return activities[0];
  }
  return dated.reduce((latest, item) => (Date.parse(item.date) > Date.parse(latest.date) ? item : latest));
}

function activityWhen(activity: ActivityItem): string {
  const parsed = Date.parse(activity.date);
  if (!activity.date || Number.isNaN(parsed)) {
    return activity.title;
  }
  const date = new Date(parsed);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  return sameDay ? 'Today' : formatDate(activity.date);
}
