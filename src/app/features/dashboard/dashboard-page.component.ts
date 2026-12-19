import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import {
  ApiResponse,
  AuditIntegrityResponse,
  AuditLogEntity,
  CREDIT_STATUS_META,
  CreditApplicationEntity,
  DISBURSEMENT_CHANNEL_LABELS,
  DisbursementChannel,
  DisbursementEntity,
  SupportAgentEntity,
} from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { AuthService, extractApiErrorMessage } from '../../core/security/auth.service';
import {
  formatCompactMzn,
  formatCurrencyMzn,
  formatDateTime,
  formatPercent,
} from '../../core/utils/formatters';
import { KpiCardComponent } from '../../shared/components/kpi-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    KpiCardComponent,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-ink">
            Dashboard Executivo
          </h1>
          <p class="mt-0.5 text-sm text-brand-muted">
            Indicadores em tempo real obtidos do API Gateway (smart-auth, smart-credit e smart-payments)
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            mat-stroked-button
            class="!rounded-xl !border-brand-border !text-xs !font-semibold !text-brand-ink"
            (click)="loadDashboard()"
            [disabled]="loading()"
          >
            <mat-icon class="mr-1">refresh</mat-icon>
            Actualizar
          </button>

          @if (auth.hasPermission('LOOKUP_SCVD')) {
            <a
              mat-flat-button
              color="primary"
              routerLink="/scvd"
              class="!rounded-xl !text-xs !font-semibold"
            >
              <mat-icon class="mr-1">person_search</mat-icon>
              Consultar FAE (SCVD)
            </a>
          }
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" class="!rounded-full"></mat-progress-bar>
      }

      @if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 flex items-center justify-between gap-4">
          <span class="flex items-center gap-2">
            <mat-icon class="text-rose-600">cloud_off</mat-icon>
            {{ errorMessage() }}
          </span>
          <button mat-stroked-button class="!border-rose-300 !text-rose-800" (click)="loadDashboard()">
            Tentar Novamente
          </button>
        </div>
      }

      <!-- KPIs Reais -->
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <app-kpi-card
          label="Volume em Pedidos"
          [value]="formatCompactMzn(totalRequestedMzn())"
          icon="account_balance_wallet"
          [subtitle]="credits().length + ' processo(s) em credit_db'"
        />
        <app-kpi-card
          label="Aguardam Aprovação OTP"
          [value]="String(awaitingOtpCount())"
          icon="verified_user"
          subtitle="Link seguro Web + Biometria SCVD"
        />
        <app-kpi-card
          label="Total Desembolsado"
          [value]="formatCompactMzn(totalDisbursedMzn())"
          icon="payments"
          [subtitle]="disbursements().length + ' liquidação(ões) registada(s)'"
        />
        <app-kpi-card
          label="Agentes Activos (TTL)"
          [value]="String(activeAgentsCount())"
          icon="badge"
          [subtitle]="agents().length + ' agente(s) cadastrado(s)'"
        />
      </div>

      <div class="grid gap-6 lg:grid-cols-12">
        <!-- Pedidos Recentes -->
        <section class="lg:col-span-8 rounded-2xl border border-brand-border bg-white overflow-hidden">
          <div class="flex items-center justify-between px-6 py-4 border-b border-brand-border">
            <div>
              <h2 class="font-display text-base font-bold text-brand-ink">
                Pedidos Recentes de Crédito FAE
              </h2>
              <p class="text-xs text-brand-muted">Fonte: GET /api/v1/credits</p>
            </div>
            <a routerLink="/credits" class="text-xs font-semibold text-brand-primary hover:underline flex items-center gap-0.5">
              Gerir pedidos
              <mat-icon class="!text-[16px] !w-4 !h-4">chevron_right</mat-icon>
            </a>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-brand-surface/70 text-[11px] uppercase tracking-wider text-brand-muted">
                <tr>
                  <th class="px-5 py-3 font-semibold">Processo / NUIT</th>
                  <th class="px-4 py-3 font-semibold">Montante / Prazo</th>
                  <th class="px-4 py-3 font-semibold">Canal</th>
                  <th class="px-4 py-3 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-brand-border">
                @for (app of recentCredits(); track app.applicationId) {
                  <tr class="hover:bg-brand-surface/40 transition">
                    <td class="px-5 py-3.5">
                      <p class="font-mono font-semibold text-brand-ink">{{ app.applicationId }}</p>
                      <p class="text-xs text-brand-muted">
                        NUIT {{ app.nuit }} · {{ app.operationType }}
                        @if (app.agentCode) {
                          · Agente {{ app.agentCode }}
                        }
                      </p>
                    </td>
                    <td class="px-4 py-3.5 whitespace-nowrap">
                      <p class="font-semibold text-brand-ink tabular-nums">
                        {{ formatCurrencyMzn(app.requestedAmountMzn) }}
                      </p>
                      <p class="text-xs text-brand-muted tabular-nums">
                        {{ app.termMonths }}m · {{ formatCurrencyMzn(app.monthlyInstallmentMzn) }}/mês
                      </p>
                    </td>
                    <td class="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-brand-ink">
                      {{ channelLabels[app.disbursementChannel] }}
                    </td>
                    <td class="px-4 py-3.5 whitespace-nowrap">
                      <app-status-badge
                        [label]="statusMeta[app.status].shortLabel"
                        [tone]="statusMeta[app.status].tone"
                      />
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="px-6 py-10 text-center text-sm text-brand-muted">
                      Ainda não existem pedidos de crédito registados na API.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <!-- Coluna Direita: Distribuição de Canais + Integridade SHA-256 -->
        <div class="lg:col-span-4 space-y-6">
          <section class="rounded-2xl border border-brand-border bg-white p-5">
            <h2 class="font-display text-base font-bold text-brand-ink">
              Distribuição por Canal
            </h2>
            <p class="text-xs text-brand-muted mb-4">Volume solicitado por modalidade de desembolso</p>

            @if (channelDistribution().length > 0) {
              <div class="space-y-3.5">
                @for (row of channelDistribution(); track row.channel) {
                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-semibold text-brand-ink">
                        {{ channelLabels[row.channel] }} ({{ row.count }})
                      </span>
                      <span class="font-semibold text-brand-primary tabular-nums">
                        {{ formatPercent(row.share, 0) }}
                      </span>
                    </div>
                    <div class="h-2 w-full rounded-full bg-brand-surface overflow-hidden">
                      <div class="h-full rounded-full bg-brand-primary" [style.width.%]="row.share * 100"></div>
                    </div>
                    <p class="text-[11px] text-brand-muted tabular-nums">{{ formatCurrencyMzn(row.volume) }}</p>
                  </div>
                }
              </div>
            } @else {
              <p class="text-xs text-brand-muted">Sem movimentos registados.</p>
            }
          </section>

          @if (auth.hasPermission('VIEW_AUDIT_TRAIL')) {
            <section class="rounded-2xl border border-brand-border bg-white p-5 space-y-3">
              <div class="flex items-center justify-between">
                <h2 class="font-display text-base font-bold text-brand-ink">
                  Integridade SHA-256
                </h2>
                <a routerLink="/audit" class="text-xs font-semibold text-brand-primary hover:underline">
                  Auditoria
                </a>
              </div>

              @if (integrity(); as check) {
                <div
                  class="rounded-xl p-3.5 border text-xs flex items-center gap-2.5"
                  [class]="check.valid ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'"
                >
                  <mat-icon [class]="check.valid ? 'text-emerald-600' : 'text-rose-600'">
                    {{ check.valid ? 'verified' : 'gpp_bad' }}
                  </mat-icon>
                  <div>
                    <p class="font-bold">
                      {{ check.valid ? 'Cadeia SHA-256 Íntegra' : 'Adulteração Detectada' }}
                    </p>
                    <p>{{ check.totalEntries }} evento(s) verificado(s) desde GENESIS</p>
                  </div>
                </div>
              }

              <div class="space-y-2.5">
                @for (ev of recentAuditLogs(); track ev.sequenceNum) {
                  <div class="rounded-xl bg-brand-surface/70 p-3 border border-brand-border/70">
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono text-[11px] font-bold text-brand-primary truncate">
                        #{{ ev.sequenceNum }} · {{ ev.action }}
                      </span>
                      <span class="text-[10px] text-brand-muted whitespace-nowrap">
                        {{ formatDateTime(ev.recordedAt) }}
                      </span>
                    </div>
                    <p class="mt-1 text-xs text-brand-ink line-clamp-2">{{ ev.summary }}</p>
                  </div>
                } @empty {
                  <p class="text-xs text-brand-muted">Sem eventos na trilha de auditoria.</p>
                }
              </div>
            </section>
          }
        </div>
      </div>
    </div>
  `,
})
export class DashboardPageComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(SmartCashApiService);

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly credits = signal<CreditApplicationEntity[]>([]);
  readonly agents = signal<SupportAgentEntity[]>([]);
  readonly disbursements = signal<DisbursementEntity[]>([]);
  readonly auditLogs = signal<AuditLogEntity[]>([]);
  readonly integrity = signal<AuditIntegrityResponse | null>(null);

  readonly statusMeta = CREDIT_STATUS_META;
  readonly channelLabels = DISBURSEMENT_CHANNEL_LABELS;
  readonly formatCurrencyMzn = formatCurrencyMzn;
  readonly formatCompactMzn = formatCompactMzn;
  readonly formatPercent = formatPercent;
  readonly formatDateTime = formatDateTime;
  readonly String = String;

  readonly totalRequestedMzn = computed(() =>
    this.credits().reduce((sum, c) => sum + Number(c.requestedAmountMzn || 0), 0)
  );

  readonly awaitingOtpCount = computed(
    () => this.credits().filter((c) => c.status === 'AWAITING_FAE_WEB_APPROVAL').length
  );

  readonly totalDisbursedMzn = computed(() =>
    this.disbursements().reduce((sum, d) => sum + Number(d.amountMzn || 0), 0)
  );

  readonly activeAgentsCount = computed(() => this.agents().filter((a) => a.active).length);

  readonly recentCredits = computed(() => [...this.credits()].reverse().slice(0, 6));
  readonly recentAuditLogs = computed(() => [...this.auditLogs()].reverse().slice(0, 3));

  readonly channelDistribution = computed(() => {
    const items = this.credits();
    const total = items.reduce((sum, a) => sum + Number(a.requestedAmountMzn || 0), 0) || 1;
    const grouped = new Map<DisbursementChannel, { count: number; volume: number }>();

    for (const item of items) {
      const current = grouped.get(item.disbursementChannel) ?? { count: 0, volume: 0 };
      current.count += 1;
      current.volume += Number(item.requestedAmountMzn || 0);
      grouped.set(item.disbursementChannel, current);
    }

    return Array.from(grouped.entries()).map(([channel, stats]) => ({
      channel,
      count: stats.count,
      volume: stats.volume,
      share: stats.volume / total,
    }));
  });

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    let firstError = '';
    const safeRequest = <T>(
      obs: Observable<ApiResponse<T>>,
      fallback: T
    ): Observable<ApiResponse<T>> =>
      obs.pipe(
        catchError((err: unknown) => {
          if (!firstError) {
            firstError = extractApiErrorMessage(err);
          }
          return of<ApiResponse<T>>({ success: false, message: '', data: fallback, timestamp: '' });
        })
      );

    const emptyResponse = <T>(data: T): Observable<ApiResponse<T>> =>
      of({ success: true, message: '', data, timestamp: '' });

    forkJoin({
      credits: safeRequest(this.api.listCredits(), [] as CreditApplicationEntity[]),
      agents: this.auth.hasPermission('MANAGE_AGENTS')
        ? safeRequest(this.api.listAgents(), [] as SupportAgentEntity[])
        : emptyResponse<SupportAgentEntity[]>([]),
      disbursements: this.auth.hasPermission('MANAGE_DISBURSEMENTS')
        ? safeRequest(this.api.listDisbursements(), [] as DisbursementEntity[])
        : emptyResponse<DisbursementEntity[]>([]),
      audit: this.auth.hasPermission('VIEW_AUDIT_TRAIL')
        ? safeRequest(this.api.listAuditLogs(), [] as AuditLogEntity[])
        : emptyResponse<AuditLogEntity[]>([]),
      integrity: this.auth.hasPermission('VIEW_AUDIT_TRAIL')
        ? safeRequest(this.api.verifyAuditIntegrity(), null as AuditIntegrityResponse | null)
        : emptyResponse<AuditIntegrityResponse | null>(null),
    }).subscribe((res) => {
      this.credits.set(res.credits.data ?? []);
      this.agents.set(res.agents.data ?? []);
      this.disbursements.set(res.disbursements.data ?? []);
      this.auditLogs.set(res.audit.data ?? []);
      this.integrity.set(res.integrity.data ?? null);
      this.errorMessage.set(firstError);
      this.loading.set(false);
    });
  }
}
