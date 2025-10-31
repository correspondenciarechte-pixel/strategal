import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, forkJoin, finalize } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { TrackingService, TrackingHeader, TrackingCaseFile, TrackingRecordPayload } from '../../../core/services/tracking.service';
import { BreadcrumbItem, PageHeaderComponent } from '../page-header/page-header.component';
import { TrackingModalComponent, EditRecord } from '../tracking-modal/tracking-modal.component';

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
  subject?: { id: number; name: string };
  client?: { id: number; name: string };
}

interface TrackingData {
  caseFileId: number;
  expediente: string;
  nombreCliente: string;
  ubicacion: string;
  observaciones: string;
  _clientId?: number;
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
  _trackingData?: { [key: string]: TrackingCaseFile };
}

interface PaginatedResponse {
  cases: CaseFile[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Component({
  selector: 'app-tracking-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, TrackingModalComponent],
  templateUrl: './tracking-board.component.html',
  styleUrls: ['./tracking-board.component.scss'],
})
export class TrackingBoardComponent implements OnInit, OnDestroy {
  
  private readonly apiService = inject(ApiService);
  private readonly trackingService = inject(TrackingService);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<string>();

  protected subjectId: number | null = null;
  protected authorityId: number | null = null;
  protected authorityName: string = 'Autoridad';

  protected breadcrumbs: BreadcrumbItem[] = [
    { label: 'Home', route: '/dashboard', isActive: false },
    { label: 'Seguimiento de Expedientes', isActive: true }
  ];

  protected trackingData: TrackingData[] = [];
  protected trackingHeaders: TrackingHeader[] = [];
  protected headerMap: Map<string, number> = new Map();
  
  protected searchTerm: string = '';
  protected loading: boolean = false;
  
  protected totalResults: number = 0;
  protected currentPage: number = 1;
  protected itemsPerPage: number = 10;
  protected totalPages: number = 0;
  protected pageSizeOptions: number[] = [5, 10, 25, 50, 100];

  protected isEditMode: boolean = false;
  protected editedCases: EditRecord[] = [];
  protected showRegistroModal: boolean = false;

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : null;
      this.subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : null;
      
      const nameFromQuery = this.route.snapshot.queryParamMap.get('authorityName');
      if (nameFromQuery) {
        this.authorityName = nameFromQuery;
      }

      if (this.subjectId) {
        this.breadcrumbs = [
          { label: 'Home', route: '/dashboard', isActive: false },
          { label: this.authorityName, route: `/subject/${this.subjectId}`, isActive: false },
          { label: 'Seguimiento de Expedientes', isActive: true }
        ];
      }

      this.SetupSearchDebounce();
      this.LoadInitialData();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubject.complete();
  }

  private LoadInitialData(): void {
    if (!this.authorityId || !this.subjectId) {
      console.error('AuthorityId o SubjectId no encontrados en la ruta.');
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    this.loading = true;
    this.cdr.detectChanges();

    forkJoin({
      headers: this.trackingService.GetTrackingHeaders(
        this.authorityId,
        this.subjectId
      ),
      cases: this.GetCasesObservable()
    })
    .pipe(
      takeUntil(this.destroy$),
      finalize(() => { this.loading = false; this.cdr.detectChanges(); })
    )
    .subscribe({
      next: (result) => {
        if (result.headers.success && result.headers.data) {
          this.trackingHeaders = result.headers.data;
          this.headerMap = this.trackingService.BuildHeaderMap(this.trackingHeaders);
        }

        if (result.cases.success && result.cases.data) {
          this.ProcessCasesData(result.cases.data);
        } else {
          this.ResetTableData();
        }

      },
      error: (error) => {
        console.error('Error cargando datos iniciales:', error);
        this.ResetTableData();
      }
    });
  }

  private ProcessCasesData(paginatedData: PaginatedResponse): void {
    const caseIds = paginatedData.cases.map(c => c.id);
    
    if (caseIds.length === 0) {
      this.ResetTableData();
      return;
    }

    this.trackingService.GetTrackingForMultipleCases(caseIds)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (responses) => {
          this.trackingData = paginatedData.cases.map((caseFile, index) => {
            const records = (responses[index].success && responses[index].data) 
              ? responses[index].data 
              : [];
            return this.MapCaseToTrackingData(caseFile, records || []);
          });

          this.totalResults = paginatedData.total;
          this.currentPage = paginatedData.page;
          this.totalPages = paginatedData.totalPages;
          
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error cargando tracking records:', error);
          this.cdr.detectChanges();
        }
      });
  }

  private MapCaseToTrackingData(caseFile: CaseFile, records: TrackingCaseFile[]): TrackingData {
    const trackingMap = this.trackingService.BuildTrackingMap(records);

    return {
      caseFileId: caseFile.id,
      expediente: caseFile.caseNumber || 'N/A',
      ubicacion: caseFile.location || 'Sin ubicación',
      observaciones: caseFile.observations || 'Sin observaciones',
      _clientId: caseFile.client?.id,
      nombreCliente: caseFile.client?.name || 'Cliente',
      division: '-',
      
      promosPendientes: this.trackingService.ExtractFormattedDate(trackingMap, 'Promos pendientes'),
      admision: this.trackingService.ExtractFormattedDate(trackingMap, 'Admisión'),
      aclaracionAdmision: this.trackingService.ExtractFormattedDate(trackingMap, 'Aclaración de Admisión'),
      contestacion: this.trackingService.ExtractFormattedDate(trackingMap, 'Contestación'),
      ampliacion: this.trackingService.ExtractFormattedDate(trackingMap, 'Ampliación'),
      admisionContestacion: this.trackingService.ExtractFormattedDate(trackingMap, 'Admisión Contestación'),
      alegatos: this.trackingService.ExtractFormattedDate(trackingMap, 'Alegatos'),
      sentencia: this.trackingService.ExtractFormattedDate(trackingMap, 'Sentencia'),
      aclaracionSentencia: this.trackingService.ExtractFormattedDate(trackingMap, 'Aclaración de Sentencia'),
      voluntarios: this.trackingService.ExtractFormattedDate(trackingMap, 'Voluntarios'),
      
      _trackingData: trackingMap
    };
  }

  private ResetTableData(): void {
    this.trackingData = [];
    this.totalResults = 0;
    this.totalPages = 0;
  }

  private SetupSearchDebounce(): void {
    this.searchSubject
      .pipe(
        debounceTime(800),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => this.FilterCases());
  }

  private GetCasesObservable() {
    const endpoint = this.searchTerm.trim() 
      ? 'case-files/SearchCasesPaginated' 
      : 'case-files/GetAllCasesPaginated';

    const params: any = {
      page: this.currentPage,
      limit: this.itemsPerPage,
      sortBy: 'caseNumber',
      sortOrder: 'DESC' as 'ASC' | 'DESC',
      authorityId: this.authorityId?.toString(),
      ...(this.searchTerm.trim() && { search: this.searchTerm.trim() })
    };

    return this.apiService.Get<PaginatedResponse>(endpoint, params);
  }

  LoadCases(): void {
    this.loading = true;
    this.cdr.detectChanges();

    this.GetCasesObservable()
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => { this.loading = false; this.cdr.detectChanges(); })
      )
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.ProcessCasesData(response.data);
          } else {
            this.ResetTableData();
          }
        },
        error: (error) => {
          console.error('Error cargando casos:', error);
          this.ResetTableData();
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

  GetPaginatedData(): TrackingData[] {
    return this.trackingData;
  }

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
    const newSize = parseInt(target.value, 10);
    
    if (newSize !== this.itemsPerPage && !this.loading) {
      this.itemsPerPage = newSize;
      this.currentPage = 1;
      this.LoadCases();
    }
  }

  GetPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    const half = Math.floor(maxVisible / 2);

    let start = Math.max(1, this.currentPage - half);
    let end = Math.min(this.totalPages, this.currentPage + half);

    if (this.currentPage <= half) {
      end = Math.min(maxVisible, this.totalPages);
    }

    if (this.currentPage > this.totalPages - half) {
      start = Math.max(1, this.totalPages - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  }

  GetStartIndex(): number {
    return this.totalResults === 0 ? 0 : (this.currentPage - 1) * this.itemsPerPage + 1;
  }

  GetEndIndex(): number {
    return Math.min(this.currentPage * this.itemsPerPage, this.totalResults);
  }

  GetTotalPages(): number {
    return this.totalPages;
  }

  TrackByExpediente(index: number, item: TrackingData): string {
    return `${index}-${item.expediente}`;
  }

  AddNewRecord(): void {
    if (!this.isEditMode) {
      this.StartEditMode();
    } else {
      this.FinishEditMode();
    }
  }

  private StartEditMode(): void {
    this.isEditMode = true;
    
    this.trackingData.forEach(item => {
      item._originalValues = {
        promosPendientes: item.promosPendientes,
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
  }

  private FinishEditMode(): void {
  if (!this.ValidateAllDates()) {
    return; 
  }

  this.CaptureAllChanges();
 
  if (this.editedCases.length > 0) {
    this.OpenRegistroModal();
  } else {
    alert('No se detectaron cambios.');
    this.isEditMode = false;
  }
}

  private CaptureAllChanges(): void {
    this.editedCases = [];
    
    const editableFields: Array<keyof TrackingData> = [
      'promosPendientes',
      'admision', 
      'aclaracionAdmision', 
      'contestacion', 
      'ampliacion',
      'admisionContestacion', 
      'alegatos', 
      'sentencia', 
      'aclaracionSentencia', 
      'voluntarios'
    ];

    this.trackingData.forEach(item => {
      editableFields.forEach(field => {
        const original = item._originalValues?.[field] || '';
        const current = (item[field] as string) || '';

        if (original !== current) {
          this.editedCases.push({
            expediente: item.expediente,
            caseFileId: item.caseFileId,
            campo: field as string,
            valorAnterior: original,
            valorNuevo: current,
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

  GetEditCount(): number {
    return this.editedCases.length;
  }

  private SaveChanges(): void {
    if (this.editedCases.length === 0) {
      alert('No hay cambios para guardar.');
      return;
    }

    this.loading = true;
    this.cdr.detectChanges();

    const { records, files } = this.BuildPayload();

    if (records.length === 0) {
      alert('Error: No se pudieron procesar los cambios.');
      this.loading = false;
      return;
    }

    this.trackingService.BulkSaveTrackingRecords(records, files)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response.success) {
            const filesMsg = files.length > 0 ? ` con ${files.length} archivo(s)` : '';
            alert(`¡Éxito! Se guardaron ${records.length} cambio(s)${filesMsg}.`);
            this.ResetEditMode();
            this.LoadCases();
          } else {
            alert('Error: ' + response.message);
            this.loading = false;
          }
        },
        error: (error) => {
          console.error('Error guardando:', error);
          alert('Error de red. Revisa la consola.');
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }

  private BuildPayload(): { records: TrackingRecordPayload[], files: File[] } {
    const files: File[] = [];
    
    const records = this.editedCases
      .map(edit => {
        const trackingHeaderId = this.headerMap.get(edit.campo);
        
        if (!trackingHeaderId) {
          return null;
        }

        const payload: TrackingRecordPayload = {
          caseFileId: edit.caseFileId,
          trackingHeaderId,
          trackingDate: this.trackingService.ParseDateToISO(edit.valorNuevo),
          comments: edit.comentariosTexto || undefined,
          generateTask: edit.generarTarea,
          sendToPending: edit.mandarPendientes
        };

        if (edit.archivo) {
          payload.fileIndex = files.length;
          files.push(edit.archivo);
        }

        if (!this.trackingService.ValidatePayload(payload)) {
          return null;
        }

        return payload;
      })
      .filter(r => r !== null) as TrackingRecordPayload[];

    return { records, files };
  }

 
  private ValidateAllDates(): boolean {
    const editableFields: Array<keyof TrackingData> = [
      'promosPendientes',
      'admision', 
      'aclaracionAdmision', 
      'contestacion', 
      'ampliacion',
      'admisionContestacion', 
      'alegatos', 
      'sentencia', 
      'aclaracionSentencia', 
      'voluntarios'
    ];

    const invalidDates: string[] = [];

    this.trackingData.forEach(item => {
      editableFields.forEach(field => {
        const value = (item[field] as string) || '';
        if (value && value !== '-' && !this.trackingService.IsValidDateFormat(value)) {
          invalidDates.push(`${item.expediente} - ${this.GetFieldLabel(field)}: "${value}"`);
        }
      });
    });

    if (invalidDates.length > 0) {
      const errorMsg = 
        'Fechas inválidas detectadas:\n\n' +
        invalidDates.slice(0, 5).join('\n') +
        (invalidDates.length > 5 ? `\n... y ${invalidDates.length - 5} más` : '') +
        '\n\nFormato correcto: dd/mm/aa (ejemplo: 23/10/24)';
      
      alert(errorMsg);
      return false;
    }

    return true;
  }

  private GetFieldLabel(field: string): string {
    const labels: { [key: string]: string } = {
      'promosPendientes': 'Promos pendientes',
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
    return labels[field] || field;
  }


  IsValidDateFormat(value: string): boolean {
    return this.trackingService.IsValidDateFormat(value);
  }

  private ResetEditMode(): void {
    this.editedCases = [];
    this.isEditMode = false;
  }

  OpenRegistroModal(): void {
    this.showRegistroModal = true;
    this.cdr.detectChanges();
  }

  CloseRegistroModal(): void {
    this.showRegistroModal = false;
  }

  OnFinalizarRegistro(): void {
    this.CloseRegistroModal();
    this.SaveChanges();
  }

  OnCancelarRegistro(): void {
    if (confirm('¿Cancelar cambios?')) {
      this.ResetEditMode();
      this.CloseRegistroModal();
      this.LoadCases();
    }
  }
}