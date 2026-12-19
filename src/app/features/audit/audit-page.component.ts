import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuditIntegrityResponse, AuditLogEntity } from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { formatDateTime } from '../../core/utils/formatters';

@Component({
  selector: 'app-audit-page',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSnackBarModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-ink">
            Auditoria Imutável (SHA-256 Hash Chain)
          </h1>
          <p class="mt-0.5 text-sm text-brand-muted">
            Registos reais de <code class="font-mono text-xs">/api/v1/audit/logs</code> (<code class="font-mono text-xs">smart-payments</code>) com verificação criptográfica desde GENESIS
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button mat-stroked-button class="!rounded-xl !border-brand-border !text-xs" (click)="verifyIntegrity()">
            <mat-icon class="mr-1">verified_user</mat-icon>
            Verificar Integridade SHA-256
          </button>
          <button mat-flat-button color="primary" class="!rounded-xl !text-xs" (click)="downloadCsv()">
            <mat-icon class="mr-1">download</mat-icon>
            Exportar CSV (API)
          </button>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      }

      @if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-xs text-rose-800">
          {{ errorMessage() }}
        </div>
      }

      @if (integrity(); as check) {
        <div
          class="rounded-2xl border px-5 py-3.5 text-xs flex items-center gap-2.5"
          [class]="check.valid ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-rose-50 border-rose-200 text-rose-900'"
        >
          <mat-icon [class]="check.valid ? 'text-emerald-600' : 'text-rose-600'">
            {{ check.valid ? 'verified' : 'gpp_bad' }}
          </mat-icon>
          <span>
            <strong>{{ check.valid ? 'Integridade Criptográfica Confirmada' : 'Falha de Integridade Detectada' }}</strong>
            — {{ check.totalEntries }} evento(s) encadeado(s) validado(s) pela API.
          </span>
        </div>
      }

      <!-- Filtros -->
      <div class="rounded-2xl border border-brand-border bg-white p-4 flex flex-col md:flex-row gap-3">
        <mat-form-field appearance="outline" class="flex-1 !mb-[-1.25em]">
          <mat-label>Pesquisar por Acção, Actor, NUIT, Referência ou Hash</mat-label>
          <mat-icon matPrefix class="!text-brand-muted mr-1">search</mat-icon>
          <input matInput [ngModel]="query()" (ngModelChange)="query.set($event)" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="md:w-64 !mb-[-1.25em]">
          <mat-label>Microsserviço</mat-label>
          <mat-select [ngModel]="serviceFilter()" (ngModelChange)="serviceFilter.set($event)">
            <mat-option value="ALL">Todos</mat-option>
            @for (svc of services(); track svc) {
              <mat-option [value]="svc">{{ svc }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      <!-- Tabela -->
      <section class="rounded-2xl border border-brand-border bg-white overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-brand-surface/80 text-[11px] uppercase tracking-wider text-brand-muted">
              <tr>
                <th class="px-5 py-3.5 font-semibold">Seq / Data</th>
                <th class="px-4 py-3.5 font-semibold">Actor & Perfil</th>
                <th class="px-4 py-3.5 font-semibold">Acção / Referência</th>
                <th class="px-4 py-3.5 font-semibold">Resumo</th>
                <th class="px-5 py-3.5 font-semibold">SHA-256 Entry Hash</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-border">
              @for (ev of filteredEvents(); track ev.sequenceNum) {
                <tr class="hover:bg-brand-surface/40 transition align-top">
                  <td class="px-5 py-3.5 whitespace-nowrap">
                    <p class="font-mono text-xs font-bold text-brand-ink">#{{ ev.sequenceNum }}</p>
                    <p class="text-[11px] text-brand-muted">{{ formatDateTime(ev.recordedAt) }}</p>
                    <span class="mt-1 inline-block rounded bg-brand-surface px-1.5 py-0.5 font-mono text-[10px] text-brand-muted border border-brand-border">
                      {{ ev.serviceName }}
                    </span>
                  </td>
                  <td class="px-4 py-3.5 whitespace-nowrap">
                    <p class="font-mono text-xs font-semibold text-brand-ink">{{ ev.actorId }}</p>
                    <p class="text-[11px] text-brand-muted">{{ ev.actorRole || '—' }}</p>
                    @if (ev.nuit) {
                      <p class="text-[10px] font-mono text-brand-muted">NUIT {{ ev.nuit }}</p>
                    }
                  </td>
                  <td class="px-4 py-3.5 whitespace-nowrap">
                    <p class="font-mono text-xs font-bold text-brand-primary">{{ ev.action }}</p>
                    <p class="text-[11px] font-mono text-brand-muted">{{ ev.referenceId || '—' }}</p>
                  </td>
                  <td class="px-4 py-3.5 text-xs text-brand-ink max-w-md">
                    {{ ev.summary || '—' }}
                  </td>
                  <td class="px-5 py-3.5 whitespace-nowrap">
                    <code class="rounded bg-brand-soft/70 px-2 py-1 font-mono text-[11px] text-brand-primary" [title]="ev.entryHash">
                      {{ ev.entryHash.slice(0, 16) }}…
                    </code>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="px-6 py-12 text-center text-sm text-brand-muted">
                    Nenhum registo de auditoria disponível na API.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
})
export class AuditPageComponent implements OnInit {
  private readonly api = inject(SmartCashApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly logs = signal<AuditLogEntity[]>([]);
  readonly integrity = signal<AuditIntegrityResponse | null>(null);
  readonly query = signal('');
  readonly serviceFilter = signal('ALL');

  readonly formatDateTime = formatDateTime;

  readonly services = computed(() => {
    const set = new Set(this.logs().map((l) => l.serviceName));
    return Array.from(set).sort();
  });

  readonly filteredEvents = computed(() => {
    const q = this.query().trim().toLowerCase();
    const svc = this.serviceFilter();

    return [...this.logs()]
      .reverse()
      .filter((e) => {
        const matchSvc = svc === 'ALL' || e.serviceName === svc;
        const matchQ =
          !q ||
          e.action.toLowerCase().includes(q) ||
          e.actorId.toLowerCase().includes(q) ||
          (e.nuit ?? '').includes(q) ||
          (e.referenceId ?? '').toLowerCase().includes(q) ||
          (e.summary ?? '').toLowerCase().includes(q) ||
          e.entryHash.toLowerCase().includes(q);
        return matchSvc && matchQ;
      });
  });

  ngOnInit(): void {
    this.loadLogs();
  }

  loadLogs(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.listAuditLogs().subscribe({
      next: (res) => {
        this.logs.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  verifyIntegrity(): void {
    this.api.verifyAuditIntegrity().subscribe({
      next: (res) => {
        this.integrity.set(res.data);
        this.snackBar.open(res.message, 'OK', { duration: 3500 });
      },
      error: (err) => {
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 5000 });
      },
    });
  }

  downloadCsv(): void {
    this.api.exportAuditCsv().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `bancosmart-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
      },
    });
  }
}
