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
    
    this.caseFileService.GetSubjectsAndAuthoritiesSummaryAll().subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const current = response.data.find((s: SubjectSummary) => 
            Number(s.id) === Number(this.subjectId)
          );
          
          if (current) {
            this.subjectData.set(current);
            // ✅ Actualizar etiqueta del breadcrumb con el nombre de la materia
            const currentUrl = `/subject/${this.subjectId}`;
            this.breadcrumbService.SetCustomLabel(currentUrl, current.name);
            // Cargar tablas de sub-workflows para todas las materias
            this.LoadSubWorkflowTables();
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

    const subWorkflowCards: DashboardCard[] = this.subWorkflowTables().map((table: any) => {
      const queryParams: Record<string, any> = {
        subjectName: subject.name,
        subjectId: this.subjectId,
      };

      if (table.id && table.id > 0) {
        queryParams['tableId'] = table.id;
      }

      if (table.tableName) {
        queryParams['tableName'] = table.tableName;
      }

      // Si la tabla tiene authorityId, agregarlo a los query params
      if (table.authorityId) {
        queryParams['authorityId'] = table.authorityId;
      }

      return {
        title: table.tableName ?? 'Tabla de Sub-workflow',
        description: table.description ?? 'Seguimiento de casos',
        route: '/sub-workflow',
        queryParams,
      };
    });

    return [...cards, ...infoCards, ...trackingCards, ...subWorkflowCards];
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

  private LoadSubWorkflowTables(): void {
    if (this.loadingSubWorkflowTables()) {
      return;
    }

    this.loadingSubWorkflowTables.set(true);
    this.subWorkflowService.GetTables({ subjectId: this.subjectId }).subscribe({
      next: (response) => {
        const allTables = response.success && response.data ? response.data : [];
        const subjectAuthorities = this.subjectData().authorities || [];
        const authorityIds = subjectAuthorities.map(a => a.id);
        
        const filteredTables = allTables.filter((table: any) => {
          if (!table.authorityId) {
            return true;
          }
          return authorityIds.includes(table.authorityId);
        });
        
        this.subWorkflowTables.set(filteredTables);
      },
      error: (error) => {
        console.error('Error cargando tablas de sub-workflows', error);
        this.subWorkflowTables.set([]);
      },
      complete: () => this.loadingSubWorkflowTables.set(false),
    });
  }
}