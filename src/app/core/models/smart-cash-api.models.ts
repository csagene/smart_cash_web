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
  MRF_PREVENTIVE_BLOCK: { label: 'Bloqueio Preventivo MRF', shortLabel: 'MRF Preventivo', tone: 'info' },
  AWAITING_FAE_WEB_APPROVAL: { label: 'Aguarda Aprovação Web (OTP)', shortLabel: 'Aguarda OTP', tone: 'warning' },
  AWAITING_PHYSICAL_GUARANTEE: { label: 'Aguarda Garantia Física', shortLabel: 'Garantia', tone: 'warning' },
  APPROVED_BY_FAE: { label: 'Aprovado pelo FAE (SCVD + OTP)', shortLabel: 'Aprovado FAE', tone: 'info' },
  REJECTED_BY_FAE: { label: 'Rejeitado pelo FAE', shortLabel: 'Rejeitado FAE', tone: 'danger' },
  MRF_CONFIRMED: { label: 'MRF Confirmada', shortLabel: 'MRF Confirmada', tone: 'info' },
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
}

export interface CreditApplicationEntity {
  id: number;
  applicationId: string;
  idempotencyKey?: string;
  nuit: string;
  operationType: string;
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
