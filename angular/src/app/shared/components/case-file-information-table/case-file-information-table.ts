import { Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { CaseFileService, CaseFileInformation, PaginatedCaseFileResponse, CaseFileUser } from '../../../core/services/case-file.service'; // Ajusta la ruta
import { ApiResponse } from '../../../core/models/api-response.model'; 
import { PageHeaderComponent } from '../page-header/page-header.component';
import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '../page-container/page-container.component';
import { BreadcrumbService } from '@app/core/services/breadcrumb.service';

@Component({
  selector: 'app-case-file-information-table',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, BreadcrumbComponent, PageContainerComponent],
  templateUrl: './case-file-information-table.html',
  styleUrls: ['./case-file-information-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CaseFileInformationTableComponent implements OnInit, OnDestroy {

  private readonly route = inject(ActivatedRoute);
  private readonly caseFileService = inject(CaseFileService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly breadcrumbService = inject(BreadcrumbService);
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<string>();

  protected authorityId: number | null = null; 
  protected subjectId: number | null = null;   
  protected authorityName: string = 'Autoridad';
  protected subjectName: string = 'Materia';
  protected expedientes: CaseFileInformation[] = [];
  protected isLoading: boolean = true;

  protected searchTerm: string = '';
  protected totalResultados: number = 0;
  protected paginaActual: number = 1;
  protected limitePorPagina: number = 10;
  protected totalPages: number = 1;
  protected pageSizeOptions: number[] = [5, 10, 25, 50, 100];

  protected editingCell: Record<string, boolean> = {};
  protected savingCell: Record<string, boolean> = {};

  private BuildCellKey(caseFileId: number, field: ExtraField): string {
    return `${caseFileId}-${field}`;
  }

  ngOnInit(): void {
    this.SetupSearchDebounce();

    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.authorityId = Number(params.get('authorityId'));
        this.subjectId = Number(params.get('subjectId'));
        
        const qp = this.route.snapshot.queryParamMap;
        const authorityNameQP = qp.get('authorityName');
        const subjectNameQP = qp.get('subjectName');
        
        if (authorityNameQP) this.authorityName = authorityNameQP;
        if (subjectNameQP) this.subjectName = subjectNameQP;
        
        // ✅ Actualizar etiquetas de breadcrumbs
        if (this.subjectId) {
          this.breadcrumbService.SetCustomLabel(`/subject/${this.subjectId}`, this.subjectName);
        }
        if (this.authorityId && this.subjectId) {
          // Actualizar label para la ruta de tracking
          const trackingUrl = `/subject/${this.subjectId}/authority/${this.authorityId}/tracking`;
          this.breadcrumbService.SetCustomLabel(trackingUrl, this.authorityName);
          
          // Actualizar label para la ruta actual de información de expedientes
          const casesUrl = `/subject/${this.subjectId}/authority/${this.authorityId}/cases`;
          this.breadcrumbService.SetCustomLabel(casesUrl, this.authorityName);
        }
        if (this.authorityId) {
          this.LoadCaseFiles();
        } else {
          console.error("Authority ID no encontrado en la ruta.");
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubject.complete();
  }

  private SetupSearchDebounce(): void {
    this.searchSubject
      .pipe(
        takeUntil(this.destroy$),
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe(() => {
        this.paginaActual = 1; // Reset a la primera página al buscar
        this.LoadCaseFiles();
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
      search: this.searchTerm.trim() || undefined,
      sortBy: 'caseNumber',
      sortOrder: 'ASC' as 'ASC' | 'DESC'
    };

    this.caseFileService.GetCaseFilesPaginated(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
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

  public OnSearchInput(): void {
    this.searchSubject.next(this.searchTerm);
  }

  public OnSearchKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.searchSubject.next(this.searchTerm);
    }
  }

  public ClearSearch(): void {
    this.searchTerm = '';
    this.paginaActual = 1;
    this.LoadCaseFiles();
  }

  public OnPageSizeChange(newSize: number): void {
    this.limitePorPagina = newSize;
    this.paginaActual = 1;
    this.LoadCaseFiles();
  }

  public GetExtraValue(item: CaseFileInformation, field: ExtraField): string {
    return (item.extraInfo as any)?.[field] ?? '';
  }

  public StartEdit(item: CaseFileInformation, field: ExtraField): void {
    const key = this.BuildCellKey(item.id, field);
    this.editingCell[key] = true;
    this.cdr.detectChanges();
    setTimeout(() => {
      const el = document.getElementById(key) as HTMLInputElement | null;
      if (el) {
        el.focus();
        el.select();
      }
    }, 0);
  }

  public OnEditKeyDown(event: KeyboardEvent, item: CaseFileInformation, field: ExtraField): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      const target = event.target as HTMLInputElement;
      this.SaveExtraField(item, field, target.value);
    } else if (event.key === 'Escape') {
      const key = this.BuildCellKey(item.id, field);
      this.editingCell[key] = false;
      this.cdr.detectChanges();
    }
  }

  public SaveExtraField(item: CaseFileInformation, field: ExtraField, value: string): void {
    const key = this.BuildCellKey(item.id, field);
    this.editingCell[key] = false; // leave edit mode immediately
    this.savingCell[key] = true;
    this.cdr.detectChanges();

    this.caseFileService.UpdateCaseFileExtraInfo(item.id, { [field]: value })
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.savingCell[key] = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            item.extraInfo = { ...(item.extraInfo || {}), ...(response.data as any) };
          }
          // refrescar la tabla para asegurar consistencia visual
          this.LoadCaseFiles();
        },
        error: () => {
          // en error, simplemente salir de modo edición
        }
      });
  }

  public IsSaving(item: CaseFileInformation, field: ExtraField): boolean {
    return this.savingCell[this.BuildCellKey(item.id, field)] === true;
  }

  public IsEditing(item: CaseFileInformation, field: ExtraField): boolean {
    return this.editingCell[this.BuildCellKey(item.id, field)] === true;
  }

  public GetDisplayValue(item: CaseFileInformation, field: ExtraField): string {
    const val = this.GetExtraValue(item, field);
    return val && val.trim().length > 0 ? val : '-';
  }
}

type ExtraField = 'fees' | 'pendingActs' | 'identificationData' | 'challengedActs' | 'signature';
