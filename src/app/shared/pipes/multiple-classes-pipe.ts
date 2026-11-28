import { Pipe, PipeTransform } from '@angular/core';
// 20260622 as a pipe this is pure, only recalled on value changes to the input(s)
/* Why this is highly efficient:
   Angular's change detection evaluates primitive arguments (strings) in the template by value. 
   If the underlying string values have not changed, a pure pipe will skip execution entirely, saving heavy DOM calculations.
   TypeScript strict template checking will immediately throw a compilation error if required arguments are omitted, preventing runtime crashes. */

// Define the exact shape of your filtering criteria (kept for reference or external typing if needed)
export type CallerType = 'Status' | 'CMS' | (string & {});

// Lookup map for O(1) instant retrieval instead of switch evaluation
const STATUS_CLASS_MAP: Record<string, string> = {
  draft01: 'bg-white text-black',
  ready02: 'bg-info-subtle text-black',
  public03: 'bg-light-green text-black', // bg-light-green is my definition
  promotion03: 'bg-light-green text-primary fw-bold', // bg-light-green is my definition
  closed04: 'bg-warning text-black',
  archived05: 'bg-light-red text-white',
  template06: 'bg-primary text-white',
};

@Pipe({
  name: 'MultipleClassesPipe',
  pure: true,
})
export class MultipleClassesPipe implements PipeTransform {
  // Primitive parameters are strictly typed so Angular's pure pipe caches by string value
  // Usage in template: [ngClass]="status | MultipleClassesPipe:'Status'"
  transform(filter1: string | undefined, caller: CallerType, filter2?: string): string {
    // Internal filtering logic
    if (caller === 'Status' || caller === 'CMS') {
      return this.statusViewEventStatus(filter1);
    }

    return ''; // no class(es) return
  }

  private statusViewEventStatus(filter1?: string): string {
    return filter1 ? (STATUS_CLASS_MAP[filter1] ?? '') : '';
  }
}
