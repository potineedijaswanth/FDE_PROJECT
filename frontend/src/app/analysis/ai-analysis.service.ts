import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AiBrief, AiResult } from './ai-brief';

@Injectable({ providedIn: 'root' })
export class AiAnalysisService {
  constructor(private readonly http: HttpClient) {}

  generate(brief: AiBrief): Observable<AiResult> {
    return this.http.post<AiResult>(environment.aiUrl, brief);
  }
}
