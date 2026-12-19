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
          class="fixed inset-0 z-30 bg-brand-navy-deep/60 backdrop-blur-[1px] lg:hidden"
          (click)="mobileMenuOpen.set(false)"
        ></div>
      }

      <!-- Sidebar Banco Smart (Deep Navy + Laranja Vibrante) -->
      <aside
        class="fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-brand-navy text-white shadow-xl transition-transform duration-200 lg:static lg:translate-x-0"
        [class.-translate-x-full]="!mobileMenuOpen()"
        [class.translate-x-0]="mobileMenuOpen()"
      >
        <div class="flex h-16 items-center justify-between px-5 border-b border-white/10 bg-brand-navy-deep/60">
          <div class="flex items-center gap-3 min-w-0">
            <img
              src="/images/banco_smart_logo.jpg"
              alt="Banco Smart"
              class="h-10 w-10 shrink-0 rounded-xl object-cover ring-2 ring-brand-primary/80"
            />
            <div class="min-w-0">
              <p class="font-display text-sm font-extrabold tracking-tight text-white truncate">
                {{ brand().institutionName }}
              </p>
              <p class="text-[11px] font-semibold text-brand-accent truncate">
                Portal Backoffice FAE
              </p>
            </div>
          </div>

          <button
            mat-icon-button
            class="lg:!hidden !text-white"
            (click)="mobileMenuOpen.set(false)"
            aria-label="Fechar menu"
          >
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <nav class="flex-1 overflow-y-auto px-3.5 py-5 space-y-1">
          <p class="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Gestão {{ brand().institutionName }}
          </p>

          @for (item of visibleNavItems(); track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="!bg-brand-primary !text-white shadow-md shadow-brand-primary/30 font-semibold"
              (click)="mobileMenuOpen.set(false)"
              class="group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <mat-icon class="!text-[20px] !w-5 !h-5">{{ item.icon }}</mat-icon>
              <span class="truncate">{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="p-4 border-t border-white/10 space-y-2">
          <div class="rounded-xl bg-white/5 p-3 border border-white/10">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-white flex items-center gap-1.5">
                <span class="h-2 w-2 rounded-full bg-brand-primary"></span>
                API Gateway
              </span>
              <span class="font-mono text-[10px] text-brand-accent">ONLINE</span>
            </div>
            <p class="mt-1 font-mono text-[11px] text-slate-300 truncate" [title]="brand().apiBaseUrl">
              {{ brand().apiBaseUrl }}
            </p>
          </div>
          <p class="text-center text-[10px] text-slate-400">
            © 2026 {{ brand().institutionName }} • Todos os direitos reservados
          </p>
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

            <div class="hidden sm:flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 border border-brand-primary/20 text-xs font-semibold text-brand-navy">
              <mat-icon class="!text-[16px] !w-4 !h-4 text-brand-primary">verified_user</mat-icon>
              <span>{{ roleMeta()?.displayName }}</span>
            </div>
          </div>

          <button
            type="button"
            [matMenuTriggerFor]="userMenu"
            class="flex items-center gap-2.5 rounded-xl border border-brand-border bg-brand-input/70 px-2.5 py-1.5 hover:bg-brand-soft transition cursor-pointer"
          >
            <div class="flex h-8 w-8 items-center justify-center rounded-lg banco-smart-orange-gradient text-xs font-bold text-white shadow-xs">
              {{ userInitials() }}
            </div>
            <div class="hidden sm:block text-left leading-tight pr-1">
              <p class="text-xs font-bold text-brand-navy">{{ session()?.displayName }}</p>
              <p class="text-[11px] font-mono text-brand-muted">{{ session()?.role }}</p>
            </div>
            <mat-icon class="!text-[18px] text-brand-muted">expand_more</mat-icon>
          </button>

          <mat-menu #userMenu="matMenu">
            <div class="px-4 py-2.5">
              <p class="text-sm font-bold text-brand-navy">{{ session()?.displayName }}</p>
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
    { label: 'Pedidos & Aprovação', route: '/credits', icon: 'request_quote', permission: 'VIEW_CREDITS' },
    { label: 'Parametrização Crédito', route: '/parameterization', icon: 'tune', permission: 'MANAGE_PARAMETERIZATION' },
    { label: 'Consulta FAE & Códigos', route: '/scvd', icon: 'person_search', permission: 'LOOKUP_SCVD' },
    { label: 'Utilizadores Web', route: '/users', icon: 'manage_accounts', permission: 'MANAGE_USERS' },
    { label: 'Agentes de Suporte', route: '/agents', icon: 'badge', permission: 'MANAGE_AGENTS' },
    { label: 'Desembolsos Multi-Canal', route: '/disbursements', icon: 'payments', permission: 'MANAGE_DISBURSEMENTS' },
    { label: 'Auditoria SHA-256', route: '/audit', icon: 'policy', permission: 'VIEW_AUDIT_TRAIL' },
    { label: 'Gateway & Config.', route: '/settings', icon: 'settings', permission: 'MANAGE_RATES' },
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
