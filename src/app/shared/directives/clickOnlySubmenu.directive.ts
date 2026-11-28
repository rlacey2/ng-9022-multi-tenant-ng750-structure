import { Directive, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';

@Directive({
  selector: '[clickOnlySubmenu]',
  standalone: true,
})
export class ClickOnlySubmenuDirective implements OnInit, OnDestroy {
  private el = inject(ElementRef<HTMLElement>);

  private blockMouseEnter = (event: MouseEvent) => {
    event.stopImmediatePropagation();
  };

  ngOnInit(): void {
    // Capture phase (true) ensures this runs before MatMenuTrigger's listener
    this.el.nativeElement.addEventListener('mouseenter', this.blockMouseEnter, true);
  }

  ngOnDestroy(): void {
    this.el.nativeElement.removeEventListener('mouseenter', this.blockMouseEnter, true);
  }
}
