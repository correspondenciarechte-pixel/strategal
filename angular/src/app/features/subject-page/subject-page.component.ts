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
import { ImpiTrackingService, ImpiTrackingTableSummary } from '@app/core/services/impi-tracking.service';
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
  private readonly impiTrackingService = inject(ImpiTrackingService);

  protected readonly subjectData = signal<SubjectSummary>({
    id: 0,
    name: '',
    totalCases: 0,
    pendingTasksCount: 0,
    authorities: []
  });
  protected readonly isLoading = signal<boolean>(true);
  protected readonly impiTables = signal<ImpiTrackingTableSummary[]>([]);
  protected readonly loadingImpiTables = signal<boolean>(false);
  protected subjectId!: number;
  protected currentUser: any;

  get breadcrumbItems(): BreadcrumbItem[] {
    const crumbs: BreadcrumbItem[] = [
      { label: 'Inicio', route: '/dashboard', isActive: false },
      { label: this.subjectData().name || 'Materia', isActive: true },
    ];
    return crumbs;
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
            if (this.IsImpiSubject(current.name)) {
              this.LoadImpiTrackingTables();
            } else {
              this.impiTables.set([]);
            }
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
    const isImpi = this.IsImpiSubject(subject.name);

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

    const impiCards: DashboardCard[] = isImpi
      ? this.impiTables().map((table) => {
          const queryParams: Record<string, any> = {
            subjectName: subject.name,
          };

          if (table.id && table.id > 0) {
            queryParams['tableId'] = table.id;
          }

          if (table.tableName) {
            queryParams['tableName'] = table.tableName;
          }

          return {
            title: table.tableName ?? 'Tabla IMPI',
            description: table.description ?? 'Seguimiento de casos IMPI',
            route: '/impi-tracking',
            queryParams,
          };
        })
      : [];

    return [...cards, ...infoCards, ...trackingCards, ...impiCards];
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

  private IsImpiSubject(subjectName: string | undefined): boolean {
    if (!subjectName) {
      return false;
    }

    const normalized = subjectName.trim().toLowerCase();
    return normalized.includes('impi') || normalized === 'propiedad intelectual';
  }

  private LoadImpiTrackingTables(): void {
    if (this.loadingImpiTables()) {
      return;
    }

    this.loadingImpiTables.set(true);
    this.impiTrackingService.GetTables().subscribe({
      next: (response) => {
        this.impiTables.set(response.success && response.data ? response.data : []);
      },
      error: (error) => {
        console.error('Error cargando tablas IMPI', error);
        this.impiTables.set([]);
      },
      complete: () => this.loadingImpiTables.set(false),
    });
  }
}