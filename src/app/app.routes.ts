import { Routes } from '@angular/router';
import { authGuard, permissionGuard } from './core/security/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'aprovacao/:token',
    loadComponent: () =>
      import('./features/web-approval/public-web-approval-page.component').then(
        (m) => m.PublicWebApprovalPageComponent
      ),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/shell/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        canActivate: [permissionGuard('VIEW_DASHBOARD')],
        loadComponent: () =>
          import('./features/dashboard/dashboard-page.component').then(
            (m) => m.DashboardPageComponent
          ),
      },
      {
        path: 'scvd',
        canActivate: [permissionGuard('LOOKUP_SCVD')],
        loadComponent: () =>
          import('./features/scvd/scvd-lookup-page.component').then(
            (m) => m.ScvdLookupPageComponent
          ),
      },
      {
        path: 'credits',
        canActivate: [permissionGuard('VIEW_CREDITS')],
        loadComponent: () =>
          import('./features/credits/credits-page.component').then((m) => m.CreditsPageComponent),
      },
      {
        path: 'parameterization',
        canActivate: [permissionGuard('MANAGE_PARAMETERIZATION')],
        loadComponent: () =>
          import('./features/parameterization/parameterization-page.component').then(
            (m) => m.ParameterizationPageComponent
          ),
      },
      {
        path: 'users',
        canActivate: [permissionGuard('MANAGE_USERS')],
        loadComponent: () =>
          import('./features/users/users-page.component').then((m) => m.UsersPageComponent),
      },
      {
        path: 'agents',
        canActivate: [permissionGuard('MANAGE_AGENTS')],
        loadComponent: () =>
          import('./features/agents/agents-page.component').then((m) => m.AgentsPageComponent),
      },
      {
        path: 'disbursements',
        canActivate: [permissionGuard('MANAGE_DISBURSEMENTS')],
        loadComponent: () =>
          import('./features/disbursements/disbursements-page.component').then(
            (m) => m.DisbursementsPageComponent
          ),
      },
      {
        path: 'web-approvals',
        canActivate: [permissionGuard('VIEW_WEB_APPROVALS')],
        loadComponent: () =>
          import('./features/web-approval/web-approvals-monitor-page.component').then(
            (m) => m.WebApprovalsMonitorPageComponent
          ),
      },
      {
        path: 'audit',
        canActivate: [permissionGuard('VIEW_AUDIT_TRAIL')],
        loadComponent: () =>
          import('./features/audit/audit-page.component').then((m) => m.AuditPageComponent),
      },
      {
        path: 'settings',
        canActivate: [permissionGuard('MANAGE_RATES')],
        loadComponent: () =>
          import('./features/settings/settings-page.component').then(
            (m) => m.SettingsPageComponent
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
