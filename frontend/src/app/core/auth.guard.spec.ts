import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom, isObservable } from 'rxjs';
import { AuthService } from './auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  it('allows a signed-in sales rep to open a protected page', async () => {
    auth.login('rep@example.com', 'secret').subscribe();
    http.expectOne('/playclay-auth').flush({
      statusCode: 1000,
      statusDescription: 'Success',
      cognitoToken: 'session-token',
      organizationId: 'org-1',
    });

    const decision = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));

    expect(decision).toBeTrue();
  });

  it('sends a signed-out visitor to the login page', async () => {
    const decision = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    expect(isObservable(decision)).toBeTrue();
    if (!isObservable(decision)) {
      return;
    }

    const target = await firstValueFrom(decision);
    expect(target).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(target as UrlTree)).toBe('/login');
  });
});
