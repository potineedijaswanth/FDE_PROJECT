import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SignIn } from './sign-in';

describe('SignIn', () => {
  let fixture: ComponentFixture<SignIn>;
  let http: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    router = jasmine.createSpyObj('Router', ['navigateByUrl']);
    router.navigateByUrl.and.resolveTo(true);
    await TestBed.configureTestingModule({
      imports: [SignIn],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SignIn);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('asks for both fields and does not call login when they are empty', () => {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Enter both your email and password.');
    http.expectNone('/playclay-auth');
  });

  it('shows a neutral failure and stays on the page when the account is rejected', () => {
    fixture.componentInstance.form.setValue({ username: 'nobody@example.com', password: 'secret' });
    fixture.componentInstance.submit();

    http.expectOne('/playclay-auth').flush({ statusCode: 1002, statusDescription: 'User not found.' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sign-in failed.');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).not.toContain('Forgot Password');
  });

  it('opens the leads list after a successful sign-in', () => {
    fixture.componentInstance.form.setValue({ username: 'rep@example.com', password: 'secret' });
    fixture.componentInstance.submit();

    http.expectOne('/playclay-auth').flush({
      statusCode: 1000,
      statusDescription: 'Success',
      cognitoToken: 'session-token',
      organizationId: 'org-1',
    });

    expect(router.navigateByUrl).toHaveBeenCalledWith('/leads');
  });
});
