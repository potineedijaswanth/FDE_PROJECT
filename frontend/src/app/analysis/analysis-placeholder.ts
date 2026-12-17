import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-analysis-placeholder',
  imports: [RouterLink],
  template: `
    <section class="page">
      <p><a routerLink="/leads">Leads</a></p>
      <h1>Lead analysis</h1>
      <p>The six analysis sections are not part of this screen yet.</p>
      <a [routerLink]="['/leads', id]">Back to lead details</a>
    </section>
  `,
  styles: `
    .page { padding: 24px; }
    a { color: #16324f; }
  `,
})
export class AnalysisPlaceholder {
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
}
