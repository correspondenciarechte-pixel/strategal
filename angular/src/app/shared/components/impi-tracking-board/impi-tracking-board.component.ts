import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  ImpiTrackingService,
  ImpiTrackingHeader,
  ImpiTrackingRow,
  ImpiTrackingTableDetail,
  ImpiTrackingTableSummary,
} from '@core/services/impi-tracking.service';
import { ApiResponse } from '@core/models/api-response.model';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { PageHeaderComponent, BreadcrumbItem } from '@app/shared/components/page-header/page-header.component';

interface ImpiTrackingRowView {
  caseFileId: number;
  values: Record<string, string | null>;
}

interface ImpiTrackingTableState {
  id: number;
  tableName: string;
  description?: string;
  totalResults: number;
  headers: ImpiTrackingHeader[];
  rows: ImpiTrackingRowView[];
  searchTerm: string;
  loading: boolean;
  initialized: boolean;
}

@Component({
  selector: 'app-impi-tracking-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './impi-tracking-board.component.html',
  styleUrl: './impi-tracking-board.component.scss',
})
export class ImpiTrackingBoardComponent implements OnInit, OnDestroy {
  private readonly impiTrackingService = inject(ImpiTrackingService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroy$ = new Subject<void>();

  protected loadingTables = signal<boolean>(false);
  protected tableStates = signal<ImpiTrackingTableState[]>([]);
  protected selectedTableId = signal<number | null>(null);
  protected breadcrumbs = signal<BreadcrumbItem[]>([]);

  ngOnInit(): void {
    this.InitPage();
  }

  InitPage(): void {
    this.route.queryParamMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const tableIdParam = params.get('tableId');
      const parsed = tableIdParam !== null ? Number(tableIdParam) : NaN;
      const newValue = Number.isNaN(parsed) ? null : parsed;

      const currentValue = this.selectedTableId();
      if (currentValue !== newValue) {
        this.selectedTableId.set(newValue);
      }

      if (currentValue === newValue && this.tableStates().length > 0) {
        this.UpdateBreadcrumbs();
        return;
      }

      this.LoadTables();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  protected TrackByTable = (_: number, table: ImpiTrackingTableState) => table.id;

  protected TrackByHeader = (_: number, header: ImpiTrackingHeader) => header.id;

  protected TrackByRow = (_: number, row: ImpiTrackingRowView) => row.caseFileId;

  protected OnSearchInput(table: ImpiTrackingTableState): void {
    table.searchTerm = table.searchTerm.trimStart();
  }

  protected OnSearch(table: ImpiTrackingTableState): void {
    this.FetchTableData(table);
  }

  protected ClearSearch(table: ImpiTrackingTableState): void {
    if (!table.searchTerm) {
      return;
    }
    table.searchTerm = '';
    this.FetchTableData(table);
  }

  protected GetCellValue(row: ImpiTrackingRowView, header: ImpiTrackingHeader): string {
    const value = row.values?.[header.headerName];
    return value === null || value === undefined || value === '' ? '-' : value;
  }

  private LoadTables(): void {
    this.loadingTables.set(true);
    this.tableStates.set([]);
    this.impiTrackingService.GetTables().subscribe({
      next: (response: ApiResponse<ImpiTrackingTableSummary[]>) => {
        const summaries = response.data ?? [];
        let states = summaries.map<ImpiTrackingTableState>((table) => ({
          id: table.id,
          tableName: table.tableName,
          description: table.description,
          totalResults: 0,
          headers: [],
          rows: [],
          searchTerm: '',
          loading: false,
          initialized: false,
        }));

        const selectedId = this.selectedTableId();
        if (selectedId !== null) {
          const selectedState = states.find(state => state.id === selectedId);
          states = selectedState ? [selectedState] : [];
        }

        this.tableStates.set(states);
        states.forEach((state) => this.FetchTableData(state));
        this.UpdateBreadcrumbs(states);
      },
      error: (error) => {
        console.error('Error cargando tablas IMPI:', error);
        this.tableStates.set([]);
        this.UpdateBreadcrumbs([]);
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
      })
      .subscribe({
        next: (response: ApiResponse<ImpiTrackingTableDetail>) => {
          if (!response.success || !response.data) {
            table.rows = [];
            table.headers = [];
            table.totalResults = 0;
            return;
          }

          const detail = response.data;
          table.totalResults = detail.totalResults ?? detail.rows?.length ?? 0;

          table.headers = [...(detail.headers ?? [])].sort((a, b) => a.displayOrder - b.displayOrder);
          table.rows = this.TransformRows(detail.rows ?? []);
          table.initialized = true;
          this.UpdateTableState(table);
        },
        error: (error) => {
          console.error(`Error cargando datos para ${table.tableName}:`, error);
          table.rows = [];
          table.headers = [];
          table.totalResults = 0;
          table.initialized = true;
          table.loading = false;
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


