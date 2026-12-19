import { BackendRole } from '../models/smart-cash-api.models';

export type AdminPermission =
  | 'VIEW_DASHBOARD'
  | 'LOOKUP_SCVD'
  | 'VIEW_CREDITS'
  | 'SUBMIT_CREDITS'
  | 'APPROVE_CREDITS'
  | 'CONFIRM_GUARANTEE'
  | 'MANAGE_DOCUMENTS'
  | 'VIEW_AML_HISTORY'
  | 'MANAGE_AGENTS'
  | 'MANAGE_USERS'
  | 'MANAGE_PARAMETERIZATION'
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
    displayName: 'Administrador Backoffice — Banco Smart',
    shortLabel: 'Admin',
    description:
      'Controlo integral do Backoffice Banco Smart: utilizadores, agentes, parametrização de crédito, aprovação, desembolsos e auditoria SHA-256.',
    permissions: [
      'VIEW_DASHBOARD',
      'LOOKUP_SCVD',
      'VIEW_CREDITS',
      'SUBMIT_CREDITS',
      'APPROVE_CREDITS',
      'CONFIRM_GUARANTEE',
      'MANAGE_DOCUMENTS',
      'VIEW_AML_HISTORY',
      'MANAGE_AGENTS',
      'MANAGE_USERS',
      'MANAGE_PARAMETERIZATION',
      'MANAGE_DISBURSEMENTS',
      'VIEW_WEB_APPROVALS',
      'VIEW_AUDIT_TRAIL',
      'MANAGE_RATES',
    ],
  },
  ROLE_BANK_OFFICER: {
    code: 'ROLE_BANK_OFFICER',
    displayName: 'Analista de Crédito — Mesa FAE (Banco Smart)',
    shortLabel: 'Analista',
    description:
      'Análise de pedidos pendentes, validação de Código de Crédito (Token), aprovação/rejeição e consulta de documentos GED.',
    permissions: [
      'VIEW_DASHBOARD',
      'LOOKUP_SCVD',
      'VIEW_CREDITS',
      'SUBMIT_CREDITS',
      'APPROVE_CREDITS',
      'MANAGE_DOCUMENTS',
      'VIEW_WEB_APPROVALS',
    ],
  },
  ROLE_AUDITOR: {
    code: 'ROLE_AUDITOR',
    displayName: 'Auditor Bancário — Conformidade',
    shortLabel: 'Auditor',
    description:
      'Consulta de pedidos, verificação criptográfica da cadeia SHA-256 e exportação de relatórios CSV.',
    permissions: ['VIEW_DASHBOARD', 'VIEW_CREDITS', 'VIEW_AUDIT_TRAIL'],
  },
  ROLE_SUPPORT_AGENT: {
    code: 'ROLE_SUPPORT_AGENT',
    displayName: 'Agente de Suporte (Modo Assistido)',
    shortLabel: 'Agente',
    description:
      'Consulta FAE, simulação de crédito, envio documental ao GED e submissão de pedidos com Código de Crédito.',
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
    description: 'Consulta de margem, simulação e acompanhamento de pedidos.',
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
  return ROLE_POLICY[role]?.permissions.includes(permission) ?? false;
}
