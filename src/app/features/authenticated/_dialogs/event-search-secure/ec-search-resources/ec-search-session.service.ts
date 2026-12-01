import { Injectable, signal } from '@angular/core';

/**
 * Search preferences intentionally survive dialog destruction/recreation.
 * Keep this service root-provided; unlike EventContext, it is shared.
 *
 * Adjust date value types if your DateTimePicker uses Moment or another date type.
 */
export interface ECSearchCriteria {
  name: string;
  eventId: string;
  startDate: Date | null;
  finishDate: Date | null;
  eventStatus: string;
  paymentRequired: string;
  model_type: string;
}

export interface ECSearchPages {
  p: number;
  n: number;
}

const DEFAULT_CRITERIA: ECSearchCriteria = {
  name: '',
  eventId: '',
  startDate: null,
  finishDate: null,
  eventStatus: 'All',
  paymentRequired: '+1',
  model_type: 'All'
};

const DEFAULT_PAGES: ECSearchPages = { p: 1, n: 10 };

@Injectable({ providedIn: 'root' })
export class ECSearchSession {
  readonly criteria = signal<ECSearchCriteria>({ ...DEFAULT_CRITERIA });
  readonly pages = signal<ECSearchPages>({ ...DEFAULT_PAGES });

  updateCriteria(patch: Partial<ECSearchCriteria>): void {
    this.criteria.update(current => ({ ...current, ...patch }));
  }

  setCriteria(criteria: ECSearchCriteria): void {
    this.criteria.set({ ...criteria });
  }

  updatePages(patch: Partial<ECSearchPages>): void {
    this.pages.update(current => ({ ...current, ...patch }));
  }

  reset(): void {
    this.criteria.set({ ...DEFAULT_CRITERIA });
    this.pages.set({ ...DEFAULT_PAGES });
  }
}
