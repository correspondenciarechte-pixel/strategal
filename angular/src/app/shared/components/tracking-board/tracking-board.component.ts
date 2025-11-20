import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, forkJoin, finalize, of, switchMap, throwError } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { TrackingService, TrackingHeader, TrackingCaseFile, TrackingRecordPayload } from '../../../core/services/tracking.service';
import { SubWorkflowService, SubWorkflowTableSummary } from '../../../core/services/sub-workflow.service';
import { PageHeaderComponent } from '../page-header/page-header.component';
import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '../page-container/page-container.component';
import { BreadcrumbService } from '@app/core/services/breadcrumb.service';
import { TrackingModalComponent, EditRecord } from '../tracking-modal/tracking-modal.component';

interface CaseFile {
  id: number;
  caseNumber: string;
  location?: string;
  observations: string;
  currentStage?: string;
  caseStatus?: string;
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
  _headerValues: { [headerName: string]: string }; 
  _originalValues?: { [headerName: string]: string }; 
  _trackingData?: { [key: string]: TrackingCaseFile };
}

interface PaginatedResponse {
  cases: CaseFile[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface SubWorkflowStatusPayload {
  caseFileId: number;
  trackingTableId: number;
  trackingHeaderId: number;
  trackingDate?: Date | string;
}

@Component({
  selector: 'app-tracking-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, BreadcrumbComponent, PageContainerComponent, TrackingModalComponent],
  templateUrl: './tracking-board.component.html',
  styleUrls: ['./tracking-board.component.scss'],
})
export class TrackingBoardComponent implements OnInit, OnDestroy {
  
  private readonly apiService = inject(ApiService);
  private readonly trackingService = inject(TrackingService);
  private readonly subWorkflowService = inject(SubWorkflowService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly breadcrumbService = inject(BreadcrumbService);
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<string>();

  protected subjectId: number | null = null;
  protected authorityId: number | null = null;
  protected authorityName = signal<string>('Autoridad');
  protected subjectName = signal<string>('Materia');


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
  protected subWorkflowTables = signal<SubWorkflowTableSummary[]>([]);
  protected loadingSubWorkflowTables = signal<boolean>(false);
  
  protected directFilter: string = 'all';
  protected rooms: any[] = [];
  protected selectedRoomId: number | null = null;

  ngOnInit(): void {
    this.SetupSearchDebounce();
    
    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : null;
        this.subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : null;
        
        const qp = this.route.snapshot.queryParamMap;
        const authorityIdQP = qp.get('authorityId');
        const authorityNameQP = qp.get('authorityName');
        const subjectNameQP = qp.get('subjectName');
        
        if (authorityIdQP) this.authorityId = Number(authorityIdQP);
        if (authorityNameQP) this.authorityName.set(authorityNameQP);
        if (subjectNameQP) this.subjectName.set(subjectNameQP);

        this.UpdateBreadcrumbLabels();

        this.LoadInitialData();
        this.LoadSubWorkflowTables();
        this.LoadRooms();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubject.complete();
  }


  private UpdateBreadcrumbLabels(): void {
    if (this.subjectId) {
      this.breadcrumbService.SetCustomLabel(`/subject/${this.subjectId}`, this.subjectName());
    }
    
    if (this.authorityId && this.subjectId) {
      const trackingUrl = `/subject/${this.subjectId}/authority/${this.authorityId}/tracking`;
      this.breadcrumbService.SetCustomLabel(trackingUrl, this.authorityName());
      
      const casesUrl = `/subject/${this.subjectId}/authority/${this.authorityId}/cases`;
      this.breadcrumbService.SetCustomLabel(casesUrl, this.authorityName());
    }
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
        if (result.headers.success && result.headers.data && result.headers.data.length > 0) {
          this.trackingHeaders = result.headers.data;
          this.headerMap = this.trackingService.BuildHeaderMap(this.trackingHeaders);
        } else {
          this.trackingHeaders = [];
          this.headerMap = new Map();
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
    
    const headerValues: { [headerName: string]: string } = {};
    this.trackingHeaders.forEach(header => {
      headerValues[header.headerName] = this.trackingService.ExtractFormattedDate(
        trackingMap, 
        header.headerName
      );
    });

    return {
      caseFileId: caseFile.id,
      expediente: caseFile.caseNumber || 'N/A',
      ubicacion: caseFile.location || 'Sin ubicación',
      observaciones: caseFile.observations || 'Sin observaciones',
      _clientId: caseFile.client?.id,
      nombreCliente: caseFile.client?.name || 'Cliente',
      _headerValues: headerValues,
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

    if (this.subjectId === 7) {
      if (this.directFilter === 'direct') {
        params.isDirectAppeal = true;
      } else if (this.directFilter === 'indirect') {
        params.isDirectAppeal = false;
      }
    }

    if (this.selectedRoomId) {
      params.roomId = this.selectedRoomId;
    }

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

  ClearSearch(): void {
    this.searchTerm = '';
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

  AddNewRecord(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (!this.isEditMode) {
      this.StartEditMode();
    } else {
      this.FinishEditMode();
    }
  }

  private StartEditMode(): void {
    this.isEditMode = true;
    
    this.trackingData.forEach(item => {
      item._originalValues = { ...item._headerValues };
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

    this.trackingData.forEach(item => {
      // Comparar todos los headers dinámicamente
      this.trackingHeaders.forEach(header => {
        const headerName = header.headerName;
        const original = item._originalValues?.[headerName] || '';
        const current = item._headerValues[headerName] || '';

        if (original !== current) {
          this.editedCases.push({
            expediente: item.expediente,
            caseFileId: item.caseFileId,
            campo: headerName,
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

    const { records, files, subWorkflowStatuses } = this.BuildPayload();

    if (records.length === 0) {
      alert('Error: No se pudieron procesar los cambios.');
      this.loading = false;
      return;
    }

    this.trackingService.BulkSaveTrackingRecords(records, files)
      .pipe(
        takeUntil(this.destroy$),
        switchMap(response => {
          if (!response.success) {
            return throwError(() => new Error(response.message || 'Error guardando cambios'));
          }

          return this.PersistSubWorkflowStatuses(subWorkflowStatuses);
        }),
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          const filesMsg = files.length > 0 ? ` con ${files.length} archivo(s)` : '';
          alert(`¡Éxito! Se guardaron ${records.length} cambio(s)${filesMsg}.`);
          this.ResetEditMode();
          this.LoadCases();
        },
        error: (error) => {
          console.error('Error guardando:', error);
          alert(error?.message ? `Error: ${error.message}` : 'Error de red. Revisa la consola.');
        }
      });
  }

  private BuildPayload(): { records: TrackingRecordPayload[], files: File[], subWorkflowStatuses: SubWorkflowStatusPayload[] } {
    const files: File[] = [];
    const subWorkflowStatusMap = new Map<string, SubWorkflowStatusPayload>();
    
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

        if (edit.subWorkflowTableId) {
          const key = `${edit.caseFileId}-${edit.subWorkflowTableId}-${trackingHeaderId}`;
          if (!subWorkflowStatusMap.has(key)) {
            const trackingDate = edit.valorNuevo 
              ? this.trackingService.ParseDateToISO(edit.valorNuevo)
              : undefined;
            subWorkflowStatusMap.set(key, {
              caseFileId: edit.caseFileId,
              trackingTableId: edit.subWorkflowTableId,
              trackingHeaderId,
              trackingDate: trackingDate
            });
          }
        }

        if (!this.trackingService.ValidatePayload(payload)) {
          return null;
        }

        return payload;
      })
      .filter(r => r !== null) as TrackingRecordPayload[];

    return { records, files, subWorkflowStatuses: Array.from(subWorkflowStatusMap.values()) };
  }

  private PersistSubWorkflowStatuses(payloads: SubWorkflowStatusPayload[]) {
    if (!payloads || payloads.length === 0) {
      return of(null);
    }

    const requests = payloads.map(payload => this.subWorkflowService.CreateOrUpdateStatus(payload));
    return forkJoin(requests);
  }

 
  private ValidateAllDates(): boolean {
    const invalidDates: string[] = [];

    this.trackingData.forEach(item => {
      this.trackingHeaders.forEach(header => {
        const headerName = header.headerName;
        const value = item._headerValues[headerName] || '';
        if (value && value !== '-' && !this.trackingService.IsValidDateFormat(value)) {
          invalidDates.push(`${item.expediente} - ${headerName}: "${value}"`);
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

  IsValidDateFormat(value: string): boolean {
    return this.trackingService.IsValidDateFormat(value);
  }

  protected NavigateToRoute(headerName: string, item: TrackingData, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    
    const route = this.GetLinkableRoute(headerName, item);
    if (route.length > 0) {
      const queryParams: any = {};
      
      if (headerName === 'Nombre del cliente' && this.authorityId && this.authorityName()) {
        queryParams.authorityId = this.authorityId;
        queryParams.authorityName = this.authorityName();
        queryParams.subjectId = this.subjectId;
        queryParams.subjectName = this.subjectName();
      }
      
      const urlTree = Object.keys(queryParams).length > 0 
        ? this.router.createUrlTree(route, { queryParams })
        : this.router.createUrlTree(route);
      const url = this.router.serializeUrl(urlTree);
      
      if (this.isEditMode) {
        window.open(url, '_blank');
      } else {
        this.router.navigate(route, Object.keys(queryParams).length > 0 ? { queryParams } : {});
      }
    }
  }

  protected NavigateToCaseFile(caseFileId: number, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.router.navigate(['/case-file', caseFileId]).catch(error => {
      console.error('Error navigating to case file:', error);
    });
  }

  protected IsLinkableHeader(headerName: string): boolean {
    const linkableHeaders = ['ID', 'Expediente', 'Nombre del cliente'];
    return linkableHeaders.includes(headerName);
  }

  protected GetLinkableValue(item: TrackingData, headerName: string): string {
    if (headerName === 'ID') {
      return item.caseFileId.toString();
    }
    if (headerName === 'Expediente') {
      return item.expediente;
    }
    if (headerName === 'Nombre del cliente') {
      return item.nombreCliente;
    }
    return '';
  }

  protected GetLinkableRoute(headerName: string, item: TrackingData): any[] {
    if (headerName === 'ID' || headerName === 'Expediente') {
      return ['/case-file', item.caseFileId];
    }
    if (headerName === 'Nombre del cliente' && item._clientId) {
      return ['/case-client', item._clientId];
    }
    return [];
  }

  private ResetEditMode(): void {
    this.editedCases = [];
    this.isEditMode = false;
  }

  OpenRegistroModal(): void {
    // Asegurar que las tablas se carguen antes de abrir el modal
    if (this.subWorkflowTables().length === 0 && !this.loadingSubWorkflowTables()) {
      this.LoadSubWorkflowTables();
    }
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

  private LoadRooms(): void {
    if (!this.subjectId) {
      this.rooms = [];
      return;
    }

    this.apiService.Get<any[]>(`rooms/subject/${this.subjectId}`).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.rooms = response.data;
        } else {
          this.rooms = [];
        }
      },
      error: (error) => {
        console.error('Error cargando salas:', error);
        this.rooms = [];
      }
    });
  }

  protected OnRoomFilterChange(): void {
    this.currentPage = 1;
    this.LoadCases();
  }

  private LoadSubWorkflowTables(): void {
    if (this.loadingSubWorkflowTables()) {
      return;
    }
    this.loadingSubWorkflowTables.set(true);
    const params = { 
      authorityId: this.authorityId || undefined, 
      subjectId: this.subjectId || undefined 
    };
    this.subWorkflowService.GetTables(params).subscribe({
      next: (response) => {
        const tables = response.success && response.data ? response.data : [];
        this.subWorkflowTables.set(tables);
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error cargando tablas de sub-workflows', error);
        this.subWorkflowTables.set([]);
        this.loadingSubWorkflowTables.set(false);
      },
      complete: () => {
        this.loadingSubWorkflowTables.set(false);
      },
    });
  }
}