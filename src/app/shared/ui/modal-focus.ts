import { AfterViewInit, Directive, ElementRef, HostListener, OnDestroy, output } from '@angular/core';

@Directive({ selector: '[appModalFocus]' })
export class ModalFocusDirective implements AfterViewInit, OnDestroy {
  readonly modalClose = output<void>();
  private readonly previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  constructor(private readonly element: ElementRef<HTMLElement>) {}
  ngAfterViewInit(): void { this.focusable()[0]?.focus(); }
  ngOnDestroy(): void { if (this.previous?.isConnected) this.previous.focus(); }
  private focusable(): HTMLElement[] {
    return Array.from(this.element.nativeElement.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')).filter(el => el.getClientRects().length > 0);
  }
  @HostListener('keydown', ['$event']) onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') { event.preventDefault(); this.modalClose.emit(); return; }
    if (event.key !== 'Tab') return;
    const elements = this.focusable();
    if (!elements.length) { event.preventDefault(); return; }
    const first = elements[0], last = elements[elements.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
}
