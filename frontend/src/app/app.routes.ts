import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { AnalysisPlaceholder } from './analysis/analysis-placeholder';
import { LeadDetailsPage } from './lead-details/lead-details';
import { Leads } from './leads/leads';
import { SignIn } from './sign-in/sign-in';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: SignIn },
  { path: 'leads', component: Leads, canActivate: [authGuard] },
  { path: 'leads/:id', component: LeadDetailsPage, canActivate: [authGuard] },
  { path: 'leads/:id/analysis', component: AnalysisPlaceholder, canActivate: [authGuard] },
];
