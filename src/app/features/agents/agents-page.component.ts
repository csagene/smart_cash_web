import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SupportAgentEntity } from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { formatShortDate, isValidNuit } from '../../core/utils/formatters';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-agents-page',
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
            Agentes de Suporte (Contrato TTL & Device Binding)
          </h1>
          <p class="mt-0.5 text-sm text-brand-muted">
            Gestão real em <code class="font-mono text-xs">/api/v1/agents</code> (<code class="font-mono text-xs">smart-auth</code>): cadastro com validade TTL, vinculação de dispositivo e revogação em 1 clique
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button mat-stroked-button class="!rounded-xl !border-brand-border !text-xs" (click)="loadAgents()">
            <mat-icon class="mr-1">refresh</mat-icon>
            Actualizar
          </button>
          <button
            mat-flat-button
            color="primary"
            class="!rounded-xl !text-xs"
            (click)="showCreateForm.set(!showCreateForm())"
          >
            <mat-icon class="mr-1">{{ showCreateForm() ? 'close' : 'person_add' }}</mat-icon>
            {{ showCreateForm() ? 'Fechar' : 'Cadastrar Agente' }}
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

      @if (showCreateForm()) {
        <section class="rounded-2xl border border-brand-primary/30 bg-white p-6 space-y-4">
          <h2 class="font-display text-base font-bold text-brand-ink">
            Novo Agente de Suporte (POST /api/v1/agents)
          </h2>

          <form (ngSubmit)="createAgent()" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <mat-form-field appearance="outline">
              <mat-label>Nome Completo</mat-label>
              <input matInput name="fullName" [(ngModel)]="form.fullName" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>NUIT (9 dígitos)</mat-label>
              <input matInput name="nuit" maxlength="9" [(ngModel)]="form.nuit" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Província</mat-label>
              <mat-select name="province" [(ngModel)]="form.province">
                @for (prov of provinces; track prov) {
                  <mat-option [value]="prov">{{ prov }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Device ID Autorizado (Device Binding)</mat-label>
              <input matInput name="deviceId" [(ngModel)]="form.authorizedDeviceId" placeholder="Ex: DEV-AND-774A" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Data de Expiração do Contrato (TTL)</mat-label>
              <input matInput type="date" name="endDate" [(ngModel)]="form.contractEndDate" required />
            </mat-form-field>

            <div class="flex items-center justify-end gap-2 sm:col-span-2 lg:col-span-1">
              <button mat-stroked-button type="button" (click)="showCreateForm.set(false)">Cancelar</button>
              <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
                <mat-icon class="mr-1">check</mat-icon>
                Guardar
              </button>
            </div>
          </form>
        </section>
      }

      <div class="rounded-2xl border border-brand-border bg-white p-4">
        <mat-form-field appearance="outline" class="w-full !mb-[-1.25em]">
          <mat-label>Pesquisar por Código, Nome, NUIT, Província ou Device ID</mat-label>
          <mat-icon matPrefix class="!text-brand-muted mr-1">search</mat-icon>
          <input matInput [ngModel]="query()" (ngModelChange)="query.set($event)" />
        </mat-form-field>
      </div>

      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        @for (agent of filteredAgents(); track agent.agentCode) {
          <article class="rounded-2xl border border-brand-border bg-white p-5 flex flex-col justify-between gap-4">
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <span class="font-mono text-xs font-bold text-brand-primary">{{ agent.agentCode }}</span>
                  <h3 class="font-display text-base font-bold text-brand-ink">{{ agent.fullName }}</h3>
                  <p class="text-xs text-brand-muted">{{ agent.province }}</p>
                </div>
                <app-status-badge
                  [label]="!agent.active ? 'Revogado' : isExpired(agent.contractEndDate) ? 'TTL Expirado' : 'Activo'"
                  [tone]="!agent.active ? 'danger' : isExpired(agent.contractEndDate) ? 'warning' : 'success'"
                />
              </div>

              <div class="grid grid-cols-2 gap-2.5 rounded-xl bg-brand-surface p-3 text-xs">
                <div>
                  <p class="text-brand-muted">NUIT</p>
                  <p class="font-mono font-semibold text-brand-ink">{{ agent.nuit }}</p>
                </div>
                <div>
                  <p class="text-brand-muted">Contrato até (TTL)</p>
                  <p class="font-semibold text-brand-ink">{{ formatShortDate(agent.contractEndDate) }}</p>
                </div>
              </div>

              <div class="flex items-center gap-2 text-xs text-brand-muted">
                <mat-icon class="!text-[16px] !w-4 !h-4 text-brand-primary">smartphone</mat-icon>
                <span class="font-mono truncate">{{ agent.authorizedDeviceId }}</span>
              </div>
            </div>

            @if (agent.active) {
              <div class="pt-3 border-t border-brand-border">
                <button
                  mat-stroked-button
                  class="!w-full !rounded-xl !border-rose-300 !text-rose-700 !text-xs"
                  (click)="revoke(agent)"
                >
                  <mat-icon class="!text-[16px] mr-1">gpp_bad</mat-icon>
                  Revogar Acesso em 1 Clique
                </button>
              </div>
            }
          </article>
        } @empty {
          <div class="md:col-span-2 xl:col-span-3 rounded-2xl border border-brand-border bg-white p-10 text-center text-sm text-brand-muted">
            Nenhum agente cadastrado na base de dados do smart-auth.
          </div>
        }
      </div>
    </div>
  `,
})
export class AgentsPageComponent implements OnInit {
  private readonly api = inject(SmartCashApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly showCreateForm = signal(false);
  readonly agents = signal<SupportAgentEntity[]>([]);
  readonly query = signal('');

  readonly provinces = [
    'Maputo Cidade',
    'Maputo Província',
    'Gaza',
    'Inhambane',
    'Sofala',
    'Manica',
    'Tete',
    'Zambézia',
    'Nampula',
    'Niassa',
    'Cabo Delgado',
  ];

  form = {
    fullName: '',
    nuit: '',
    province: 'Maputo Cidade',
    authorizedDeviceId: '',
    contractEndDate: this.defaultExpiryDate(),
  };

  readonly formatShortDate = formatShortDate;

  readonly filteredAgents = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.agents().filter(
      (ag) =>
        !q ||
        ag.agentCode.toLowerCase().includes(q) ||
        ag.fullName.toLowerCase().includes(q) ||
        ag.nuit.includes(q) ||
        ag.province.toLowerCase().includes(q) ||
        ag.authorizedDeviceId.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.loadAgents();
  }

  loadAgents(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.listAgents().subscribe({
      next: (res) => {
        this.agents.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  createAgent(): void {
    const nuit = this.form.nuit.replace(/\D/g, '');
    if (!isValidNuit(nuit)) {
      this.snackBar.open('NUIT inválido — deve conter 9 dígitos.', 'OK', { duration: 3000 });
      return;
    }

    this.saving.set(true);
    this.api
      .createAgent({
        fullName: this.form.fullName.trim(),
        nuit,
        province: this.form.province,
        authorizedDeviceId: this.form.authorizedDeviceId.trim(),
        contractEndDate: this.form.contractEndDate,
      })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.showCreateForm.set(false);
          this.form = {
            fullName: '',
            nuit: '',
            province: 'Maputo Cidade',
            authorizedDeviceId: '',
            contractEndDate: this.defaultExpiryDate(),
          };
          this.snackBar.open(res.message, 'OK', { duration: 3500 });
          this.loadAgents();
        },
        error: (err) => {
          this.saving.set(false);
          this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
        },
      });
  }

  revoke(agent: SupportAgentEntity): void {
    this.api.revokeAgent(agent.agentCode).subscribe({
      next: (res) => {
        this.snackBar.open(res.message, 'OK', { duration: 3500 });
        this.loadAgents();
      },
      error: (err) => {
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
      },
    });
  }

  isExpired(dateStr: string): boolean {
    return new Date(dateStr).getTime() < Date.now();
  }

  private defaultExpiryDate(): string {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().slice(0, 10);
  }
}
