import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged, forkJoin, finalize, of, switchMap, throwError, Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { CaseFileService } from '../../../core/services/case-file.service';
import { TrackingService, TrackingHeader, TrackingCaseFile, TrackingRecordPayload, TrackingCellEntry, TrackingValueType, TrackingHeaderValueMode } from '../../../core/services/tracking.service';
import { SubWorkflowService, SubWorkflowTableSummary } from '../../../core/services/sub-workflow.service';
import { PageHeaderComponent } from '../page-header/page-header.component';
import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '../page-container/page-container.component';
import { BreadcrumbService } from '@app/core/services/breadcrumb.service';
import { TrackingModalComponent, EditRecord } from '../tracking-modal/tracking-modal.component';
import { ColumnResizeDirective } from '@app/shared/directives/column-resize.directive';

interface CaseFile {
  id: number;
  caseNumber: string;
  location?: string;
  observations: string;
  currentStage?: string;
  caseStatus?: string;
  lastUpdateDate?: Date;
  statusColor?: string;
  isOverdue?: boolean;
  subject?: { id: number; name: string };
  client?: { id: number; name: string };
  room?: { id: number; roomName: string; roomNumber?: number | null } | null;
  isLandlord?: boolean | null;
}

type TrackingCellView = TrackingCellEntry & {
  valueInput: string;
  isNew?: boolean;
};

interface TrackingData {
  caseFileId: number;
  expediente: string;
  nombreCliente: string;
  ubicacion: string;
  observaciones: string;
  room?: { id: number; roomName: string; roomNumber?: number | null } | null;
  isOverdue?: boolean;
  _clientId?: number;
  _cellEntries: Record<string, TrackingCellView[]>;
  _originalEntries?: Record<string, TrackingCellView[]>;
  _caseNumberInput?: string;
  _originalCaseNumber?: string | null;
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
  valueType: TrackingValueType;
  trackingDate?: Date | string;
  valueText?: string;
}

interface CaseNumberUpdate {
  caseFileId: number;
  originalValue: string | null;
  newValue: string;
}

@Component({
  selector: 'app-tracking-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, BreadcrumbComponent, PageContainerComponent, TrackingModalComponent, ColumnResizeDirective],
  templateUrl: './tracking-board.component.html',
  styleUrls: ['./tracking-board.component.scss'],
})
export class TrackingBoardComponent implements OnInit, OnDestroy {

  private readonly apiService = inject(ApiService);
  private readonly caseFileService = inject(CaseFileService);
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
  protected overdueFilter: string = 'all';
  protected rooms: any[] = [];
  protected selectedRoomId: number | null = null;
  protected authorities: { id: number; name: string }[] = [];
  protected selectedFilterAuthorityId: number | null = null;
  private caseNumberUpdates: CaseNumberUpdate[] = [];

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
        this.LoadAuthorities();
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
      this.breadcrumbService.SetCustomLabel(trackingUrl, `Seguimiento - ${this.authorityName()}`);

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
    const trackingMap = this.trackingService.BuildTrackingEntryMap(records);
    const cellEntries: Record<string, TrackingCellView[]> = {};
    const normalizedCaseNumber = caseFile.caseNumber?.trim() || '';

    this.trackingHeaders.forEach(header => {
      let entries = trackingMap[header.headerName] || [];

      if (entries.length === 0) {
        let val = '';

        if (header.headerName === 'Arrendador') {
          if (caseFile.isLandlord === true) val = caseFile.client?.name || '';
          else if (caseFile.isLandlord === false) val = 'Contraparte';
          else val = '-';
        }
        else if (header.headerName === 'Arrendatario') {
          if (caseFile.isLandlord === false) val = caseFile.client?.name || '';
          else if (caseFile.isLandlord === true) val = 'Contraparte';
          else val = '-';
        }

        if (val) entries = [this.CreateVirtualEntry(caseFile.id, header.id, val)];
      }

      cellEntries[header.headerName] = entries.map(entry => this.CreateCellView(entry));
    });

    return {
      caseFileId: caseFile.id,
      expediente: normalizedCaseNumber || 'N/A',
      ubicacion: caseFile.location || 'Sin ubicación',
      observaciones: caseFile.observations || 'Sin observaciones',
      room: caseFile.room ?? null,
      isOverdue: caseFile.isOverdue || false,
      _clientId: caseFile.client?.id,
      nombreCliente: caseFile.client?.name || 'Cliente',
      _cellEntries: cellEntries,
      _caseNumberInput: normalizedCaseNumber,
      _originalCaseNumber: normalizedCaseNumber || null,
    };
  }

  private CreateVirtualEntry(caseId: number, headerId: number, text: string): any {
    return {
      caseFileId: caseId,
      trackingHeaderId: headerId,
      valueType: 'TEXT',
      valueText: text,
      displayValue: text,
      createdAt: new Date().toISOString(),
      isNew: false
    };
  }

  private ResetTableData(): void {
    this.trackingData = [];
    this.totalResults = 0;
    this.totalPages = 0;
  }

  private CreateCellView(entry: TrackingCellEntry): TrackingCellView {
    const valueInput =
      entry.valueType === 'TEXT'
        ? entry.valueText || ''
        : entry.displayValue && entry.displayValue !== '-'
          ? entry.displayValue
          : '';

    return {
      ...entry,
      valueInput,
    };
  }

  private CloneCellEntries(source?: Record<string, TrackingCellView[]>): Record<string, TrackingCellView[]> {
    const clone: Record<string, TrackingCellView[]> = {};
    if (!source) {
      return clone;
    }

    Object.keys(source).forEach(key => {
      clone[key] = source[key].map(entry => ({
        ...entry,
        valueInput: entry.valueInput,
        isNew: entry.isNew,
      }));
    });

    return clone;
  }

  private NormalizeEntryValue(entry: TrackingCellView): string {
    const value = entry.valueInput || '';
    return entry.valueType === 'TEXT' ? value.trim() : value.trim();
  }

  private HasEntryValue(entry: TrackingCellView): boolean {
    return this.NormalizeEntryValue(entry).length > 0;
  }

  private HasEntryChanged(current: TrackingCellView, original: TrackingCellView): boolean {
    if (current.valueType !== original.valueType) {
      return true;
    }

    return this.NormalizeEntryValue(current) !== this.NormalizeEntryValue(original);
  }

  private BuildEditRecord(
    item: TrackingData,
    headerName: string,
    entry: TrackingCellView,
    previousValue?: string,
  ): EditRecord {
    return {
      expediente: item.expediente,
      caseFileId: item.caseFileId,
      campo: headerName,
      valorAnterior: previousValue ?? '',
      valorNuevo: this.NormalizeEntryValue(entry),
      timestamp: new Date(),
      generarTarea: false,
      generarTareaLabel: 'Genera tarea',
      mandarPendientes: false,
      comentarios: false,
      comentariosTexto: '',
      archivo: null,
      trackingRecordId: entry.id,
      valueType: entry.valueType,
    };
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

    const effectiveAuthorityId = this.selectedFilterAuthorityId ?? this.authorityId;

    const params: any = {
      page: this.currentPage,
      limit: this.itemsPerPage,
      sortBy: 'caseNumber',
      sortOrder: 'DESC' as 'ASC' | 'DESC',
      authorityId: effectiveAuthorityId?.toString(),
      ...(this.searchTerm.trim() && { search: this.searchTerm.trim() }),
      ...(this.overdueFilter === 'overdue' && { isOverdue: 'true' }),
      ...(this.overdueFilter === 'not-overdue' && { isOverdue: 'false' })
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

  OnOverdueFilterChange(): void {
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
    return `${item.caseFileId}`;
  }

  protected IsEditableHeader(headerName: string): boolean {
    const nonEditable = ['ID', 'Expediente', 'Nombre del cliente', 'Ubicación', 'Observaciones'];
    return !nonEditable.includes(headerName) && !this.IsRoomHeader(headerName);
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
    this.caseNumberUpdates = [];
    this.trackingData.forEach(item => {
      item._originalEntries = this.CloneCellEntries(item._cellEntries);
      const currentCaseNumber = item._caseNumberInput ?? (item.expediente !== 'N/A' ? item.expediente : '');
      item._originalCaseNumber = item._originalCaseNumber ?? (item.expediente !== 'N/A' ? item.expediente : null);
      item._caseNumberInput = currentCaseNumber;
    });
  }

  private FinishEditMode(): void {
    if (!this.ValidateAllDates()) {
      return;
    }

    this.CaptureAllChanges();
    this.CaptureCaseNumberChanges();
    const hasTrackingChanges = this.editedCases.length > 0;
    const hasCaseNumberChanges = this.caseNumberUpdates.length > 0;

    if (hasTrackingChanges) {
      this.OpenRegistroModal();
    } else if (hasCaseNumberChanges) {
      this.SaveChanges();
    } else {
      alert('No se detectaron cambios.');
      this.ResetEditMode();
    }
  }

  private CaptureAllChanges(): void {
    this.editedCases = [];

    this.trackingData.forEach(item => {
      this.trackingHeaders.forEach(header => {
        if (!this.IsEditableHeader(header.headerName)) {
          return;
        }

        const currentEntries = this.GetCellEntries(item, header.headerName);
        const originalEntries = item._originalEntries?.[header.headerName] ?? [];

        const originalMap = new Map<number, TrackingCellView>();
        originalEntries.forEach(entry => {
          if (entry.id) {
            originalMap.set(entry.id, entry);
          }
        });

        currentEntries.forEach(entry => {
          if (!this.HasEntryValue(entry)) {
            return;
          }

          if (entry.id && originalMap.has(entry.id)) {
            const original = originalMap.get(entry.id)!;
            if (this.HasEntryChanged(entry, original)) {
              this.editedCases.push(this.BuildEditRecord(item, header.headerName, entry, this.NormalizeEntryValue(original)));
            }
          } else if (entry.isNew) {
            this.editedCases.push(this.BuildEditRecord(item, header.headerName, entry));
          }
        });
      });
    });
  }

  private CaptureCaseNumberChanges(): void {
    const updatesMap = new Map<number, CaseNumberUpdate>();

    this.trackingData.forEach(item => {
      const original = (item._originalCaseNumber ?? '').trim();
      const current = (item._caseNumberInput ?? '').trim();

      if (original === current) {
        return;
      }

      updatesMap.set(item.caseFileId, {
        caseFileId: item.caseFileId,
        originalValue: original || null,
        newValue: current,
      });
    });

    this.caseNumberUpdates = Array.from(updatesMap.values());
  }

  protected HasCaseNumberChange(item: TrackingData): boolean {
    const original = (item._originalCaseNumber ?? '').trim();
    const current = (item._caseNumberInput ?? '').trim();
    return original !== current;
  }

  protected OnCaseNumberInputChange(item: TrackingData, value: string): void {
    item._caseNumberInput = value;
  }

  protected ResetCaseNumberInput(item: TrackingData): void {
    item._caseNumberInput = item._originalCaseNumber ?? '';
  }

  protected GetPendingChangesCount(): number {
    return this.editedCases.length + this.caseNumberUpdates.length;
  }

  private SaveChanges(): void {
    this.CaptureCaseNumberChanges();

    const { records, files, subWorkflowStatuses, tableChanges } = this.BuildPayload();
    const hasTrackingChanges = records.length > 0;
    const hasCaseNumberChanges = this.caseNumberUpdates.length > 0;
    const hasTableChanges = tableChanges.length > 0;

    if (!hasTrackingChanges && !hasCaseNumberChanges && !hasTableChanges) {
      alert('No hay cambios para guardar.');
      return;
    }

    this.loading = true;
    this.cdr.detectChanges();

    const saveCaseNumbers$: Observable<unknown> = hasCaseNumberChanges
      ? this.PersistCaseNumberUpdates()
      : of(null);

    saveCaseNumbers$
      .pipe(
        takeUntil(this.destroy$),
        switchMap(() => {
          const observables: Observable<unknown>[] = [];

          if (hasTrackingChanges) {
            observables.push(this.trackingService.BulkSaveTrackingRecords(records, files));
          }

          if (hasTableChanges) {
            observables.push(this.PersistTableChanges(tableChanges));
          }

          if (subWorkflowStatuses.length > 0) {
            observables.push(this.PersistSubWorkflowStatuses(subWorkflowStatuses));
          }

          if (observables.length === 0) {
            return of(null);
          }

          return forkJoin(observables);
        }),
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (_value: unknown) => {
          const filesMsg = files.length > 0 ? ` con ${files.length} archivo(s)` : '';
          const totalChanges = records.length + this.caseNumberUpdates.length;
          alert(`¡Éxito! Se guardaron ${totalChanges} cambio(s)${filesMsg}.`);
          this.ResetEditMode();
          this.LoadCases();
        },
        error: (error: unknown) => {
          console.error('Error guardando:', error);
          const message = error instanceof Error ? error.message : null;
          alert(message ? `Error: ${message}` : 'Contacte con el administrador del sistema.');
        }
      });
  }

  private BuildPayload(): {
    records: TrackingRecordPayload[],
    files: File[],
    subWorkflowStatuses: SubWorkflowStatusPayload[],
    tableChanges: Array<{ caseFileId: number; toTrackingTableId: number; fromHeaderName?: string; toTableName: string; comments?: string }>
  } {
    const files: File[] = [];
    const subWorkflowStatusMap = new Map<string, SubWorkflowStatusPayload>();
    const tableChangesMap = new Map<string, { caseFileId: number; toTrackingTableId: number; fromHeaderName?: string; toTableName: string; comments?: string }>();

    const records = this.editedCases
      .map(edit => {
        const trackingHeaderId = this.headerMap.get(edit.campo);

        if (!trackingHeaderId) {
          return null;
        }

        const parsedDate = edit.valueType === 'DATE' ? this.trackingService.ParseDateToISO(edit.valorNuevo) : null;
        const textValue = edit.valueType === 'TEXT' ? (edit.valorNuevo?.trim() || null) : null;

        const payload: TrackingRecordPayload = {
          trackingRecordId: edit.trackingRecordId,
          caseFileId: edit.caseFileId,
          trackingHeaderId,
          valueType: edit.valueType,
          trackingDate: parsedDate,
          valueText: textValue,
          comments: edit.comentariosTexto || undefined,
          generateTask: edit.generarTarea,
          sendToPending: edit.mandarPendientes
        };

        if ((edit.valueType === 'DATE' && !parsedDate) || (edit.valueType === 'TEXT' && !textValue)) {
          return null;
        }

        if (edit.archivo) {
          payload.fileIndex = files.length;
          files.push(edit.archivo);
        }

        // Si hay movimiento a subworkflow, crear el cambio de tabla
        if (edit.subWorkflowTableId) {
          const tableKey = `${edit.caseFileId}-${edit.subWorkflowTableId}`;
          if (!tableChangesMap.has(tableKey)) {
            const table = this.subWorkflowTables().find(t => t.id === edit.subWorkflowTableId);
            const headerName = this.trackingHeaders.find(h => h.id === trackingHeaderId)?.headerName;

            tableChangesMap.set(tableKey, {
              caseFileId: edit.caseFileId,
              toTrackingTableId: edit.subWorkflowTableId,
              fromHeaderName: headerName,
              toTableName: table?.tableName || 'Tabla desconocida',
              comments: edit.comentariosTexto || undefined,
            });
          }

          // Solo agregar a subWorkflowStatuses si hay un valor de seguimiento válido
          // (no solo movimiento, sino registro de seguimiento en la tabla)
          // Por ahora, NO agregamos a subWorkflowStatuses cuando viene del tracking board
          // porque el trackingHeaderId es del tracking normal, no de subworkflow
        }

        if (!this.trackingService.ValidatePayload(payload)) {
          return null;
        }

        return payload;
      })
      .filter(r => r !== null) as TrackingRecordPayload[];

    return {
      records,
      files,
      subWorkflowStatuses: Array.from(subWorkflowStatusMap.values()),
      tableChanges: Array.from(tableChangesMap.values())
    };
  }

  private PersistSubWorkflowStatuses(payloads: SubWorkflowStatusPayload[]) {
    if (!payloads || payloads.length === 0) {
      return of(null);
    }

    const requests = payloads.map(payload => this.subWorkflowService.CreateOrUpdateStatus(payload));
    return forkJoin(requests);
  }

  private PersistTableChanges(changes: Array<{ caseFileId: number; toTrackingTableId: number; fromHeaderName?: string; toTableName: string; comments?: string }>) {
    if (!changes || changes.length === 0) {
      return of(null);
    }

    const requests = changes.map(change =>
      this.subWorkflowService.CreateTableChange({
        caseFileId: change.caseFileId,
        toTrackingTableId: change.toTrackingTableId,
        fromTableName: 'Seguimiento de expedientes',
        toTableName: change.toTableName,
        fromHeaderName: change.fromHeaderName,
        comments: change.comments,
      })
    );
    return forkJoin(requests);
  }

  private PersistCaseNumberUpdates(): Observable<unknown> {
    if (!this.caseNumberUpdates || this.caseNumberUpdates.length === 0) {
      return of(null);
    }

    const requests = this.caseNumberUpdates.map(update =>
      this.caseFileService.UpdateCaseNumber(update.caseFileId, update.newValue || null)
    );

    return forkJoin(requests);
  }


  private ValidateAllDates(): boolean {
    const invalidDates: string[] = [];

    this.trackingData.forEach(item => {
      this.trackingHeaders.forEach(header => {
        const entries = this.GetCellEntries(item, header.headerName);
        entries.forEach(entry => {
          if (entry.valueType !== 'DATE') {
            return;
          }
          const value = entry.valueInput || '';
          if (value && value !== '-' && !this.trackingService.IsValidDateFormat(value)) {
            invalidDates.push(`${item.expediente} - ${header.headerName}: "${value}"`);
          }
        });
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

  protected GetCellEntries(item: TrackingData, headerName: string): TrackingCellView[] {
    return item._cellEntries?.[headerName] ?? [];
  }

  protected TrackEntry = (_: number, entry: TrackingCellView) =>
    entry.id ?? `${entry.caseFileId}-${entry.trackingHeaderId}-${entry.createdAt ?? 'tmp'}-${entry.valueType}`;

  protected GetAllowedValueTypes(header: TrackingHeader): TrackingValueType[] {
    const mode = header.valueMode || 'BOTH';
    if (mode === 'DATE') {
      return ['DATE'];
    }
    if (mode === 'TEXT') {
      return ['TEXT'];
    }
    return ['DATE', 'TEXT'];
  }

  protected CanChangeValueType(header: TrackingHeader): boolean {
    return this.GetAllowedValueTypes(header).length > 1;
  }

  protected AddEntry(item: TrackingData, header: TrackingHeader): void {
    if (!this.isEditMode || !this.IsEditableHeader(header.headerName)) {
      return;
    }

    const allowedTypes = this.GetAllowedValueTypes(header);
    const defaultType = allowedTypes[0];
    const trackingHeaderId = this.headerMap.get(header.headerName) ?? header.id;

    const newEntry: TrackingCellView = {
      caseFileId: item.caseFileId,
      trackingHeaderId,
      valueType: defaultType,
      valueInput: '',
      displayValue: '',
      createdAt: new Date().toISOString(),
      isNew: true,
    };

    if (!item._cellEntries[header.headerName]) {
      item._cellEntries[header.headerName] = [];
    }

    item._cellEntries[header.headerName] = [...item._cellEntries[header.headerName], newEntry];
    this.cdr.detectChanges();
  }

  protected OnEntryTypeChange(entry: TrackingCellView, header: TrackingHeader): void {
    const allowed = this.GetAllowedValueTypes(header);
    if (!allowed.includes(entry.valueType)) {
      entry.valueType = allowed[0];
    }
    entry.valueInput = '';
    entry.displayValue = '';
    entry.valueText = entry.valueType === 'TEXT' ? '' : null;
    entry.rawDate = entry.valueType === 'DATE' ? null : entry.rawDate;
  }

  protected OnEntryValueChange(entry: TrackingCellView): void {
    if (entry.valueType === 'TEXT') {
      entry.displayValue = entry.valueInput;
      entry.valueText = entry.valueInput;
    } else {
      entry.displayValue = entry.valueInput;
      entry.valueText = null;
    }
  }

  protected ToggleEntryType(entry: TrackingCellView, header: TrackingHeader): void {
    const allowed = this.GetAllowedValueTypes(header);
    if (allowed.length <= 1) {
      return;
    }

    const currentIndex = allowed.indexOf(entry.valueType);
    const nextIndex = currentIndex === -1 || currentIndex === allowed.length - 1 ? 0 : currentIndex + 1;
    entry.valueType = allowed[nextIndex];
    this.OnEntryTypeChange(entry, header);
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

  protected IsRoomHeader(headerName: string): boolean {
    return headerName.toLowerCase().includes('sala');
  }

  protected GetRoomValue(item: TrackingData): string {
    return this.FormatRoomLabel(item.room);
  }

  private FormatRoomLabel(
    room?: { roomName: string; roomNumber?: number | null } | null,
  ): string {
    if (!room || !room.roomName) {
      return 'Sin sala';
    }
    const numberLabel = room.roomNumber !== null && room.roomNumber !== undefined
      ? ` (Sala ${room.roomNumber})`
      : '';
    return `${room.roomName}${numberLabel}`;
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
    this.caseNumberUpdates = [];
    this.trackingData.forEach(item => {
      delete item._originalEntries;
      item._caseNumberInput = item._originalCaseNumber ?? '';
    });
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

  protected OnAuthorityFilterChange(): void {
    this.currentPage = 1;
    this.LoadCases();
  }

  private LoadAuthorities(): void {
    if (!this.subjectId) {
      this.authorities = [];
      return;
    }

    this.apiService.Get<any>('case-files/SubjectsAndAuthoritiesSummaryAll').subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const subjectData = (response.data as any[]).find(
            (s: any) => Number(s.id) === Number(this.subjectId)
          );
          this.authorities = subjectData?.authorities || [];
        } else {
          this.authorities = [];
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.authorities = [];
      }
    });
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
