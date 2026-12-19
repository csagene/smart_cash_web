import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AmlKycScreenRequest,
  AmlKycScreeningEntity,
  ApiResponse,
  AuditIntegrityResponse,
  AuditLogEntity,
  ConfirmOtpResponse,
  CreateAgentRequest,
  CreateDisbursementRequest,
  CreditApplicationEntity,
  DisbursementEntity,
  DocumentSubmissionEntity,
  DocumentType,
  FaeLookupResponse,
  RateParameterEntity,
  RequestOtpResponse,
  ScvdFixationOrderDto,
  SimulationRequest,
  SimulationResponse,
  SubmitCreditRequest,
  SupportAgentEntity,
  UpdateRateRequest,
  WebBiometricVerifyResponse,
} from '../models/smart-cash-api.models';
import { ApiClientService } from './api-client.service';

/**
 * Serviço central de integração real com todos os microsserviços via `smart-gateway` (:8080).
 * Zero mocks: cada método executa uma chamada HTTP real aos controladores Spring Boot.
 */
@Injectable({ providedIn: 'root' })
export class SmartCashApiService {
  private readonly api = inject(ApiClientService);

  // --- 1. smart-auth: Identidade & SCVD ---
  lookupFaeByNuit(nuit: string): Observable<ApiResponse<FaeLookupResponse>> {
    return this.api.get<FaeLookupResponse>(`/identity/fae/${encodeURIComponent(nuit.trim())}`);
  }

  listScvdFixationsByNuit(nuit: string): Observable<ApiResponse<ScvdFixationOrderDto[]>> {
    return this.api.get<ScvdFixationOrderDto[]>(
      `/identity/scvd/fixations/${encodeURIComponent(nuit.trim())}`
    );
  }

  // --- 2. smart-auth: Agentes de Suporte ---
  listAgents(): Observable<ApiResponse<SupportAgentEntity[]>> {
    return this.api.get<SupportAgentEntity[]>('/agents');
  }

  createAgent(req: CreateAgentRequest): Observable<ApiResponse<SupportAgentEntity>> {
    return this.api.post<SupportAgentEntity>('/agents', req);
  }

  revokeAgent(agentCode: string): Observable<ApiResponse<SupportAgentEntity>> {
    return this.api.patch<SupportAgentEntity>(`/agents/${encodeURIComponent(agentCode)}/revoke`);
  }

  // --- 3. smart-credit: Simulador, Taxas e Pedidos de Crédito ---
  simulateCredit(req: SimulationRequest): Observable<ApiResponse<SimulationResponse>> {
    return this.api.post<SimulationResponse>('/simulations', req);
  }

  updateRates(req: UpdateRateRequest): Observable<ApiResponse<RateParameterEntity>> {
    return this.api.put<RateParameterEntity>('/simulations/rates', req);
  }

  listCredits(): Observable<ApiResponse<CreditApplicationEntity[]>> {
    return this.api.get<CreditApplicationEntity[]>('/credits');
  }

  submitCredit(
    req: SubmitCreditRequest,
    idempotencyKey: string = crypto.randomUUID()
  ): Observable<ApiResponse<CreditApplicationEntity>> {
    return this.api.post<CreditApplicationEntity>('/credits', req, {
      'Idempotency-Key': idempotencyKey,
    });
  }

  confirmPhysicalGuarantee(
    applicationId: string
  ): Observable<ApiResponse<CreditApplicationEntity>> {
    return this.api.patch<CreditApplicationEntity>(
      `/credits/${encodeURIComponent(applicationId)}/confirm-physical-guarantee`
    );
  }

  // --- 4. smart-credit: AML/KYC & GED Documental ---
  screenAmlKyc(req: AmlKycScreenRequest): Observable<ApiResponse<AmlKycScreeningEntity>> {
    return this.api.post<AmlKycScreeningEntity>('/compliance/aml-kyc/screen', req);
  }

  listAmlHistory(nuit: string): Observable<ApiResponse<AmlKycScreeningEntity[]>> {
    return this.api.get<AmlKycScreeningEntity[]>(
      `/compliance/aml-kyc/${encodeURIComponent(nuit.trim())}`
    );
  }

  listDocumentsForApplication(
    applicationId: string
  ): Observable<ApiResponse<DocumentSubmissionEntity[]>> {
    return this.api.get<DocumentSubmissionEntity[]>(
      `/documents/${encodeURIComponent(applicationId)}`
    );
  }

  uploadDocumentToGed(
    applicationId: string,
    nuit: string,
    documentType: DocumentType,
    file: File
  ): Observable<ApiResponse<DocumentSubmissionEntity>> {
    const formData = new FormData();
    formData.append('applicationId', applicationId);
    formData.append('nuit', nuit);
    formData.append('documentType', documentType);
    formData.append('file', file, file.name);
    return this.api.post<DocumentSubmissionEntity>('/documents/upload', formData);
  }

  // --- 5. smart-credit: Link Seguro Web Approval (Biometria SCVD + OTP) ---
  verifyWebApprovalBiometrics(
    token: string,
    payload: { facialImageBase64: string; livenessPassed: boolean; faeNuit?: string }
  ): Observable<ApiResponse<WebBiometricVerifyResponse>> {
    return this.api.post<WebBiometricVerifyResponse>(
      `/web-approval/${encodeURIComponent(token)}/verify-biometrics`,
      payload
    );
  }

  requestWebApprovalOtp(
    token: string,
    decision: 'APPROVE' | 'REJECT'
  ): Observable<ApiResponse<RequestOtpResponse>> {
    return this.api.post<RequestOtpResponse>(
      `/web-approval/${encodeURIComponent(token)}/request-otp`,
      { decision }
    );
  }

  confirmWebApprovalOtp(
    token: string,
    otpCode: string
  ): Observable<ApiResponse<ConfirmOtpResponse>> {
    return this.api.post<ConfirmOtpResponse>(
      `/web-approval/${encodeURIComponent(token)}/confirm-otp`,
      { otpCode }
    );
  }

  // --- 6. smart-payments: Desembolsos Multi-Canal ---
  listDisbursements(): Observable<ApiResponse<DisbursementEntity[]>> {
    return this.api.get<DisbursementEntity[]>('/disbursements');
  }

  executeDisbursement(
    req: CreateDisbursementRequest,
    idempotencyKey: string = crypto.randomUUID()
  ): Observable<ApiResponse<DisbursementEntity>> {
    return this.api.post<DisbursementEntity>('/disbursements', req, {
      'Idempotency-Key': idempotencyKey,
    });
  }

  // --- 7. smart-payments: Auditoria Imutável SHA-256 ---
  listAuditLogs(): Observable<ApiResponse<AuditLogEntity[]>> {
    return this.api.get<AuditLogEntity[]>('/audit/logs');
  }

  verifyAuditIntegrity(): Observable<ApiResponse<AuditIntegrityResponse>> {
    return this.api.get<AuditIntegrityResponse>('/audit/verify-integrity');
  }

  exportAuditCsv(): Observable<Blob> {
    return this.api.getBlob('/audit/export/csv');
  }
}
