import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { formatDate, LeadService } from '../core/lead.service';
import { LeadListItem } from '../core/models';

@Component({
  selector: 'app-leads',
  imports: [FormsModule],
  templateUrl: './leads.html',
  styleUrl: './leads.scss',
})
export class Leads implements OnInit {
  readonly leads = signal<LeadListItem[]>([]);
  readonly total = signal(0);
  readonly offset = signal(0);
  readonly limit = 30;
  readonly loading = signal(false);
  readonly error = signal('');
  nameQuery = '';
  companyQuery = '';

  constructor(
    private readonly leadService: LeadService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.leadService.list(this.offset(), this.nameQuery, this.companyQuery).subscribe({
      next: (page) => {
        this.leads.set(page.leads);
        this.total.set(page.total);
        this.loading.set(false);
      },
      error: () => {
        this.leads.set([]);
        this.total.set(0);
        this.loading.set(false);
        this.error.set('Leads could not be loaded');
      },
    });
  }

  search(): void {
    this.offset.set(0);
    this.load();
  }

  pageCount(): number {
    return Math.max(1, Math.ceil(this.total() / this.limit));
  }

  currentPage(): number {
    return Math.floor(this.offset() / this.limit) + 1;
  }

  goTo(page: number): void {
    const next = Math.min(Math.max(page, 1), this.pageCount());
    this.offset.set((next - 1) * this.limit);
    this.load();
  }

  open(id: string): void {
    if (!id) {
      return;
    }
    void this.router.navigate(['/leads', id]);
  }

  date(value: string): string {
    return formatDate(value);
  }

  statusClass(status: string): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }
}
