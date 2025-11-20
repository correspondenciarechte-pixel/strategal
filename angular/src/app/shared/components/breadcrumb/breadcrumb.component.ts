import { Component, inject, OnInit, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { BreadcrumbService, BreadcrumbItem } from '@app/core/services/breadcrumb.service';

@Component({
  selector: 'app-breadcrumb',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './breadcrumb.component.html',
  styleUrls: ['./breadcrumb.component.scss']
})
export class BreadcrumbComponent implements OnInit, OnDestroy {
  private readonly breadcrumbService = inject(BreadcrumbService);
  private readonly router = inject(Router);

  protected breadcrumbs = this.breadcrumbService.breadcrumbs;

  constructor() {
    effect(() => {
      this.breadcrumbs();
    });
  }

  ngOnInit(): void {
  }

  ngOnDestroy(): void {
  }

  protected OnBreadcrumbClick(item: BreadcrumbItem, event: Event): void {
    event.preventDefault();
    
    if (this.ShouldNavigate(item)) {
      this.router.navigate([item.route]).catch(error => {
        console.error('Error al navegar:', error);
      });
    }
  }


  protected IsLast(item: BreadcrumbItem): boolean {
    const items = this.breadcrumbs();
    return this.IsNotEmpty(items) && items[items.length - 1].route === item.route;
  }


  protected TrackByRoute(index: number, item: BreadcrumbItem): string {
    return item.route;
  }

  
  protected GetValidBreadcrumbs(): BreadcrumbItem[] {
    return this.breadcrumbs().filter(item => 
      item && 
      item.label && 
      item.label.trim() !== '' && 
      item.route && 
      item.route.trim() !== ''
    );
  }

  private ShouldNavigate(item: BreadcrumbItem): boolean {
    return item.route !== undefined && item.route !== null && !item.isActive;
  }

  private IsNotEmpty(items: BreadcrumbItem[]): boolean {
    return items.length > 0;
  }
}

