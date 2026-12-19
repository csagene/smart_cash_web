/**
 * Modelos e DTOs 100% espelhados nas entidades reais de `smart_cash_api`:
 * - smart-common
 * - smart-auth (IdentityScvdController, SupportAgentController)
 * - smart-credit (CreditOrchestratorController, ComplianceAndGedController, WebApprovalOtpController)
 * - smart-payments (DisbursementController, AuditController)
 */

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T | null;
  timestamp: string;
}

export type CreditApplicationStatus =
  | 'SIMULATED'
  | 'PENDING_AML_KYC'
  | 'PENDING_BANK_APPROVAL'
  | 'APPROVED_BY_BANK'
  | 'REJECTED_BY_BANK'
  | 'FORWARDED_WITH_CREDIT_CODE'
  | 'MRF_PREVENTIVE_BLOCK'
  | 'AWAITING_FAE_WEB_APPROVAL'
  | 'AWAITING_PHYSICAL_GUARANTEE'
  | 'APPROVED_BY_FAE'
  | 'REJECTED_BY_FAE'
  | 'MRF_CONFIRMED'
  | 'DISBURSED'
  | 'FAILED';

export type DisbursementChannel =
  | 'CONTA_BANCO_SMART'
  | 'NIB_INTERBANCARIO'
  | 'MPESA'
  | 'EMOLA'
  | 'MKESH';

export type DocumentType =
  | 'BI'
  | 'NUIT'
  | 'INCOME_DECLARATION'
  | 'BANK_STATEMENT';

export type BackendRole =
  | 'ROLE_ADMIN'
  | 'ROLE_BANK_OFFICER'
  | 'ROLE_AUDITOR'
  | 'ROLE_SUPPORT_AGENT'
  | 'ROLE_FAE';

export interface CreditStatusMeta {
  label: string;
  shortLabel: string;
  tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger';
}

export const CREDIT_STATUS_META: Record<CreditApplicationStatus, CreditStatusMeta> = {
  SIMULATED: { label: 'Simulado', shortLabel: 'Simulado', tone: 'neutral' },
  PENDING_AML_KYC: { label: 'Pendente AML/KYC', shortLabel: 'AML/KYC', tone: 'warning' },
  PENDING_BANK_APPROVAL: { label: 'Pendente Aprovação Banco', shortLabel: 'Pend. Banco', tone: 'warning' },
  APPROVED_BY_BANK: { label: 'Aprovado pelo Banco Smart', shortLabel: 'Aprov. Banco', tone: 'info' },
  REJECTED_BY_BANK: { label: 'Rejeitado pelo Banco Smart', shortLabel: 'Rej. Banco', tone: 'danger' },
  FORWARDED_WITH_CREDIT_CODE: { label: 'Encaminhado c/ Cód. Crédito', shortLabel: 'Encaminhado', tone: 'info' },
  MRF_PREVENTIVE_BLOCK: { label: 'Bloqueio Preventivo', shortLabel: 'Preventivo', tone: 'info' },
  AWAITING_FAE_WEB_APPROVAL: { label: 'Aguarda Aprovação FAE', shortLabel: 'Aguarda FAE', tone: 'warning' },
  AWAITING_PHYSICAL_GUARANTEE: { label: 'Aguarda Garantia Física', shortLabel: 'Garantia', tone: 'warning' },
  APPROVED_BY_FAE: { label: 'Aprovado pelo FAE', shortLabel: 'Aprovado FAE', tone: 'info' },
  REJECTED_BY_FAE: { label: 'Rejeitado pelo FAE', shortLabel: 'Rejeitado FAE', tone: 'danger' },
  MRF_CONFIRMED: { label: 'Fixação Confirmada', shortLabel: 'Confirmada', tone: 'info' },
  DISBURSED: { label: 'Desembolsado', shortLabel: 'Desembolsado', tone: 'success' },
  FAILED: { label: 'Falhado', shortLabel: 'Falhado', tone: 'danger' },
};

export const DISBURSEMENT_CHANNEL_LABELS: Record<DisbursementChannel, string> = {
  CONTA_BANCO_SMART: 'Conta Banco Smart',
  NIB_INTERBANCARIO: 'Transferência NIB (21 dígitos)',
  MPESA: 'M-Pesa (Vodacom)',
  EMOLA: 'e-Mola (Movitel)',
  MKESH: 'm-Kesh (Tmcel)',
};

// --- smart-auth: Identity & SCVD ---
export interface FaeLookupResponse {
  isPublicEmployee: boolean;
  activeEmployment: boolean;
  nuit: string;
  fullName: string;
  employerEntity: string;
  netMonthlyIncomeMzn: number;
  availableConsignableMarginMzn: number;
  scvdDetails: Record<string, unknown> | null;
}

export interface ScvdFixationOrderDto {
  scvdOrderId: string;
  nuit: string;
  institution: string;
  requestedAmountMzn: number;
  termMonths: number;
  monthlyInstallmentMzn: number;
  status: string;
  submittedAt: string;
}

// --- smart-auth: Support Agents ---
export interface SupportAgentEntity {
  id: number;
  agentCode: string;
  fullName: string;
  nuit: string;
  province: string;
  authorizedDeviceId: string;
  contractEndDate: string; // YYYY-MM-DD
  active: boolean;
  createdAt: string;
}

export interface CreateAgentRequest {
  fullName: string;
  nuit: string;
  province: string;
  authorizedDeviceId: string;
  contractEndDate: string; // YYYY-MM-DD
}

export interface AgentLoginRequest {
  agentCode: string;
  deviceId: string;
}

export interface AgentLoginResponse {
  agentCode: string;
  role: BackendRole;
  expiresOn: string;
  token: string;
}

// --- smart-credit: Simulations, Credits, GED, AML/KYC ---
export interface SimulationRequest {
  requestedAmountMzn: number;
  termMonths: number;
  availableMarginMzn: number;
  operationType?: string;
}

export interface SimulationResponse {
  requestedAmountMzn: number;
  termMonths: number;
  annualRatePercent: number;
  insuranceFeeMzn: number;
  stampDutyMzn: number;
  monthlyInstallmentMzn: number;
  totalCreditCostMzn: number;
  eligibleWithinMargin: boolean;
  requiresPhysicalGuarantee: boolean;
}

export interface UpdateRateRequest {
  annualRatePercent: number;
  insurancePercent: number;
  stampDutyPercent: number;
  physicalGuaranteeThreshold: number;
}

export interface RateParameterEntity {
  productCode: string;
  annualRatePercent: number;
  insurancePercent: number;
  stampDutyPercent: number;
  physicalGuaranteeThreshold: number;
  updatedAt?: string;
}

export interface SubmitCreditRequest {
  nuit: string;
  requestedAmountMzn: number;
  termMonths: number;
  disbursementChannel: DisbursementChannel;
  destinationAccountOrPhone: string;
  operationType?: string;
  agentCode?: string;
  productCode?: string;
  creditCode?: string;
}

export interface BankDecisionRequest {
  decision: 'APPROVE' | 'REJECT';
  notes?: string;
  creditCodeOverride?: string;
}

export interface CreditApplicationEntity {
  id: number;
  applicationId: string;
  idempotencyKey?: string;
  nuit: string;
  operationType: string;
  productCode?: string;
  creditCode?: string;
  creditCodeValidated?: boolean;
  bankApprovedBy?: string;
  bankApprovedAt?: string;
  bankDecisionNotes?: string;
  requestedAmountMzn: number;
  termMonths: number;
  monthlyInstallmentMzn: number;
  disbursementChannel: DisbursementChannel;
  destinationReference: string;
  agentCode?: string;
  mrfReference?: string;
  webApprovalToken?: string;
  requiresPhysicalGuarantee: boolean;
  physicalGuaranteeConfirmed: boolean;
  status: CreditApplicationStatus;
  createdAt: string;
}

// --- smart-auth: Backoffice Users ---
export interface BackofficeUserEntity {
  id: number;
  username: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: BackendRole;
  department?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserLoginRequest {
  usernameOrEmail: string;
  password: string;
}

export interface UserLoginResponse {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: BackendRole;
  department: string;
  token: string;
}

export interface CreateBackofficeUserRequest {
  username: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: BackendRole;
  department?: string;
  password: string;
}

export interface UpdateBackofficeUserRequest {
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: BackendRole;
  department?: string;
  active?: boolean;
}

// --- smart-auth: SCAD Credit Codes ---
export interface ScadTokenGenerateRequest {
  escopo?: string;
  nuit: string;
  organico: string;
  numeroTelefone: string;
  shareMyInfo?: boolean;
}

export interface ScadTokenGenerateResponse {
  token: string;
  nuit: string;
  message: string;
}

export interface ScadTokenQueryResponse {
  token: string;
  valid: boolean;
  nuit: string;
  organicCode?: string;
  scope?: string;
  message?: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  organicDescription?: string;
  assignmentStatus?: string;
  careerDescription?: string;
  rendimentoMensal?: number;
}

// --- smart-credit: Parameterization (Banco Smart Single Institution) ---
export interface CreditTypeEntity {
  id: number;
  code: string;
  description: string;
  referenceInterestRate: number;
  minimumAmortizationTime: number;
  maximumAmortizationTime: number;
  maximumEffortRate: number;
  active: boolean;
}

export interface CreditTypeRequest {
  code: string;
  description: string;
  referenceInterestRate: number;
  minimumAmortizationTime: number;
  maximumAmortizationTime: number;
  maximumEffortRate: number;
  active?: boolean;
}

export interface CreditProductDto {
  id: number;
  code: string;
  description: string;
  creditTypeId: number;
  creditTypeCode: string;
  creditTypeDescription: string;
  bankName: string;
  interestRate: number;
  minimumPrincipal: number;
  maximumPrincipal: number;
  minimumPaymentPeriod: number;
  maximumPaymentPeriod: number;
  insurancePercent: number;
  stampDutyPercent: number;
  processingFeePercent: number;
  physicalGuaranteeThreshold: number;
  maximumEffortRate: number;
  active: boolean;
}

export interface CreditProductRequest {
  code: string;
  description: string;
  creditTypeId: number;
  interestRate: number;
  minimumPrincipal: number;
  maximumPrincipal: number;
  minimumPaymentPeriod: number;
  maximumPaymentPeriod: number;
  insurancePercent?: number;
  stampDutyPercent?: number;
  processingFeePercent?: number;
  physicalGuaranteeThreshold?: number;
  active?: boolean;
}

export interface SimulationCatalogDto {
  institutionName: string;
  creditTypes: CreditTypeEntity[];
  products: CreditProductDto[];
}

export interface AmlKycScreenRequest {
  nuit: string;
  fullName?: string | null;
  documentNumber?: string | null;
  requestedAmountMzn: number;
  applicationId?: string | null;
}

export interface AmlKycScreeningEntity {
  id?: number;
  amlReferenceId: string;
  applicationId?: string;
  nuit: string;
  status: string;
  riskLevel: string;
  pepFlag: boolean;
  sanctionsMatch: boolean;
  notes?: string;
  screenedAt: string;
}

export interface DocumentSubmissionEntity {
  id: number;
  applicationId: string;
  nuit: string;
  documentType: DocumentType;
  originalFilename: string;
  contentType?: string;
  fileSizeBytes: number;
  sha256Checksum: string;
  gedDocumentId: string;
  gedStatus: string;
  uploadedBy?: string;
  uploadedAt: string;
}

// --- smart-credit: Web Approval OTP ---
export interface WebBiometricVerifyResponse {
  token: string;
  applicationId: string;
  institution: string;
  status: CreditApplicationStatus;
  scvdFixationOrders: ScvdFixationOrderDto[];
}

export interface RequestOtpResponse {
  status: string;
  devPreviewOtp?: string;
}

export interface ConfirmOtpResponse {
  token: string;
  finalStatus: CreditApplicationStatus;
}

// --- smart-payments: Disbursements & Audit ---
export interface DisbursementEntity {
  disbursementId: string;
  idempotencyKey: string;
  applicationId: string;
  faeNuit: string;
  channel: DisbursementChannel;
  destinationReference: string;
  amountMzn: number;
  status: CreditApplicationStatus;
  processedAt: string;
}

export interface CreateDisbursementRequest {
  applicationId: string;
  faeNuit: string;
  destinationHolderNuit: string;
  amountMzn: number;
  channel: DisbursementChannel;
  destinationReference: string;
}

export interface AuditLogEntity {
  sequenceNum: number;
  previousHash: string;
  entryHash: string;
  serviceName: string;
  action: string;
  actorId: string;
  actorRole?: string;
  nuit?: string;
  referenceId?: string;
  ipAddress?: string;
  deviceFingerprint?: string;
  summary?: string;
  recordedAt: string;
}

export interface AuditIntegrityResponse {
  valid: boolean;
  totalEntries: number;
}
