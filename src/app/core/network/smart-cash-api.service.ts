import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AmlKycScreenRequest,
  AmlKycScreeningEntity,
  ApiResponse,
  AuditIntegrityResponse,
  AuditLogEntity,
  BackofficeUserEntity,
  BankDecisionRequest,
  ConfirmOtpResponse,
  CreateAgentRequest,
  CreateBackofficeUserRequest,
  CreateDisbursementRequest,
  CreditApplicationEntity,
  CreditProductDto,
  CreditProductRequest,
  CreditTypeEntity,
  CreditTypeRequest,
  DisbursementEntity,
  DocumentSubmissionEntity,
  DocumentType,
  FaeLookupResponse,
  RateParameterEntity,
  RequestOtpResponse,
  ScadTokenGenerateRequest,
  ScadTokenGenerateResponse,
  ScadTokenQueryResponse,
  ScvdFixationOrderDto,
  SimulationCatalogDto,
  SimulationRequest,
  SimulationResponse,
  SubmitCreditRequest,
  SupportAgentEntity,
  UpdateBackofficeUserRequest,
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

  // --- 1B. smart-auth: Código de Crédito SCAD ---
  generateCreditCode(req: ScadTokenGenerateRequest): Observable<ApiResponse<ScadTokenGenerateResponse>> {
    return this.api.post<ScadTokenGenerateResponse>('/identity/credit-codes/generate', req);
  }

  queryCreditCode(token: string): Observable<ApiResponse<ScadTokenQueryResponse>> {
    return this.api.post<ScadTokenQueryResponse>('/identity/credit-codes/query', { token });
  }

  validateCreditCode(token: string): Observable<ApiResponse<ScadTokenQueryResponse>> {
    return this.api.post<ScadTokenQueryResponse>('/identity/credit-codes/validate', { token });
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

  // --- 2B. smart-auth: Gestão de Utilizadores Web Backoffice ---
  listUsers(): Observable<ApiResponse<BackofficeUserEntity[]>> {
    return this.api.get<BackofficeUserEntity[]>('/users');
  }

  createUser(req: CreateBackofficeUserRequest): Observable<ApiResponse<BackofficeUserEntity>> {
    return this.api.post<BackofficeUserEntity>('/users', req);
  }

  updateUser(id: number, req: UpdateBackofficeUserRequest): Observable<ApiResponse<BackofficeUserEntity>> {
    return this.api.put<BackofficeUserEntity>(`/users/${id}`, req);
  }

  toggleUserStatus(id: number, active: boolean): Observable<ApiResponse<BackofficeUserEntity>> {
    return this.api.patch<BackofficeUserEntity>(`/users/${id}/status`, { active });
  }

  resetUserPassword(id: number, newPassword: string): Observable<ApiResponse<Record<string, unknown>>> {
    return this.api.patch<Record<string, unknown>>(`/users/${id}/reset-password`, { newPassword });
  }

  // --- 2C. smart-credit: Parametrização Banco Smart (Tipos e Produtos) ---
  getSimulationCatalog(): Observable<ApiResponse<SimulationCatalogDto>> {
    return this.api.get<SimulationCatalogDto>('/simulations/parameters');
  }

  listCreditTypes(includeInactive = true): Observable<ApiResponse<CreditTypeEntity[]>> {
    return this.api.get<CreditTypeEntity[]>(`/credit-types?includeInactive=${includeInactive}`);
  }

  createCreditType(req: CreditTypeRequest): Observable<ApiResponse<CreditTypeEntity>> {
    return this.api.post<CreditTypeEntity>('/credit-types', req);
  }

  updateCreditType(id: number, req: CreditTypeRequest): Observable<ApiResponse<CreditTypeEntity>> {
    return this.api.put<CreditTypeEntity>(`/credit-types/${id}`, req);
  }

  toggleCreditTypeStatus(id: number, active: boolean): Observable<ApiResponse<CreditTypeEntity>> {
    return this.api.patch<CreditTypeEntity>(`/credit-types/${id}/status`, { active });
  }

  listCreditProducts(includeInactive = true): Observable<ApiResponse<CreditProductDto[]>> {
    return this.api.get<CreditProductDto[]>(`/credit-products?includeInactive=${includeInactive}`);
  }

  createCreditProduct(req: CreditProductRequest): Observable<ApiResponse<CreditProductDto>> {
    return this.api.post<CreditProductDto>('/credit-products', req);
  }

  updateCreditProduct(id: number, req: CreditProductRequest): Observable<ApiResponse<CreditProductDto>> {
    return this.api.put<CreditProductDto>(`/credit-products/${id}`, req);
  }

  toggleCreditProductStatus(id: number, active: boolean): Observable<ApiResponse<CreditProductDto>> {
    return this.api.patch<CreditProductDto>(`/credit-products/${id}/status`, { active });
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

  listPendingBankApproval(): Observable<ApiResponse<CreditApplicationEntity[]>> {
    return this.api.get<CreditApplicationEntity[]>('/credits/pending-bank-approval');
  }

  applyBankDecision(
    applicationId: string,
    req: BankDecisionRequest
  ): Observable<ApiResponse<CreditApplicationEntity>> {
    return this.api.post<CreditApplicationEntity>(
      `/credits/${encodeURIComponent(applicationId)}/bank-decision`,
      req
    );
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
