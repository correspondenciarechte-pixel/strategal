import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { PageHeaderComponent, BreadcrumbItem } from '@app/shared/components/page-header/page-header.component';
import { CaseFileService, CaseFileHistory } from '@app/core/services/case-file.service';
import { ToastService } from '@app/core/services/toast.service';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';
import { FileVersionsComponent } from '@app/shared/components/file-versions/file-versions.component';
import { HistoryDetailComponent, HistoryDetailData } from '@app/shared/components/history-detail/history-detail.component';

@Component({
  selector: 'app-case-file-detail',
  standalone: true,
  imports: [
    CommonModule, 
    PageHeaderComponent, 
    FileVersionsComponent,
    HistoryDetailComponent
  ],
  templateUrl: './case-file-detail.component.html',
  styleUrls: ['./case-file-detail.component.scss']
})
export class CaseFileDetailComponent implements OnInit {
  private readonly caseFileService = inject(CaseFileService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  @ViewChild('versionsModal') versionsModal!: FileVersionsComponent;

  protected readonly historyData = signal<CaseFileHistory | null>(null);
  protected readonly isLoading = signal<boolean>(true);
  protected readonly searchQuery = signal<string>('');
  protected readonly fileBaseUrl: string = environment.apiUrl.replace(/\/api$/, '');
  
  protected selectedHistoryItem: HistoryDetailData | null = null;
  protected readonly showVersionsModal = signal<boolean>(false);
  protected readonly showHistoryDetailModal = signal<boolean>(false);
  protected selectedFileName: string = '';
  protected selectedCaseFileId: number = 0;

  private searchDebounceTimer: any = null;


  get breadcrumbs(): BreadcrumbItem[] {
    const caseNumber = this.historyData()?.caseFile?.caseNumber;
    const caseId = this.historyData()?.caseFile?.id;
    return [
      { label: 'Home', route: '/dashboard', isActive: false },
      { label: 'Seguimiento', route: '/dashboard/tracking-board-page', isActive: false },
      { label: 'Expediente' + (caseNumber ? ' ' + caseNumber : '') + (caseId ? ' ' + caseId : ''), isActive: true }
    ];
  }

  ngOnInit(): void {
    this.LoadCaseFileHistory();
  }

  private async LoadCaseFileHistory(): Promise<void> {
    const caseFileId = this.route.snapshot.paramMap.get('id');
    if (!caseFileId) {
      this.toastService.ShowError('ID de expediente no válido');
      this.router.navigate(['/dashboard']);
      return;
    }

    this.isLoading.set(true);
    try {
      const response = await firstValueFrom(this.caseFileService.GetCaseFileHistory(+caseFileId, this.searchQuery(), this.currentOrder()));
      this.historyData.set(response.data || null);
    } catch (error) {
      this.toastService.ShowError('Error al cargar el historial del expediente');
      this.router.navigate(['/dashboard']);
    } finally {
      this.isLoading.set(false);
    }
  }

  protected OnSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    this.searchQuery.set(value);

    if (this.searchDebounceTimer) {
      clearTimeout(this.searchDebounceTimer);
    }

    this.searchDebounceTimer = setTimeout(() => {
      this.LoadCaseFileHistory();
    }, 800);
  }

  protected currentOrder = signal<'chronological' | 'alphabetical'>('chronological');
  protected OnOrderChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target.value === 'alphabetical' ? 'alphabetical' : 'chronological';
    this.currentOrder.set(value);
    this.LoadCaseFileHistory();
  }

  protected FilterHistoryItems() { // backend ya filtra/ordena
    const data = this.historyData();
    return data?.history || [];
  }
  
  protected GetItemId(item: any): string {
    return item.task?.id ? `task-${item.task.id}` : `no-task-${item.createdAt}`;
  }
  
  protected GetAllFilesFromItem(item: any): any[] {
    const allFiles: any[] = [];
    if (item.documents) {
      item.documents.forEach((doc: any) => {
        if (doc.files) {
          allFiles.push(...doc.files);
        }
      });
    }
    
    const seen = new Map<string, any>();
    allFiles.forEach(file => {
      const key = file.originalFileName || file.name;
      if (!seen.has(key) || file.version > (seen.get(key)?.version || 0)) {
        seen.set(key, file);
      }
    });
    
    return Array.from(seen.values());
  }
  
  protected GetAllFilesRaw(item: any): any[] {
    const allFiles: any[] = [];
    if (item.documents) {
      item.documents.forEach((doc: any) => {
        if (doc.files) {
          allFiles.push(...doc.files);
        }
      });
    }
    return allFiles;
  }
  
  protected HasMultipleVersionsInItem(item: any, originalFileName: string): boolean {
    const allFiles = this.GetAllFilesRaw(item);
    const versions = allFiles.filter(f => (f.originalFileName || f.name) === originalFileName);
    return versions.length > 1;
  }
  

  protected async OpenVersionModal(fileName: string, caseFileId: number): Promise<void> {
    this.selectedFileName = fileName;
    this.selectedCaseFileId = caseFileId;
    
    if (this.versionsModal) {
      this.versionsModal.caseFileId = caseFileId;
      this.versionsModal.fileName = fileName;
      await this.versionsModal.LoadVersions();
    }
    
    this.showVersionsModal.set(true);
  }

  protected CloseVersionsModal(): void {
    this.showVersionsModal.set(false);
  }

  protected OpenHistoryDetailModal(item: any): void {
    this.selectedHistoryItem = item;
    this.showHistoryDetailModal.set(true);
  }

  protected CloseHistoryDetailModal(): void {
    this.showHistoryDetailModal.set(false);
  }

  protected GetFileUrl(fileUrl: string): string {
    return encodeURI(`${this.fileBaseUrl}/${fileUrl}`);
  }

  protected DecodeName(name: string | undefined): string {
    if (!name) return '';
    try {
      return decodeURIComponent(escape(name));
    } catch {
      return name;
    }
  }

}
