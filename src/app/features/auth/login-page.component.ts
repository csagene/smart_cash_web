import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { BrandConfigService } from '../../core/config/brand-config.service';
import { AuthService, extractApiErrorMessage } from '../../core/security/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatTabsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen grid lg:grid-cols-12 bg-brand-surface">
      <!-- Painel Institucional -->
      <aside
        class="relative hidden lg:col-span-5 lg:flex flex-col justify-between overflow-hidden bg-brand-primary p-10 text-white"
      >
        <div class="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-accent/30 blur-3xl"></div>
        <div class="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-emerald-300/15 blur-3xl"></div>

        <div class="relative z-10 flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 border border-white/20">
            <mat-icon class="!text-white">account_balance</mat-icon>
          </div>
          <div>
            <p class="font-display text-lg font-bold tracking-tight leading-none">
              {{ brand().adminTitle }}
            </p>
            <p class="text-xs text-emerald-100/80 mt-0.5">{{ brand().institutionName }}</p>
          </div>
        </div>

        <div class="relative z-10 space-y-5 max-w-md">
          <span class="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-emerald-50 border border-white/15">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-300"></span>
            Integração Directa API-First · Zero Mocks
          </span>

          <h1 class="font-display text-3xl font-extrabold leading-tight tracking-tight">
            Painel Administrativo — Crédito Consignado FAE
          </h1>

          <p class="text-sm leading-relaxed text-emerald-50/85">
            Ligado directamente ao API Gateway do {{ brand().institutionName }} (smart-auth, smart-credit e smart-payments):
            SCVD (CEDSIF, IP), gestão de agentes TTL, triagem AML/KYC, GED documental, aprovação Web OTP, desembolsos multi-canal e auditoria imutável SHA-256.
          </p>

          <div class="rounded-xl bg-white/10 p-4 border border-white/10 text-xs space-y-1.5">
            <p class="font-semibold text-emerald-100">Endpoint configurado:</p>
            <p class="font-mono text-white break-all">{{ brand().apiBaseUrl }}</p>
          </div>
        </div>

        <p class="relative z-10 text-xs text-emerald-100/70">
          © 2026 {{ brand().institutionName }} · Moçambique · Acesso autenticado na API
        </p>
      </aside>

      <!-- Formulário de Autenticação Real -->
      <main class="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div class="w-full max-w-lg space-y-5">
          <div class="flex items-center gap-3 lg:hidden">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-white">
              <mat-icon>account_balance</mat-icon>
            </div>
            <div>
              <p class="font-display text-base font-bold text-brand-ink">{{ brand().adminTitle }}</p>
              <p class="text-xs text-brand-muted">{{ brand().institutionName }}</p>
            </div>
          </div>

          <div class="rounded-3xl border border-brand-border bg-white p-7 sm:p-8 shadow-sm overflow-hidden">
            @if (loading()) {
              <mat-progress-bar mode="indeterminate" class="!mb-5 !-mx-8 !-mt-8"></mat-progress-bar>
            }

            <div class="mb-5">
              <h2 class="font-display text-2xl font-bold text-brand-ink tracking-tight">
                Autenticação na API
              </h2>
              <p class="mt-1 text-sm text-brand-muted">
                As credenciais são validadas em tempo real contra o <code class="font-mono text-xs">smart-gateway</code>.
              </p>
            </div>

            <!-- URL do Gateway editável -->
            <mat-form-field appearance="outline" class="w-full !mb-2">
              <mat-label>URL Base do API Gateway</mat-label>
              <mat-icon matPrefix class="!text-brand-muted mr-1">dns</mat-icon>
              <input
                matInput
                [ngModel]="apiBaseUrl()"
                (ngModelChange)="updateApiBaseUrl($event)"
                placeholder="http://localhost:8080/api/v1"
              />
            </mat-form-field>

            @if (errorMessage()) {
              <div class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2">
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px] text-rose-600 shrink-0 mt-0.5">error_outline</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <mat-tab-group animationDuration="200ms">
              <!-- Tab 1: Administrador Backoffice -->
              <mat-tab label="Administrador (ROLE_ADMIN)">
                <form (ngSubmit)="submitAdminLogin()" class="pt-5 space-y-3.5">
                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Identificador do Operador (X-Actor-Id)</mat-label>
                    <mat-icon matPrefix class="!text-brand-muted mr-1">badge</mat-icon>
                    <input
                      matInput
                      name="actorId"
                      [(ngModel)]="adminForm.actorId"
                      placeholder="Ex: admin.maputo"
                      required
                    />
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Token JWT (Authorization: Bearer)</mat-label>
                    <mat-icon matPrefix class="!text-brand-muted mr-1">vpn_key</mat-icon>
                    <input
                      matInput
                      [type]="hideToken() ? 'password' : 'text'"
                      name="accessToken"
                      [(ngModel)]="adminForm.accessToken"
                      placeholder="Obrigatório se ENFORCE_JWT=true no Gateway"
                    />
                    <button
                      mat-icon-button
                      matSuffix
                      type="button"
                      (click)="hideToken.set(!hideToken())"
                    >
                      <mat-icon>{{ hideToken() ? 'visibility' : 'visibility_off' }}</mat-icon>
                    </button>
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Chave Interna de Serviço (X-Internal-Key — opcional)</mat-label>
                    <mat-icon matPrefix class="!text-brand-muted mr-1">key</mat-icon>
                    <input
                      matInput
                      type="password"
                      name="internalKey"
                      [(ngModel)]="adminForm.internalKey"
                      placeholder="Para chamadas directas com ENFORCE_RBAC=true"
                    />
                  </mat-form-field>

                  <button
                    mat-flat-button
                    color="primary"
                    type="submit"
                    [disabled]="loading()"
                    class="!w-full !h-12 !rounded-xl !text-sm !font-semibold"
                  >
                    <mat-icon class="mr-1">login</mat-icon>
                    Validar na API & Entrar
                  </button>
                </form>
              </mat-tab>

              <!-- Tab 2: Login Real de Agente de Suporte -->
              <mat-tab label="Agente de Suporte">
                <form (ngSubmit)="submitAgentLogin()" class="pt-5 space-y-3.5">
                  <p class="text-xs text-brand-muted">
                    Executa <code class="font-mono">POST /api/v1/agents/login</code> validando contrato TTL e Device Binding.
                  </p>

                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Código do Agente (agentCode)</mat-label>
                    <mat-icon matPrefix class="!text-brand-muted mr-1">person</mat-icon>
                    <input
                      matInput
                      name="agentCode"
                      [(ngModel)]="agentForm.agentCode"
                      placeholder="Ex: AGT-1A2B3C"
                      required
                    />
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Device ID Vinculado (deviceId)</mat-label>
                    <mat-icon matPrefix class="!text-brand-muted mr-1">smartphone</mat-icon>
                    <input
                      matInput
                      name="deviceId"
                      [(ngModel)]="agentForm.deviceId"
                      placeholder="Ex: DEV-ANDROID-001"
                      required
                    />
                  </mat-form-field>

                  <button
                    mat-flat-button
                    color="primary"
                    type="submit"
                    [disabled]="loading()"
                    class="!w-full !h-12 !rounded-xl !text-sm !font-semibold"
                  >
                    <mat-icon class="mr-1">verified_user</mat-icon>
                    Autenticar Agente (TTL + Device Binding)
                  </button>
                </form>
              </mat-tab>
            </mat-tab-group>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly brandService = inject(BrandConfigService);

  readonly brand = this.brandService.config;
  readonly apiBaseUrl = signal(this.brandService.config().apiBaseUrl);
  readonly hideToken = signal(true);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  adminForm = {
    actorId: 'admin',
    accessToken: '',
    internalKey: '',
  };

  agentForm = {
    agentCode: '',
    deviceId: '',
  };

  updateApiBaseUrl(url: string): void {
    this.apiBaseUrl.set(url);
    this.brandService.updateBrandIdentity({ apiBaseUrl: url.trim() });
  }

  submitAdminLogin(): void {
    if (!this.adminForm.actorId.trim()) {
      this.errorMessage.set('Indique o identificador do operador (X-Actor-Id).');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.auth
      .authenticateAdmin({
        actorId: this.adminForm.actorId,
        displayName: this.adminForm.actorId,
        accessToken: this.adminForm.accessToken,
        internalKey: this.adminForm.internalKey,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigateByUrl('/dashboard');
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(extractApiErrorMessage(err));
        },
      });
  }

  submitAgentLogin(): void {
    if (!this.agentForm.agentCode.trim() || !this.agentForm.deviceId.trim()) {
      this.errorMessage.set('Preencha o Código do Agente e o Device ID autorizado.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.auth
      .loginSupportAgent({
        agentCode: this.agentForm.agentCode.trim(),
        deviceId: this.agentForm.deviceId.trim(),
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigateByUrl('/dashboard');
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMessage.set(extractApiErrorMessage(err));
        },
      });
  }
}
