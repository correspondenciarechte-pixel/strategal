import { Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CaseFileService, DocumentVersion } from '@app/core/services/case-file.service';
import { ToastService } from '@app/core/services/toast.service';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';

@Component({
  selector: 'app-file-versions',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './file-versions.component.html',
  styleUrls: ['./file-versions.component.scss']
})
export class FileVersionsComponent {
  protected caseFileService = inject(CaseFileService);
  protected toastService = inject(ToastService);

  @Input() caseFileId: number = 0;
  @Input() fileName: string = '';
  @Input() documentId?: number;
  
  protected versions: DocumentVersion[] = [];
  protected isLoading: boolean = false;
  protected baseUrl = environment.apiUrl.replace(/\/api$/, '');

  async LoadVersions(): Promise<void> {
    if (!this.caseFileId || !this.fileName) {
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
}
