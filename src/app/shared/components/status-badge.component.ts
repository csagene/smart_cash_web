import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="badgeClasses()">
      <span [class]="dotClasses()"></span>
      {{ label() }}
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<BadgeTone>('neutral');

  readonly badgeClasses = computed(() => {
    const base =
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap border';
    switch (this.tone()) {
      case 'success':
        return `${base} bg-emerald-50 text-emerald-800 border-emerald-200`;
      case 'info':
        return `${base} bg-teal-50 text-teal-800 border-teal-200`;
      case 'warning':
        return `${base} bg-amber-50 text-amber-800 border-amber-200`;
      case 'danger':
        return `${base} bg-rose-50 text-rose-800 border-rose-200`;
      default:
        return `${base} bg-slate-100 text-slate-700 border-slate-200`;
    }
  });

  readonly dotClasses = computed(() => {
    const base = 'h-1.5 w-1.5 rounded-full';
    switch (this.tone()) {
      case 'success':
        return `${base} bg-emerald-600`;
      case 'info':
        return `${base} bg-teal-600`;
      case 'warning':
        return `${base} bg-amber-500`;
      case 'danger':
        return `${base} bg-rose-600`;
      default:
        return `${base} bg-slate-500`;
    }
  });
}
