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
  SubWorkflowCellEntry,
  SubWorkflowValueType,
} from '@core/services/sub-workflow.service';
import { ApiService } from '@core/services/api.service';
import { CaseFileService } from '@core/services/case-file.service';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';
import { BreadcrumbService } from '@app/core/services/breadcrumb.service';
import { TrackingModalComponent, EditRecord } from '@app/shared/components/tracking-modal/tracking-modal.component';
import { ColumnResizeDirective } from '@app/shared/directives/column-resize.directive';
import { Subject, debounceTime, takeUntil, forkJoin, finalize, Observable, of } from 'rxjs';
import { TrackingValueType } from '@app/core/services/tracking.service';

interface SubWorkflowCellView extends SubWorkflowCellEntry {
  valueInput: string;
  isNew?: boolean;
}

interface SubWorkflowRowView {
  caseFileId: number;
  expediente?: string;
  nombreCliente?: string;
  clientId?: number;
  isOverdue?: boolean;
  room?: { id: number; roomName: string; roomNumber?: number | null } | null;
  values: Record<string, SubWorkflowCellEntry[]>;
  _cellEntries: Record<string, SubWorkflowCellView[]>;
  _originalEntries?: Record<string, SubWorkflowCellView[]>;
  _caseNumberInput?: string;
  _originalCaseNumber?: string | null;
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

interface CaseNumberUpdate {
  caseFileId: number;
  originalValue: string | null;
  newValue: string;
}

@Component({
  selector: 'app-sub-workflow-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, BreadcrumbComponent, PageContainerComponent, TrackingModalComponent, ColumnResizeDirective],
  templateUrl: './sub-workflow-board.component.html',
  styleUrls: ['./sub-workflow-board.component.scss'],
})
export class SubWorkflowBoardComponent implements OnInit, OnDestroy {
  private readonly subWorkflowService = inject(SubWorkflowService);
  private readonly apiService = inject(ApiService);
  private readonly caseFileService = inject(CaseFileService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<{ tableId: number; term: string }>();

  private readonly breadcrumbService = inject(BreadcrumbService);
  
  protected readonly Number = Number;
  protected loadingTables = signal<boolean>(false);
  protected tableStates = signal<SubWorkflowTableState[]>([]);
  protected selectedTableId = signal<number | null>(null);
  protected editedCases: EditRecord[] = [];
  protected showRegistroModal = signal<boolean>(false);
  protected subWorkflowTables = signal<SubWorkflowTableSummary[]>([]);
  protected loadingSubWorkflowTables = signal<boolean>(false);
  protected directFilter: string = 'all';
  protected overdueFilter: string = 'all';
  protected rooms: any[] = [];
  protected selectedRoomId: number | null = null;
  private caseNumberUpdates: CaseNumberUpdate[] = [];

  protected TrackCellEntry = (_: number, entry: SubWorkflowCellView) =>
    entry.id ?? entry.createdAt ?? `${entry.valueType}-${Math.random()}`;

  private CreateCellView(entry: SubWorkflowCellEntry): SubWorkflowCellView {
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

  private CloneCellEntries(
    source?: Record<string, SubWorkflowCellView[]>,
  ): Record<string, SubWorkflowCellView[]> {
    const clone: Record<string, SubWorkflowCellView[]> = {};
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

  protected GetCellEntries(row: SubWorkflowRowView, headerName: string): SubWorkflowCellView[] {
    if (!row._cellEntries) {
      row._cellEntries = {};
    }
    if (!row._cellEntries[headerName]) {
      row._cellEntries[headerName] = [];
    }
    return row._cellEntries[headerName];
  }

  protected AddEntry(row: SubWorkflowRowView, header: SubWorkflowHeader): void {
    const allowedTypes = this.GetAllowedValueTypes(header);
    const defaultType = allowedTypes[0] || 'DATE';
    const newEntry: SubWorkflowCellView = {
      valueType: defaultType,
      valueInput: '',
      displayValue: '',
      valueText: defaultType === 'TEXT' ? '' : null,
      rawDate: null,
      createdAt: new Date().toISOString(),
      isNew: true,
    };

    const entries = this.GetCellEntries(row, header.headerName);
    entries.push(newEntry);
  }

  protected ToggleEntryType(entry: SubWorkflowCellView, header: SubWorkflowHeader): void {
    const allowedTypes = this.GetAllowedValueTypes(header);
    if (allowedTypes.length <= 1) {
      return;
    }

    const currentIndex = allowedTypes.indexOf(entry.valueType);
    const nextIndex = currentIndex === -1 || currentIndex === allowedTypes.length - 1 ? 0 : currentIndex + 1;
    entry.valueType = allowedTypes[nextIndex];
    entry.valueInput = '';
    entry.displayValue = '';
    entry.valueText = entry.valueType === 'TEXT' ? '' : null;
    entry.rawDate = entry.valueType === 'DATE' ? null : entry.rawDate;
  }

  protected OnEntryValueChange(entry: SubWorkflowCellView): void {
    if (entry.valueType === 'TEXT') {
      entry.valueText = entry.valueInput;
      entry.displayValue = entry.valueInput;
    } else {
      entry.displayValue = entry.valueInput;
    }
  }

  protected GetAllowedValueTypes(header: SubWorkflowHeader): TrackingValueType[] {
    switch (header.valueMode) {
      case 'DATE':
        return ['DATE'];
      case 'TEXT':
        return ['TEXT'];
      case 'BOTH':
      default:
        return ['DATE', 'TEXT'];
    }
  }

  protected CanChangeValueType(header: SubWorkflowHeader): boolean {
    return this.GetAllowedValueTypes(header).length > 1;
  }

  private NormalizeEntryValue(entry: SubWorkflowCellView): string {
    const value = entry.valueInput || '';
    return value.trim();
  }

  private HasEntryValue(entry: SubWorkflowCellView): boolean {
    return this.NormalizeEntryValue(entry).length > 0;
  }

  private HasEntryChanged(current: SubWorkflowCellView, original: SubWorkflowCellView): boolean {
    if (current.valueType !== original.valueType) {
      return true;
    }

    return this.NormalizeEntryValue(current) !== this.NormalizeEntryValue(original);
  }

  private BuildEditRecord(
    row: SubWorkflowRowView,
    headerName: string,
    entry: SubWorkflowCellView,
    originalEntry?: SubWorkflowCellView,
  ): EditRecord {
    return {
      expediente: row.expediente || `EXP-${row.caseFileId}`,
      caseFileId: row.caseFileId,
      campo: headerName,
      valorAnterior: originalEntry ? this.NormalizeEntryValue(originalEntry) : '',
      valorNuevo: this.NormalizeEntryValue(entry),
      timestamp: new Date(),
      generarTarea: false,
      generarTareaLabel: 'Genera tarea',
      mandarPendientes: false,
      subWorkflowTableId: null,
      comentarios: false,
      comentariosTexto: '',
      archivo: null,
      trackingRecordId: entry.id,
      valueType: entry.valueType,
    };
  }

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
    this.caseNumberUpdates = [];
    
    table.rows.forEach(row => {
      row._cellEntries = row._cellEntries ?? {};
      row._originalEntries = this.CloneCellEntries(row._cellEntries);
      const currentCaseNumber = row.expediente && row.expediente !== 'N/A' ? row.expediente : '';
      row._originalCaseNumber = row._originalCaseNumber ?? (currentCaseNumber || null);
      row._caseNumberInput = currentCaseNumber;
    });
  }

  private FinishEditMode(table: SubWorkflowTableState): void {
    if (!this.ValidateAllDates(table)) {
      return;
    }

    this.CaptureAllChanges(table);
    this.CaptureCaseNumberChanges(table);

    const hasStatusChanges = this.editedCases.length > 0;
    const hasCaseNumberChanges = this.caseNumberUpdates.length > 0;

    if (hasStatusChanges) {
      this.showRegistroModal.set(true);
    } else if (hasCaseNumberChanges) {
      this.SaveOnlyCaseNumberChanges(table);
    } else {
      alert('No se detectaron cambios.');
      table.isEditMode = false;
      this.UpdateTableState(table);
    }
  }

  private ValidateAllDates(table: SubWorkflowTableState): boolean {
    const invalidDates: string[] = [];

    table.rows.forEach(row => {
      table.headers.forEach(header => {
        if (this.IsNonEditableHeader(header.headerName)) {
          return;
        }

        const entries = this.GetCellEntries(row, header.headerName);
        entries.forEach(entry => {
          if (entry.valueType !== 'DATE') {
            return;
          }

          const value = entry.valueInput || '';
          if (value && value !== '-' && !this.IsValidDateFormat(value)) {
            invalidDates.push(`${row.expediente || row.caseFileId} - ${header.headerName}: "${value}"`);
          }
        });
      });
    });

    if (invalidDates.length > 0) {
      alert(
        'Fechas inválidas detectadas:\n\n' +
          invalidDates.slice(0, 5).join('\n') +
          (invalidDates.length > 5 ? `\n... y ${invalidDates.length - 5} más` : '') +
          '\n\nFormato correcto: dd/mm/aa (ejemplo: 23/10/24)',
      );
      return false;
    }

    return true;
  }

  protected IsNonEditableHeader(headerName: string): boolean {
    return headerName === 'ID'
      || headerName === 'Expediente'
      || headerName === 'Nombre del cliente'
      || this.IsRoomHeader(headerName);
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

        const currentEntries = this.GetCellEntries(row, header.headerName);
        const originalEntries = row._originalEntries?.[header.headerName] ?? [];

        const originalMap = new Map<number, SubWorkflowCellView>();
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
              this.editedCases.push(this.BuildEditRecord(row, header.headerName, entry, original));
            }
          } else if (entry.isNew) {
            this.editedCases.push(this.BuildEditRecord(row, header.headerName, entry));
          }
        });
      });
    });
  }

  private CaptureCaseNumberChanges(table: SubWorkflowTableState): void {
    const updatesMap = new Map<number, CaseNumberUpdate>();

    table.rows.forEach(row => {
      const original = (row._originalCaseNumber ?? '').trim();
      const current = (row._caseNumberInput ?? '').trim();

      if (original === current) {
        return;
      }

      updatesMap.set(row.caseFileId, {
        caseFileId: row.caseFileId,
        originalValue: original || null,
        newValue: current,
      });
    });

    this.caseNumberUpdates = Array.from(updatesMap.values());
  }

  protected HasCaseNumberChange(row: SubWorkflowRowView): boolean {
    const original = (row._originalCaseNumber ?? '').trim();
    const current = (row._caseNumberInput ?? '').trim();
    return original !== current;
  }

  protected OnCaseNumberInputChange(row: SubWorkflowRowView, value: string): void {
    row._caseNumberInput = value;
  }

  protected ResetCaseNumberInput(row: SubWorkflowRowView): void {
    row._caseNumberInput = row._originalCaseNumber ?? '';
  }

  protected GetPendingChangesCount(): number {
    return this.editedCases.length + this.caseNumberUpdates.length;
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
    const { statusRequests, tableChangeRequests } = this.BuildStatusRequests(table);
    const caseNumberRequests = this.caseNumberUpdates.length > 0 ? [this.PersistCaseNumberUpdates()] : [];
    const allRequests = [...statusRequests, ...tableChangeRequests, ...caseNumberRequests];

    if (allRequests.length === 0) {
      alert('No se pudo procesar ningún registro.');
      return;
    }

    this.SaveStatuses(allRequests, table);
  }

  private ExitEditMode(table: SubWorkflowTableState): void {
    table.isEditMode = false;
    this.UpdateTableState(table);
  }

  private BuildStatusRequests(table: SubWorkflowTableState): {
    statusRequests: Observable<any>[];
    tableChangeRequests: Observable<any>[];
  } {
    const processedRecords = this.ProcessRecordsWithDefaultTable(table);
    const statusRequests: Observable<any>[] = [];
    const tableChangeRequests: Observable<any>[] = [];
    const tableChangesMap = new Map<string, { caseFileId: number; toTrackingTableId: number; fromTrackingTableId?: number; fromTableName: string; toTableName: string; comments?: string }>();

    for (const record of processedRecords) {
      // Si el record tiene un subWorkflowTableId diferente de la tabla actual, es un movimiento
      if (record.subWorkflowTableId && record.subWorkflowTableId !== table.id) {
        // Es un movimiento a otra tabla - crear cambio de tabla
        const tableKey = `${record.caseFileId}-${record.subWorkflowTableId}`;
        if (!tableChangesMap.has(tableKey)) {
          const targetTable = this.subWorkflowTables().find(t => t.id === record.subWorkflowTableId);
          tableChangesMap.set(tableKey, {
            caseFileId: record.caseFileId,
            toTrackingTableId: record.subWorkflowTableId,
            fromTrackingTableId: table.id, // Agregar el ID de la tabla origen
            fromTableName: table.tableName,
            toTableName: targetTable?.tableName || 'Tabla desconocida',
            comments: record.comentariosTexto || undefined,
          });
        }
        // NO crear status porque el header actual no pertenece a la tabla destino
        continue;
      }

      // Si está en la tabla actual o no tiene subWorkflowTableId, crear status normalmente
      const statusRequest = this.CreateStatusRequest(record, table);
      if (statusRequest) {
        statusRequests.push(statusRequest);
      }
    }

    // Crear requests para cambios de tabla
    const tableChangeRequestsArray = Array.from(tableChangesMap.values()).map(change =>
      this.subWorkflowService.CreateTableChange(change)
    );

    return {
      statusRequests,
      tableChangeRequests: tableChangeRequestsArray,
    };
  }

  private ProcessRecordsWithDefaultTable(table: SubWorkflowTableState): EditRecord[] {
    return this.editedCases.map(record => ({
      ...record,
      subWorkflowTableId: record.subWorkflowTableId ?? table.id,
    }));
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

    if (record.valueType === 'DATE') {
      const parsedDate = record.valorNuevo ? this.ParseDateString(record.valorNuevo) : null;
      if (!parsedDate) {
        return null;
      }

      return this.subWorkflowService.CreateOrUpdateStatus({
        caseFileId: record.caseFileId,
        trackingTableId,
        trackingHeaderId: header.id,
        trackingDate: parsedDate,
        valueType: 'DATE',
        trackingRecordId: record.trackingRecordId,
        comments: record.comentariosTexto || undefined,
      }, record.archivo || undefined);
    }

    const textValue = record.valorNuevo?.trim();
    if (!textValue) {
      return null;
    }

    return this.subWorkflowService.CreateOrUpdateStatus({
      caseFileId: record.caseFileId,
      trackingTableId,
      trackingHeaderId: header.id,
      valueType: 'TEXT',
      valueText: textValue,
      trackingRecordId: record.trackingRecordId,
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
          this.caseNumberUpdates = [];
          this.ReloadTableData(table);
        }),
      )
      .subscribe({
        next: () => {
          alert('Registros guardados correctamente.');
        },
        error: (error: unknown) => {
          console.error('Error guardando registros', error);
          alert('Error al guardar los registros. Por favor, intenta de nuevo.');
        },
      });
  }

  private PersistCaseNumberUpdates(): Observable<unknown> {
    if (!this.caseNumberUpdates || this.caseNumberUpdates.length === 0) {
      return of(null);
    }

    const requests = this.caseNumberUpdates.map(update =>
      this.caseFileService.UpdateCaseNumber(update.caseFileId, update.newValue || null),
    );

    return forkJoin(requests);
  }

  private SaveOnlyCaseNumberChanges(table: SubWorkflowTableState): void {
    table.loading = true;
    this.UpdateTableState(table);

    this.PersistCaseNumberUpdates()
      .pipe(
        finalize(() => {
          table.loading = false;
          table.isEditMode = false;
          this.UpdateTableState(table);
        }),
      )
      .subscribe({
        next: (_value: unknown) => {
          alert('Números de expediente actualizados correctamente.');
          this.caseNumberUpdates = [];
          this.ReloadTableData(table);
        },
        error: (error: unknown) => {
          console.error('Error actualizando números de expediente', error);
          alert('Error al actualizar los números de expediente. Intenta nuevamente.');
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

  protected OnOverdueFilterChange(table: SubWorkflowTableState): void {
    table.page = 1;
    const { authorityId, subjectId } = this.GetRouteParams();
    this.FetchTableData(table, authorityId, subjectId);
  }

  protected OnCancelarRegistro(): void {
    const table = this.activeTable();
    if (table) {
      table.isEditMode = false;
      table.rows.forEach(row => {
        row._caseNumberInput = row._originalCaseNumber ?? '';
      });
      this.UpdateTableState(table);
    }
    this.showRegistroModal.set(false);
    this.editedCases = [];
    this.caseNumberUpdates = [];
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

  protected GetSpecialFieldValue(row: SubWorkflowRowView, headerName: string): string | null {
    switch (headerName) {
      case 'Nombre del cliente':
        return row.nombreCliente || 'Sin cliente';
      case 'Expediente':
        return row.expediente || 'N/A';
      case 'ID':
        return row.caseFileId.toString();
      default:
        return this.IsRoomHeader(headerName) ? this.FormatRoomLabel(row.room) : null;
    }
  }

  protected IsRoomHeader(headerName: string): boolean {
    return headerName.toLowerCase().includes('sala');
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
          const currentUrl = this.router.url.split('?')[0];
          if (activeState.tableName) {
            this.breadcrumbService.SetCustomLabel(currentUrl, activeState.tableName);
          }
          this.FetchTableData(activeState, authorityId, subjectId);
        }
      },
      error: (error) => {
        console.error('Error cargando tablas de sub-workflows:', error);
        this.tableStates.set([]);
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

    if (this.overdueFilter === 'overdue') {
      params.isOverdue = true;
    } else if (this.overdueFilter === 'not-overdue') {
      params.isOverdue = false;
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
    return rows.map<SubWorkflowRowView>((row) => {
      const values = row.values ?? {};
      const cellEntries: Record<string, SubWorkflowCellView[]> = {};
      const normalizedCaseNumber = row.expediente?.trim() || '';

      Object.entries(values).forEach(([headerName, entries]) => {
        cellEntries[headerName] = (entries ?? []).map(entry => this.CreateCellView(entry));
      });

      return {
        caseFileId: row.caseFileId,
        expediente: row.expediente,
        nombreCliente: row.nombreCliente,
        clientId: row.clientId,
        isOverdue: row.isOverdue || false,
        room: row.room ?? null,
        values,
        _cellEntries: cellEntries,
        _caseNumberInput: normalizedCaseNumber,
        _originalCaseNumber: normalizedCaseNumber || null,
      };
    });
  }

  private UpdateTableState(table: SubWorkflowTableState): void {
    this.tableStates.update((current) =>
      current.map((state) => (state.id === table.id ? { ...table } : state)),
    );
    
    const selectedId = this.selectedTableId();
    if (selectedId !== null && table.id === selectedId && table.tableName) {
      const currentUrl = this.router.url.split('?')[0];
      this.breadcrumbService.SetCustomLabel(currentUrl, table.tableName);
    }
  }
}
