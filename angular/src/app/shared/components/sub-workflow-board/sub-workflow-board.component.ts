import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiResponse } from '@core/models/api-response.model';
import {
  SubWorkflowHeader,
  SubWorkflowRow,
  SubWorkflowService,
  SubWorkflowTableDetail,
  SubWorkflowTableSummary,
} from '@core/services/sub-workflow.service';
import { ApiService } from '@core/services/api.service';
import { PageHeaderComponent, BreadcrumbItem } from '@app/shared/components/page-header/page-header.component';
import { TrackingModalComponent, EditRecord } from '@app/shared/components/tracking-modal/tracking-modal.component';
import { Subject, debounceTime, takeUntil, forkJoin, finalize, Observable } from 'rxjs';

interface SubWorkflowRowView {
  caseFileId: number;
  expediente?: string;
  nombreCliente?: string;
  clientId?: number;
  values: Record<string, string | null>;
  _originalValues?: Record<string, string | null>;
}

interface SubWorkflowTableState {
  id: number;
  tableName: string;
  description?: string;
  headers: SubWorkflowHeader[];
  rows: SubWorkflowRowView[];
  searchTerm: string;
  lastAppliedSearch: string;
  loading: boolean;
  initialized: boolean;
  isEditMode: boolean;
  page: number;
  pageSize: number;
  totalPages: number;
  totalResults: number;
  pageSizeOptions: number[];
}

@Component({
  selector: 'app-sub-workflow-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, TrackingModalComponent],
  templateUrl: './sub-workflow-board.component.html',
  styleUrls: ['./sub-workflow-board.component.scss'],
})
export class SubWorkflowBoardComponent implements OnInit, OnDestroy {
  private readonly subWorkflowService = inject(SubWorkflowService);
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<{ tableId: number; term: string }>();

  protected readonly Number = Number;
  protected loadingTables = signal<boolean>(false);
  protected tableStates = signal<SubWorkflowTableState[]>([]);
  protected selectedTableId = signal<number | null>(null);
  protected breadcrumbs = signal<BreadcrumbItem[]>([]);
  protected editedCases: EditRecord[] = [];
  protected showRegistroModal = signal<boolean>(false);
  protected subWorkflowTables = signal<SubWorkflowTableSummary[]>([]);
  protected loadingSubWorkflowTables = signal<boolean>(false);
  protected directFilter: string = 'all';
  protected rooms: any[] = [];
  protected selectedRoomId: number | null = null;

  protected activeTable = computed<SubWorkflowTableState | null>(() => {
    const states = this.tableStates();
    if (states.length === 0) {
      return null;
    }

    const selectedId = this.selectedTableId();
    if (selectedId === null) {
      return states[0];
    }

    return states.find(state => state.id === selectedId) ?? states[0] ?? null;
  });

  ngOnInit(): void {
    this.SetupSearchDebounce();
    this.InitPage();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubject.complete();
  }

  protected TrackByTable = (_: number, table: SubWorkflowTableState) => table.id;
  protected TrackByHeader = (_: number, header: SubWorkflowHeader) => header.id;
  protected TrackByRow = (_: number, row: SubWorkflowRowView) => row.caseFileId;

  protected OnSearchInput(table: SubWorkflowTableState): void {
    const trimmed = table.searchTerm.trimStart();
    if (trimmed !== table.searchTerm) {
      table.searchTerm = trimmed;
      this.UpdateTableState(table);
    }
    this.searchSubject.next({ tableId: table.id, term: table.searchTerm });
  }

  protected OnSearchKeyPress(event: KeyboardEvent, table: SubWorkflowTableState): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.OnSearch(table);
    }
  }

  protected OnSearch(table: SubWorkflowTableState): void {
    table.searchTerm = table.searchTerm.trim();
    table.page = 1;
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected ClearSearch(table: SubWorkflowTableState): void {
    if (!table.searchTerm) {
      return;
    }
    table.searchTerm = '';
    table.page = 1;
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected OnPageSizeChange(table: SubWorkflowTableState, newSize: number | string): void {
    const parsedValue = typeof newSize === 'string' ? Number(newSize) : newSize;
    if (Number.isNaN(parsedValue) || parsedValue <= 0 || parsedValue === table.pageSize) {
      return;
    }

    table.pageSize = parsedValue;
    table.page = 1;
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected GoToFirstPage(table: SubWorkflowTableState): void {
    if (table.page === 1 || table.loading) {
      return;
    }
    table.page = 1;
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected GoToLastPage(table: SubWorkflowTableState): void {
    if (table.totalPages <= 1 || table.page === table.totalPages || table.loading) {
      return;
    }
    table.page = table.totalPages;
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected PreviousPage(table: SubWorkflowTableState): void {
    if (table.page <= 1 || table.loading) {
      return;
    }
    table.page -= 1;
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected NextPage(table: SubWorkflowTableState): void {
    if (table.totalPages === 0 || table.page >= table.totalPages || table.loading) {
      return;
    }
    table.page += 1;
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected GoToPage(table: SubWorkflowTableState, page: number): void {
    if (page < 1 || page > table.totalPages || page === table.page || table.loading) {
      return;
    }
    table.page = page;
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected GetPageNumbers(table: SubWorkflowTableState): number[] {
    const pages: number[] = [];
    const totalPages = table.totalPages;

    if (totalPages <= 1) {
      return table.totalResults > 0 ? [1] : [];
    }

    const maxVisible = 5;
    const half = Math.floor(maxVisible / 2);
    let start = Math.max(1, table.page - half);
    let end = Math.min(totalPages, table.page + half);

    if (table.page <= half) {
      end = Math.min(maxVisible, totalPages);
    }

    if (table.page > totalPages - half) {
      start = Math.max(1, totalPages - maxVisible + 1);
    }

    for (let i = start; i <= end; i += 1) {
      pages.push(i);
    }

    return pages;
  }

  protected GetStartIndex(table: SubWorkflowTableState): number {
    if (table.totalResults === 0) {
      return 0;
    }
    return (table.page - 1) * table.pageSize + 1;
  }

  protected GetEndIndex(table: SubWorkflowTableState): number {
    if (table.totalResults === 0) {
      return 0;
    }
    return Math.min(table.page * table.pageSize, table.totalResults);
  }

  protected OnSelectTable(tableId: number): void {
    if (!Number.isFinite(tableId)) {
      return;
    }
    if (this.selectedTableId() === tableId) {
      return;
    }

    const target = this.tableStates().find(state => state.id === tableId);
    if (!target) {
      return;
    }

    this.selectedTableId.set(tableId);
    const params = this.route.snapshot.queryParamMap;
    const authorityId = params.get('authorityId') ? Number(params.get('authorityId')) : undefined;
    const subjectId = params.get('subjectId') ? Number(params.get('subjectId')) : undefined;
    if (!target.initialized) {
      this.FetchTableData(target, authorityId, subjectId);
    } else {
      this.UpdateBreadcrumbs();
    }
  }

  protected OnStartRegistration(): void {
    const table = this.activeTable();
    if (!table) {
      return;
    }

    if (table.rows.length === 0) {
      alert('No hay registros para procesar.');
      return;
    }

    if (!table.isEditMode) {
      this.StartEditMode(table);
    } else {
      this.FinishEditMode(table);
    }
  }

  private StartEditMode(table: SubWorkflowTableState): void {
    table.isEditMode = true;
    this.UpdateTableState(table);
    
    table.rows.forEach(row => {
      row._originalValues = { ...row.values };
    });
  }

  private FinishEditMode(table: SubWorkflowTableState): void {
    if (!this.ValidateAllDates(table)) {
      return;
    }

    this.CaptureAllChanges(table);

    if (this.editedCases.length > 0) {
      this.showRegistroModal.set(true);
    } else {
      alert('No se detectaron cambios.');
      table.isEditMode = false;
      this.UpdateTableState(table);
    }
  }

  private ValidateAllDates(table: SubWorkflowTableState): boolean {
    const invalidDates = this.FindInvalidDates(table);
    
    if (invalidDates.length > 0) {
      alert('Por favor, corrige los formatos de fecha inválidos. Use el formato: dd/mm/aa');
      return false;
    }

    return true;
  }

  private FindInvalidDates(table: SubWorkflowTableState): string[] {
    const invalidDates: string[] = [];
    
    table.rows.forEach(row => {
      table.headers.forEach(header => {
        if (this.IsNonEditableHeader(header.headerName)) {
          return;
        }

        const value = row.values[header.headerName];
        if (value && value !== '-' && !this.IsValidDateFormat(value)) {
          invalidDates.push(value);
        }
      });
    });

    return invalidDates;
  }

  private IsNonEditableHeader(headerName: string): boolean {
    return headerName === 'ID' || headerName === 'Expediente' || headerName === 'Nombre del cliente';
  }

  protected IsValidDateFormat(value: string): boolean {
    if (!value || value.trim() === '' || value === '-') {
      return true; 
    }
    
    const datePattern = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/;
    const match = value.trim().match(datePattern);
    
    if (!match) {
      return false;
    }
    
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const year = parseInt(match[3], 10);
    
    if (day < 1 || day > 31 || month < 1 || month > 12) {
      return false;
    }
    
    return true;
  }

  private CaptureAllChanges(table: SubWorkflowTableState): void {
    this.editedCases = [];

    table.rows.forEach(row => {
      table.headers.forEach(header => {
        if (this.IsNonEditableHeader(header.headerName)) {
          return;
        }

        const change = this.DetectFieldChange(row, header.headerName);
        if (change) {
          this.editedCases.push(change);
        }
      });
    });
  }

  private DetectFieldChange(row: SubWorkflowRowView, headerName: string): EditRecord | null {
    const original = this.NormalizeValue(row._originalValues?.[headerName]);
    const current = this.NormalizeValue(row.values[headerName]);

    if (original === current) {
      return null;
    }

    return this.CreateEditRecord(row, headerName, original, current);
  }

  private NormalizeValue(value: string | null | undefined): string {
    return value === '-' || value === null || value === undefined ? '' : value;
  }

  private CreateEditRecord(
    row: SubWorkflowRowView,
    headerName: string,
    original: string,
    current: string,
  ): EditRecord {
    return {
      expediente: row.expediente || `EXP-${row.caseFileId}`,
      caseFileId: row.caseFileId,
      campo: headerName,
      valorAnterior: original,
      valorNuevo: current,
      timestamp: new Date(),
      generarTarea: false,
      mandarPendientes: false,
      subWorkflowTableId: null,
      comentarios: false,
      comentariosTexto: '',
      archivo: null,
    };
  }

  protected OnFinalizarRegistro(): void {
    if (this.editedCases.length === 0) {
      alert('No hay registros para procesar.');
      return;
    }

    const table = this.activeTable();
    if (!table) {
      return;
    }

    this.ExitEditMode(table);
    const requests = this.BuildStatusRequests(table);

    if (requests.length === 0) {
      alert('No se pudo procesar ningún registro.');
      return;
    }

    this.SaveStatuses(requests, table);
  }

  private ExitEditMode(table: SubWorkflowTableState): void {
    table.isEditMode = false;
    this.UpdateTableState(table);
  }

  private BuildStatusRequests(table: SubWorkflowTableState) {
    const processedRecords = this.ProcessRecordsWithDefaultTable(table);
    const statusMap = this.GroupRecordsByCaseFileAndTable(processedRecords, table);

    return Array.from(statusMap.entries())
      .map(([, records]) => this.CreateStatusRequest(records[0], table))
      .filter((req): req is Observable<any> => req !== null);
  }

  private ProcessRecordsWithDefaultTable(table: SubWorkflowTableState): EditRecord[] {
    return this.editedCases.map(record => ({
      ...record,
      subWorkflowTableId: record.subWorkflowTableId ?? table.id,
    }));
  }

  private GroupRecordsByCaseFileAndTable(
    records: EditRecord[],
    table: SubWorkflowTableState,
  ): Map<string, EditRecord[]> {
    const statusMap = new Map<string, EditRecord[]>();
    records.forEach(record => {
      const trackingTableId = record.subWorkflowTableId ?? table.id;
      const key = `${record.caseFileId}-${trackingTableId}`;
      if (!statusMap.has(key)) {
        statusMap.set(key, []);
      }
      statusMap.get(key)!.push(record);
    });
    return statusMap;
  }

  private CreateStatusRequest(
    record: EditRecord,
    table: SubWorkflowTableState,
  ): Observable<any> | null {
    const header = table.headers.find(h => h.headerName === record.campo);
    if (!header) {
      return null;
    }

    const trackingTableId = record.subWorkflowTableId ?? table.id;
    let trackingDate: Date | undefined;
    if (record.valorNuevo) {
      const parsedDate = this.ParseDateString(record.valorNuevo);
      if (parsedDate) {
        trackingDate = parsedDate;
      }
    }
    
    return this.subWorkflowService.CreateOrUpdateStatus({
      caseFileId: record.caseFileId,
      trackingTableId,
      trackingHeaderId: header.id,
      trackingDate: trackingDate,
      comments: record.comentariosTexto || undefined,
    }, record.archivo || undefined);
  }

  private ParseDateString(dateStr: string): Date | null {
    if (!dateStr || !dateStr.trim()) {
      return null;
    }
    
    const parts = dateStr.trim().split('/');
    if (parts.length !== 3) {
      return null;
    }
    
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    let year = parseInt(parts[2], 10);
    
    if (year < 100) {
      year += 2000;
    }
    
    if (isNaN(day) || isNaN(month) || isNaN(year)) {
      return null;
    }
    
    const date = new Date(year, month, day);
    if (date.getDate() !== day || date.getMonth() !== month || date.getFullYear() !== year) {
      return null;
    }
    
    return date;
  }

  private SaveStatuses(requests: Observable<any>[], table: SubWorkflowTableState): void {
    forkJoin(requests)
      .pipe(
        finalize(() => {
          this.showRegistroModal.set(false);
          this.editedCases = [];
          this.ReloadTableData(table);
        }),
      )
      .subscribe({
        next: () => {
          alert('Registros guardados correctamente.');
        },
        error: (error) => {
          console.error('Error guardando registros', error);
          alert('Error al guardar los registros. Por favor, intenta de nuevo.');
        },
      });
  }

  private ReloadTableData(table: SubWorkflowTableState): void {
    const { authorityId, subjectId } = this.GetRouteParams();
    table.initialized = false;
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected GetRouteParams(): { authorityId?: number; subjectId?: number } {
    const params = this.route.snapshot.queryParamMap;
    return {
      authorityId: params.get('authorityId') ? Number(params.get('authorityId')) : undefined,
      subjectId: params.get('subjectId') ? Number(params.get('subjectId')) : undefined,
    };
  }

  protected OnFilterChange(table: SubWorkflowTableState): void {
    table.page = 1;
    const { authorityId, subjectId } = this.GetRouteParams();
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected OnRoomFilterChange(table: SubWorkflowTableState): void {
    table.page = 1;
    const { authorityId, subjectId } = this.GetRouteParams();
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected OnCancelarRegistro(): void {
    const table = this.activeTable();
    if (table) {
      table.isEditMode = false;
      this.UpdateTableState(table);
    }
    this.showRegistroModal.set(false);
    this.editedCases = [];
  }

  protected GetCellValue(row: SubWorkflowRowView, header: SubWorkflowHeader): string {
    const specialFieldValue = this.GetSpecialFieldValue(row, header.headerName);
    if (specialFieldValue !== null) {
      return specialFieldValue;
    }

    const value = row.values?.[header.headerName];
    return value === null || value === undefined || value === '' ? '-' : value;
  }

  protected IsLinkableHeader(headerName: string): boolean {
    const linkableHeaders = ['ID', 'Expediente', 'Nombre del cliente'];
    return linkableHeaders.includes(headerName);
  }

  protected GetLinkableValue(row: SubWorkflowRowView, headerName: string): string {
    return this.GetSpecialFieldValue(row, headerName) || '';
  }

  protected GetLinkableRoute(headerName: string, row: SubWorkflowRowView): any[] {
    if (headerName === 'ID' || headerName === 'Expediente') {
      return ['/case-file', row.caseFileId];
    }
    if (headerName === 'Nombre del cliente' && row.clientId) {
      return ['/case-client', row.clientId];
    }
    return [];
  }

  private GetSpecialFieldValue(row: SubWorkflowRowView, headerName: string): string | null {
    switch (headerName) {
      case 'Nombre del cliente':
        return row.nombreCliente || 'Sin cliente';
      case 'Expediente':
        return row.expediente || 'N/A';
      case 'ID':
        return row.caseFileId.toString();
      default:
        return null;
    }
  }

  protected NavigateToRoute(headerName: string, row: SubWorkflowRowView, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const route = this.GetLinkableRoute(headerName, row);
    if (route.length === 0) {
      return;
    }

    if (headerName === 'Nombre del cliente' && row.clientId) {
      this.NavigateWithQueryParams(route);
    } else {
      this.router.navigate(route).catch(error => {
        console.error('Error navigating:', error);
      });
    }
  }

  private NavigateWithQueryParams(route: any[]): void {
    const params = this.route.snapshot.queryParamMap;
    const queryParams: Record<string, string> = {};
    
    const queryParamKeys = ['authorityId', 'authorityName', 'subjectId', 'subjectName'];
    queryParamKeys.forEach(key => {
      const value = params.get(key);
      if (value) {
        queryParams[key] = value;
      }
    });
    
    const hasQueryParams = Object.keys(queryParams).length > 0;
    this.router.navigate(route, hasQueryParams ? { queryParams } : {});
  }

  private InitPage(): void {
    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const tableIdParam = params.get('tableId');
      const parsed = tableIdParam !== null ? Number(tableIdParam) : NaN;
      const newSelectedId = Number.isNaN(parsed) ? null : parsed;

      if (this.selectedTableId() !== newSelectedId) {
        this.selectedTableId.set(newSelectedId);
      }

      const { authorityId, subjectId } = this.GetRouteParams();
      this.LoadTables(authorityId, subjectId);
      this.LoadSubWorkflowTables(authorityId, subjectId);
      this.LoadRooms(subjectId);
    });
  }

  private LoadRooms(subjectId?: number): void {
    if (!subjectId) {
      this.rooms = [];
      return;
    }

    this.apiService.Get<any[]>(`rooms/subject/${subjectId}`).subscribe({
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

  private LoadSubWorkflowTables(authorityId?: number, subjectId?: number): void {
    if (this.loadingSubWorkflowTables()) {
      return;
    }
    this.loadingSubWorkflowTables.set(true);
    this.subWorkflowService.GetTables({ authorityId, subjectId }).subscribe({
      next: (response) => {
        const tables = response.success && response.data ? response.data : [];
        this.subWorkflowTables.set(tables);
      },
      error: (error) => {
        console.error('Error cargando tablas de sub-workflows', error);
        this.subWorkflowTables.set([]);
      },
      complete: () => this.loadingSubWorkflowTables.set(false),
    });
  }

  private SetupSearchDebounce(): void {
        this.searchSubject
      .pipe(debounceTime(600), takeUntil(this.destroy$))
      .subscribe(({ tableId, term }) => {
        const state = this.tableStates().find(table => table.id === tableId);
        if (!state) {
          return;
        }

        const normalized = term.trim();
        state.searchTerm = normalized;
        this.UpdateTableState(state);

        if (!state.initialized) {
          return;
        }

        if (state.lastAppliedSearch === normalized) {
          return;
        }

        state.page = 1;
        const { authorityId, subjectId } = this.GetRouteParams();
        this.FetchTableData(state, authorityId, subjectId);
      });
  }

  private LoadTables(authorityId?: number, subjectId?: number): void {
    this.loadingTables.set(true);
    this.subWorkflowService.GetTables({ authorityId, subjectId }).subscribe({
      next: (response: ApiResponse<SubWorkflowTableSummary[]>) => {
        const summaries = response.data ?? [];
        const states = summaries.map<SubWorkflowTableState>((table) => ({
          id: table.id,
          tableName: table.tableName,
          description: table.description,
          headers: [],
          rows: [],
          searchTerm: '',
          lastAppliedSearch: '',
          loading: false,
          initialized: false,
          isEditMode: false,
          page: 1,
          pageSize: 10,
          totalPages: 0,
          totalResults: 0,
          pageSizeOptions: [5, 10, 25, 50, 100],
        }));

        this.tableStates.set(states);

        const selectedId = this.selectedTableId();
        const activeState =
          (selectedId !== null ? states.find(state => state.id === selectedId) : undefined) ??
          states[0] ??
          null;

        if (activeState) {
          this.selectedTableId.set(activeState.id);
          this.UpdateBreadcrumbs(states);
          this.FetchTableData(activeState, authorityId, subjectId);
        } else {
          this.UpdateBreadcrumbs([]);
        }
      },
      error: (error) => {
        console.error('Error cargando tablas de sub-workflows:', error);
        this.tableStates.set([]);
        this.UpdateBreadcrumbs([]);
        this.loadingTables.set(false);
      },
      complete: () => this.loadingTables.set(false),
    });
  }

  private FetchTableData(table: SubWorkflowTableState, authorityId?: number, subjectId?: number): void {
    table.loading = true;
    this.UpdateTableState(table);

    const routeParams = this.GetRouteParams();
    const authId = authorityId ?? routeParams.authorityId;
    const subId = subjectId ?? routeParams.subjectId;

    const params: any = {
      search: table.searchTerm || undefined,
      page: table.page,
      limit: table.pageSize,
      authorityId: authId,
      subjectId: subId,
    };

    if (subId === 7) {
      if (this.directFilter === 'direct') {
        params.isDirectAppeal = true;
      } else if (this.directFilter === 'indirect') {
        params.isDirectAppeal = false;
      }
    }

    if (this.selectedRoomId) {
      params.roomId = this.selectedRoomId;
    }

    this.subWorkflowService
      .GetTableData(table.id, params)
      .subscribe({
        next: (response: ApiResponse<SubWorkflowTableDetail>) => {
          if (!response.success || !response.data) {
            table.rows = [];
            table.headers = [];
            table.totalResults = 0;
            table.totalPages = 0;
            table.page = 1;
            table.initialized = true;
            table.lastAppliedSearch = table.searchTerm;
            return;
          }

          const detail = response.data;
          table.headers = [...detail.headers].sort((a, b) => a.displayOrder - b.displayOrder);
          table.rows = this.TransformRows(detail.rows);
          table.totalResults = detail.totalResults;
          table.page = detail.totalPages === 0 ? 1 : Math.min(detail.page, detail.totalPages);
          table.pageSize = detail.limit;
          table.totalPages = detail.totalPages;
          table.initialized = true;
          table.lastAppliedSearch = table.searchTerm;
        },
        error: (error) => {
          console.error(`Error cargando datos para ${table.tableName}:`, error);
          table.rows = [];
          table.headers = [];
          table.totalResults = 0;
          table.totalPages = 0;
          table.initialized = true;
          table.loading = false;
          table.lastAppliedSearch = table.searchTerm;
          this.UpdateTableState(table);
        },
        complete: () => {
          table.loading = false;
          this.UpdateTableState(table);
        },
      });
  }

  private TransformRows(rows: SubWorkflowRow[]): SubWorkflowRowView[] {
    return rows.map<SubWorkflowRowView>((row) => ({
      caseFileId: row.caseFileId,
      expediente: row.expediente,
      nombreCliente: row.nombreCliente,
      clientId: row.clientId,
      values: row.values ?? {},
    }));
  }

  private UpdateTableState(table: SubWorkflowTableState): void {
    this.tableStates.update((current) =>
      current.map((state) => (state.id === table.id ? { ...table } : state)),
    );
    this.UpdateBreadcrumbs();
  }

  private UpdateBreadcrumbs(states?: SubWorkflowTableState[]): void {
    const currentStates = states ?? this.tableStates();
    const selectedId = this.selectedTableId();
    let activeLabel: string | undefined;

    if (selectedId !== null) {
      const activeState =
        currentStates.find(state => state.id === selectedId) ??
        this.tableStates().find(state => state.id === selectedId);
      activeLabel = activeState?.tableName;
    }

    const params = this.route.snapshot.queryParamMap;
    const subjectName = params.get('subjectName') || 'Materia';
    const subjectIdParam = params.get('subjectId');
    const subjectRoute = subjectIdParam ? `/subject/${subjectIdParam}` : '/dashboard';

    const crumbs: BreadcrumbItem[] = [
      { label: 'Inicio', route: '/dashboard', isActive: false },
      { label: subjectName, route: subjectRoute, isActive: false },
      {
        label: activeLabel ?? 'Tablas de Sub-workflows',
        isActive: true,
      },
    ];

    this.breadcrumbs.set(crumbs);
  }
}

