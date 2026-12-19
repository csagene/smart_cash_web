import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { BrandConfigService } from '../../core/config/brand-config.service';
import { RateParameterEntity } from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { formatCurrencyMzn } from '../../core/utils/formatters';

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSnackBarModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-ink">
          Taxas de Crédito & Configuração do Gateway
        </h1>
        <p class="mt-0.5 text-sm text-brand-muted">
          Actualização persistente de taxas em <code class="font-mono text-xs">PUT /api/v1/simulations/rates</code> (<code class="font-mono text-xs">smart-credit</code>) e identidade White Label
        </p>
      </div>

      <div class="grid gap-6 lg:grid-cols-12">
        <!-- Parametrização Real de Taxas (PUT /api/v1/simulations/rates) -->
        <section class="lg:col-span-6 rounded-2xl border border-brand-border bg-white p-6 space-y-4">
          <h2 class="font-display text-base font-bold text-brand-ink">
            Taxas & Limiar de Garantia Física (CONSIGNADO_FAE_DEFAULT)
          </h2>

          <form (ngSubmit)="saveRates()" class="grid sm:grid-cols-2 gap-3">
            <mat-form-field appearance="outline">
              <mat-label>Taxa Anual Nominal (%)</mat-label>
              <input matInput type="number" step="0.1" name="annualRate" [(ngModel)]="ratesForm.annualRatePercent" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Seguro de Crédito (%)</mat-label>
              <input matInput type="number" step="0.1" name="insurance" [(ngModel)]="ratesForm.insurancePercent" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Imposto de Selo (%)</mat-label>
              <input matInput type="number" step="0.1" name="stampDuty" [(ngModel)]="ratesForm.stampDutyPercent" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Limiar de Garantia Física (MZN)</mat-label>
              <input matInput type="number" step="1000" name="threshold" [(ngModel)]="ratesForm.physicalGuaranteeThreshold" required />
            </mat-form-field>

            <div class="sm:col-span-2 flex justify-end">
              <button mat-flat-button color="primary" type="submit" [disabled]="savingRates()" class="!rounded-xl">
                <mat-icon class="mr-1">save</mat-icon>
                Gravar Taxas na API
              </button>
            </div>
          </form>

          @if (savedRates(); as persisted) {
            <div class="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 space-y-1">
              <p class="font-bold">Parâmetros confirmados em credit_db ({{ persisted.productCode }}):</p>
              <p>
                TAN {{ persisted.annualRatePercent }}% · Seguro {{ persisted.insurancePercent }}% ·
                Imposto Selo {{ persisted.stampDutyPercent }}% · Limiar Garantia {{ formatCurrencyMzn(persisted.physicalGuaranteeThreshold) }}
              </p>
            </div>
          }
        </section>

        <!-- Identidade White Label & URL do API Gateway -->
        <section class="lg:col-span-6 rounded-2xl border border-brand-border bg-white p-6 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-display text-base font-bold text-brand-ink">
              White Label & Endpoint Gateway
            </h2>
            <button mat-stroked-button class="!rounded-xl !text-xs" (click)="resetBrand()">
              Repor Padrão
            </button>
          </div>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Nome da Instituição</mat-label>
            <input
              matInput
              [ngModel]="brand().institutionName"
              (ngModelChange)="brandService.updateBrandIdentity({ institutionName: $event })"
            />
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>Tagline</mat-label>
            <input
              matInput
              [ngModel]="brand().tagline"
              (ngModelChange)="brandService.updateBrandIdentity({ tagline: $event })"
            />
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-full">
            <mat-label>URL Base do API Gateway</mat-label>
            <input
              matInput
              [ngModel]="brand().apiBaseUrl"
              (ngModelChange)="brandService.updateBrandIdentity({ apiBaseUrl: $event })"
            />
          </mat-form-field>
        </section>
      </div>
    </div>
  `,
})
export class SettingsPageComponent {
  readonly brandService = inject(BrandConfigService);
  private readonly api = inject(SmartCashApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly brand = this.brandService.config;
  readonly savingRates = signal(false);
  readonly savedRates = signal<RateParameterEntity | null>(null);
  readonly formatCurrencyMzn = formatCurrencyMzn;

  ratesForm = {
    annualRatePercent: 22.0,
    insurancePercent: 2.0,
    stampDutyPercent: 0.5,
    physicalGuaranteeThreshold: 250000,
  };

  saveRates(): void {
    this.savingRates.set(true);
    this.api
      .updateRates({
        annualRatePercent: Number(this.ratesForm.annualRatePercent),
        insurancePercent: Number(this.ratesForm.insurancePercent),
        stampDutyPercent: Number(this.ratesForm.stampDutyPercent),
        physicalGuaranteeThreshold: Number(this.ratesForm.physicalGuaranteeThreshold),
      })
      .subscribe({
        next: (res) => {
          this.savingRates.set(false);
          this.savedRates.set(res.data);
          this.snackBar.open(res.message, 'OK', { duration: 3500 });
        },
        error: (err) => {
          this.savingRates.set(false);
          this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 5000 });
        },
      });
  }

  resetBrand(): void {
    this.brandService.resetDefaults();
    this.snackBar.open('Configuração padrão Banco Smart reposta.', 'OK', { duration: 2500 });
  }
}
