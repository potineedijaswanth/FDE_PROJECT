import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { LeadSession } from './lead-session';

interface PlayClayLoginResponse {
  statusCode: number;
  statusDescription: string;
  cognitoToken?: string;
  organizationId?: string;
  active?: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly signedIn = signal(false);
  private accessToken = '';
  private orgId = '';

  constructor(
    private readonly http: HttpClient,
    private readonly leads: LeadSession,
  ) {}

  login(username: string, password: string): Observable<void> {
    const body = {
      userName: username,
      password: password,
      isEncrypted: false,
      appName: 'PlayClay',
      channel: 'Web',
    };

    return this.http.post<PlayClayLoginResponse>(environment.loginUrl, body).pipe(
      map((response) => {
        if (response.statusCode !== 1000 || !response.cognitoToken || !response.organizationId) {
          throw { status: 401 };
        }
        this.accessToken = response.cognitoToken;
        this.orgId = response.organizationId;
        this.signedIn.set(true);
      }),
      catchError((error: HttpErrorResponse | { status?: number }) => {
        const status = error.status ?? 0;
        if (status === 401 || status === 400) {
          return throwError(() => ({ status: 401 }));
        }
        return throwError(() => ({ status: status === 0 ? 0 : status }));
      }),
    );
  }

  restore(): Observable<boolean> {
    return new Observable((subscriber) => {
      subscriber.next(this.signedIn());
      subscriber.complete();
    });
  }

  logout(): void {
    this.accessToken = '';
    this.orgId = '';
    this.signedIn.set(false);
    this.leads.clear();
  }

  token(): string {
    return this.accessToken;
  }

  organizationId(): string {
    return this.orgId;
  }

  authHeaders(): HttpHeaders {
    return new HttpHeaders({ Authorization: this.accessToken });
  }
}

function encodePassword(password: string): string {
  try {
    return btoa(password);
  } catch {
    const bytes = new TextEncoder().encode(password);
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return btoa(binary);
  }
}
