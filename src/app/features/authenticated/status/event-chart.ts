import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { EventChart } from '../../../core/models/status.model';
import { LazyloadService } from '../../public/_services/lazyload.service';
import { ChartsService } from '../_services/charts.service';

 
// Plotly is rarely used, so it is lazy-loaded from the CDN on first chart rather than bundled.
const PLOTLY_SRC = 'https://cdn.plot.ly/plotly-3.5.0.min.js';

/** Minimal surface of the global Plotly object that we use. */
interface PlotlyGlobal {
  newPlot(el: HTMLElement, data: unknown[], layout?: object, config?: object): Promise<unknown>;
  purge(el: HTMLElement): void;
}
const plotly = (): PlotlyGlobal | undefined => (window as unknown as { Plotly?: PlotlyGlobal }).Plotly;

/** One Plotly chart. eventId 0 = the global "Activity" chart. */
@Component({
  selector: 'event-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display:block;width:100%' },
  template: `
    @if (trace.isLoading()) {
      <div class="font0_625" role="status">Generating chart…</div>
    }
    @if (failed()) {
      <div class="font0_625" role="alert">Chart unavailable</div>
    } @else if (empty()) {
      <div class="font0_625">No chart data</div>
    }
    <div #plot class="w-100"></div>
  `,
})
export class EventChartComponent {
  private readonly charts = inject(ChartsService);
  private readonly lls = inject(LazyloadService);

  readonly eventId = input.required<number>();
  readonly cId = input.required<string>();
  /** Fires after Plotly has drawn (used by the parent to scroll the global chart into view). */
  readonly rendered = output<void>();

  private readonly plot = viewChild<ElementRef<HTMLDivElement>>('plot');
  private readonly renderFailed = signal(false);

  protected readonly trace = rxResource<EventChart, { cId: string; eventId: number }>({
    params: () => ({ cId: this.cId(), eventId: this.eventId() }),
    stream: ({ params }) => this.charts.getEventTrace({ data: params }),
  });

  protected readonly empty = computed(
    () => this.trace.hasValue() && this.trace.value().traces.length === 0,
  );
  protected readonly failed = computed(() => !!this.trace.error() || this.renderFailed());

  constructor() {
    effect((onCleanup) => {
      const host = this.plot()?.nativeElement;
      if (!host || !this.trace.hasValue()) return;

      const { traces, layout } = this.trace.value();
      if (traces.length === 0) return;

      let cancelled = false;
      let drawn = false;
      onCleanup(() => {
        cancelled = true;
        // purge frees Plotly's listeners/WebGL contexts when the chart is replaced or destroyed
        if (drawn) plotly()?.purge(host);
      });

      // ensure the library is available (no-op if already loaded), then draw
      firstValueFrom(this.lls.lazyLoad('js', 'plotly', PLOTLY_SRC))
        .then(() => {
          const p = plotly();
          if (cancelled || !p) {
            if (!p) throw new Error('Plotly not available');
            return;
          }
          drawn = true;
          // drop any fixed width from the server so the chart fits its container
          return p.newPlot(host, traces, { ...layout, width: undefined, autosize: true }, { responsive: true });
        })
        .then(() => {
          if (drawn && !cancelled) {
            this.renderFailed.set(false);
            this.rendered.emit();
          }
        })
        .catch(() => this.renderFailed.set(true));
    });
  }
}
