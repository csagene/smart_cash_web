import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import {
  AmlKycScreeningEntity,
  CREDIT_STATUS_META,
  CreditApplicationEntity,
  CreditApplicationStatus,
  DISBURSEMENT_CHANNEL_LABELS,
  DisbursementChannel,
  DocumentSubmissionEntity,
  DocumentType,
} from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { AuthService, extractApiErrorMessage } from '../../core/security/auth.service';
import { formatCurrencyMzn, formatDateTime, isValidNuit } from '../../core/utils/formatters';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-credits-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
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
            Pedidos de Crédito, GED & AML/KYC
          </h1>
          <p class="mt-0.5 text-sm text-brand-muted">
            Gestão real de <code class="font-mono text-xs">/api/v1/credits</code>, encaminhamento documental ao GED (zero retenção de binários) e histórico AML/KYC
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button mat-stroked-button class="!rounded-xl !border-brand-border !text-xs" (click)="loadCredits()">
            <mat-icon class="mr-1">refresh</mat-icon>
            Actualizar
          </button>

          @if (auth.hasPermission('SUBMIT_CREDITS')) {
            <button
              mat-flat-button
              color="primary"
              class="!rounded-xl !text-xs"
              (click)="showSubmitForm.set(!showSubmitForm())"
            >
              <mat-icon class="mr-1">{{ showSubmitForm() ? 'close' : 'add' }}</mat-icon>
              {{ showSubmitForm() ? 'Fechar' : 'Submeter Fixação' }}
            </button>
          }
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

      <!-- Formulário de Submissão Real (POST /api/v1/credits) -->
      @if (showSubmitForm()) {
        <section class="rounded-2xl border border-brand-primary/30 bg-white p-6 space-y-4">
          <h2 class="font-display text-base font-bold text-brand-ink">
            Submeter Pedido de Fixação (AML/KYC + SCVD + Link Web OTP)
          </h2>

          <form (ngSubmit)="submitNewCredit()" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <mat-form-field appearance="outline">
              <mat-label>NUIT do FAE (9 dígitos)</mat-label>
              <input matInput name="nuit" maxlength="9" [(ngModel)]="newCredit.nuit" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Montante Solicitado (MZN)</mat-label>
              <input matInput type="number" name="amount" [(ngModel)]="newCredit.requestedAmountMzn" min="5000" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Prazo (Meses, mín. 6)</mat-label>
              <input matInput type="number" name="term" [(ngModel)]="newCredit.termMonths" min="6" max="60" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Canal de Desembolso</mat-label>
              <mat-select name="channel" [(ngModel)]="newCredit.disbursementChannel">
                @for (ch of channels; track ch) {
                  <mat-option [value]="ch">{{ channelLabels[ch] }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Conta / NIB / Carteira de Destino</mat-label>
              <input matInput name="dest" [(ngModel)]="newCredit.destinationAccountOrPhone" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Código de Crédito (Token SCAD)</mat-label>
              <input matInput name="creditCode" [(ngModel)]="newCredit.creditCode" placeholder="Ex: credsncb-MYEW92" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Produto Banco Smart</mat-label>
              <input matInput name="productCode" [(ngModel)]="newCredit.productCode" placeholder="SMART_CONSUMO_FAE" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Tipo de Operação</mat-label>
              <mat-select name="opType" [(ngModel)]="newCredit.operationType">
                <mat-option value="NEW_LOAN">NEW_LOAN</mat-option>
                <mat-option value="TOP_UP">TOP_UP</mat-option>
                <mat-option value="RESTRUCTURING">RESTRUCTURING</mat-option>
              </mat-select>
            </mat-form-field>

            <div class="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
              <button mat-stroked-button type="button" (click)="showSubmitForm.set(false)">Cancelar</button>
              <button mat-flat-button color="primary" type="submit" [disabled]="submitting()">
                <mat-icon class="mr-1">send</mat-icon>
                Executar AML/KYC & Submeter
              </button>
            </div>
          </form>
        </section>
      }

      <!-- Filtros -->
      <div class="rounded-2xl border border-brand-border bg-white p-4 flex flex-col md:flex-row gap-3">
        <mat-form-field appearance="outline" class="flex-1 !mb-[-1.25em]">
          <mat-label>Pesquisar por Application ID, NUIT, MRF ou Agente</mat-label>
          <mat-icon matPrefix class="!text-brand-muted mr-1">search</mat-icon>
          <input matInput [ngModel]="searchTerm()" (ngModelChange)="searchTerm.set($event)" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="md:w-64 !mb-[-1.25em]">
          <mat-label>Estado</mat-label>
          <mat-select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)">
            <mat-option value="ALL">Todos</mat-option>
            @for (status of allStatuses; track status) {
              <mat-option [value]="status">{{ statusMeta[status].label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      <div class="grid gap-6 xl:grid-cols-12 items-start">
        <!-- Tabela -->
        <section
          class="rounded-2xl border border-brand-border bg-white overflow-hidden"
          [class.xl:col-span-7]="selectedApplication()"
          [class.xl:col-span-12]="!selectedApplication()"
        >
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-brand-surface/80 text-[11px] uppercase tracking-wider text-brand-muted">
                <tr>
                  <th class="px-5 py-3.5 font-semibold">Processo / NUIT</th>
                  <th class="px-4 py-3.5 font-semibold">Montante / Prestação</th>
                  <th class="px-4 py-3.5 font-semibold">Canal / Destino</th>
                  <th class="px-4 py-3.5 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-brand-border">
                @for (app of filteredApplications(); track app.applicationId) {
                  <tr
                    (click)="selectApplication(app)"
                    class="cursor-pointer transition hover:bg-brand-soft/40"
                    [class.bg-brand-soft/60]="selectedId() === app.applicationId"
                  >
                    <td class="px-5 py-4">
                      <p class="font-mono font-semibold text-brand-ink">{{ app.applicationId }}</p>
                      <p class="text-xs text-brand-muted">NUIT {{ app.nuit }} · {{ app.operationType }}</p>
                    </td>
                    <td class="px-4 py-4 whitespace-nowrap">
                      <p class="font-semibold text-brand-ink tabular-nums">
                        {{ formatCurrencyMzn(app.requestedAmountMzn) }}
                      </p>
                      <p class="text-xs text-brand-muted tabular-nums">
                        {{ app.termMonths }}m · {{ formatCurrencyMzn(app.monthlyInstallmentMzn) }}/mês
                      </p>
                    </td>
                    <td class="px-4 py-4 text-xs">
                      <p class="font-medium text-brand-ink">{{ channelLabels[app.disbursementChannel] }}</p>
                      <p class="font-mono text-brand-muted">{{ app.destinationReference }}</p>
                    </td>
                    <td class="px-4 py-4 whitespace-nowrap">
                      <app-status-badge
                        [label]="statusMeta[app.status].shortLabel"
                        [tone]="statusMeta[app.status].tone"
                      />
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="4" class="px-6 py-12 text-center text-sm text-brand-muted">
                      Nenhum pedido registado na API.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <!-- Painel de Detalhes (GED + AML/KYC + Garantia Física + Link Web OTP) -->
        @if (selectedApplication(); as app) {
          <aside class="xl:col-span-5 rounded-2xl border border-brand-border bg-white p-6 space-y-5 sticky top-20">
            <div class="flex items-start justify-between gap-3 border-b border-brand-border pb-4">
              <div>
                <p class="font-mono text-xs font-bold text-brand-primary">{{ app.applicationId }}</p>
                <h2 class="font-display text-lg font-bold text-brand-ink">NUIT {{ app.nuit }}</h2>
                <p class="text-xs text-brand-muted">Criado em {{ formatDateTime(app.createdAt) }}</p>
              </div>
              <button mat-icon-button (click)="selectedId.set(null)">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="grid grid-cols-2 gap-3 rounded-xl bg-brand-surface p-4 border border-brand-border text-xs">
              <div>
                <p class="text-brand-muted">Montante</p>
                <p class="font-display text-base font-bold text-brand-ink tabular-nums">
                  {{ formatCurrencyMzn(app.requestedAmountMzn) }}
                </p>
              </div>
              <div>
                <p class="text-brand-muted">Prestação ({{ app.termMonths }}m)</p>
                <p class="font-display text-base font-bold text-brand-primary tabular-nums">
                  {{ formatCurrencyMzn(app.monthlyInstallmentMzn) }}
                </p>
              </div>
              <div>
                <p class="text-brand-muted">Código de Crédito (Token)</p>
                <p class="font-mono font-bold text-brand-primary">{{ app.creditCode || '—' }}</p>
              </div>
              <div>
                <p class="text-brand-muted">Produto Banco Smart</p>
                <p class="font-mono font-semibold text-brand-ink">{{ app.productCode || 'SMART_CONSUMO_FAE' }}</p>
              </div>
              <div>
                <p class="text-brand-muted">Referência do Processo</p>
                <p class="font-mono font-semibold text-brand-ink">{{ app.mrfReference || '—' }}</p>
              </div>
              <div>
                <p class="text-brand-muted">Garantia Física / Livrança</p>
                <p class="font-semibold text-brand-ink">
                  @if (!app.requiresPhysicalGuarantee) {
                    Dispensada
                  } @else if (app.physicalGuaranteeConfirmed) {
                    Confirmada no Backoffice
                  } @else {
                    Pendente de Conferência
                  }
                </p>
              </div>
            </div>

            @if (app.status === 'PENDING_BANK_APPROVAL' && auth.hasPermission('APPROVE_CREDITS')) {
              <div class="rounded-2xl border border-brand-primary/30 bg-brand-soft/60 p-4 space-y-3">
                <p class="text-xs font-bold text-brand-navy flex items-center gap-1.5">
                  <mat-icon class="!text-[18px] !w-[18px] !h-[18px] text-brand-primary">gavel</mat-icon>
                  Decisão do Banco Smart (Aprovar & Encaminhar com Código de Crédito)
                </p>
                <mat-form-field appearance="outline" class="w-full !mb-[-1em]">
                  <mat-label>Observações da Mesa de Crédito</mat-label>
                  <input matInput [(ngModel)]="decisionNotes" placeholder="Ex: Margem e documentação conferidas." />
                </mat-form-field>
                <div class="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    mat-flat-button
                    color="primary"
                    class="!rounded-xl !text-white banco-smart-orange-gradient"
                    [disabled]="deciding()"
                    (click)="applyBankDecision(app, 'APPROVE')"
                  >
                    <mat-icon class="mr-1">check_circle</mat-icon>
                    Aprovar & Encaminhar
                  </button>
                  <button
                    mat-stroked-button
                    class="!rounded-xl !border-rose-300 !text-rose-700"
                    [disabled]="deciding()"
                    (click)="applyBankDecision(app, 'REJECT')"
                  >
                    <mat-icon class="mr-1">cancel</mat-icon>
                    Rejeitar
                  </button>
                </div>
              </div>
            }

            @if (app.requiresPhysicalGuarantee && !app.physicalGuaranteeConfirmed && auth.hasPermission('CONFIRM_GUARANTEE')) {
              <button
                mat-flat-button
                color="primary"
                class="!w-full !rounded-xl"
                (click)="confirmGuarantee(app)"
              >
                <mat-icon class="mr-1">verified</mat-icon>
                Confirmar Garantia Física / Livrança
              </button>
            }

            @if (app.webApprovalToken) {
              <a
                [routerLink]="['/aprovacao', app.webApprovalToken]"
                [queryParams]="{ nuit: app.nuit }"
                class="flex items-center justify-between rounded-xl border border-dashed border-brand-primary/40 bg-brand-soft/50 px-3.5 py-2.5 text-xs text-brand-primary font-semibold hover:bg-brand-soft transition"
              >
                <span>Abrir Link Seguro de Aprovação Web OTP</span>
                <mat-icon class="!text-[18px]">open_in_new</mat-icon>
              </a>
            }

            <!-- Documentos GED -->
            <div class="space-y-3 pt-3 border-t border-brand-border">
              <div class="flex items-center justify-between">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Documentos GED (Zero Retenção de Binários)
                </h3>
              </div>

              @for (doc of documents(); track doc.id) {
                <div class="rounded-xl border border-brand-border p-3 text-xs space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-semibold text-brand-ink">{{ doc.documentType }} · {{ doc.originalFilename }}</span>
                    <span class="font-mono text-[11px] text-emerald-700 font-bold">{{ doc.gedStatus }}</span>
                  </div>
                  <p class="font-mono text-[11px] text-brand-muted">GED ID: {{ doc.gedDocumentId }}</p>
                  <p class="font-mono text-[10px] text-brand-muted truncate">SHA-256: {{ doc.sha256Checksum }}</p>
                </div>
              } @empty {
                <p class="text-xs text-brand-muted">Nenhum documento encaminhado ao GED para este pedido.</p>
              }

              @if (auth.hasPermission('MANAGE_DOCUMENTS')) {
                <div class="rounded-xl bg-brand-surface p-3 border border-brand-border space-y-2.5">
                  <p class="text-[11px] font-semibold text-brand-ink">Enviar novo anexo ao GED</p>
                  <div class="flex flex-col sm:flex-row gap-2">
                    <select
                      [(ngModel)]="selectedDocType"
                      class="rounded-lg border border-brand-input-border bg-white px-2.5 py-2 text-xs text-brand-ink"
                    >
                      <option value="BI">BI</option>
                      <option value="NUIT">NUIT</option>
                      <option value="INCOME_DECLARATION">Declaração de Rendimentos</option>
                      <option value="BANK_STATEMENT">Extracto Bancário</option>
                    </select>
                    <input
                      type="file"
                      (change)="onUploadDocument($event, app)"
                      class="text-xs text-brand-muted file:mr-2 file:rounded-lg file:border-0 file:bg-brand-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white cursor-pointer"
                    />
                  </div>
                </div>
              }
            </div>

            <!-- Histórico AML/KYC -->
            @if (auth.hasPermission('VIEW_AML_HISTORY')) {
              <div class="space-y-2 pt-3 border-t border-brand-border">
                <h3 class="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  Histórico AML/KYC (NUIT {{ app.nuit }})
                </h3>
                @for (aml of amlHistory(); track aml.amlReferenceId) {
                  <div class="rounded-xl border border-brand-border p-3 text-xs space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="font-mono font-bold text-brand-ink">{{ aml.amlReferenceId }}</span>
                      <app-status-badge
                        [label]="aml.status + ' · ' + aml.riskLevel"
                        [tone]="aml.status === 'CLEARED' || aml.status === 'APPROVED' ? 'success' : 'warning'"
                      />
                    </div>
                    <p class="text-brand-muted">
                      PEP: {{ aml.pepFlag ? 'Sim' : 'Não' }} · Sanções: {{ aml.sanctionsMatch ? 'Sim' : 'Não' }}
                    </p>
                    @if (aml.notes) {
                      <p class="text-brand-ink">{{ aml.notes }}</p>
                    }
                  </div>
                } @empty {
                  <p class="text-xs text-brand-muted">Sem registos AML/KYC para este NUIT.</p>
                }
              </div>
            }
          </aside>
        }
      </div>
    </div>
  `,
})
export class CreditsPageComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(SmartCashApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly deciding = signal(false);
  readonly errorMessage = signal('');
  readonly showSubmitForm = signal(false);

  decisionNotes = '';

  readonly applications = signal<CreditApplicationEntity[]>([]);
  readonly documents = signal<DocumentSubmissionEntity[]>([]);
  readonly amlHistory = signal<AmlKycScreeningEntity[]>([]);

  readonly searchTerm = signal('');
  readonly statusFilter = signal<'ALL' | CreditApplicationStatus>('ALL');
  readonly selectedId = signal<string | null>(null);

  selectedDocType: DocumentType = 'BI';
  newCredit = {
    nuit: '',
    requestedAmountMzn: 150000,
    termMonths: 36,
    disbursementChannel: 'CONTA_BANCO_SMART' as DisbursementChannel,
    destinationAccountOrPhone: '',
    operationType: 'NEW_LOAN',
    productCode: 'SMART_CONSUMO_FAE',
    creditCode: '',
  };

  readonly statusMeta = CREDIT_STATUS_META;
  readonly allStatuses = Object.keys(CREDIT_STATUS_META) as CreditApplicationStatus[];
  readonly channelLabels = DISBURSEMENT_CHANNEL_LABELS;
  readonly channels = Object.keys(DISBURSEMENT_CHANNEL_LABELS) as DisbursementChannel[];
  readonly formatCurrencyMzn = formatCurrencyMzn;
  readonly formatDateTime = formatDateTime;

  readonly filteredApplications = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const st = this.statusFilter();
    return this.applications().filter((app) => {
      const matchSt = st === 'ALL' || app.status === st;
      const matchQ =
        !q ||
        app.applicationId.toLowerCase().includes(q) ||
        app.nuit.includes(q) ||
        (app.mrfReference ?? '').toLowerCase().includes(q) ||
        (app.agentCode ?? '').toLowerCase().includes(q);
      return matchSt && matchQ;
    });
  });

  readonly selectedApplication = computed(
    () => this.applications().find((a) => a.applicationId === this.selectedId()) ?? null
  );

  ngOnInit(): void {
    this.loadCredits();
  }

  loadCredits(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.listCredits().subscribe({
      next: (res) => {
        this.applications.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  selectApplication(app: CreditApplicationEntity): void {
    this.selectedId.set(app.applicationId);
    this.documents.set([]);
    this.amlHistory.set([]);

    this.api.listDocumentsForApplication(app.applicationId).subscribe({
      next: (res) => this.documents.set(res.data ?? []),
      error: () => this.documents.set([]),
    });

    if (this.auth.hasPermission('VIEW_AML_HISTORY')) {
      this.api.listAmlHistory(app.nuit).subscribe({
        next: (res) => this.amlHistory.set(res.data ?? []),
        error: () => this.amlHistory.set([]),
      });
    }
  }

  submitNewCredit(): void {
    const nuit = this.newCredit.nuit.replace(/\D/g, '');
    if (!isValidNuit(nuit)) {
      this.snackBar.open('NUIT inválido (deve ter 9 dígitos).', 'OK', { duration: 3000 });
      return;
    }

    this.submitting.set(true);
    this.api
      .submitCredit({
        nuit,
        requestedAmountMzn: Number(this.newCredit.requestedAmountMzn),
        termMonths: Number(this.newCredit.termMonths),
        disbursementChannel: this.newCredit.disbursementChannel,
        destinationAccountOrPhone: this.newCredit.destinationAccountOrPhone.trim(),
        operationType: this.newCredit.operationType,
        agentCode: this.auth.session()?.agentCode,
        productCode: this.newCredit.productCode?.trim() || undefined,
        creditCode: this.newCredit.creditCode?.trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.showSubmitForm.set(false);
          this.snackBar.open(res.message || 'Pedido submetido com sucesso.', 'OK', { duration: 4000 });
          this.loadCredits();
          if (res.data) {
            this.selectApplication(res.data);
          }
        },
        error: (err) => {
          this.submitting.set(false);
          this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 5000 });
        },
      });
  }

  applyBankDecision(app: CreditApplicationEntity, decision: 'APPROVE' | 'REJECT'): void {
    this.deciding.set(true);
    this.api
      .applyBankDecision(app.applicationId, {
        decision,
        notes: this.decisionNotes.trim() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.deciding.set(false);
          this.decisionNotes = '';
          this.snackBar.open(res.message, 'OK', { duration: 4000 });
          this.loadCredits();
        },
        error: (err) => {
          this.deciding.set(false);
          this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 5000 });
        },
      });
  }

  confirmGuarantee(app: CreditApplicationEntity): void {
    this.api.confirmPhysicalGuarantee(app.applicationId).subscribe({
      next: (res) => {
        this.snackBar.open(res.message, 'OK', { duration: 3500 });
        this.loadCredits();
      },
      error: (err) => {
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
      },
    });
  }

  onUploadDocument(event: Event, app: CreditApplicationEntity): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    this.api.uploadDocumentToGed(app.applicationId, app.nuit, this.selectedDocType, file).subscribe({
      next: (res) => {
        this.snackBar.open(res.message, 'OK', { duration: 3500 });
        input.value = '';
        this.selectApplication(app);
      },
      error: (err) => {
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
      },
    });
  }
}
