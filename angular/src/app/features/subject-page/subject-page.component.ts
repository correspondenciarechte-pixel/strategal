import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core'; 
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component';
import { SubjectHeaderComponent } from './components/subject-header/subject-header.component';
import { AuthorityStatsCardComponent } from './components/authority-stats-card/authority-stats-card.component';
import { CaseFileService, SubjectSummary } from '@app/core/services/case-file.service';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';
import { PageHeaderComponent, BreadcrumbItem } from '@app/shared/components/page-header/page-header.component';
import { RoomStatsComponent } from '../../shared/components/room-stats/room-stats.component';


interface DashboardCard {
  title: string;
  description: string;
  route: string;
  queryParams?: Record<string, any>;
}

@Component({
  selector: 'app-subject-page',
  imports: [
    CommonModule,
    NonWorkingCalendarComponent,
    SubjectHeaderComponent, 
    AuthorityStatsCardComponent, 
    RouterLink,
    PageHeaderComponent,
    RoomStatsComponent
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

  get breadcrumbItems(): BreadcrumbItem[] {
    return [
    { label: 'Inicio', route: '/' },
    { label: this.subjectData().name, isActive: true }
  ];
}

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
    
    this.caseFileService.GetSubjectsAndAuthoritiesSummaryAll().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const current = response.data.find((s: SubjectSummary) => 
            Number(s.id) === Number(this.subjectId)
          );
          
          if (current) {
            this.subjectData.set(current);
          } else {
            this.toastService.ShowError(`No se encontró la materia con ID ${this.subjectId}`);
          }
        }
        this.isLoading.set(false);
      },
      error: (error) => {
        this.toastService.ShowError('Error al cargar información de la materia');
        this.isLoading.set(false);
      }
    });
  }

  get combinedCards(): DashboardCard[] {
    const subject = this.subjectData();
    const cards: DashboardCard[] = [];
    
    const infoCards: DashboardCard[] = (subject.authorities || []).map(a => ({
      title: 'Información de Expedientes',
      description: `${a.name}`,
      route: `/subject/${this.subjectId}/authority/${a.id}/cases`,
      queryParams: { authorityId: a.id, authorityName: a.name, subjectName: subject.name },
    }));

    const trackingCards: DashboardCard[] = (subject.authorities || []).map(a => ({
      title: 'Seguimiento de Expedientes',
      description: `${a.name}`,
      route: `/subject/${this.subjectId}/authority/${a.id}/tracking`,
      queryParams: { authorityId: a.id, authorityName: a.name, subjectName: subject.name },
    }));

    return [...cards, ...infoCards, ...trackingCards];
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