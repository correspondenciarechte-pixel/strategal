import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core'; 
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component';
import { SubjectHeaderComponent } from './components/subject-header/subject-header.component';
import { CaseFileService, SubjectSummary } from '@app/core/services/case-file.service';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';
import { BreadcrumbService } from '@app/core/services/breadcrumb.service';
import { SubWorkflowService, SubWorkflowTableSummary } from '@app/core/services/sub-workflow.service';
import { RoomStatsComponent } from '../../shared/components/room-stats/room-stats.component';
import { AuthorityStatsCardComponent } from './components/authority-stats-card/authority-stats-card.component';
import { forkJoin } from 'rxjs';
import { SubjectService, DashboardCard } from '@app/core/services/subject.service';

@Component({
  selector: 'app-subject-page',
  imports: [
    CommonModule,
    NonWorkingCalendarComponent,
    SubjectHeaderComponent, 
    RouterLink,
    PageHeaderComponent,
    BreadcrumbComponent,
    PageContainerComponent,
    RoomStatsComponent,
    AuthorityStatsCardComponent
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
  private readonly router = inject(Router);
  private readonly subWorkflowService = inject(SubWorkflowService);
  private readonly breadcrumbService = inject(BreadcrumbService);
  private readonly subjectService = inject(SubjectService);

  protected readonly subjectData = signal<SubjectSummary>({
    id: 0,
    name: '',
    totalCases: 0,
    pendingTasksCount: 0,
    authorities: []
  });
  protected readonly isLoading = signal<boolean>(true);
  protected readonly subWorkflowTables = signal<SubWorkflowTableSummary[]>([]);
  protected readonly loadingSubWorkflowTables = signal<boolean>(false);
  protected subjectId!: number;
  protected currentUser: any;

  protected dashboardCards: DashboardCard[] = [];

  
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
    
    if (!this.subjectId || isNaN(this.subjectId)) {
      this.toastService.ShowError('ID de materia inválido');
      this.isLoading.set(false);
      return;
    }
    
    forkJoin({
      config: this.subjectService.GetVisibleSubjects(),
      stats: this.caseFileService.GetSubjectsAndAuthoritiesSummaryAll()
    }).subscribe({
      next: ({ config, stats }) => {
        if (stats.success && stats.data) {
          
          const currentStats = stats.data.find((s: SubjectSummary) => 
            Number(s.id) === Number(this.subjectId)
          );

          if (currentStats) {
            let allowedAuthorityIds: number[] = [];

            if (config.success && config.data) {
              const configSubject = (config.data as any[]).find((s: any) => Number(s.id) === Number(this.subjectId));
              
              if (configSubject && configSubject.authorities) {
                allowedAuthorityIds = configSubject.authorities.map((a: any) => Number(a.id));
              }
            }

            const filteredAuthorities = (currentStats.authorities || []).filter(auth => 
              allowedAuthorityIds.includes(Number(auth.id))
            );

            this.subjectData.set({
              ...currentStats,
              authorities: filteredAuthorities
            });

            const currentUrl = `/subject/${this.subjectId}`;
            this.breadcrumbService.SetCustomLabel(currentUrl, currentStats.name);

          } else {
            this.toastService.ShowError(`No se encontró la materia solicitada.`);
          }
        }
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error(error);
        this.toastService.ShowError('Error al cargar datos');
        this.isLoading.set(false);
      }
    });
  }

  get combinedCards(): DashboardCard[] {
    return this.subjectService.GetDashboardCards(
      this.subjectData(), 
      this.subjectId
    );
  }

  public OnSelectAuthority(authorityId: number, authorityName: string): void {
    const subjectName = this.subjectData().name;
    this.router.navigate([
      '/subject',
      this.subjectId,
      'authority',
      authorityId,
      'cases'
    ], { queryParams: { authorityId, authorityName, subjectName } });
  }

}