import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component';
import { SubjectHeaderComponent } from './components/subject-header/subject-header.component';
import { AuthorityStatsCardComponent } from './components/authority-stats-card/authority-stats-card.component';
import { CaseFileService, SubjectSummary } from '@app/core/services/case-file.service';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';

interface DashboardCard {
  title: string;
  description: string;
  route: string;
}

@Component({
  selector: 'app-subject-page',
  standalone: true,
  imports: [
    CommonModule,
    NonWorkingCalendarComponent,
    SubjectHeaderComponent,
    AuthorityStatsCardComponent,
    RouterLink
  ],
  templateUrl: './subject-page.component.html',
  styleUrls: ['./subject-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SubjectPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly caseFileService = inject(CaseFileService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly subjectData = signal<SubjectSummary>({
    id: 0,
    name: '',
    totalCases: 0,
    pendingTasksCount: 0,
    authorities: []
  });
  protected readonly isLoading = signal<boolean>(true);
  protected subjectId!: number;
  protected currentUser: any;
  
  protected dashboardCards: DashboardCard[] = [
    {
      title: 'Seguimiento de Expedientes',
      description: 'Lista de casos y expedientes',
      route: '/tracking-board-page'
    },
  ];
  
  ngOnInit(): void {
    this.subjectId = Number(this.route.snapshot.paramMap.get('subjectId'));
    this.currentUser = this.authService.currentUser();
    
    if (!this.currentUser?.id) {
      this.toastService.ShowError('Usuario no autenticado');
      this.isLoading.set(false);
      return;
    }

    this.LoadSubjectData();
  }

  private LoadSubjectData(): void {
    this.isLoading.set(true);
    
    this.caseFileService.GetSubjectsAndAuthoritiesSummary(this.currentUser.id).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const current = response.data.find((s: SubjectSummary) => s.id === this.subjectId);
          if (current) {
            this.subjectData.set(current);
          }
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }
}