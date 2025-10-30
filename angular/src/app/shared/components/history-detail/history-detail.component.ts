import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HistoryItem, HistoryTask, DocumentInfo } from '@app/core/services/case-file.service';

export interface HistoryDetailData extends HistoryItem {
  task: HistoryTask | null;
  documents: DocumentInfo[];
  createdAt: string;
  dueDate?: string;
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
      if (doc.file) {
        const type = (doc.file.documentType || '').toString().toLowerCase();
        const name = doc.file.originalFileName || doc.file.name;
        const key = `${type}|${name}`;
        const existing = fileMap.get(key);

        const currentDate = new Date(doc.createdAt || doc.file.createdAt || 0).getTime();
        const existingDate = existing ? new Date(existing.createdAt || 0).getTime() : -1;

        if (!existing || currentDate > existingDate) {
          fileMap.set(key, { ...doc.file, createdAt: doc.createdAt || doc.file.createdAt });
        }
      }
    }
    
    const result = Array.from(fileMap.values());
    return result;
  }

  OpenFile(fileUrl: string): void {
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
