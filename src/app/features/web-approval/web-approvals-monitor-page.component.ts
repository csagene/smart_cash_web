import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CREDIT_STATUS_META, CreditApplicationEntity } from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { formatCurrencyMzn, formatDateTime } from '../../core/utils/formatters';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-web-approvals-monitor-page',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressBarModule, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-ink">
            Aprovações Web Seguras (Biometria SCVD + OTP)
          </h1>
          <p class="mt-0.5 text-sm text-brand-muted">
            Sessões activas com <code class="font-mono text-xs">webApprovalToken</code> gerado em <code class="font-mono text-xs">smart-credit</code>
          </p>
        </div>

        <button mat-stroked-button class="!rounded-xl !border-brand-border !text-xs" (click)="load()">
          <mat-icon class="mr-1">refresh</mat-icon>
          Actualizar
        </button>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }

      @if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-xs text-rose-800">
          {{ errorMessage() }}
        </div>
      }

      <div class="grid gap-4 md:grid-cols-2">
        @for (app of approvalApplications(); track app.applicationId) {
          <article class="rounded-2xl border border-brand-border bg-white p-5 space-y-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <p class="font-mono text-xs font-bold text-brand-primary">{{ app.applicationId }}</p>
                <h2 class="font-display text-base font-bold text-brand-ink">NUIT {{ app.nuit }}</h2>
                <p class="text-xs text-brand-muted">MRF: {{ app.mrfReference || '—' }}</p>
              </div>
              <app-status-badge
                [label]="statusMeta[app.status].shortLabel"
                [tone]="statusMeta[app.status].tone"
              />
            </div>

            <div class="grid grid-cols-2 gap-3 rounded-xl bg-brand-surface p-3.5 text-xs">
              <div>
                <p class="text-brand-muted">Montante / Prazo</p>
                <p class="font-bold text-brand-ink tabular-nums">
                  {{ formatCurrencyMzn(app.requestedAmountMzn) }} · {{ app.termMonths }}m
                </p>
              </div>
              <div>
                <p class="text-brand-muted">Token Web</p>
                <p class="font-mono font-semibold text-brand-primary truncate">{{ app.webApprovalToken }}</p>
              </div>
            </div>

            <div class="flex items-center justify-between pt-2 border-t border-brand-border">
              <span class="text-[11px] text-brand-muted">{{ formatDateTime(app.createdAt) }}</span>
              <a
                mat-stroked-button
                [routerLink]="['/aprovacao', app.webApprovalToken]"
                [queryParams]="{ nuit: app.nuit }"
                class="!rounded-xl !text-xs !border-brand-primary/40 !text-brand-primary"
              >
                <mat-icon class="!text-[16px] mr-1">open_in_new</mat-icon>
                Abrir Link do FAE
              </a>
            </div>
          </article>
        } @empty {
          <div class="md:col-span-2 rounded-2xl border border-brand-border bg-white p-10 text-center text-sm text-brand-muted">
            Nenhum link de aprovação web encontrado. Submeta um pedido de crédito em Créditos para gerar uma sessão.
          </div>
        }
      </div>
    </div>
  `,
})
export class WebApprovalsMonitorPageComponent implements OnInit {
  private readonly api = inject(SmartCashApiService);

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly credits = signal<CreditApplicationEntity[]>([]);

  readonly statusMeta = CREDIT_STATUS_META;
  readonly formatCurrencyMzn = formatCurrencyMzn;
  readonly formatDateTime = formatDateTime;

  readonly approvalApplications = computed(() =>
    this.credits().filter((app) => Boolean(app.webApprovalToken))
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.listCredits().subscribe({
      next: (res) => {
        this.credits.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }
}
