/**
 * Configuração White Label e parametrizações do Banco Smart.
 * Espelho fiel de `smart_cash_mobile/lib/core/config/brand_config.dart`,
 * adaptado para o Painel Administrativo Web (Angular).
 */

export type DisbursementChannelId = 'conta_smart' | 'nib' | 'mpesa' | 'emola' | 'mkesh';

export interface DisbursementChannelConfig {
  id: DisbursementChannelId;
  apiCode: 'CONTA_BANCO_SMART' | 'NIB_INTERBANCARIO' | 'MPESA' | 'EMOLA' | 'MKESH';
  label: string;
  description: string;
  destinationHint: string;
  isMobileWallet: boolean;
  enabled: boolean;
}

export interface CreditProductConfig {
  id: string;
  name: string;
  description: string;
  minAmount: number;
  maxAmount: number;
  amountStep: number;
  minTermMonths: number;
  maxTermMonths: number;
  /** Taxa Anual Nominal (ex: 0.22 = 22%). */
  annualInterestRate: number;
  /** Comissão de abertura / estruturação (ex: 0.02 = 2%). */
  openingCommissionRate: number;
  /** Imposto de selo sobre operações financeiras (ex: 0.005 = 0.5%). */
  stampDutyRate: number;
  /** Taxa de esforço máxima recomendada sobre o rendimento líquido (ex: 0.35 = 35%). */
  maxEffortRate: number;
  active: boolean;
}

export interface BrandConfig {
  appName: string;
  adminTitle: string;
  institutionName: string;
  tagline: string;
  currencyCode: string;
  currencySymbol: string;
  primaryColor: string;
  accentColor: string;
  minBiometricConfidence: number;
  apiBaseUrl: string;
  supportedDisbursementChannels: DisbursementChannelConfig[];
  creditProducts: CreditProductConfig[];
}

export const BANCO_SMART_BRAND_CONFIG: BrandConfig = {
  appName: 'Banco Smart',
  adminTitle: 'Banco Smart Backoffice',
  institutionName: 'Banco Smart',
  tagline: 'Plataforma Digital de Crédito Consignado FAE',
  currencyCode: 'MZN',
  currencySymbol: 'MT',
  primaryColor: '#FF6B00',
  accentColor: '#0B1F3A',
  minBiometricConfidence: 0.95,
  apiBaseUrl: 'http://172.31.4.58:8080/api/v1',
  supportedDisbursementChannels: [
    {
      id: 'conta_smart',
      apiCode: 'CONTA_BANCO_SMART',
      label: 'Conta Smart',
      description: 'Crédito directo na conta Banco Smart do beneficiário',
      destinationHint: 'Número de Conta Smart (ex: 00010482931)',
      isMobileWallet: false,
      enabled: true,
    },
    {
      id: 'nib',
      apiCode: 'NIB_INTERBANCARIO',
      label: 'Transferência NIB',
      description: 'Transferência interbancária mediante NIB (21 dígitos)',
      destinationHint: 'NIB com 21 dígitos',
      isMobileWallet: false,
      enabled: true,
    },
    {
      id: 'mpesa',
      apiCode: 'MPESA',
      label: 'M-Pesa',
      description: 'Desembolso para carteira móvel Vodacom M-Pesa',
      destinationHint: 'Telemóvel M-Pesa (ex: 84 123 4567)',
      isMobileWallet: true,
      enabled: true,
    },
    {
      id: 'emola',
      apiCode: 'EMOLA',
      label: 'e-Mola',
      description: 'Desembolso para carteira móvel Movitel e-Mola',
      destinationHint: 'Telemóvel e-Mola (ex: 86 123 4567)',
      isMobileWallet: true,
      enabled: true,
    },
    {
      id: 'mkesh',
      apiCode: 'MKESH',
      label: 'mKesh',
      description: 'Desembolso para carteira móvel Tmcel mKesh',
      destinationHint: 'Telemóvel mKesh (ex: 82 123 4567)',
      isMobileWallet: true,
      enabled: true,
    },
  ],
  creditProducts: [
    {
      id: 'fae_consignado_standard',
      name: 'Crédito Consignado FAE',
      description: 'Desconto em folha via CEDSIF / e-SISTAFE para funcionários do Estado',
      minAmount: 10_000,
      maxAmount: 750_000,
      amountStep: 5_000,
      minTermMonths: 6,
      maxTermMonths: 60,
      annualInterestRate: 0.22,
      openingCommissionRate: 0.02,
      stampDutyRate: 0.005,
      maxEffortRate: 0.35,
      active: true,
    },
    {
      id: 'fae_expresso',
      name: 'Crédito Expresso FAE',
      description: 'Financiamento rápido de curto prazo com validação automática CEDSIF',
      minAmount: 5_000,
      maxAmount: 150_000,
      amountStep: 2_500,
      minTermMonths: 3,
      maxTermMonths: 24,
      annualInterestRate: 0.24,
      openingCommissionRate: 0.015,
      stampDutyRate: 0.005,
      maxEffortRate: 0.3,
      active: true,
    },
  ],
};
