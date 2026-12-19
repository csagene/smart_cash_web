import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { BrandConfigService } from '../../core/config/brand-config.service';
import { AuthService } from '../../core/security/auth.service';
import { AdminPermission } from '../../core/security/rbac.model';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  permission: AdminPermission;
}

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen flex bg-brand-surface text-brand-ink">
      @if (mobileMenuOpen()) {
        <div
          class="fixed inset-0 z-30 bg-brand-ink/40 backdrop-blur-[1px] lg:hidden"
          (click)="mobileMenuOpen.set(false)"
        ></div>
      }

      <!-- Sidebar Bancária -->
      <aside
        class="fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-brand-border bg-white transition-transform duration-200 lg:static lg:translate-x-0"
        [class.-translate-x-full]="!mobileMenuOpen()"
        [class.translate-x-0]="mobileMenuOpen()"
      >
        <div class="flex h-16 items-center justify-between px-5 border-b border-brand-border">
          <div class="flex items-center gap-3 min-w-0">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white">
              <mat-icon>account_balance</mat-icon>
            </div>
            <div class="min-w-0">
              <p class="font-display text-sm font-extrabold tracking-tight text-brand-ink truncate">
                {{ brand().adminTitle }}
              </p>
              <p class="text-[11px] font-medium text-brand-muted truncate">
                {{ brand().institutionName }} · Backoffice
              </p>
            </div>
          </div>

          <button
            mat-icon-button
            class="lg:!hidden"
            (click)="mobileMenuOpen.set(false)"
            aria-label="Fechar menu"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <nav class="flex-1 overflow-y-auto px-3.5 py-5 space-y-1">
          <p class="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            Módulos Operacionais
          </p>

          @for (item of visibleNavItems(); track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="bg-brand-soft text-brand-primary font-semibold"
              (click)="mobileMenuOpen.set(false)"
              class="group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-brand-muted transition hover:bg-brand-surface hover:text-brand-ink"
            >
              <mat-icon class="!text-[20px] !w-5 !h-5">{{ item.icon }}</mat-icon>
              <span class="truncate">{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="p-4 border-t border-brand-border">
          <div class="rounded-xl bg-brand-surface p-3 border border-brand-border/80">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-brand-ink flex items-center gap-1.5">
                <span class="h-2 w-2 rounded-full bg-brand-primary"></span>
                API Gateway
              </span>
              <span class="font-mono text-[10px] text-brand-muted">REST/JSON</span>
            </div>
            <p class="mt-1 font-mono text-[11px] text-brand-muted truncate" [title]="brand().apiBaseUrl">
              {{ brand().apiBaseUrl }}
            </p>
          </div>
        </div>
      </aside>

      <!-- Área Principal -->
      <div class="flex-1 flex flex-col min-w-0">
        <header
          class="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-brand-border bg-white/95 backdrop-blur-xs px-4 sm:px-6"
        >
          <div class="flex items-center gap-3 min-w-0">
            <button
              mat-icon-button
              class="lg:!hidden"
              (click)="mobileMenuOpen.set(true)"
              aria-label="Abrir menu"
            >
              <mat-icon>menu</mat-icon>
            </button>

            <div class="hidden sm:flex items-center gap-2 rounded-full bg-brand-surface px-3 py-1.5 border border-brand-border text-xs text-brand-muted">
              <mat-icon class="!text-[16px] !w-4 !h-4 text-brand-primary">verified_user</mat-icon>
              <span>{{ roleMeta()?.displayName }}</span>
            </div>
          </div>

          <button
            type="button"
            [matMenuTriggerFor]="userMenu"
            class="flex items-center gap-2.5 rounded-xl border border-brand-border bg-brand-input/70 px-2.5 py-1.5 hover:bg-brand-soft/60 transition cursor-pointer"
          >
            <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-primary text-xs font-bold text-white">
              {{ userInitials() }}
            </div>
            <div class="hidden sm:block text-left leading-tight pr-1">
              <p class="text-xs font-semibold text-brand-ink">{{ session()?.displayName }}</p>
              <p class="text-[11px] font-mono text-brand-muted">{{ session()?.role }}</p>
            </div>
            <mat-icon class="!text-[18px] text-brand-muted">expand_more</mat-icon>
          </button>

          <mat-menu #userMenu="matMenu">
            <div class="px-4 py-2.5">
              <p class="text-sm font-semibold text-brand-ink">{{ session()?.displayName }}</p>
              <p class="text-xs font-mono text-brand-muted">{{ session()?.actorId }} · {{ session()?.role }}</p>
            </div>
            <mat-divider></mat-divider>
            <button mat-menu-item (click)="logout()">
              <mat-icon class="!text-rose-600">logout</mat-icon>
              <span class="text-rose-700 font-medium">Terminar Sessão</span>
            </button>
          </mat-menu>
        </header>

        <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1480px] w-full mx-auto">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AdminShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly brandService = inject(BrandConfigService);

  readonly brand = this.brandService.config;
  readonly session = this.auth.session;
  readonly roleMeta = this.auth.currentRoleMeta;
  readonly mobileMenuOpen = signal(false);

  private readonly navItems: NavItem[] = [
    { label: 'Dashboard Executivo', route: '/dashboard', icon: 'dashboard', permission: 'VIEW_DASHBOARD' },
    { label: 'Consulta FAE (SCVD)', route: '/scvd', icon: 'person_search', permission: 'LOOKUP_SCVD' },
    { label: 'Créditos, GED & AML', route: '/credits', icon: 'request_quote', permission: 'VIEW_CREDITS' },
    { label: 'Agentes de Suporte', route: '/agents', icon: 'badge', permission: 'MANAGE_AGENTS' },
    { label: 'Desembolsos Multi-Canal', route: '/disbursements', icon: 'payments', permission: 'MANAGE_DISBURSEMENTS' },
    { label: 'Aprovações Web OTP', route: '/web-approvals', icon: 'verified_user', permission: 'VIEW_WEB_APPROVALS' },
    { label: 'Auditoria SHA-256', route: '/audit', icon: 'policy', permission: 'VIEW_AUDIT_TRAIL' },
    { label: 'Taxas & Gateway', route: '/settings', icon: 'tune', permission: 'MANAGE_RATES' },
  ];

  readonly visibleNavItems = computed(() =>
    this.navItems.filter((item) => this.auth.hasPermission(item.permission))
  );

  readonly userInitials = computed(() => {
    const label = this.session()?.displayName ?? 'BS';
    return label.slice(0, 2).toUpperCase();
  });

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
