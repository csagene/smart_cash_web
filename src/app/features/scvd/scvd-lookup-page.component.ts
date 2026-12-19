import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import {
  FaeLookupResponse,
  ScvdFixationOrderDto,
  SimulationResponse,
} from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { formatCurrencyMzn, formatDateTime, isValidNuit } from '../../core/utils/formatters';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-scvd-lookup-page',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-ink">
          Consulta FAE no SCVD (CEDSIF, IP) & Simulador
        </h1>
        <p class="mt-0.5 text-sm text-brand-muted">
          Consulta em tempo real ao vínculo funcional, rendimento líquido, margem consignável e fixações SCVD (<code class="font-mono text-xs">GET /api/v1/identity/fae/&#123;nuit&#125;</code>)
        </p>
      </div>

      <!-- Formulário de Consulta por NUIT -->
      <section class="rounded-2xl border border-brand-border bg-white p-5 space-y-4">
        <form (ngSubmit)="searchFae()" class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-start">
          <mat-form-field appearance="outline" class="flex-1 !mb-[-1.25em]">
            <mat-label>NUIT do Funcionário Público (9 dígitos)</mat-label>
            <mat-icon matPrefix class="!text-brand-muted mr-1">badge</mat-icon>
            <input
              matInput
              name="nuit"
              maxlength="9"
              [(ngModel)]="nuitInput"
              placeholder="Ex: 104892371"
              required
            />
          </mat-form-field>

          <button
            mat-flat-button
            color="primary"
            type="submit"
            [disabled]="loading()"
            class="!h-14 !rounded-xl !px-6"
          >
            <mat-icon class="mr-1">search</mat-icon>
            Consultar SCVD
          </button>
        </form>

        @if (loading()) {
          <mat-progress-bar mode="indeterminate"></mat-progress-bar>
        }

        @if (errorMessage()) {
          <div class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            {{ errorMessage() }}
          </div>
        }
      </section>

      @if (faeProfile(); as fae) {
        <div class="grid gap-6 lg:grid-cols-12">
          <!-- Dados Oficiais SCVD -->
          <section class="lg:col-span-6 rounded-2xl border border-brand-border bg-white p-6 space-y-4">
            <div class="flex items-start justify-between gap-3 border-b border-brand-border pb-4">
              <div>
                <p class="font-mono text-xs font-bold text-brand-primary">NUIT {{ fae.nuit }}</p>
                <h2 class="font-display text-lg font-bold text-brand-ink">{{ fae.fullName }}</h2>
                <p class="text-xs text-brand-muted">{{ fae.employerEntity }}</p>
              </div>
              <app-status-badge
                [label]="fae.activeEmployment ? 'Vínculo Activo SCVD' : 'Vínculo Inactivo'"
                [tone]="fae.activeEmployment ? 'success' : 'danger'"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div class="rounded-xl bg-brand-surface p-4 border border-brand-border">
                <p class="text-xs text-brand-muted">Rendimento Líquido Mensal</p>
                <p class="font-display text-lg font-bold text-brand-ink tabular-nums mt-0.5">
                  {{ formatCurrencyMzn(fae.netMonthlyIncomeMzn) }}
                </p>
              </div>
              <div class="rounded-xl bg-brand-soft/60 p-4 border border-brand-primary/20">
                <p class="text-xs text-brand-primary font-semibold">Margem Consignável Disponível</p>
                <p class="font-display text-lg font-extrabold text-brand-primary tabular-nums mt-0.5">
                  {{ formatCurrencyMzn(fae.availableConsignableMarginMzn) }}
                </p>
              </div>
            </div>

            <!-- Fixações SCVD (Fonte de Verdade) -->
            <div class="pt-2 space-y-2.5">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Pedidos de Fixação no SCVD ({{ scvdFixations().length }})
              </h3>

              @for (ord of scvdFixations(); track ord.scvdOrderId) {
                <div class="rounded-xl border border-brand-border p-3.5 text-xs flex items-center justify-between gap-3">
                  <div>
                    <p class="font-mono font-bold text-brand-ink">{{ ord.scvdOrderId }}</p>
                    <p class="text-brand-muted">
                      {{ ord.institution }} · {{ formatCurrencyMzn(ord.requestedAmountMzn) }} ({{ ord.termMonths }}m)
                    </p>
                    <p class="text-[11px] text-brand-muted">
                      Prestação: {{ formatCurrencyMzn(ord.monthlyInstallmentMzn) }} · {{ formatDateTime(ord.submittedAt) }}
                    </p>
                  </div>
                  <app-status-badge [label]="ord.status" tone="info" />
                </div>
              } @empty {
                <p class="text-xs text-brand-muted">Sem pedidos de fixação registados no SCVD para este NUIT.</p>
              }
            </div>
          </section>

          <!-- Simulador Real (POST /api/v1/simulations) -->
          <section class="lg:col-span-6 rounded-2xl border border-brand-border bg-white p-6 space-y-4">
            <div>
              <h2 class="font-display text-base font-bold text-brand-ink">
                Simulador Parametrizado (Banco Smart)
              </h2>
              <p class="text-xs text-brand-muted">
                Calculado em tempo real em <code class="font-mono">POST /api/v1/simulations</code> com a margem oficial do SCVD
              </p>
            </div>

            <form (ngSubmit)="runSimulation()" class="grid sm:grid-cols-2 gap-3">
              <mat-form-field appearance="outline">
                <mat-label>Montante Solicitado (MZN)</mat-label>
                <input matInput type="number" name="amount" [(ngModel)]="simForm.requestedAmountMzn" min="5000" required />
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Prazo (Meses)</mat-label>
                <input matInput type="number" name="term" [(ngModel)]="simForm.termMonths" min="6" max="60" required />
              </mat-form-field>

              <mat-form-field appearance="outline" class="sm:col-span-2">
                <mat-label>Tipo de Operação</mat-label>
                <mat-select name="opType" [(ngModel)]="simForm.operationType">
                  <mat-option value="NEW_LOAN">Novo Crédito (NEW_LOAN)</mat-option>
                  <mat-option value="TOP_UP">Reforço / Top-Up (TOP_UP)</mat-option>
                  <mat-option value="RESTRUCTURING">Reestruturação (RESTRUCTURING)</mat-option>
                </mat-select>
              </mat-form-field>

              <button
                mat-flat-button
                color="primary"
                type="submit"
                [disabled]="simLoading()"
                class="sm:col-span-2 !h-11 !rounded-xl"
              >
                <mat-icon class="mr-1">calculate</mat-icon>
                Calcular Simulação na API
              </button>
            </form>

            @if (simError()) {
              <div class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                {{ simError() }}
              </div>
            }

            @if (simulation(); as sim) {
              <div class="rounded-2xl border border-brand-border bg-brand-surface p-4 space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-semibold text-brand-muted">Elegibilidade de Margem</span>
                  <app-status-badge
                    [label]="sim.eligibleWithinMargin ? 'Elegível na Margem' : 'Excede Margem'"
                    [tone]="sim.eligibleWithinMargin ? 'success' : 'danger'"
                  />
                </div>

                <div class="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p class="text-brand-muted">Prestação Mensal</p>
                    <p class="font-display text-base font-bold text-brand-primary tabular-nums">
                      {{ formatCurrencyMzn(sim.monthlyInstallmentMzn) }}
                    </p>
                  </div>
                  <div>
                    <p class="text-brand-muted">Custo Total do Crédito</p>
                    <p class="font-display text-base font-bold text-brand-ink tabular-nums">
                      {{ formatCurrencyMzn(sim.totalCreditCostMzn) }}
                    </p>
                  </div>
                  <div>
                    <p class="text-brand-muted">TAN Aplicada</p>
                    <p class="font-bold text-brand-ink">{{ sim.annualRatePercent }}%</p>
                  </div>
                  <div>
                    <p class="text-brand-muted">Seguro / Imposto de Selo</p>
                    <p class="font-bold text-brand-ink tabular-nums">
                      {{ formatCurrencyMzn(sim.insuranceFeeMzn) }} / {{ formatCurrencyMzn(sim.stampDutyMzn) }}
                    </p>
                  </div>
                </div>

                @if (sim.requiresPhysicalGuarantee) {
                  <div class="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900 font-medium">
                    Montante acima do limiar configurado: exige conferência de Garantia Física / Livrança no Backoffice.
                  </div>
                }
              </div>
            }
          </section>
        </div>
      }
    </div>
  `,
})
export class ScvdLookupPageComponent {
  private readonly api = inject(SmartCashApiService);

  nuitInput = '';
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly faeProfile = signal<FaeLookupResponse | null>(null);
  readonly scvdFixations = signal<ScvdFixationOrderDto[]>([]);

  readonly simLoading = signal(false);
  readonly simError = signal('');
  readonly simulation = signal<SimulationResponse | null>(null);

  simForm = {
    requestedAmountMzn: 150000,
    termMonths: 36,
    operationType: 'NEW_LOAN',
  };

  readonly formatCurrencyMzn = formatCurrencyMzn;
  readonly formatDateTime = formatDateTime;

  searchFae(): void {
    const cleaned = this.nuitInput.replace(/\D/g, '');
    if (!isValidNuit(cleaned)) {
      this.errorMessage.set('Introduza um NUIT válido com exactamente 9 dígitos.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.simulation.set(null);

    forkJoin({
      profile: this.api.lookupFaeByNuit(cleaned),
      fixations: this.api.listScvdFixationsByNuit(cleaned),
    }).subscribe({
      next: ({ profile, fixations }) => {
        this.faeProfile.set(profile.data);
        this.scvdFixations.set(fixations.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.faeProfile.set(null);
        this.scvdFixations.set([]);
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  runSimulation(): void {
    const fae = this.faeProfile();
    if (!fae) {
      return;
    }

    this.simLoading.set(true);
    this.simError.set('');

    this.api
      .simulateCredit({
        requestedAmountMzn: Number(this.simForm.requestedAmountMzn),
        termMonths: Number(this.simForm.termMonths),
        availableMarginMzn: Number(fae.availableConsignableMarginMzn),
        operationType: this.simForm.operationType,
      })
      .subscribe({
        next: (res) => {
          this.simulation.set(res.data);
          this.simLoading.set(false);
        },
        error: (err) => {
          this.simError.set(extractApiErrorMessage(err));
          this.simLoading.set(false);
        },
      });
  }
}
