import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiResponse } from '@core/models/api-response.model';
import {
  ImpiTrackingHeader,
  ImpiTrackingRow,
  ImpiTrackingService,
  ImpiTrackingTableDetail,
  ImpiTrackingTableSummary,
} from '@core/services/impi-tracking.service';
import { PageHeaderComponent, BreadcrumbItem } from '@app/shared/components/page-header/page-header.component';
import { Subject, debounceTime, takeUntil } from 'rxjs';

interface ImpiTrackingRowView {
  caseFileId: number;
  values: Record<string, string | null>;
}

interface ImpiTrackingTableState {
  id: number;
  tableName: string;
  description?: string;
  headers: ImpiTrackingHeader[];
  rows: ImpiTrackingRowView[];
  searchTerm: string;
  lastAppliedSearch: string;
  loading: boolean;
  initialized: boolean;
  page: number;
  pageSize: number;
  totalPages: number;
  totalResults: number;
  pageSizeOptions: number[];
}

@Component({
  selector: 'app-impi-tracking-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './impi-tracking-board.component.html',
  styleUrls: ['./impi-tracking-board.component.scss'],
})
export class ImpiTrackingBoardComponent implements OnInit, OnDestroy {
  private readonly impiTrackingService = inject(ImpiTrackingService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroy$ = new Subject<void>();
  private readonly searchSubject = new Subject<{ tableId: number; term: string }>();

  protected loadingTables = signal<boolean>(false);
  protected tableStates = signal<ImpiTrackingTableState[]>([]);
  protected selectedTableId = signal<number | null>(null);
  protected breadcrumbs = signal<BreadcrumbItem[]>([]);

  protected activeTable = computed<ImpiTrackingTableState | null>(() => {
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

  protected TrackByTable = (_: number, table: ImpiTrackingTableState) => table.id;
  protected TrackByHeader = (_: number, header: ImpiTrackingHeader) => header.id;
  protected TrackByRow = (_: number, row: ImpiTrackingRowView) => row.caseFileId;

  protected OnSearchInput(table: ImpiTrackingTableState): void {
    const trimmed = table.searchTerm.trimStart();
    if (trimmed !== table.searchTerm) {
      table.searchTerm = trimmed;
      this.UpdateTableState(table);
    }
    this.searchSubject.next({ tableId: table.id, term: table.searchTerm });
  }

  protected OnSearchKeyPress(event: KeyboardEvent, table: ImpiTrackingTableState): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.OnSearch(table);
    }
  }

  protected OnSearch(table: ImpiTrackingTableState): void {
    table.searchTerm = table.searchTerm.trim();
    table.page = 1;
    this.FetchTableData(table);
  }

  protected ClearSearch(table: ImpiTrackingTableState): void {
    if (!table.searchTerm) {
      return;
    }
    table.searchTerm = '';
    table.page = 1;
    this.FetchTableData(table);
  }

  protected OnPageSizeChange(table: ImpiTrackingTableState, newSize: number | string): void {
    const parsedValue = typeof newSize === 'string' ? Number(newSize) : newSize;
    if (Number.isNaN(parsedValue) || parsedValue <= 0 || parsedValue === table.pageSize) {
      return;
    }

    table.pageSize = parsedValue;
    table.page = 1;
    this.FetchTableData(table);
  }

  protected GoToFirstPage(table: ImpiTrackingTableState): void {
    if (table.page === 1 || table.loading) {
      return;
    }
    table.page = 1;
    this.FetchTableData(table);
  }

  protected GoToLastPage(table: ImpiTrackingTableState): void {
    if (table.totalPages <= 1 || table.page === table.totalPages || table.loading) {
      return;
    }
    table.page = table.totalPages;
    this.FetchTableData(table);
  }

  protected PreviousPage(table: ImpiTrackingTableState): void {
    if (table.page <= 1 || table.loading) {
      return;
    }
    table.page -= 1;
    this.FetchTableData(table);
  }

  protected NextPage(table: ImpiTrackingTableState): void {
    if (table.totalPages === 0 || table.page >= table.totalPages || table.loading) {
      return;
    }
    table.page += 1;
    this.FetchTableData(table);
  }

  protected GoToPage(table: ImpiTrackingTableState, page: number): void {
    if (page < 1 || page > table.totalPages || page === table.page || table.loading) {
      return;
    }
    table.page = page;
    this.FetchTableData(table);
  }

  protected GetPageNumbers(table: ImpiTrackingTableState): number[] {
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

  protected GetStartIndex(table: ImpiTrackingTableState): number {
    if (table.totalResults === 0) {
      return 0;
    }
    return (table.page - 1) * table.pageSize + 1;
  }

  protected GetEndIndex(table: ImpiTrackingTableState): number {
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
    if (!target.initialized) {
      this.FetchTableData(target);
    } else {
      this.UpdateBreadcrumbs();
    }
  }

  protected OnStartRegistration(): void {
    console.warn('Funcionalidad de registro pendiente de implementación.');
  }

  protected GetCellValue(row: ImpiTrackingRowView, header: ImpiTrackingHeader): string {
    const value = row.values?.[header.headerName];
    return value === null || value === undefined || value === '' ? '-' : value;
  }

  private InitPage(): void {
    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const tableIdParam = params.get('tableId');
      const parsed = tableIdParam !== null ? Number(tableIdParam) : NaN;
      const newSelectedId = Number.isNaN(parsed) ? null : parsed;

      if (this.selectedTableId() !== newSelectedId) {
        this.selectedTableId.set(newSelectedId);
      }

      this.LoadTables();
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
        this.FetchTableData(state);
      });
  }

  private LoadTables(): void {
    this.loadingTables.set(true);
    this.impiTrackingService.GetTables().subscribe({
      next: (response: ApiResponse<ImpiTrackingTableSummary[]>) => {
        const summaries = response.data ?? [];
        const states = summaries.map<ImpiTrackingTableState>((table) => ({
          id: table.id,
          tableName: table.tableName,
          description: table.description,
          headers: [],
          rows: [],
          searchTerm: '',
          lastAppliedSearch: '',
          loading: false,
          initialized: false,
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
          this.FetchTableData(activeState);
        } else {
          this.UpdateBreadcrumbs([]);
        }
      },
      error: (error) => {
        console.error('Error cargando tablas IMPI:', error);
        this.tableStates.set([]);
        this.UpdateBreadcrumbs([]);
        this.loadingTables.set(false);
      },
      complete: () => this.loadingTables.set(false),
    });
  }

  private FetchTableData(table: ImpiTrackingTableState): void {
    table.loading = true;
    this.UpdateTableState(table);

    this.impiTrackingService
      .GetTableData(table.id, {
        search: table.searchTerm || undefined,
        page: table.page,
        limit: table.pageSize,
      })
      .subscribe({
        next: (response: ApiResponse<ImpiTrackingTableDetail>) => {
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

  private TransformRows(rows: ImpiTrackingRow[]): ImpiTrackingRowView[] {
    return rows.map<ImpiTrackingRowView>((row) => ({
      caseFileId: row.caseFileId,
      values: row.values ?? {},
    }));
  }

  private UpdateTableState(table: ImpiTrackingTableState): void {
    this.tableStates.update((current) =>
      current.map((state) => (state.id === table.id ? { ...table } : state)),
    );
    this.UpdateBreadcrumbs();
  }

  private UpdateBreadcrumbs(states?: ImpiTrackingTableState[]): void {
    const currentStates = states ?? this.tableStates();
    const selectedId = this.selectedTableId();
    let activeLabel: string | undefined;

    if (selectedId !== null) {
      const activeState =
        currentStates.find(state => state.id === selectedId) ??
        this.tableStates().find(state => state.id === selectedId);
      activeLabel = activeState?.tableName;
    }

    const crumbs: BreadcrumbItem[] = [
      { label: 'Inicio', route: '/dashboard', isActive: false },
      { label: 'PROPIEDAD INTELECTUAL', route: '/subject/1', isActive: false },
      {
        label: activeLabel ?? 'Tablas IMPI',
        isActive: true,
      },
    ];

    this.breadcrumbs.set(crumbs);
  }
}
