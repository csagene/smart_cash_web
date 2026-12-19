import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  CREDIT_STATUS_META,
  DISBURSEMENT_CHANNEL_LABELS,
  DisbursementChannel,
  DisbursementEntity,
} from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { formatCurrencyMzn, formatDateTime, isValidNuit } from '../../core/utils/formatters';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-disbursements-page',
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
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-ink">
            Desembolsos Multi-Canal & Reconciliação
          </h1>
          <p class="mt-0.5 text-sm text-brand-muted">
            Execução real em <code class="font-mono text-xs">/api/v1/disbursements</code> com <code class="font-mono text-xs">Idempotency-Key</code> e bloqueio antifraude de titularidade NUIT
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button mat-stroked-button class="!rounded-xl !border-brand-border !text-xs" (click)="loadDisbursements()">
            <mat-icon class="mr-1">refresh</mat-icon>
            Actualizar
          </button>
          <button
            mat-flat-button
            color="primary"
            class="!rounded-xl !text-xs"
            (click)="showExecuteForm.set(!showExecuteForm())"
          >
            <mat-icon class="mr-1">{{ showExecuteForm() ? 'close' : 'send' }}</mat-icon>
            {{ showExecuteForm() ? 'Fechar' : 'Executar Desembolso' }}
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

      @if (showExecuteForm()) {
        <section class="rounded-2xl border border-brand-primary/30 bg-white p-6 space-y-4">
          <h2 class="font-display text-base font-bold text-brand-ink">
            Nova Ordem de Desembolso (POST /api/v1/disbursements)
          </h2>

          <form (ngSubmit)="executeDisbursement()" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <mat-form-field appearance="outline">
              <mat-label>Application ID</mat-label>
              <input matInput name="appId" [(ngModel)]="form.applicationId" placeholder="BS-2026-XXXXXX" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>NUIT do FAE (9 dígitos)</mat-label>
              <input matInput name="faeNuit" maxlength="9" [(ngModel)]="form.faeNuit" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>NUIT do Titular da Conta/Carteira</mat-label>
              <input matInput name="holderNuit" maxlength="9" [(ngModel)]="form.destinationHolderNuit" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Montante (MZN)</mat-label>
              <input matInput type="number" name="amount" [(ngModel)]="form.amountMzn" min="1" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Canal de Desembolso</mat-label>
              <mat-select name="channel" [(ngModel)]="form.channel">
                @for (ch of channels; track ch) {
                  <mat-option [value]="ch">{{ channelLabels[ch] }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Conta / NIB / Carteira de Destino</mat-label>
              <input matInput name="destRef" [(ngModel)]="form.destinationReference" required />
            </mat-form-field>

            <div class="sm:col-span-2 lg:col-span-3 flex items-center justify-between gap-3">
              <p class="text-xs text-brand-muted">
                A API valida automaticamente que o NUIT titular da conta/carteira corresponde ao NUIT do FAE (403 em caso de divergência).
              </p>
              <div class="flex gap-2">
                <button mat-stroked-button type="button" (click)="showExecuteForm.set(false)">Cancelar</button>
                <button mat-flat-button color="primary" type="submit" [disabled]="submitting()">
                  <mat-icon class="mr-1">payments</mat-icon>
                  Executar Liquidação
                </button>
              </div>
            </div>
          </form>
        </section>
      }

      <!-- Filtros por Canal -->
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          (click)="channelFilter.set('ALL')"
          class="rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer"
          [class]="
            channelFilter() === 'ALL'
              ? 'bg-brand-primary text-white border-brand-primary'
              : 'bg-white text-brand-muted border-brand-border hover:border-brand-primary/40'
          "
        >
          Todos os Canais
        </button>

        @for (ch of channels; track ch) {
          <button
            type="button"
            (click)="channelFilter.set(ch)"
            class="rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer"
            [class]="
              channelFilter() === ch
                ? 'bg-brand-primary text-white border-brand-primary'
                : 'bg-white text-brand-muted border-brand-border hover:border-brand-primary/40'
            "
          >
            {{ channelLabels[ch] }}
          </button>
        }
      </div>

      <!-- Tabela de Reconciliação -->
      <section class="rounded-2xl border border-brand-border bg-white overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-brand-surface/80 text-[11px] uppercase tracking-wider text-brand-muted">
              <tr>
                <th class="px-5 py-3.5 font-semibold">Disbursement / Processo</th>
                <th class="px-4 py-3.5 font-semibold">NUIT FAE</th>
                <th class="px-4 py-3.5 font-semibold">Canal & Destino</th>
                <th class="px-4 py-3.5 font-semibold">Montante</th>
                <th class="px-4 py-3.5 font-semibold">Estado</th>
                <th class="px-5 py-3.5 font-semibold">Processado em</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-border">
              @for (item of filteredDisbursements(); track item.disbursementId) {
                <tr class="hover:bg-brand-surface/40 transition">
                  <td class="px-5 py-4">
                    <p class="font-mono font-semibold text-brand-ink">{{ item.disbursementId }}</p>
                    <p class="text-xs text-brand-muted">{{ item.applicationId }}</p>
                  </td>
                  <td class="px-4 py-4 font-mono text-xs text-brand-ink">{{ item.faeNuit }}</td>
                  <td class="px-4 py-4 text-xs">
                    <p class="font-semibold text-brand-ink">{{ channelLabels[item.channel] }}</p>
                    <p class="font-mono text-brand-muted">{{ item.destinationReference }}</p>
                  </td>
                  <td class="px-4 py-4 font-display font-bold text-brand-primary tabular-nums whitespace-nowrap">
                    {{ formatCurrencyMzn(item.amountMzn) }}
                  </td>
                  <td class="px-4 py-4 whitespace-nowrap">
                    <app-status-badge
                      [label]="statusMeta[item.status].shortLabel"
                      [tone]="statusMeta[item.status].tone"
                    />
                  </td>
                  <td class="px-5 py-4 text-xs text-brand-muted whitespace-nowrap">
                    {{ formatDateTime(item.processedAt) }}
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-6 py-12 text-center text-sm text-brand-muted">
                    Nenhum desembolso registado em payments_db.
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
export class DisbursementsPageComponent implements OnInit {
  private readonly api = inject(SmartCashApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal('');
  readonly showExecuteForm = signal(false);
  readonly disbursements = signal<DisbursementEntity[]>([]);
  readonly channelFilter = signal<'ALL' | DisbursementChannel>('ALL');

  readonly statusMeta = CREDIT_STATUS_META;
  readonly channelLabels = DISBURSEMENT_CHANNEL_LABELS;
  readonly channels = Object.keys(DISBURSEMENT_CHANNEL_LABELS) as DisbursementChannel[];
  readonly formatCurrencyMzn = formatCurrencyMzn;
  readonly formatDateTime = formatDateTime;

  form = {
    applicationId: '',
    faeNuit: '',
    destinationHolderNuit: '',
    amountMzn: 0,
    channel: 'CONTA_BANCO_SMART' as DisbursementChannel,
    destinationReference: '',
  };

  readonly filteredDisbursements = computed(() => {
    const ch = this.channelFilter();
    return this.disbursements().filter((d) => ch === 'ALL' || d.channel === ch);
  });

  ngOnInit(): void {
    this.loadDisbursements();
  }

  loadDisbursements(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.listDisbursements().subscribe({
      next: (res) => {
        this.disbursements.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  executeDisbursement(): void {
    const faeNuit = this.form.faeNuit.replace(/\D/g, '');
    const holderNuit = this.form.destinationHolderNuit.replace(/\D/g, '');
    if (!isValidNuit(faeNuit) || !isValidNuit(holderNuit)) {
      this.snackBar.open('Informe NUITs válidos de 9 dígitos.', 'OK', { duration: 3000 });
      return;
    }

    this.submitting.set(true);
    this.api
      .executeDisbursement({
        applicationId: this.form.applicationId.trim(),
        faeNuit,
        destinationHolderNuit: holderNuit,
        amountMzn: Number(this.form.amountMzn),
        channel: this.form.channel,
        destinationReference: this.form.destinationReference.trim(),
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.showExecuteForm.set(false);
          this.snackBar.open(res.message, 'OK', { duration: 4000 });
          this.loadDisbursements();
        },
        error: (err) => {
          this.submitting.set(false);
          this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 5000 });
        },
      });
  }
}
