// ✅ Jarabesoft Standard: Lazy Loading Image Directive
import { Directive, ElementRef, Input, OnInit, inject } from '@angular/core';

@Directive({
  selector: '[appLazyImage]',
  standalone: true
})
export class LazyImageDirective implements OnInit {
  @Input() appLazyImage: string = '';
  @Input() placeholder: string = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Crect width="100" height="100" fill="%23f0f0f0"/%3E%3C/svg%3E';

  private readonly element = inject(ElementRef);

  ngOnInit(): void {
    this.SetPlaceholder();
    this.ObserveImage();
  }

  private SetPlaceholder(): void {
    this.element.nativeElement.src = this.placeholder;
  }

  private ObserveImage(): void {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this.LoadImage();
          observer.unobserve(entry.target);
        }
      });
    });

    observer.observe(this.element.nativeElement);
  }

  private LoadImage(): void {
    const img = new Image();
    img.onload = () => {
      this.element.nativeElement.src = this.appLazyImage;
    };
    img.src = this.appLazyImage;
  }
}