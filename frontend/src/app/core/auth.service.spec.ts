import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('stores the token in memory when PlayClay returns statusCode 1000', () => {
    let completed = false;
    auth.login('rep@example.com', 'secret').subscribe({ next: () => (completed = true) });

    const request = http.expectOne('/playclay-auth');
    expect(request.request.body).toEqual({
      userName: 'rep@example.com',
      password: 'secret',
      isEncrypted: false,
      appName: 'PlayClay',
      channel: 'Web',
    });
    request.flush({
      statusCode: 1000,
      statusDescription: 'Success',
      cognitoToken: 'session-token',
      organizationId: 'org-1',
      active: 1,
    });

    expect(completed).toBeTrue();
    expect(auth.signedIn()).toBeTrue();
    expect(auth.token()).toBe('session-token');
    expect(auth.organizationId()).toBe('org-1');
    expect(auth.authHeaders().get('Authorization')).toBe('session-token');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('reports sign-in failed when the business status is not 1000', () => {
    let status = 0;
    auth.login('nobody@example.com', 'secret').subscribe({
      error: (error: { status: number }) => (status = error.status),
    });

    http.expectOne('/playclay-auth').flush({
      statusCode: 1002,
      statusDescription: 'User not found.',
    });

    expect(status).toBe(401);
    expect(auth.signedIn()).toBeFalse();
    expect(auth.token()).toBe('');
  });

  it('reports sign-in unavailable when the login service cannot be reached', () => {
    let status = 0;
    auth.login('rep@example.com', 'secret').subscribe({
      error: (error: { status: number }) => (status = error.status),
    });

    http.expectOne('/playclay-auth').error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown' });

    expect(status).toBe(0);
    expect(auth.signedIn()).toBeFalse();
  });

  it('clears the in-memory session on logout', () => {
    auth.login('rep@example.com', 'secret').subscribe();
    http.expectOne('/playclay-auth').flush({
      statusCode: 1000,
      statusDescription: 'Success',
      cognitoToken: 'session-token',
      organizationId: 'org-1',
    });

    auth.logout();

    expect(auth.signedIn()).toBeFalse();
    expect(auth.token()).toBe('');
    expect(auth.organizationId()).toBe('');
  });
});
