import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
}

@Component({
  selector: 'app-tracking-board',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './tracking-board.component.html',
  styleUrls: ['./tracking-board.component.scss'],
})
export class TrackingBoardComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  protected breadcrumbs: BreadcrumbItem[] = [
      { label: 'Home', route: '/dashboard', isActive: false },
      { label: 'Seguimiento de Expedientes', isActive: true }
    ];

  trackingData: TrackingData[] = [];
  searchTerm: string = '';
  filteredData: TrackingData[] = [];
  currentPage: number = 1;
  itemsPerPage: number = 10;
  totalResults: number = 0;
  loading: boolean = false;
  private searchTimeout: any = null;

  ngOnInit(): void {
    this.LoadInitialData();
  }

  LoadInitialData(): void {
    this.loading = true;
    
    this.apiService.Get<CaseFile[]>('case-files/GetAllCases')
      .subscribe({
        next: (response: ApiResponse<CaseFile[]>) => {
          
          if (response.success && response.data && response.data.length > 0) {
            
            const mappedData = response.data.map((caseFile: CaseFile) => 
              this.MapCaseFileToTracking(caseFile)
            );
            
            this.trackingData = mappedData;
            this.filteredData = [...mappedData];
            this.totalResults = mappedData.length;
          } else {
            this.trackingData = this.GenerateMockData();
            this.filteredData = [...this.trackingData];
            this.totalResults = this.trackingData.length;
          }
          
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (error: any) => {
          this.trackingData = this.GenerateMockData();
          this.filteredData = [...this.trackingData];
          this.totalResults = this.trackingData.length;
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }

  SearchCases(): void {
    if (!this.searchTerm || this.searchTerm.trim().length === 0) {
      this.filteredData = [...this.trackingData];
      this.totalResults = this.trackingData.length;
      this.currentPage = 1;
      this.cdr.detectChanges();
      return;
    }

    this.loading = true;
    this.cdr.detectChanges();

    this.apiService.Get<CaseFile[]>('case-files/GetCaseBySearch', { search: this.searchTerm })
      .subscribe({
        next: (response: ApiResponse<CaseFile[]>) => {
          
          if (response.success && response.data) {
            console.log('📊 Cantidad de casos:', response.data.length);
            
            response.data.forEach((caseFile, idx) => {
              console.log(`🔍 Caso ${idx} RAW del backend:`, {
                id: caseFile.id,
                caseNumber: caseFile.caseNumber,
                location: caseFile.location,
                observations: caseFile.observations,
                objetoCompleto: caseFile
              });
            });
            
            const mappedData = response.data.map((caseFile: CaseFile) => {
              const mapped = this.MapCaseFileToTracking(caseFile);
              return mapped;
            });
                        
            this.filteredData = mappedData;
            this.totalResults = mappedData.length;
            this.currentPage = 1;
            
            this.cdr.markForCheck();
            this.cdr.detectChanges();
            
          } else {
            console.warn('⚠️ No se encontraron resultados');
            this.filteredData = [];
            this.totalResults = 0;
          }
          
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (error: any) => {
          console.error('❌ Error al buscar casos:', error);
          this.filteredData = [];
          this.totalResults = 0;
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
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

  private GenerateMockData(): TrackingData[] {
    const mockData: TrackingData[] = [];
    const expedientes = ['5820/2025', '5821/2025', '5822/2025', '5823/2025', '5824/2025', '5825/2025', '5826/2025', '5827/2025'];
    
    for (let i = 0; i < expedientes.length; i++) {
      mockData.push({
        expediente: expedientes[i],
        nombreCliente: 'Luis Roberto Varentino Cantu Gonzalez',
        ubicacion: 'LINEA',
        observaciones: 'Efectivo apec...',
        promosPendientes: '-',
        admision: '7/12/2023',
        aclaracionAdmision: '01/02/24',
        contestacion: '22/02/24',
        ampliacion: '12/04/24',
        admisionContestacion: '3/05/24',
        alegatos: 'Alegatos',
        division: '-',
        sentencia: '14/06/24',
        aclaracionSentencia: '15/10/24',
        voluntarios: '25/06/24'
      });
    }
    
    return mockData;
  }

  OnSearchInput(): void {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    if (!this.searchTerm || this.searchTerm.trim().length === 0) {
      this.filteredData = [...this.trackingData];
      this.totalResults = this.trackingData.length;
      this.currentPage = 1;
      this.cdr.detectChanges();
      return;
    }

    if (this.searchTerm.trim().length >= 2) {
      this.searchTimeout = setTimeout(() => {
        this.SearchCases();
      }, 500);
    }
  }

  GetPaginatedData(): TrackingData[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    const paginatedData = this.filteredData.slice(startIndex, endIndex);
    
    console.log('📄 Paginación:', {
      currentPage: this.currentPage,
      itemsPerPage: this.itemsPerPage,
      startIndex,
      endIndex,
      totalItems: this.filteredData.length,
      itemsInPage: paginatedData.length
    });
    
    return paginatedData;
  }

  GoToPage(page: number): void {
    if (page >= 1 && page <= this.GetTotalPages()) {
      this.currentPage = page;
      this.cdr.detectChanges();
    }
  }

  NextPage(): void {
    if (this.currentPage < this.GetTotalPages()) {
      this.currentPage++;
      this.cdr.detectChanges();
    }
  }

  PreviousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.cdr.detectChanges();
    }
  }

  AddNewRecord(): void {
  }

  TrackByExpediente(index: number, item: TrackingData): string {
    return `${index}-${item.expediente}`;
  }

  GetTotalPages(): number {
    return Math.ceil(this.filteredData.length / this.itemsPerPage);
  }

  GetPageNumbers(): number[] {
    const total = this.GetTotalPages();
    return Array.from({ length: total }, (_, i) => i + 1);
  }
}