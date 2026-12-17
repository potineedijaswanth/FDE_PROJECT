import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Leads } from './leads';

describe('Leads', () => {
  let fixture: ComponentFixture<Leads>;
  let http: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    router = jasmine.createSpyObj('Router', ['navigate']);
    router.navigate.and.resolveTo(true);
    await TestBed.configureTestingModule({
      imports: [Leads],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    const auth = TestBed.inject(AuthService);
    auth.login('rep@example.com', 'secret').subscribe();
    TestBed.inject(HttpTestingController).expectOne('/playclay-auth').flush({
      statusCode: 1000,
      statusDescription: 'Success',
      cognitoToken: 'session-token',
      organizationId: 'org-1',
    });

    fixture = TestBed.createComponent(Leads);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('passes the clicked lead id to the details route', () => {
    fixture.detectChanges();
    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      total: 1,
      records: [
        {
          _id: 'lead-1',
          lead_name: 'Sam Draft',
          company: 'Northwind',
          email: '',
          phone: '',
          enquiry_source: 'Web',
          lead_status: 'New',
          owner: [{ owner_name: 'Jordan Hale' }],
          created_date: '2026-12-15T15:18:33.597Z',
        },
      ],
    });
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.lead-row').click();

    expect(router.navigate).toHaveBeenCalledWith(['/leads', 'lead-1']);
    expect(fixture.nativeElement.textContent).not.toContain('Create Lead');
    expect(fixture.nativeElement.textContent).not.toContain('Upload Leads');
    expect(fixture.nativeElement.textContent).not.toContain('Columns');
  });

  it('shows an error and no lead rows when the list cannot be loaded', () => {
    fixture.detectChanges();
    http
      .expectOne((call) => call.url === '/playclay-leads')
      .flush('unavailable', { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Leads could not be loaded');
    expect(fixture.nativeElement.querySelector('.lead-row')).toBeNull();
  });

  it('does not navigate when the lead id is missing', () => {
    fixture.componentInstance.open('');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
