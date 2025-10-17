import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { ApiResponse } from '../../../core/models/api-response.model';
import { BreadcrumbItem, PageHeaderComponent } from '../page-header/page-header.component';

interface CaseFile {
  id: number;
  caseNumber: string;
  location?: string;
  observations: string;
  currentStage?: string;
  caseStatus?: string;
  filingDate?: Date;
  lastUpdateDate?: Date;
  statusColor?: string;
  subject?: {
    id: number;
    name: string;
  };
}

interface TrackingData {
  expediente: string;
  nombreCliente: string;
  ubicacion: string;
  observaciones: string;
  promosPendientes: string;
  admision: string;
  aclaracionAdmision: string;
  contestacion: string;
  ampliacion: string;
  admisionContestacion: string;
  alegatos: string;
  division: string;
  sentencia: string;
  aclaracionSentencia: string;
  voluntarios: string;
  _originalValues?: { [key: string]: string };
}

interface PaginatedResponse {
  cases: CaseFile[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ==================== INTERFACE PARA MODAL DE REGISTRO ====================
interface EditRecord {
  expediente: string;
  campo: string;
  valorAnterior: string;
  valorNuevo: string;
  timestamp: Date;
  generarTarea: boolean;
  generarTareaLabel?: string;
  mandarPendientes: boolean;
  comentarios: boolean;
  comentariosTexto: string;
  archivo: File | null;
}

@Component({
  selector: 'app-tracking-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './tracking-board.component.html',
  styleUrls: ['./tracking-board.component.scss'],
})
export class TrackingBoardComponent implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<string>();

  protected breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', route: '/dashboard', isActive: false },
    { label: 'Seguimiento de Expedientes', isActive: true }
  ];

  protected trackingData: TrackingData[] = [];
  protected searchTerm: string = '';
  protected loading: boolean = false;
  
  protected totalResults: number = 0;
  protected currentPage: number = 1;
  protected itemsPerPage: number = 10;
  protected totalPages: number = 0;
  
  protected pageSizeOptions: number[] = [5, 10, 25, 50, 100];

  isEditMode: boolean = false;
  editedCases: EditRecord[] = [];

  // ==================== VARIABLES MODAL DE REGISTRO ====================
  showRegistroModal: boolean = false;
  currentPageModal: number = 1;
  itemsPerPageModal: number = 5;

  // ==================== Filtro administrativo ====================
  private readonly ADMINISTRATIVO_SUBJECT_ID = 8;

  ngOnInit(): void {
    this.SetupSearchDebounce();
    this.LoadCases();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubject.complete();
  }

  private SetupSearchDebounce(): void {
    this.searchSubject
      .pipe(
        debounceTime(800),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.FilterCases();
      });
  }

  LoadCases(): void {
    this.loading = true;
    this.cdr.detectChanges();

    const endpoint = this.searchTerm.trim() 
      ? 'case-files/SearchCasesPaginated' 
      : 'case-files/GetAllCasesPaginated';

    const params = {
      page: this.currentPage,
      limit: this.itemsPerPage,
      sortBy: 'caseNumber',
      sortOrder: 'DESC' as 'ASC' | 'DESC',
      subjectId: this.ADMINISTRATIVO_SUBJECT_ID,
      ...(this.searchTerm.trim() && { search: this.searchTerm.trim() })
    };

    this.apiService.Get<PaginatedResponse>(endpoint, params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: ApiResponse<PaginatedResponse>) => {
          if (response.success && response.data) {
            this.trackingData = response.data.cases.map(c => this.MapCaseFileToTracking(c));
            this.totalResults = response.data.total;
            this.currentPage = response.data.page;
            this.totalPages = response.data.totalPages;
          } else {
            this.trackingData = [];
            this.totalResults = 0;
            this.totalPages = 0;
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (error: any) => {
          console.error('Error al cargar casos:', error);
          this.trackingData = [];
          this.totalResults = 0;
          this.totalPages = 0;
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }

  FilterCases(): void {
    this.currentPage = 1;
    this.LoadCases();
  }

  OnSearchInput(): void {
    this.searchSubject.next(this.searchTerm);
  }

  OnSearchKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.FilterCases();
    }
  }

  private MapCaseFileToTracking(caseFile: CaseFile): TrackingData {
    return {
      expediente: caseFile.caseNumber || 'N/A',
      ubicacion: caseFile.location || 'Sin ubicación',
      observaciones: caseFile.observations || 'Sin observaciones',
      nombreCliente: 'Luis Roberto Varentino Cantu Gonzalez',
      promosPendientes: '-',
      admision: this.FormatDate(caseFile.filingDate),
      aclaracionAdmision: '01/02/24',
      contestacion: '22/02/24',
      ampliacion: '12/04/24',
      admisionContestacion: '3/05/24',
      alegatos: 'Alegatos',
      division: '-',
      sentencia: '14/06/24',
      aclaracionSentencia: '15/10/24',
      voluntarios: '25/06/24'
    };
  }

  private FormatDate(date: Date | undefined): string {
    if (!date) return '-';
    const d = new Date(date);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear().toString().slice(2)}`;
  }

  GetPaginatedData(): TrackingData[] {
    return this.trackingData;
  }

  // ==================== PAGINACIÓN TABLA PRINCIPAL ====================

  GoToFirstPage(): void {
    if (this.currentPage !== 1 && !this.loading) {
      this.currentPage = 1;
      this.LoadCases();
    }
  }

  GoToLastPage(): void {
    if (this.currentPage !== this.totalPages && !this.loading) {
      this.currentPage = this.totalPages;
      this.LoadCases();
    }
  }

  PreviousPage(): void {
    if (this.currentPage > 1 && !this.loading) {
      this.currentPage--;
      this.LoadCases();
    }
  }

  NextPage(): void {
    if (this.currentPage < this.totalPages && !this.loading) {
      this.currentPage++;
      this.LoadCases();
    }
  }

  GoToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage && !this.loading) {
      this.currentPage = page;
      this.LoadCases();
    }
  }

  OnPageSizeChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const newPageSize = parseInt(target.value, 10);
    
    if (newPageSize !== this.itemsPerPage && !this.loading) {
      this.itemsPerPage = newPageSize;
      this.currentPage = 1;
      this.LoadCases();
    }
  }

  GetPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    const halfPages = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, this.currentPage - halfPages);
    let endPage = Math.min(this.totalPages, this.currentPage + halfPages);

    if (this.currentPage <= halfPages) {
      endPage = Math.min(maxPagesToShow, this.totalPages);
    }

    if (this.currentPage > this.totalPages - halfPages) {
      startPage = Math.max(1, this.totalPages - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  GetStartIndex(): number {
    return this.totalResults === 0 ? 0 : (this.currentPage - 1) * this.itemsPerPage + 1;
  }

  GetEndIndex(): number {
    const endIndex = this.currentPage * this.itemsPerPage;
    return Math.min(endIndex, this.totalResults);
  }

  GetTotalPages(): number {
    return this.totalPages;
  }

  TrackByExpediente(index: number, item: TrackingData): string {
    return `${index}-${item.expediente}`;
  }

  // ==================== MODO DE EDICIÓN ====================

  AddNewRecord(): void {
    if (!this.isEditMode) {
      this.isEditMode = true;
      
      this.trackingData.forEach(item => {
        item._originalValues = {
          admision: item.admision,
          aclaracionAdmision: item.aclaracionAdmision,
          contestacion: item.contestacion,
          ampliacion: item.ampliacion,
          admisionContestacion: item.admisionContestacion,
          alegatos: item.alegatos,
          sentencia: item.sentencia,
          aclaracionSentencia: item.aclaracionSentencia,
          voluntarios: item.voluntarios
        };
      });
    } else {
      this.CaptureAllChanges();
      
      if (this.editedCases.length > 0) {
        this.OpenRegistroModal();
      } else {
        alert('No se detectaron cambios en ningún campo.');
        this.isEditMode = false;
      }
    }
  }

  CaptureAllChanges(): void {
    this.editedCases = [];
    
    const camposEditables: Array<keyof TrackingData> = [
      'admision', 'aclaracionAdmision', 'contestacion', 'ampliacion',
      'admisionContestacion', 'alegatos', 'sentencia', 'aclaracionSentencia', 'voluntarios'
    ];

    this.trackingData.forEach(item => {
      camposEditables.forEach(campo => {
        const valorOriginal = item._originalValues?.[campo] || '';
        const valorActual = (item[campo] as string) || '';

        if (valorOriginal !== valorActual) {
          this.editedCases.push({
            expediente: item.expediente,
            campo: campo as string,
            valorAnterior: valorOriginal,
            valorNuevo: valorActual,
            timestamp: new Date(),
            generarTarea: false,
            generarTareaLabel: 'Genera tarea',
            mandarPendientes: false,
            comentarios: false,
            comentariosTexto: '',
            archivo: null
          });
        }
      });
    });
  }

  OnDateChange(item: TrackingData, campo: keyof TrackingData, nuevoValor: string): void {
  }

  GetEditCount(): number {
    return this.editedCases.length;
  }

  // ==================== MODAL DE REGISTRO DE ARCHIVOS ====================

  OpenRegistroModal(): void {
    this.showRegistroModal = true;
    this.currentPageModal = 1;
    this.cdr.detectChanges();
  }

  CloseRegistroModal(): void {
    this.showRegistroModal = false;
    this.currentPageModal = 1;
  }

  // ==================== PAGINACIÓN DEL MODAL ====================

  GetPaginatedEditedCases(): EditRecord[] {
    const startIndex = (this.currentPageModal - 1) * this.itemsPerPageModal;
    const endIndex = startIndex + this.itemsPerPageModal;
    return this.editedCases.slice(startIndex, endIndex);
  }

  GetTotalPagesModal(): number {
    return Math.ceil(this.editedCases.length / this.itemsPerPageModal);
  }

  GoToFirstPageModal(): void {
    if (this.currentPageModal !== 1) {
      this.currentPageModal = 1;
      this.cdr.detectChanges();
    }
  }

  GoToLastPageModal(): void {
    const totalPages = this.GetTotalPagesModal();
    if (this.currentPageModal !== totalPages) {
      this.currentPageModal = totalPages;
      this.cdr.detectChanges();
    }
  }

  GoToPageModal(page: number): void {
    if (page >= 1 && page <= this.GetTotalPagesModal() && page !== this.currentPageModal) {
      this.currentPageModal = page;
      this.cdr.detectChanges();
    }
  }

  PreviousPageModal(): void {
    if (this.currentPageModal > 1) {
      this.currentPageModal--;
      this.cdr.detectChanges();
    }
  }

  NextPageModal(): void {
    if (this.currentPageModal < this.GetTotalPagesModal()) {
      this.currentPageModal++;
      this.cdr.detectChanges();
    }
  }

  GetPageNumbersModal(): number[] {
    const totalPages = this.GetTotalPagesModal();
    const maxPagesToShow = 5;
    const pages: number[] = [];
    const halfPages = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, this.currentPageModal - halfPages);
    let endPage = Math.min(totalPages, this.currentPageModal + halfPages);

    if (this.currentPageModal <= halfPages) {
      endPage = Math.min(maxPagesToShow, totalPages);
    }

    if (this.currentPageModal > totalPages - halfPages) {
      startPage = Math.max(1, totalPages - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  GetStartIndexModal(): number {
    return this.editedCases.length === 0 ? 0 : (this.currentPageModal - 1) * this.itemsPerPageModal + 1;
  }

  GetEndIndexModal(): number {
    const endIndex = this.currentPageModal * this.itemsPerPageModal;
    return Math.min(endIndex, this.editedCases.length);
  }

  // ==================== UTILIDADES MODAL ====================

  OnFileSelected(event: Event, record: EditRecord): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      record.archivo = input.files[0];
      this.cdr.detectChanges();
    }
  }

  GetCampoLabel(campo: string): string {
    const labels: { [key: string]: string } = {
      'admision': 'Admisión',
      'aclaracionAdmision': 'Aclaración de admisión',
      'contestacion': 'Contestación',
      'ampliacion': 'Ampliación',
      'admisionContestacion': 'Admisión Contestación',
      'alegatos': 'Alegatos',
      'sentencia': 'Sentencia',
      'aclaracionSentencia': 'Aclaración de sentencia',
      'voluntarios': 'Voluntarios'
    };
    return labels[campo] || campo;
  }

  FinalizarRegistro(): void {
    alert('¡Registro guardado exitosamente!\n\n' + 
          `Se guardaron ${this.editedCases.length} cambio(s).`);
    
    this.editedCases = [];
    this.isEditMode = false;
    this.CloseRegistroModal();
  }

  CancelarRegistro(): void {
    if (confirm('¿Estás seguro de cancelar? Se perderán todos los cambios realizados.')) {
      this.editedCases = [];
      this.isEditMode = false;
      this.CloseRegistroModal();
    }
  }
}