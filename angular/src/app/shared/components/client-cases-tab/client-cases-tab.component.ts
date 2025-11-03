import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CaseFileService, ClientCaseFileCard } from '@app/core/services/case-file.service';

@Component({
  selector: 'app-client-cases-tab',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './client-cases-tab.component.html',
  styleUrls: ['./client-cases-tab.component.scss']
})
export class ClientCasesTabComponent implements OnInit {
  @Input() clientId!: number;
  @Input() clientName: string = '';

  private readonly caseFileService = inject(CaseFileService);

  protected readonly isLoading = signal<boolean>(true);
  protected readonly caseFiles = signal<ClientCaseFileCard[]>([]);

  GetTopAccessLevel(lawyers: ClientCaseFileCard['lawyers'] | undefined): number {
    if (!lawyers || lawyers.length === 0) return -1;
    return Math.max(...lawyers.map(l => l.accessLevel ?? 0));
  }

  ngOnInit(): void {
    this.GetCaseFilesByClient();
  }
  
  GetCaseFilesByClient(){
    if (!this.clientId) {
      this.isLoading.set(false);
      return;
    }
    this.caseFileService.GetClientCaseFiles(this.clientId).subscribe({
      next: (resp) => {
        this.caseFiles.set(resp.data || []);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading client case files:', error);
        this.caseFiles.set([]);
        this.isLoading.set(false);
      }
    });
  }
  
}


