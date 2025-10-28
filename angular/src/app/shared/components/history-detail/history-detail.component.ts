import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface HistoryDetailData {
  task: {
    id: number;
    title: string;
    assignedBy: string;
    assignedTo?: string | null;
  } | null;
  documents: Array<{
    id: number;
    type: string;
    createdAt: string;
    files: Array<{
      id: number;
      name: string;
      originalFileName?: string;
      version: number;
      url: string;
    }>;
  }>;
  createdAt: string;
}

@Component({
  selector: 'app-history-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './history-detail.component.html',
  styleUrls: ['./history-detail.component.scss']
})
export class HistoryDetailComponent {
  @Input() historyItem: HistoryDetailData | null = null;
  @Input() fileBaseUrl: string = '';

  get latestVersionsWithTypes() {
    if (!this.historyItem?.documents) return [];
    
    const fileMap = new Map<string, any>();
    
    for (const doc of this.historyItem.documents) {
      if (doc.files) {
        for (const file of doc.files) {
          const key = file.originalFileName || file.name;
          const existing = fileMap.get(key);
          
          if (!existing || file.version > existing.version) {
            fileMap.set(key, { ...file, documentType: doc.type });
          }
        }
      }
    }
    
    return Array.from(fileMap.values());
  }

  DownloadFile(fileUrl: string): void {
    const url = encodeURI(`${this.fileBaseUrl}/${fileUrl}`);
    window.open(url, '_blank');
  }

  DecodeName(name: string | undefined): string {
    if (!name) return '';
    try {
      return decodeURIComponent(escape(name));
    } catch {
      return name;
    }
  }
}
