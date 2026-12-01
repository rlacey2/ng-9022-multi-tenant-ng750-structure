/**
 * The search grid currently returns a summary row, not a complete event configuration.
 * Keep this type aligned with the actual API response used by EventSearchSecure.
 */
export interface ECSearchElement {
  name: string;
  model_type: string;
  paymentRequired: string;
  eventStatus: string;
  available: string;
  active: string;
  archived: string;
  eventId: string;
}

/** Closing the dialog without a selection returns undefined. */
export type ECSearchResult = ECSearchElement | undefined;

/**
 * Replace this structural starter with your application's existing event model.
 * Add/retain the real fields from your EventConfiguration type.
 */
export interface EventConfiguration {
  eventId: string;
  model_type: string;
  name?: string;
  [key: string]: unknown;
}
