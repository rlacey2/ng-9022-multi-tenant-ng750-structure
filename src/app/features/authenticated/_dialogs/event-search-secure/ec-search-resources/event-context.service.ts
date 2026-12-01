import { Injectable, signal } from '@angular/core';
import { EventConfiguration } from './ec-search-result.model';

/**
 * Per-component event context.
 *
 * IMPORTANT: provide this service in each consuming component's providers array,
 * not in 'root'. Each component then owns an independent currentEvent signal.
 */
@Injectable()
export class EventContext {
  readonly currentEvent = signal<EventConfiguration | null>(null);
  readonly loading = signal(false);
  readonly loadError = signal<unknown | null>(null);

  // Used to prevent an older, slower request overwriting a newer selection.
  private requestVersion = 0;

  /**
   * Load an event using the application's existing API method.
   * Pass the loader from the component so this service does not depend on an
   * assumed ECService method name or return type.
   */
  async load(
    eventId: string,
    loader: (id: string) => Promise<EventConfiguration | null>
  ): Promise<void> {
    if (!eventId) return;

    const version = ++this.requestVersion;
    this.loading.set(true);
    this.loadError.set(null);

    try {
      const event = await loader(eventId);

      // Ignore stale responses if another load/clear happened meanwhile.
      if (version !== this.requestVersion) return;

      if (event) {
        this.currentEvent.set(event);
      }
    } catch (error) {
      if (version === this.requestVersion) {
        this.loadError.set(error);
      }
      throw error;
    } finally {
      if (version === this.requestVersion) {
        this.loading.set(false);
      }
    }
  }

  /** Set a configuration that has already been retrieved. */
  set(event: EventConfiguration): void {
    ++this.requestVersion;
    this.loadError.set(null);
    this.loading.set(false);
    this.currentEvent.set(event);
  }

  /** Clear the current event and invalidate any outstanding load. */
  clear(): void {
    ++this.requestVersion;
    this.loading.set(false);
    this.loadError.set(null);
    this.currentEvent.set(null);
  }
}
