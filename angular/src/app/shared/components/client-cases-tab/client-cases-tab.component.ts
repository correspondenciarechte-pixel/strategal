import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CaseFileService, ClientCaseFileCard } from '@app/core/services/case-file.service';
import { CaseFormsComponent } from '@app/shared/components/case-forms/case-forms.component';
import { AuthService } from '@app/core/services/auth.service';
import { UserRole } from '@app/core/models/user.model';

@Component({
  selector: 'app-client-cases-tab',
  standalone: true,
  imports: [CommonModule, RouterLink, CaseFormsComponent],
  templateUrl: './client-cases-tab.component.html',
  styleUrls: ['./client-cases-tab.component.scss']
})
export class ClientCasesTabComponent implements OnInit {
  @Input() clientId!: number;
  @Input() clientName: string = '';

  private readonly caseFileService = inject(CaseFileService);
  private readonly authService = inject(AuthService);

  protected readonly isLoading = signal<boolean>(true);
  protected readonly caseFiles = signal<ClientCaseFileCard[]>([]);
  protected showEditModal = signal<boolean>(false);
  protected selectedCaseFileId = signal<number | undefined>(undefined);

  GetTopAccessLevel(lawyers: ClientCaseFileCard['lawyers'] | undefined): number {
    if (!lawyers || lawyers.length === 0) return -1;
    return Math.max(...lawyers.map(l => l.accessLevel ?? 0));
  }

  ngOnInit(): void {
    this.GetCaseFilesByClient();
  }
  
  GetCaseFilesByClient(): void {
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

  OpenEditModal(caseFileId: number): void {
    this.selectedCaseFileId.set(caseFileId);
    this.showEditModal.set(true);
  }

  OnCaseUpdated(): void {
    this.showEditModal.set(false);
    this.selectedCaseFileId.set(undefined);
    this.GetCaseFilesByClient();
  }

  CanEditCaseFiles(): boolean {
    const currentUser = this.authService.GetCurrentUser();
    if (!currentUser) return false;

    const allowedRoles: UserRole[] = ['Gerente', 'Abogado'];
    
    return allowedRoles.includes(currentUser.role);
  }
}