import { Component, inject, OnInit, signal, ViewChild, ChangeDetectorRef, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';
import { CaseFileService, CaseFileHistory } from '@app/core/services/case-file.service';
import { ToastService } from '@app/core/services/toast.service';
import { AuthService } from '@app/core/services/auth.service';
import { ApiService } from '@app/core/services/api.service';
import { BreadcrumbService } from '@app/core/services/breadcrumb.service';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';
import { FileVersionsComponent } from '@app/shared/components/file-versions/file-versions.component';
import { ClientCasesTabComponent } from '@app/shared/components/client-cases-tab/client-cases-tab.component';
import { HistoryDetailComponent, HistoryDetailData } from '@app/shared/components/history-detail/history-detail.component';
import { FormsModule } from '@angular/forms';
import { decodeFileName } from '@app/core/utils/encoding.utils';

@Component({
  selector: 'app-case-file-detail',
  standalone: true,
  imports: [
    CommonModule,
    PageHeaderComponent,
    BreadcrumbComponent,
    PageContainerComponent,
    FileVersionsComponent,
    HistoryDetailComponent,
    ClientCasesTabComponent,
    FormsModule
  ],
  templateUrl: './case-file-detail.component.html',
  styleUrls: ['./case-file-detail.component.scss']
})
export class CaseFileDetailComponent implements OnInit {
  private readonly caseFileService = inject(CaseFileService);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly apiService = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly breadcrumbService = inject(BreadcrumbService);

  @ViewChild('versionsModal') versionsModal!: FileVersionsComponent;

  protected readonly historyData = signal<CaseFileHistory | null>(null);
  protected readonly isLoading = signal<boolean>(true);
  protected readonly searchQuery = signal<string>('');
  protected readonly currentPage = signal<number>(1);
  protected readonly pageSize = signal<number>(10);
  protected readonly pageSizeOptions = [5, 10, 20, 50];
  protected readonly totalPages = signal<number>(1);
  protected readonly totalResults = signal<number>(0);
  protected readonly fileBaseUrl: string = environment.apiUrl.replace(/\/api$/, '');
  protected authorityName = signal<string>('');
  protected authorityId = signal<number | null>(null);
  protected subjectId = signal<number | null>(null);
  protected subjectName = signal<string>('');
  protected clientName = signal<string>('');
  protected clientId = signal<number | null>(null);
  protected caseNumber = signal<string>('');
  protected activeTab = signal<'history' | 'client'>('history');

  protected selectedHistoryItem: HistoryDetailData | null = null;
  protected readonly showVersionsModal = signal<boolean>(false);
  protected readonly showHistoryDetailModal = signal<boolean>(false);
  protected selectedFileName: string = '';
  protected selectedCaseFileId: number = 0;
  protected rooms: any[] = [];
  protected selectedRoomId: number | null = null;
  protected currentRoomId: number | null = null;
  protected canChangeRoom = signal<boolean>(false);
  protected readonly isUploading = signal<boolean>(false);

  private searchDebounceTimer: any = null;


  ngOnInit() {
    const qp = this.route.snapshot.queryParamMap;
    const authorityIdQP = qp.get('authorityId');
    const authorityNameQP = qp.get('authorityName');
    const subjectNameQP = qp.get('subjectName');
    const clientName = qp.get('clientName');
    const clientIdParam = qp.get('clientId');
    const tab = qp.get('tab');

    if (authorityIdQP) this.authorityId.set(Number(authorityIdQP));
    if (authorityNameQP) this.authorityName.set(authorityNameQP);
    if (subjectNameQP) this.subjectName.set(subjectNameQP);
    if (clientName) this.clientName.set(clientName);
    if (tab === 'client') this.activeTab.set('client');
    if (clientIdParam) this.clientId.set(+clientIdParam);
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
      const response = await firstValueFrom(this.caseFileService.GetCaseFileHistory(
        +caseFileId,
        this.searchQuery(),
        this.currentOrder(),
        this.currentPage(),
        this.pageSize()
      ));
      this.historyData.set(response.data || null);
      const meta: any = (response.data as any)?.meta;
      if (meta) {
        this.totalPages.set(meta.totalPages || 1);
        this.totalResults.set(meta.total || (response.data?.history?.length || 0));
      } else {
        this.totalPages.set(1);
        this.totalResults.set(response.data?.history?.length || 0);
      }

      if (response.data?.caseFile?.caseNumber) {
        this.caseNumber.set(response.data.caseFile.caseNumber);
      }

      const basic = await firstValueFrom(this.caseFileService.GetCaseFileById(+caseFileId));
      const cf = basic.data as any;

      if (cf?.client?.name) this.clientName.set(cf.client.name);
      if (cf?.client?.id) this.clientId.set(cf.client.id);
      if (cf?.authority?.name) this.authorityName.set(cf.authority.name);
      if (cf?.authority?.id) this.authorityId.set(cf.authority.id);
      if (cf?.subject?.id) this.subjectId.set(cf.subject.id);
      if (cf?.subject?.name) this.subjectName.set(cf.subject.name);
      if (cf?.caseNumber) this.caseNumber.set(cf.caseNumber);
      if (cf?.room?.id) this.currentRoomId = cf.room.id;
      this.selectedRoomId = cf?.room?.id || null;

      // ✅ Actualizar etiquetas de breadcrumbs con información del expediente
      const currentUrl = `/case-file/${caseFileId}`;
      if (this.caseNumber()) {
        this.breadcrumbService.SetCustomLabel(currentUrl, `Expediente ${this.caseNumber()}`);
      }
      if (this.subjectName() && this.subjectId()) {
        this.breadcrumbService.SetCustomLabel(`/subject/${this.subjectId()}`, this.subjectName());
      }
      if (this.authorityName() && this.authorityId()) {
        this.breadcrumbService.SetCustomLabel(`/subject/${this.subjectId()}/authority/${this.authorityId()}/tracking`, this.authorityName());
      }

      this.CheckCanChangeRoom();
      if (this.canChangeRoom() && cf?.subject?.id) {
        this.LoadRooms(cf.subject.id);
      }

      this.cdr.detectChanges();
    } catch (error) {
      this.toastService.ShowError('Error al cargar el historial del expediente');
      this.router.navigate(['/dashboard']);
    } finally {
      this.isLoading.set(false);
    }
  }

  protected OnVersionsModalFileDeleted(): void {
    this.CloseVersionsModal();
    this.LoadCaseFileHistory();
  }

  protected OnSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    this.searchQuery.set(value);

    if (this.searchDebounceTimer) {
      clearTimeout(this.searchDebounceTimer);
    }

    this.searchDebounceTimer = setTimeout(() => {
      this.currentPage.set(1);
      this.LoadCaseFileHistory();
    }, 800);
  }

  protected currentOrder = signal<'chronological' | 'alphabetical'>('chronological');
  protected OnOrderChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target.value === 'alphabetical' ? 'alphabetical' : 'chronological';
    this.currentOrder.set(value);
    this.currentPage.set(1);
    this.LoadCaseFileHistory();
  }

  protected GoToPage(page: number): void {
    const p = Math.max(1, Math.min(page, this.totalPages()));
    if (p === this.currentPage()) return;
    this.currentPage.set(p);
    this.LoadCaseFileHistory();
  }

  protected PreviousPage(): void {
    this.GoToPage(this.currentPage() - 1);
  }

  protected NextPage(): void {
    this.GoToPage(this.currentPage() + 1);
  }

  protected GetStartIndex(): number {
    const total = this.totalResults();
    if (!total) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  }

  protected GetEndIndex(): number {
    return Math.min(this.currentPage() * this.pageSize(), this.totalResults());
  }

  protected OnPageSizeChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const size = parseInt(target.value, 10);
    if (!isNaN(size) && size > 0) {
      this.pageSize.set(size);
      this.currentPage.set(1);
      this.LoadCaseFileHistory();
    }
  }

  protected FilterHistoryItems() {
    const data = this.historyData();
    console.log(data);
    return data?.history || [];
  }

  protected GetItemId(item: any): string {
    return item.task?.id ? `task-${item.task.id}` : `no-task-${item.createdAt}`;
  }

  protected GetAllFilesFromItem(item: any): any[] {
    const allFiles: any[] = [];
    if (item.documents) {
      item.documents.forEach((doc: any) => {
        if (doc.file) {
          allFiles.push({
            ...doc.file,
            documentId: doc.id
          });
        }
      });
    }

    const seen = new Map<string, any>();
    allFiles.forEach(file => {
      const key = this.GetFileGroupKey(file);
      const existing = seen.get(key);
      if (!existing) {
        seen.set(key, file);
      } else {
        const a = new Date(existing.createdAt || 0).getTime();
        const b = new Date(file.createdAt || 0).getTime();
        if (b > a) seen.set(key, file);
      }
    });

    return Array.from(seen.values());
  }

  protected GetAllFilesRaw(item: any): any[] {
    const allFiles: any[] = [];
    if (item.documents) {
      item.documents.forEach((doc: any) => {
        if (doc.file) {
          allFiles.push(doc.file);
        }
      });
    }
    return allFiles;
  }

  protected GetFileKey(file: any): string {
    return (file?.originalFileName || file?.name || '').toString();
  }

  protected GetFileGroupKey(file: any): string {
    const type = (file?.documentType || '').toString().toLowerCase();
    return `${type}|${this.GetFileKey(file)}`;
  }

  protected GetDisplayFileName(file: any): string {
    const base = this.GetFileKey(file);
    return this.DecodeName(base);
  }

  protected HasMultipleVersionsInItem(item: any, groupKey: string): boolean {
    const allFiles = this.GetAllFilesRaw(item);
    const versions = allFiles.filter(f => this.GetFileGroupKey(f) === groupKey);
    return versions.length > 1;
  }

  protected IsTrackingItem(item: any): boolean {
    const files = this.GetAllFilesRaw(item);
    return files.some(f => (f.documentType || '').toLowerCase() === 'seguimiento');
  }


  protected async OpenVersionModal(fileName: string, caseFileId: number, documentId?: number): Promise<void> {
    this.selectedFileName = fileName;
    this.selectedCaseFileId = caseFileId;

    if (this.versionsModal) {
      this.versionsModal.caseFileId = caseFileId;
      this.versionsModal.fileName = fileName;
      this.versionsModal.documentId = documentId;
      await this.versionsModal.LoadVersions();
    }

    this.showVersionsModal.set(true);
  }

  protected CloseVersionsModal(): void {
    this.showVersionsModal.set(false);
  }

  protected OnFileClick(item: any, file: any, caseFileId: number, event: MouseEvent): void {
    event.preventDefault();
    // Usar documentId si está disponible, de lo contrario usar file.id
    const documentId = file.documentId || file.id;
    this.OpenVersionModal(this.GetFileKey(file), caseFileId, documentId);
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
    return decodeFileName(name);
  }

  private CheckCanChangeRoom(): void {
    const userRole = this.authService.userRole();
    const allowedRoles = ['Abogado', 'Gerente', 'Socio'];
    const canChange = allowedRoles.includes(userRole);
    this.canChangeRoom.set(canChange);
  }

  private LoadRooms(subjectId: number): void {
    this.apiService.Get<any[]>(`rooms/subject/${subjectId}`).subscribe({
      next: (response) => {
        this.rooms = Array.isArray(response.data) ? response.data : [];
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Error cargando salas:', error);
        this.rooms = [];
        this.cdr.detectChanges();
      }
    });
  }

  protected OnRoomChange(): void {
    const caseFileId = this.route.snapshot.paramMap.get('id');
    if (!caseFileId) {
      this.toastService.ShowError('ID de expediente no válido');
      return;
    }

    if (this.selectedRoomId === this.currentRoomId) {
      return;
    }

    this.apiService.Patch<any>(`case-files/UpdateRoom/${caseFileId}`, { roomId: this.selectedRoomId }).subscribe({
      next: (response) => {
        if (response.success) {
          this.currentRoomId = this.selectedRoomId;
          this.toastService.ShowSuccess('Sala actualizada correctamente');
          this.LoadCaseFileHistory();
        } else {
          this.toastService.ShowError('Error al actualizar la sala');
          this.selectedRoomId = this.currentRoomId;
        }
      },
      error: (error) => {
        console.error('Error actualizando sala:', error);
        this.toastService.ShowError('Error al actualizar la sala');
        this.selectedRoomId = this.currentRoomId;
      }
    });
  }

  protected OnUploadFileClick(): void {
    const fileInput = document.getElementById('file-input-history') as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  }

  protected OnUploadFolderClick(): void {
    const folderInput = document.getElementById('folder-input-history') as HTMLInputElement;
    if (folderInput) {
      folderInput.click();
    }
  }

  protected OnFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const files = Array.from(input.files);
      this.UploadDocuments(files);
    }
    input.value = '';
  }

  protected OnFolderSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const files = Array.from(input.files);

      // Intentar extraer el nombre de la carpeta de la ruta relativa
      let folderName: string | undefined;
      const firstFile = files[0] as any;
      if (firstFile.webkitRelativePath) {
        const pathParts = firstFile.webkitRelativePath.split('/');
        if (pathParts.length > 1) {
          folderName = pathParts[0];
        }
      }

      this.UploadDocuments(files, folderName);
    }
    input.value = '';
  }

  private UploadDocuments(files: File[], folderName?: string): void {
    const caseFileId = this.route.snapshot.paramMap.get('id');
    if (!caseFileId) {
      this.toastService.ShowError('ID de expediente no válido');
      return;
    }

    if (files.length === 0) {
      this.toastService.ShowError('No se seleccionaron archivos');
      return;
    }

    this.isUploading.set(true);
    const additionalData = folderName ? { folderName } : undefined;

    this.apiService.UploadFiles<any>(`case-files/${caseFileId}/upload-documents`, files, additionalData)
      .subscribe({
        next: (response) => {
          if (response.success) {
            const count = files.length;
            const message = folderName
              ? `Carpeta "${folderName}" (${count} archivos) agregada exitosamente`
              : `${count} documento(s) agregado(s) al expediente exitosamente`;

            this.toastService.ShowSuccess(message);
            this.LoadCaseFileHistory();
          } else {
            this.toastService.ShowError('Error al subir los documentos');
          }
          this.isUploading.set(false);
        },
        error: (error) => {
          console.error('Error al subir documentos:', error);
          this.toastService.ShowError('Error al subir los documentos');
          this.isUploading.set(false);
        }
      });
  }

}
