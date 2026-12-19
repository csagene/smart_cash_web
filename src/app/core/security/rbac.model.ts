import { BackendRole } from '../models/smart-cash-api.models';

export type AdminPermission =
  | 'VIEW_DASHBOARD'
  | 'LOOKUP_SCVD'
  | 'VIEW_CREDITS'
  | 'SUBMIT_CREDITS'
  | 'CONFIRM_GUARANTEE'
  | 'MANAGE_DOCUMENTS'
  | 'VIEW_AML_HISTORY'
  | 'MANAGE_AGENTS'
  | 'MANAGE_DISBURSEMENTS'
  | 'VIEW_WEB_APPROVALS'
  | 'VIEW_AUDIT_TRAIL'
  | 'MANAGE_RATES';

export interface RolePolicyMeta {
  code: BackendRole;
  displayName: string;
  shortLabel: string;
  description: string;
  permissions: AdminPermission[];
}

export const ROLE_POLICY: Record<BackendRole, RolePolicyMeta> = {
  ROLE_ADMIN: {
    code: 'ROLE_ADMIN',
    displayName: 'Administrador Backoffice (Banco Smart)',
    shortLabel: 'Admin',
    description:
      'Controlo integral do Backoffice: créditos, garantias físicas, GED, AML/KYC, agentes TTL, desembolsos, auditoria SHA-256 e taxas.',
    permissions: [
      'VIEW_DASHBOARD',
      'LOOKUP_SCVD',
      'VIEW_CREDITS',
      'SUBMIT_CREDITS',
      'CONFIRM_GUARANTEE',
      'MANAGE_DOCUMENTS',
      'VIEW_AML_HISTORY',
      'MANAGE_AGENTS',
      'MANAGE_DISBURSEMENTS',
      'VIEW_WEB_APPROVALS',
      'VIEW_AUDIT_TRAIL',
      'MANAGE_RATES',
    ],
  },
  ROLE_SUPPORT_AGENT: {
    code: 'ROLE_SUPPORT_AGENT',
    displayName: 'Agente de Suporte (Modo Assistido)',
    shortLabel: 'Agente',
    description:
      'Consulta FAE no SCVD, simulação de crédito, envio documental ao GED e submissão de pedidos de fixação com geração de Link Web.',
    permissions: [
      'VIEW_DASHBOARD',
      'LOOKUP_SCVD',
      'VIEW_CREDITS',
      'SUBMIT_CREDITS',
      'MANAGE_DOCUMENTS',
      'VIEW_WEB_APPROVALS',
    ],
  },
  ROLE_FAE: {
    code: 'ROLE_FAE',
    displayName: 'Funcionário Público (FAE)',
    shortLabel: 'FAE',
    description: 'Consulta de margem SCVD, simulação e acompanhamento de pedidos.',
    permissions: ['VIEW_DASHBOARD', 'LOOKUP_SCVD', 'VIEW_CREDITS', 'SUBMIT_CREDITS'],
  },
};

export interface AuthSession {
  actorId: string;
  displayName: string;
  role: BackendRole;
  accessToken: string;
  internalKey?: string;
  agentCode?: string;
  expiresOn?: string;
  authenticatedAt: string;
}

export function roleHasPermission(role: BackendRole, permission: AdminPermission): boolean {
  return ROLE_POLICY[role].permissions.includes(permission);
}
