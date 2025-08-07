// ✅ Jarabesoft Standard: Virtual Scrolling Directive
import { 
  Directive, 
  ElementRef, 
  Input, 
  Output, 
  EventEmitter, 
  OnInit, 
  OnDestroy, 
  inject 
} from '@angular/core';

export interface VirtualScrollItem {
  index: number;
  data: any;
}

@Directive({
  selector: '[appVirtualScroll]',
  standalone: true
})
export class VirtualScrollDirective implements OnInit, OnDestroy {
  @Input() items: any[] = [];
  @Input() itemHeight: number = 50;
  @Input() containerHeight: number = 400;
  @Input() buffer: number = 5;

  @Output() visibleItemsChange = new EventEmitter<VirtualScrollItem[]>();

  private readonly element = inject(ElementRef);
  private scrollListener?: () => void;

  ngOnInit(): void {
    this.SetupContainer();
    this.SetupScrollListener();
    this.UpdateVisibleItems();
  }

  ngOnDestroy(): void {
    if (this.scrollListener) {
      this.element.nativeElement.removeEventListener('scroll', this.scrollListener);
    }
  }

  private SetupContainer(): void {
    const element = this.element.nativeElement;
    element.style.height = `${this.containerHeight}px`;
    element.style.overflowY = 'auto';
    element.style.position = 'relative';
  }

  private SetupScrollListener(): void {
    this.scrollListener = () => this.UpdateVisibleItems();
    this.element.nativeElement.addEventListener('scroll', this.scrollListener);
  }

  private UpdateVisibleItems(): void {
    const scrollTop = this.element.nativeElement.scrollTop;
    const startIndex = Math.max(0, Math.floor(scrollTop / this.itemHeight) - this.buffer);
    const endIndex = Math.min(
      this.items.length - 1,
      Math.floor((scrollTop + this.containerHeight) / this.itemHeight) + this.buffer
    );

    const visibleItems: VirtualScrollItem[] = [];
    for (let i = startIndex; i <= endIndex; i++) {
      if (this.items[i]) {
        visibleItems.push({
          index: i,
          data: this.items[i]
        });
      }
    }

    this.visibleItemsChange.emit(visibleItems);
  }
}