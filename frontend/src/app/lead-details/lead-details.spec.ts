import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { LeadDetailsPage } from './lead-details';

describe('LeadDetailsPage', () => {
  let fixture: ComponentFixture<LeadDetailsPage>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LeadDetailsPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ id: 'lead-1' })) },
        },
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

    fixture = TestBed.createComponent(LeadDetailsPage);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('shows the activity description and places Lead Analyser beside the owner', () => {
    fixture.detectChanges();
    flushLead({
      statusCode: 1000,
      records: [
        {
          activity_type: 'Call',
          description: 'Connect next week',
          created_date: '2026-12-16T10:00:00.000Z',
        },
      ],
    });
    fixture.detectChanges();

    const side = fixture.nativeElement.querySelector('.side') as HTMLElement;
    expect(side.children[0].textContent).toContain('Lead Analyser');
    expect(side.children[1].classList.contains('owner')).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Sam Draft');
    expect(fixture.nativeElement.querySelector('.description').textContent).toContain('Connect next week');
    expect(fixture.nativeElement.textContent).not.toContain('Log activity');
    expect(fixture.nativeElement.textContent).not.toContain('New quote');
    expect(fixture.nativeElement.textContent).not.toContain('Convert');
    expect(fixture.nativeElement.textContent).not.toContain('owner@example.com');
  });

  it('says the lead is not available and hides lead fields when the lead is missing', () => {
    fixture.detectChanges();
    http.expectOne((call) => call.url === '/playclay-activity').flush({ statusCode: 1000, records: [] });
    http.expectOne((call) => call.url === '/playclay-leads').flush({ statusCode: 1002, records: [] });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('The lead is not available');
    expect(fixture.nativeElement.textContent).not.toContain('Sam Draft');
    expect(fixture.nativeElement.querySelector('.analyse')).toBeNull();
  });

  it('keeps the lead visible when activities cannot be loaded', () => {
    fixture.detectChanges();
    http
      .expectOne((call) => call.url === '/playclay-activity')
      .flush('unavailable', { status: 500, statusText: 'Server Error' });
    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      records: [leadRecord()],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sam Draft');
    expect(fixture.nativeElement.textContent).toContain('Activity could not be loaded');
    expect(fixture.nativeElement.textContent).not.toContain('No activity');
  });

  function flushLead(activities: object): void {
    http.expectOne((call) => call.url === '/playclay-activity').flush(activities);
    http.expectOne((call) => call.url === '/playclay-leads').flush({
      statusCode: 1000,
      records: [leadRecord()],
    });
  }
});

function leadRecord() {
  return {
    _id: 'lead-1',
    lead_name: 'Sam Draft',
    company: 'Northwind',
    email: '',
    phone: '',
    lead_source: '',
    lead_status: 'New',
    owner: [{ owner_name: 'Jordan Hale' }],
    ownerName: 'owner@example.com',
    created_date: '2026-12-15T15:18:33.597Z',
  };
}
