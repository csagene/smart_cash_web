import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { BackendRole, BackofficeUserEntity } from '../../core/models/smart-cash-api.models';
import { SmartCashApiService } from '../../core/network/smart-cash-api.service';
import { extractApiErrorMessage } from '../../core/security/auth.service';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-users-page',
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
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-brand-navy">
            Gestão de Utilizadores — Banco Smart
          </h1>
          <p class="mt-0.5 text-sm text-brand-muted">
            Administradores, Analistas da Mesa de Crédito FAE e Auditores do Portal Web (<code class="font-mono text-xs">/api/v1/users</code>)
          </p>
        </div>

        <div class="flex items-center gap-2">
          <button mat-stroked-button class="!rounded-xl !border-brand-border !text-xs" (click)="loadUsers()">
            <mat-icon class="mr-1">refresh</mat-icon>
            Actualizar
          </button>
          <button
            mat-flat-button
            color="primary"
            class="!rounded-xl !text-xs !text-white banco-smart-orange-gradient"
            (click)="showForm.set(!showForm())"
          >
            <mat-icon class="mr-1">{{ showForm() ? 'close' : 'person_add' }}</mat-icon>
            {{ showForm() ? 'Fechar' : 'Novo Utilizador' }}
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

      @if (showForm()) {
        <section class="rounded-2xl border border-brand-primary/30 bg-white p-6 space-y-4 shadow-xs">
          <h2 class="font-display text-base font-bold text-brand-navy">
            Cadastrar Novo Utilizador Interno
          </h2>

          <form (ngSubmit)="createUser()" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <mat-form-field appearance="outline">
              <mat-label>Username</mat-label>
              <input matInput name="username" [(ngModel)]="form.username" placeholder="ex: maria.credito" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Nome Completo</mat-label>
              <input matInput name="fullName" [(ngModel)]="form.fullName" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Email Institucional</mat-label>
              <input matInput type="email" name="email" [(ngModel)]="form.email" placeholder="nome@bancosmart.co.mz" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Telefone</mat-label>
              <input matInput name="phoneNumber" [(ngModel)]="form.phoneNumber" placeholder="258840000000" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Departamento</mat-label>
              <input matInput name="department" [(ngModel)]="form.department" placeholder="Mesa de Crédito FAE" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Perfil RBAC</mat-label>
              <mat-select name="role" [(ngModel)]="form.role">
                <mat-option value="ROLE_ADMIN">ROLE_ADMIN (Administrador)</mat-option>
                <mat-option value="ROLE_BANK_OFFICER">ROLE_BANK_OFFICER (Analista de Crédito)</mat-option>
                <mat-option value="ROLE_AUDITOR">ROLE_AUDITOR (Auditor)</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="sm:col-span-2 lg:col-span-3">
              <mat-label>Palavra-passe Inicial</mat-label>
              <input matInput type="password" name="password" [(ngModel)]="form.password" required />
            </mat-form-field>

            <div class="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
              <button mat-stroked-button type="button" (click)="showForm.set(false)">Cancelar</button>
              <button mat-flat-button color="primary" type="submit" [disabled]="saving()" class="!text-white banco-smart-orange-gradient">
                <mat-icon class="mr-1">save</mat-icon>
                Criar Utilizador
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
                <th class="px-5 py-3.5 font-semibold">Utilizador</th>
                <th class="px-4 py-3.5 font-semibold">Email / Telefone</th>
                <th class="px-4 py-3.5 font-semibold">Perfil & Depto.</th>
                <th class="px-4 py-3.5 font-semibold">Estado</th>
                <th class="px-4 py-3.5 font-semibold text-right">Acções</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-brand-border">
              @for (u of users(); track u.id) {
                <tr class="hover:bg-brand-soft/40 transition">
                  <td class="px-5 py-4">
                    <p class="font-bold text-brand-navy">{{ u.fullName }}</p>
                    <p class="font-mono text-xs text-brand-muted">{{ u.username }}</p>
                  </td>
                  <td class="px-4 py-4 text-xs">
                    <p class="text-brand-ink">{{ u.email }}</p>
                    <p class="font-mono text-brand-muted">{{ u.phoneNumber || '—' }}</p>
                  </td>
                  <td class="px-4 py-4 text-xs">
                    <span class="inline-flex rounded-lg bg-brand-soft px-2 py-0.5 font-mono font-bold text-brand-primary">
                      {{ u.role }}
                    </span>
                    <p class="mt-1 text-brand-muted">{{ u.department || '—' }}</p>
                  </td>
                  <td class="px-4 py-4">
                    <app-status-badge
                      [label]="u.active ? 'Activo' : 'Desactivado'"
                      [tone]="u.active ? 'success' : 'danger'"
                    />
                  </td>
                  <td class="px-4 py-4 text-right whitespace-nowrap space-x-2">
                    <button
                      mat-stroked-button
                      class="!rounded-lg !text-xs"
                      (click)="toggleStatus(u)"
                    >
                      {{ u.active ? 'Desactivar' : 'Activar' }}
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="px-6 py-12 text-center text-sm text-brand-muted">
                    Nenhum utilizador encontrado.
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
export class UsersPageComponent implements OnInit {
  private readonly api = inject(SmartCashApiService);
  private readonly snackBar = inject(MatSnackBar);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly errorMessage = signal('');
  readonly users = signal<BackofficeUserEntity[]>([]);

  form = {
    username: '',
    fullName: '',
    email: '',
    phoneNumber: '',
    department: 'Mesa de Crédito FAE',
    role: 'ROLE_BANK_OFFICER' as BackendRole,
    password: '',
  };

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.listUsers().subscribe({
      next: (res) => {
        this.users.set(res.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(extractApiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  createUser(): void {
    this.saving.set(true);
    this.api.createUser(this.form).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.showForm.set(false);
        this.form = {
          username: '',
          fullName: '',
          email: '',
          phoneNumber: '',
          department: 'Mesa de Crédito FAE',
          role: 'ROLE_BANK_OFFICER',
          password: '',
        };
        this.snackBar.open(res.message, 'OK', { duration: 3500 });
        this.loadUsers();
      },
      error: (err) => {
        this.saving.set(false);
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
      },
    });
  }

  toggleStatus(user: BackofficeUserEntity): void {
    this.api.toggleUserStatus(user.id, !user.active).subscribe({
      next: (res) => {
        this.snackBar.open(res.message, 'OK', { duration: 3000 });
        this.loadUsers();
      },
      error: (err) => {
        this.snackBar.open(extractApiErrorMessage(err), 'Fechar', { duration: 4500 });
      },
    });
  }
}
