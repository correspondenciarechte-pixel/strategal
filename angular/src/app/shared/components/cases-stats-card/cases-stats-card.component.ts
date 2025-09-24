// ✅ Jarabesoft Standard: Professional Cases Statistics Card Component
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { CaseFileService, DashboardCounts } from '@app/core/services/case-file.service';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';

interface CaseStats {
  totalCases: number;
  pendingCases: number;
  activeCases: number;
}

@Component({
  selector: 'app-cases-stats-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cases-stats-card.component.html',
  styleUrls: ['./cases-stats-card.component.scss']
})
export class CasesStatsCardComponent implements OnInit {
  private readonly caseFileService = inject(CaseFileService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly cdr = inject(ChangeDetectorRef);
  private currentUser = this.authService.GetCurrentUser();

  protected stats: CaseStats = {
    totalCases: 0,
    pendingCases: 0,
    activeCases: 0,
  };

  ngOnInit(): void {
    this.LoadStats();
  }

  private LoadStats(): void {
    if (!this.currentUser?.id) {
      this.toastService.ShowError('Usuario no encontrado');
      return;
    }
    
    this.caseFileService.GetDashboardCounts(Number(this.currentUser.id)).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.ProcessDashboardData(response.data);
        }
      },
      error: (error) => {
        console.error('Error cargando estadísticas del dashboard:', error);
        this.toastService.ShowError('Error al cargar las estadísticas');
      }
    });
  }

  private ProcessDashboardData(data: DashboardCounts): void {
    this.stats = {
      totalCases: data.totalCases,
      pendingCases: data.pendingTasks,
      activeCases: data.totalCases,
    };
    this.cdr.detectChanges();
  }

}
