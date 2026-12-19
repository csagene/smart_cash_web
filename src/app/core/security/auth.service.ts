import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import {
  ApiResponse,
  AgentLoginRequest,
  AgentLoginResponse,
  UserLoginRequest,
  UserLoginResponse,
} from '../models/smart-cash-api.models';
import { ApiClientService } from '../network/api-client.service';
import { AdminPermission, AuthSession, ROLE_POLICY, roleHasPermission } from './rbac.model';

const SESSION_STORAGE_KEY = 'smart_cash_web_session_v2';

export function extractApiErrorMessage(err: unknown, fallback = 'Falha ao comunicar com a API do Banco Smart.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Sem ligação ao API Gateway (verifique se o smart-gateway está em execução na porta 8080).';
    }
    const body = err.error as Partial<ApiResponse<unknown>> | string | null;
    if (body && typeof body === 'object' && typeof body.message === 'string' && body.message.trim()) {
      return body.message;
    }
    if (typeof body === 'string' && body.trim()) {
      return body;
    }
    return `Erro HTTP ${err.status}: ${err.statusText || fallback}`;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClientService);
  private readonly _session = signal<AuthSession | null>(this.restoreSession());

  readonly session = this._session.asReadonly();
  readonly isAuthenticated = computed(() => this._session() !== null);
  readonly currentRoleMeta = computed(() => {
    const current = this._session();
    return current ? ROLE_POLICY[current.role] : null;
  });

  /**
   * Login real de Utilizador Interno do Portal Web Backoffice (`POST /api/v1/users/login`).
   * Devolve JWT assinado com o perfil real (ROLE_ADMIN, ROLE_BANK_OFFICER ou ROLE_AUDITOR).
   */
  loginBackofficeUser(request: UserLoginRequest): Observable<ApiResponse<UserLoginResponse>> {
    return this.api.post<UserLoginResponse>('/users/login', request).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.persistSession({
            actorId: res.data.username,
            displayName: res.data.fullName || res.data.username,
            role: res.data.role,
            accessToken: res.data.token,
            authenticatedAt: new Date().toISOString(),
          });
        }
      })
    );
  }

  /**
   * Login real de Agente de Suporte via `POST /api/v1/agents/login` (TTL + Device Binding).
   */
  loginSupportAgent(request: AgentLoginRequest): Observable<ApiResponse<AgentLoginResponse>> {
    return this.api.post<AgentLoginResponse>('/agents/login', request).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.persistSession({
            actorId: res.data.agentCode,
            displayName: `Agente ${res.data.agentCode}`,
            role: res.data.role,
            accessToken: res.data.token,
            agentCode: res.data.agentCode,
            expiresOn: res.data.expiresOn,
            authenticatedAt: new Date().toISOString(),
          });
        }
      })
    );
  }

  /**
   * Regista sessão administrativa real (com JWT Bearer ou cabeçalhos Gateway/Internal-Key)
   * após validação contra a API real (`GET /api/v1/credits`).
   */
  authenticateAdmin(input: {
    actorId: string;
    displayName: string;
    accessToken: string;
    internalKey?: string;
  }): Observable<ApiResponse<unknown>> {
    const candidate: AuthSession = {
      actorId: input.actorId.trim(),
      displayName: input.displayName.trim() || input.actorId.trim(),
      role: 'ROLE_ADMIN',
      accessToken: input.accessToken.trim(),
      internalKey: input.internalKey?.trim() || undefined,
      authenticatedAt: new Date().toISOString(),
    };

    // Aplica temporariamente para o interceptor enviar os cabeçalhos no teste de validação real
    this._session.set(candidate);

    return this.api.get<unknown>('/credits').pipe(
      tap({
        next: () => this.persistSession(candidate),
        error: () => this._session.set(null),
      })
    );
  }

  hasPermission(permission: AdminPermission): boolean {
    const current = this._session();
    return current ? roleHasPermission(current.role, permission) : false;
  }

  logout(): void {
    this._session.set(null);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  private persistSession(session: AuthSession): void {
    this._session.set(session);
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
  }

  private restoreSession(): AuthSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as AuthSession;
      }
    } catch {
      // ignore
    }
    return null;
  }
}
