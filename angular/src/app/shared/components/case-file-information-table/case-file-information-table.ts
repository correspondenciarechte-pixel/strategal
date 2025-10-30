import { Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CaseFileService, CaseFileInformation, PaginatedCaseFileResponse, CaseFileUser } from '../../../core/services/case-file.service'; // Ajusta la ruta
import { ApiResponse } from '../../../core/models/api-response.model'; 
import { BreadcrumbItem, PageHeaderComponent } from '../page-header/page-header.component';

@Component({
  selector: 'app-case-file-information-table',
  standalone: true,
  imports: [CommonModule, RouterLink, PageHeaderComponent],
  templateUrl: './case-file-information-table.html',
  styleUrls: ['./case-file-information-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CaseFileInformationTableComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly caseFileService = inject(CaseFileService);
  private readonly cdr = inject(ChangeDetectorRef);

  protected authorityId: number | null = null; 
  protected subjectId: number | null = null;   
  protected authorityName: string = 'Autoridad';
  protected expedientes: CaseFileInformation[] = [];
  protected isLoading: boolean = true;

  protected totalResultados: number = 0;
  protected paginaActual: number = 1;
  protected limitePorPagina: number = 10;
  protected totalPages: number = 1;
  protected breadcrumbs: BreadcrumbItem[] = [];
  protected headerBreadcrumbs: BreadcrumbItem[] = [];

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.authorityId = Number(params.get('authorityId'));
      this.subjectId = Number(params.get('subjectId'));
      const nameFromQuery = this.route.snapshot.queryParamMap.get('authorityName');
      if (nameFromQuery) {
        this.authorityName = nameFromQuery;
      }
      this.headerBreadcrumbs = [
        { label: 'Home', route: '/' },
        { label: this.authorityName, route: this.subjectId ? `/subject/${this.subjectId}` : undefined },
        { label: 'Información de expedientes', isActive: true }
      ];
      if (this.authorityId) {
        this.LoadCaseFiles();
      } else {
        console.error("Authority ID no encontrado en la ruta.");
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  private GetSortedUsers(users: CaseFileUser[]): CaseFileUser[] {
    if (!users || users.length === 0) {
      return [];
    }

    return users.sort((a, b) => {
      const levelA = a.role?.accessLevel ?? 0;
      const levelB = b.role?.accessLevel ?? 0;
      return levelB - levelA;
    });
  }

  public GetMainLawyerName(item: CaseFileInformation): string {
    if (!item.users || item.users.length === 0) {
      return 'No asignado';
    }

    const sortedUsers = this.GetSortedUsers(item.users);
    const mainLawyer = sortedUsers[0];

    const name = `${mainLawyer.firstName || ''} ${mainLawyer.lastName || ''}`.trim();
    
    return name.length > 0 ? name : (mainLawyer.name || 'No asignado');
  }

  public GetAuthorizedUsers(item: CaseFileInformation): CaseFileUser[] {
    if (!item.users || item.users.length <= 1) {
      return [];
    }

    const sortedUsers = this.GetSortedUsers(item.users);
    
    return sortedUsers.slice(1);
  }

  public GetAuthorizedUsersString(item: CaseFileInformation): string {
    const authorizedUsers = this.GetAuthorizedUsers(item);

    if (authorizedUsers.length === 0) {
      return '-';
    }

    return authorizedUsers
      .map(user => (user.firstName + ' ' + user.lastName).trim())
      .join(', ');
  }

  public LoadCaseFiles(): void {
    if (!this.authorityId) return;

    this.isLoading = true;
    this.cdr.detectChanges();

    const params = {
      page: this.paginaActual,
      limit: this.limitePorPagina,
      authorityId: this.authorityId,
      sortBy: 'caseNumber',
      sortOrder: 'ASC' as 'ASC' | 'DESC'
    };

    this.caseFileService.GetCaseFilesPaginated(params).subscribe({
      next: (response: ApiResponse<PaginatedCaseFileResponse>) => {
        if (response.success && response.data) {
          this.expedientes = response.data.cases;
          this.totalResultados = response.data.total;
          this.totalPages = response.data.totalPages;
        } else {
          this.HandleError(response.message || 'No se recibieron datos.');
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.HandleError(err.message || 'Error al cargar expedientes.');
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private HandleError(errorMessage: string): void {
    console.error(errorMessage);
    this.expedientes = [];
    this.totalResultados = 0;
    this.totalPages = 1;
  }


  public CambiarPagina(nuevaPagina: number): void {
    if (nuevaPagina > 0 && nuevaPagina <= this.totalPages && nuevaPagina !== this.paginaActual) {
      this.paginaActual = nuevaPagina;
      this.LoadCaseFiles();
    }
  }
}
