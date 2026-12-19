import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SmartCashApiService } from './smart-cash-api.service';

describe('SmartCashApiService (HTTP contract)', () => {
  let service: SmartCashApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SmartCashApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls GET /api/v1/identity/fae/{nuit} on SCVD lookup', () => {
    service.lookupFaeByNuit('104892371').subscribe();
    const req = httpMock.expectOne('http://localhost:8080/api/v1/identity/fae/104892371');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, message: 'OK', data: null, timestamp: '' });
  });

  it('sends Idempotency-Key header on POST /api/v1/disbursements', () => {
    service
      .executeDisbursement(
        {
          applicationId: 'BS-2026-001',
          faeNuit: '104892371',
          destinationHolderNuit: '104892371',
          amountMzn: 100000,
          channel: 'CONTA_BANCO_SMART',
          destinationReference: '00010482931',
        },
        'idem-key-123'
      )
      .subscribe();

    const req = httpMock.expectOne('http://localhost:8080/api/v1/disbursements');
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Idempotency-Key')).toBe('idem-key-123');
    req.flush({ success: true, message: 'OK', data: null, timestamp: '' });
  });

  it('calls PATCH /api/v1/agents/{agentCode}/revoke on 1-click revocation', () => {
    service.revokeAgent('AGT-123456').subscribe();
    const req = httpMock.expectOne('http://localhost:8080/api/v1/agents/AGT-123456/revoke');
    expect(req.request.method).toBe('PATCH');
    req.flush({ success: true, message: 'OK', data: null, timestamp: '' });
  });
});
