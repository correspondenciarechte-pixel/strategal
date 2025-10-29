import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HistoryItem, HistoryTask, DocumentInfo } from '@app/core/services/case-file.service';

export interface HistoryDetailData extends HistoryItem {
  task: HistoryTask | null;
  documents: DocumentInfo[];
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
      if (doc.file) {
        const key = doc.file.originalFileName || doc.file.name;
        const existing = fileMap.get(key);
        
        if (!existing || doc.version > existing.version) {
          fileMap.set(key, doc.file);
        }
      }
    }
    
    const result = Array.from(fileMap.values());
    console.log(result, 'result');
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
