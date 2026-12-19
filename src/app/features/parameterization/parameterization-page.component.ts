import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { CreditProductDto, CreditTypeEntity } from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { formatCurrencyMzn } from '../../core/utils/formatters';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-parameterization-page',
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
    MatTabsModule,
    StatusBadgeComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-navy">
            Parametrização de Crédito — Banco Smart
          </h1>
          <p class="mt-0.5 text-sm text-brand-muted">
            Tipos de crédito, produtos, taxas de juro, montantes, prazos e taxa de esforço máxima (reflectidos em tempo real no Mobile)
          </p>
        </div>

        <button mat-stroked-button class="!rounded-xl !border-brand-border !text-xs" (click)="loadAll()">
          <mat-icon class="mr-1">refresh</mat-icon>
          Actualizar Catálogo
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

      <mat-tab-group animationDuration="200ms">
        <!-- TAB 1: PRODUTOS BANCO SMART -->
        <mat-tab label="Produtos Banco Smart">
          <div class="pt-5 space-y-5">
            <div class="flex justify-end">
              <button
                mat-flat-button
                color="primary"
                class="!rounded-xl !text-xs !text-white banco-smart-orange-gradient"
                (click)="showProductForm.set(!showProductForm())"
              >
                <mat-icon class="mr-1">{{ showProductForm() ? 'close' : 'add' }}</mat-icon>
                {{ showProductForm() ? 'Fechar Formulário' : 'Novo Produto Banco Smart' }}
              </button>
            </div>

            @if (showProductForm()) {
              <section class="rounded-2xl border border-brand-primary/30 bg-white p-6 space-y-4">
                <h2 class="font-display text-base font-bold text-brand-navy">Criar Produto de Crédito</h2>
                <form (ngSubmit)="createProduct()" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <mat-form-field appearance="outline">
                    <mat-label>Código</mat-label>
                    <input matInput name="pCode" [(ngModel)]="productForm.code" placeholder="SMART_PROMO_2026" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline" class="lg:col-span-2">
                    <mat-label>Descrição / Nome do Produto</mat-label>
                    <input matInput name="pDesc" [(ngModel)]="productForm.description" placeholder="Smart Campanha FAE" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Tipo de Crédito</mat-label>
                    <mat-select name="pType" [(ngModel)]="productForm.creditTypeId" required>
                      @for (t of creditTypes(); track t.id) {
                        <mat-option [value]="t.id">{{ t.description }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Taxa Anual (%)</mat-label>
                    <input matInput type="number" step="0.1" name="pRate" [(ngModel)]="productForm.interestRate" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Montante Mínimo (MZN)</mat-label>
                    <input matInput type="number" name="pMin" [(ngModel)]="productForm.minimumPrincipal" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Montante Máximo (MZN)</mat-label>
                    <input matInput type="number" name="pMax" [(ngModel)]="productForm.maximumPrincipal" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Prazo Mín. (Meses)</mat-label>
                    <input matInput type="number" name="pMinT" [(ngModel)]="productForm.minimumPaymentPeriod" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Prazo Máx. (Meses)</mat-label>
                    <input matInput type="number" name="pMaxT" [(ngModel)]="productForm.maximumPaymentPeriod" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Seguro (%)</mat-label>
                    <input matInput type="number" step="0.1" name="pIns" [(ngModel)]="productForm.insurancePercent" />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Imposto Selo (%)</mat-label>
                    <input matInput type="number" step="0.1" name="pStamp" [(ngModel)]="productForm.stampDutyPercent" />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Comissão Abertura (%)</mat-label>
                    <input matInput type="number" step="0.1" name="pFee" [(ngModel)]="productForm.processingFeePercent" />
                  </mat-form-field>

                  <div class="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
                    <button mat-stroked-button type="button" (click)="showProductForm.set(false)">Cancelar</button>
                    <button mat-flat-button color="primary" type="submit" [disabled]="saving()" class="!text-white banco-smart-orange-gradient">
                      <mat-icon class="mr-1">save</mat-icon>
                      Guardar Produto
                    </button>
                  </div>
                </form>
              </section>
            }

            <section class="rounded-2xl border border-brand-border bg-white overflow-hidden shadow-xs">
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead class="bg-brand-navy text-white text-[11px] uppercase tracking-wider">
                    <tr>
                      <th class="px-5 py-3.5 font-semibold">Produto / Tipo</th>
                      <th class="px-4 py-3.5 font-semibold">Taxa & Encargos</th>
                      <th class="px-4 py-3.5 font-semibold">Limites Montante</th>
                      <th class="px-4 py-3.5 font-semibold">Prazo / Esforço</th>
                      <th class="px-4 py-3.5 font-semibold">Estado</th>
                      <th class="px-4 py-3.5 font-semibold text-right">Acções</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-brand-border">
                    @for (p of products(); track p.id) {
                      <tr class="hover:bg-brand-soft/40 transition">
                        <td class="px-5 py-4">
                          <p class="font-bold text-brand-navy">{{ p.description }}</p>
                          <p class="font-mono text-xs text-brand-primary">{{ p.code }} · {{ p.creditTypeDescription }}</p>
                        </td>
                        <td class="px-4 py-4 text-xs tabular-nums">
                          <p class="font-bold text-brand-ink">{{ p.interestRate }}% / ano</p>
                          <p class="text-brand-muted">Seg {{ p.insurancePercent }}% · Selo {{ p.stampDutyPercent }}% · Ab {{ p.processingFeePercent }}%</p>
                        </td>
                        <td class="px-4 py-4 text-xs tabular-nums">
                          <p>{{ formatCurrencyMzn(p.minimumPrincipal) }}</p>
                          <p class="text-brand-muted">até {{ formatCurrencyMzn(p.maximumPrincipal) }}</p>
                        </td>
                        <td class="px-4 py-4 text-xs tabular-nums">
                          <p class="font-semibold">{{ p.minimumPaymentPeriod }} – {{ p.maximumPaymentPeriod }} meses</p>
                          <p class="text-brand-muted">Esforço máx: {{ p.maximumEffortRate }}%</p>
                        </td>
                        <td class="px-4 py-4">
                          <app-status-badge
                            [label]="p.active ? 'Activo' : 'Inactivo'"
                            [tone]="p.active ? 'success' : 'neutral'"
                          />
                        </td>
                        <td class="px-4 py-4 text-right">
                          <button mat-stroked-button class="!rounded-lg !text-xs" (click)="toggleProduct(p)">
                            {{ p.active ? 'Desactivar' : 'Activar' }}
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </mat-tab>

        <!-- TAB 2: TIPOS DE CRÉDITO -->
        <mat-tab label="Tipos de Crédito">
          <div class="pt-5 space-y-5">
            <div class="flex justify-end">
              <button
                mat-flat-button
                color="primary"
                class="!rounded-xl !text-xs !text-white banco-smart-orange-gradient"
                (click)="showTypeForm.set(!showTypeForm())"
              >
                <mat-icon class="mr-1">{{ showTypeForm() ? 'close' : 'add' }}</mat-icon>
                {{ showTypeForm() ? 'Fechar Formulário' : 'Novo Tipo de Crédito' }}
              </button>
            </div>

            @if (showTypeForm()) {
              <section class="rounded-2xl border border-brand-primary/30 bg-white p-6 space-y-4">
                <h2 class="font-display text-base font-bold text-brand-navy">Criar Tipo de Crédito</h2>
                <form (ngSubmit)="createType()" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <mat-form-field appearance="outline">
                    <mat-label>Código</mat-label>
                    <input matInput name="tCode" [(ngModel)]="typeForm.code" placeholder="EDUCACAO" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Descrição</mat-label>
                    <input matInput name="tDesc" [(ngModel)]="typeForm.description" placeholder="Crédito Educação" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Taxa Referência (%)</mat-label>
                    <input matInput type="number" step="0.1" name="tRate" [(ngModel)]="typeForm.referenceInterestRate" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Prazo Mín. (Meses)</mat-label>
                    <input matInput type="number" name="tMin" [(ngModel)]="typeForm.minimumAmortizationTime" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Prazo Máx. (Meses)</mat-label>
                    <input matInput type="number" name="tMax" [(ngModel)]="typeForm.maximumAmortizationTime" required />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Taxa de Esforço Máx. (%)</mat-label>
                    <input matInput type="number" step="0.5" name="tEff" [(ngModel)]="typeForm.maximumEffortRate" required />
                  </mat-form-field>

                  <div class="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                    <button mat-stroked-button type="button" (click)="showTypeForm.set(false)">Cancelar</button>
                    <button mat-flat-button color="primary" type="submit" [disabled]="saving()" class="!text-white banco-smart-orange-gradient">
                      <mat-icon class="mr-1">save</mat-icon>
                      Guardar Tipo
                    </button>
                  </div>
                </form>
              </section>
            }

            <section class="rounded-2xl border border-brand-border bg-white overflow-hidden shadow-xs">
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead class="bg-brand-navy text-white text-[11px] uppercase tracking-wider">
                    <tr>
                      <th class="px-5 py-3.5 font-semibold">Código / Descrição</th>
                      <th class="px-4 py-3.5 font-semibold">Taxa Ref.</th>
                      <th class="px-4 py-3.5 font-semibold">Amortização</th>
                      <th class="px-4 py-3.5 font-semibold">Esforço Máx.</th>
                      <th class="px-4 py-3.5 font-semibold">Estado</th>
                      <th class="px-4 py-3.5 font-semibold text-right">Acções</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-brand-border">
                    @for (t of creditTypes(); track t.id) {
                      <tr class="hover:bg-brand-soft/40 transition">
                        <td class="px-5 py-4">
                          <p class="font-bold text-brand-navy">{{ t.description }}</p>
                          <p class="font-mono text-xs text-brand-primary">{{ t.code }}</p>
                        </td>
                        <td class="px-4 py-4 font-semibold tabular-nums">{{ t.referenceInterestRate }}%</td>
                        <td class="px-4 py-4 text-xs tabular-nums">{{ t.minimumAmortizationTime }} – {{ t.maximumAmortizationTime }} meses</td>
                        <td class="px-4 py-4 font-bold text-brand-primary tabular-nums">{{ t.maximumEffortRate }}%</td>
                        <td class="px-4 py-4">
                          <app-status-badge
                            [label]="t.active ? 'Activo' : 'Inactivo'"
                            [tone]="t.active ? 'success' : 'neutral'"
                          />
                        </td>
                        <td class="px-4 py-4 text-right">
                          <button mat-stroked-button class="!rounded-lg !text-xs" (click)="toggleType(t)">
                            {{ t.active ? 'Desactivar' : 'Activar' }}
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </mat-tab>
      </mat-tab-group>
    </div>
  `,
})
export class ParameterizationPageComponent implements OnInit {
  private readonly api = inject(SmartCashApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly showTypeForm = signal(false);
  readonly showProductForm = signal(false);
  readonly creditTypes = signal<CreditTypeEntity[]>([]);
  readonly products = signal<CreditProductDto[]>([]);
  readonly formatCurrencyMzn = formatCurrencyMzn;

  typeForm = {
    code: '',
    description: '',
    referenceInterestRate: 21.0,
    minimumAmortizationTime: 6,
    maximumAmortizationTime: 60,
    maximumEffortRate: 35.0,
  };

  productForm = {
    code: '',
    description: '',
    creditTypeId: 1,
    interestRate: 21.5,
    minimumPrincipal: 25000,
    maximumPrincipal: 1000000,
    minimumPaymentPeriod: 6,
    maximumPaymentPeriod: 48,
    insurancePercent: 1.5,
    stampDutyPercent: 0.5,
    processingFeePercent: 1.0,
    physicalGuaranteeThreshold: 750000,
  };

  ngOnInit(): void {
    this.loadAll();
  }

  loadAll(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.listCreditTypes(true).subscribe({
      next: (res) => {
        const types = res.data ?? [];
        this.creditTypes.set(types);
        if (types.length > 0 && !this.productForm.creditTypeId) {
          this.productForm.creditTypeId = types[0].id;
        }
      },
      error: (err) => this.errorMessage.set(extractApiErrorMessage(err)),
    });
    this.api.listCreditProducts(true).subscribe({
      next: (res) => {
        this.products.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  createType(): void {
    this.saving.set(true);
    this.api.createCreditType({ ...this.typeForm, active: true }).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.showTypeForm.set(false);
        this.snackBar.open(res.message, 'OK', { duration: 3500 });
        this.loadAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
      },
    });
  }

  createProduct(): void {
    this.saving.set(true);
    this.api.createCreditProduct({ ...this.productForm, active: true }).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.showProductForm.set(false);
        this.snackBar.open(res.message, 'OK', { duration: 3500 });
        this.loadAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
      },
    });
  }

  toggleType(type: CreditTypeEntity): void {
    this.api.toggleCreditTypeStatus(type.id, !type.active).subscribe({
      next: (res) => {
        this.snackBar.open(res.message, 'OK', { duration: 3000 });
        this.loadAll();
      },
      error: (err) => this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 }),
    });
  }

  toggleProduct(product: CreditProductDto): void {
    this.api.toggleCreditProductStatus(product.id, !product.active).subscribe({
      next: (res) => {
        this.snackBar.open(res.message, 'OK', { duration: 3000 });
        this.loadAll();
      },
      error: (err) => this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 }),
    });
  }
}
