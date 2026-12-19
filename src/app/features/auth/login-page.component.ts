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
      <!-- Painel Institucional Banco Smart (Navy + Laranja + Foto Institucional) -->
      <aside
        class="relative hidden lg:col-span-5 lg:flex flex-col justify-between overflow-hidden banco-smart-gradient p-10 text-white"
      >
        <img
          src="/images/banco_smart_hero_bg.jpg"
          alt="Banco Smart"
          class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div class="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-primary/35 blur-3xl"></div>
        <div class="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-brand-accent/25 blur-3xl"></div>

        <div class="relative z-10 flex items-center gap-3.5">
          <img
            src="/images/banco_smart_logo.jpg"
            alt="Logo Banco Smart"
            class="h-12 w-12 rounded-2xl object-cover shadow-lg ring-2 ring-brand-primary/70"
          />
          <div>
            <p class="font-display text-xl font-extrabold tracking-tight leading-none text-white">
              {{ brand().institutionName }}
            </p>
            <p class="text-xs font-semibold text-brand-accent mt-1 tracking-wide uppercase">
              Portal Web Backoffice
            </p>
          </div>
        </div>

        <div class="relative z-10 space-y-5 max-w-md">
          <span class="inline-flex items-center gap-2 rounded-full bg-brand-primary/20 px-3.5 py-1 text-xs font-semibold text-orange-100 border border-brand-primary/40">
            <span class="h-2 w-2 rounded-full bg-brand-primary animate-pulse"></span>
            Crédito Digital Consignado FAE
          </span>

          <h1 class="font-display text-3xl font-extrabold leading-tight tracking-tight text-white">
            Gestão Integrada de Crédito, Aprovação e Desembolso
          </h1>

          <p class="text-sm leading-relaxed text-slate-200/90">
            Aprovação de pedidos com Código de Crédito, parametrização de produtos e taxas do {{ brand().institutionName }},
            gestão de utilizadores, agentes de suporte, desembolsos multi-canal e auditoria imutável SHA-256.
          </p>

          <div class="rounded-2xl bg-black/30 backdrop-blur-xs p-4 border border-white/15 text-xs space-y-1.5">
            <p class="font-semibold text-brand-accent">API Gateway Conectado:</p>
            <p class="font-mono text-white break-all">{{ brand().apiBaseUrl }}</p>
          </div>
        </div>

        <p class="relative z-10 text-xs text-slate-300/80">
          © 2026 {{ brand().institutionName }} • Todos os direitos reservados
        </p>
      </aside>

      <!-- Formulário de Autenticação Real -->
      <main class="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div class="w-full max-w-lg space-y-5">
          <div class="flex items-center gap-3 lg:hidden">
            <img
              src="/images/banco_smart_logo.jpg"
              alt="Banco Smart"
              class="h-11 w-11 rounded-xl object-cover ring-2 ring-brand-primary/60"
            />
            <div>
              <p class="font-display text-lg font-extrabold text-brand-navy">{{ brand().institutionName }}</p>
              <p class="text-xs font-semibold text-brand-primary">Portal Web Backoffice</p>
            </div>
          </div>

          <div class="rounded-3xl border border-brand-border bg-white p-7 sm:p-8 shadow-md overflow-hidden">
            @if (loading()) {
              <mat-progress-bar mode="indeterminate" class="!mb-5 !-mx-8 !-mt-8"></mat-progress-bar>
            }

            <div class="mb-5">
              <h2 class="font-display text-2xl font-extrabold text-brand-navy tracking-tight">
                Aceder ao Portal {{ brand().institutionName }}
              </h2>
              <p class="mt-1 text-sm text-brand-muted">
                Introduza as suas credenciais institucionais para aceder ao Backoffice.
              </p>
            </div>

            <!-- URL do Gateway com presets 1-clique -->
            <div class="mb-2">
              <mat-form-field appearance="outline" class="w-full !mb-0">
                <mat-label>URL Base da API (Gateway :8080)</mat-label>
                <mat-icon matPrefix class="!text-brand-primary mr-1">dns</mat-icon>
                <input
                  matInput
                  [ngModel]="apiBaseUrl()"
                  (ngModelChange)="updateApiBaseUrl($event)"
                  placeholder="http://172.31.4.58:8080/api/v1"
                />
              </mat-form-field>
              <div class="flex flex-wrap gap-2 mt-1 mb-3">
                <button
                  type="button"
                  (click)="updateApiBaseUrl('http://172.31.4.58:8080/api/v1')"
                  class="rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer"
                  [class.bg-brand-soft]="apiBaseUrl().includes('172.31.4.58')"
                  [class.text-brand-primary]="apiBaseUrl().includes('172.31.4.58')"
                  [class.border-brand-primary]="apiBaseUrl().includes('172.31.4.58')"
                  [class.border-brand-border]="!apiBaseUrl().includes('172.31.4.58')"
                >
                  Servidor 172.31.4.58:8080
                </button>
                <button
                  type="button"
                  (click)="updateApiBaseUrl('http://localhost:8080/api/v1')"
                  class="rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer"
                  [class.bg-brand-soft]="apiBaseUrl().includes('localhost')"
                  [class.text-brand-primary]="apiBaseUrl().includes('localhost')"
                  [class.border-brand-primary]="apiBaseUrl().includes('localhost')"
                  [class.border-brand-border]="!apiBaseUrl().includes('localhost')"
                >
                  Localhost :8080
                </button>
              </div>
            </div>

            @if (errorMessage()) {
              <div class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2">
                <mat-icon class="!text-[18px] !w-[18px] !h-[18px] text-rose-600 shrink-0 mt-0.5">error_outline</mat-icon>
                <span>{{ errorMessage() }}</span>
              </div>
            }

            <mat-tab-group animationDuration="200ms">
              <!-- Tab 1: Login Utilizador Interno Banco Smart -->
              <mat-tab label="Equipa Banco Smart">
                <form (ngSubmit)="submitBackofficeLogin()" class="pt-5 space-y-3.5">
                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Utilizador ou Email</mat-label>
                    <mat-icon matPrefix class="!text-brand-muted mr-1">person</mat-icon>
                    <input
                      matInput
                      name="usernameOrEmail"
                      [(ngModel)]="userForm.usernameOrEmail"
                      placeholder="admin ou analista@bancosmart.co.mz"
                      required
                    />
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Palavra-passe</mat-label>
                    <mat-icon matPrefix class="!text-brand-muted mr-1">lock</mat-icon>
                    <input
                      matInput
                      [type]="hidePassword() ? 'password' : 'text'"
                      name="password"
                      [(ngModel)]="userForm.password"
                      placeholder="Introduza a sua password"
                      required
                    />
                    <button
                      mat-icon-button
                      matSuffix
                      type="button"
                      (click)="hidePassword.set(!hidePassword())"
                    >
                      <mat-icon>{{ hidePassword() ? 'visibility' : 'visibility_off' }}</mat-icon>
                    </button>
                  </mat-form-field>

                  <button
                    mat-flat-button
                    color="primary"
                    type="submit"
                    [disabled]="loading()"
                    class="!w-full !h-12 !rounded-xl !text-sm !font-bold !text-white banco-smart-orange-gradient"
                  >
                    <mat-icon class="mr-1">login</mat-icon>
                    Entrar no Portal {{ brand().institutionName }}
                  </button>

                  <div class="rounded-xl bg-brand-surface border border-brand-border p-3 text-[11px] text-brand-muted space-y-1">
                    <p class="font-semibold text-brand-navy">Acessos iniciais (pré-configurados):</p>
                    <p>• Administrador: <code class="font-mono text-brand-ink">admin</code> / <code class="font-mono text-brand-ink">SmartAdmin@2026</code></p>
                    <p>• Analista de Crédito: <code class="font-mono text-brand-ink">analista</code> / <code class="font-mono text-brand-ink">SmartAnalista@2026</code></p>
                  </div>
                </form>
              </mat-tab>

              <!-- Tab 2: Login Real de Agente de Suporte -->
              <mat-tab label="Agente de Suporte">
                <form (ngSubmit)="submitAgentLogin()" class="pt-5 space-y-3.5">
                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Código do Agente (agentCode)</mat-label>
                    <mat-icon matPrefix class="!text-brand-muted mr-1">badge</mat-icon>
                    <input
                      matInput
                      name="agentCode"
                      [(ngModel)]="agentForm.agentCode"
                      placeholder="Ex: AGT-1A2B3C"
                      required
                    />
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Device ID Vinculado</mat-label>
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
                    class="!w-full !h-12 !rounded-xl !text-sm !font-bold !text-white banco-smart-orange-gradient"
                  >
                    <mat-icon class="mr-1">verified_user</mat-icon>
                    Autenticar Agente
                  </button>
                </form>
              </mat-tab>
            </mat-tab-group>
          </div>

          <p class="text-center text-xs text-brand-muted lg:hidden">
            © 2026 {{ brand().institutionName }} • Todos os direitos reservados
          </p>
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
  readonly hidePassword = signal(true);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  userForm = {
    usernameOrEmail: 'admin',
    password: '',
  };

  agentForm = {
    agentCode: '',
    deviceId: '',
  };

  updateApiBaseUrl(url: string): void {
    this.apiBaseUrl.set(url);
    this.brandService.updateBrandIdentity({ apiBaseUrl: url.trim() });
  }

  submitBackofficeLogin(): void {
    if (!this.userForm.usernameOrEmail.trim() || !this.userForm.password.trim()) {
      this.errorMessage.set('Indique o utilizador/email e a palavra-passe.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    this.auth
      .loginBackofficeUser({
        usernameOrEmail: this.userForm.usernameOrEmail.trim(),
        password: this.userForm.password,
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
