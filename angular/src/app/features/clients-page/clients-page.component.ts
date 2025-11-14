import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { Client } from '@app/core/models/client.interface';
import { ClientService } from '@app/core/services/client.service';

@Component({
  selector: 'app-clients-page',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent],
  templateUrl: './clients-page.component.html',
  styleUrls: ['./clients-page.component.scss']
})
export class ClientsPageComponent implements OnInit {
  private readonly clientService = inject(ClientService);
  private readonly router = inject(Router);

  protected clients = signal<Client[]>([]);
  protected isLoading = signal<boolean>(false);
  protected error = signal<string | null>(null);

  protected searchTerm = signal<string>('');
  protected caseNumberFilter = signal<string>('');

  protected currentPage = signal<number>(1);
  protected totalPages = signal<number>(1);
  protected totalItems = signal<number>(0);
  protected limit = signal<number>(5);

  ngOnInit(): void {
    this.LoadClients();
  }

  protected LoadClients(page: number = 1): void {
    this.isLoading.set(true);
    this.error.set(null);

    this.clientService.GetClientsPaginated({
      page,
      limit: this.limit(),
      search: this.searchTerm(),
      caseNumber: this.caseNumberFilter(),
      sortBy: 'createdAt',
      sortOrder: 'DESC',
    }).subscribe({
      next: response => {
        const clients = response.data || [];
        this.clients.set(clients);

        const meta = (response as any).meta || {};
        this.currentPage.set(meta.currentPage ?? 1);
        this.totalPages.set(meta.totalPages ?? 1);
        this.totalItems.set(meta.totalItems ?? clients.length);

        this.isLoading.set(false);
      },
      error: error => {
        console.error('Error loading clients:', error);
        this.error.set('Ocurrió un error al cargar los clientes');
        this.isLoading.set(false);
      }
    });
  }

  protected OnSearchChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchTerm.set(input.value);
    this.LoadClients(1);
  }

  protected OnCaseNumberChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.caseNumberFilter.set(input.value);
    this.LoadClients(1);
  }

  protected ClearFilters(): void {
    this.searchTerm.set('');
    this.caseNumberFilter.set('');
    this.LoadClients(1);
  }

  protected GoToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }
    this.LoadClients(page);
  }

  GoToClientCases(clientId: number): void {
    this.router.navigate(['/case-client', clientId]);
  }
}
