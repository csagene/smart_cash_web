import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="group rounded-2xl border border-brand-border bg-white p-5 transition-all duration-200 hover:border-brand-primary/30 hover:shadow-sm"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="space-y-1">
          <p class="text-xs font-semibold uppercase tracking-wider text-brand-muted">
            {{ label() }}
          </p>
          <p class="font-display text-2xl font-bold tracking-tight text-brand-ink tabular-nums">
            {{ value() }}
          </p>
        </div>
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-primary transition-transform duration-200 group-hover:scale-105"
        >
          <mat-icon>{{ icon() }}</mat-icon>
        </div>
      </div>
      @if (subtitle()) {
        <div class="mt-3 flex items-center gap-1.5 text-xs text-brand-muted">
          @if (trend()) {
            <span
              class="rounded-md bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700"
            >
              {{ trend() }}
            </span>
          }
          <span class="truncate">{{ subtitle() }}</span>
        </div>
      }
    </div>
  `,
})
export class KpiCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly icon = input.required<string>();
  readonly subtitle = input<string>('');
  readonly trend = input<string>('');
}
