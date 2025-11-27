import { Component, inject, Input, OnInit, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseFileService, DocumentVersion } from '@app/core/services/case-file.service';
import { ToastService } from '@app/core/services/toast.service';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';
import { RoleService } from '@app/core/services/role.service';
import { FileContentService} from '@app/core/services/file-content.service';

@Component({
  selector: 'app-file-versions',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './file-versions.component.html',
  styleUrls: ['./file-versions.component.scss']
})
export class FileVersionsComponent implements OnInit {
  protected caseFileService = inject(CaseFileService);
  protected toastService = inject(ToastService);
  
  protected roleService = inject(RoleService);
  protected filesService = inject(FileContentService);
  protected cdr = inject(ChangeDetectorRef);

  @Input() caseFileId: number = 0;
  @Input() fileName: string = '';
  @Input() documentId?: number;
  
  @Output() fileDeleted = new EventEmitter<void>();

  public CanUserHardDelete: boolean = false;
  
  protected versions: DocumentVersion[] = [];
  protected isLoading: boolean = false;
  protected baseUrl = environment.apiUrl.replace(/\/api$/, '');

  ngOnInit(): void {
  this.CanUserHardDelete = this.roleService.isAdminOrHigher();
    
    this.LoadVersions();
  }

  async LoadVersions(): Promise<void> {
    if (!this.caseFileId) {
      return;
    }
    
    if (!this.documentId && !this.fileName) {
      return;
    }
    
    this.isLoading = true;
    try {
      const response = await firstValueFrom(
        this.documentId
          ? this.caseFileService.GetFileVersionsById(this.caseFileId, this.documentId)
          : this.caseFileService.GetFileVersions(this.caseFileId, this.fileName)
      );
      this.versions = response.data || [];
    } catch (error) {
      this.toastService.ShowError('Error al cargar las versiones del archivo');
      this.versions = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  DownloadVersion(file: DocumentVersion): void {
    const fileUrl = encodeURI(`${this.baseUrl}/${file.file.url}`);
    window.open(fileUrl, '_blank');
  }

  DecodeName(name: string | undefined): string {
    if (!name) return '';
    try {
      return decodeURIComponent(escape(name));
    } catch {
      return name;
    }
  }

  GetUploadedBy(uploadedBy: any): string {
    if (!uploadedBy) return 'Sin información';
    if (typeof uploadedBy === 'string') return uploadedBy;
    if (typeof uploadedBy === 'object' && uploadedBy.firstName && uploadedBy.lastName) return `${uploadedBy.firstName} ${uploadedBy.lastName}`;
    return 'Sin información';
  }

  RequestFileDelete(versionToDelete: DocumentVersion, event: MouseEvent): void {
    event.stopPropagation();
    
    const confirmation = confirm(
      `ADVERTENCIA:\n\n` +
      `Estás a punto de eliminar permanentemente el archivo: "${versionToDelete.file.originalFileName}".\n\n` +
      `Esta acción es irreversible y borrará el archivo (versión V${versionToDelete.version}).\n\n` +
      `¿Estás seguro de que deseas continuar?`
    );

    if (confirmation) {
      this.ExecuteDelete(versionToDelete);
    }
  }

  private ExecuteDelete(versionToDelete: DocumentVersion): void {
    const fileId = versionToDelete.file.id;

    this.filesService.DeleteFile(fileId).subscribe({
      next: (response) => {
        this.versions = this.versions.filter(v => v.id !== versionToDelete.id);
        
        const message = response.message || 'Archivo eliminado permanentemente';
        this.toastService.ShowSuccess(message, 'Éxito');
        
        this.fileDeleted.emit();
      },
      error: (err) => {
        const message = err.error?.message || err.message || 'No se pudo eliminar el archivo';
        this.toastService.ShowError(message, 'Error de Eliminación');
      }
    });
  }
}
