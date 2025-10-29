import { Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component';
import { CaseFileService, SubjectSummary, AuthoritySummary } from '../../core/services/case-file.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { AuthService } from '../../core/services/auth.service';

interface DashboardCard {
  title: string;
  description: string;
  route: string;
  queryParams?: Record<string, any>;
}

@Component({
  selector: 'app-subject-page',
  standalone: true,
  imports: [
    CommonModule,
    NonWorkingCalendarComponent,
    RouterLink,
    PageHeaderComponent
  ],
  templateUrl: './subject-page.component.html',
  styleUrls: ['./subject-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SubjectPageComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly caseFileService = inject(CaseFileService);
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);

  protected subjectId!: number;
  protected isLoading: boolean = true;
  protected subjectName: string | undefined = '';
  protected headerBreadcrumbs = [
    { label: 'Home', route: '/' },
    { label: this.subjectName || 'Materia', isActive: true }
  ];
  protected authorities: AuthoritySummary[] = [];

  
  protected dashboardCards: DashboardCard[] = [
    {
      title: 'Seguimiento de Expedientes',
      description: 'Lista de casos y expedientes',
      route: '/tracking-board-page'
    },
  ];

  get combinedCards(): DashboardCard[] {
    const authorityCards: DashboardCard[] = (this.authorities || []).map(a => ({
      title: `${a.name} Información de Expedientes`,
      description: `Documentos relacionados por expediente • ${a.casesCount} casos • ${a.pendingTasksCount} pendientes`,
      route: `/subject/${this.subjectId}/authority/${a.id}/cases`,
      queryParams: { authorityName: a.name }
    }));
    return [...this.dashboardCards, ...authorityCards];
  }
  
  ngOnInit(): void {
    this.subjectId = Number(this.route.snapshot.paramMap.get('subjectId'));
    if (isNaN(this.subjectId)) {
        console.error("Invalid Subject ID in route.");
        this.isLoading = false;
        return;
    }
    this.LoadSubjectData();
  }

  private LoadSubjectData(): void {
    this.isLoading = true;
    this.cdr.detectChanges();
    const currentUser = this.authService.GetCurrentUser()!;
    if (!currentUser) {}
    const currentUserId: number = currentUser.id; 

    this.caseFileService.GetSubjectsAndAuthoritiesSummary(currentUserId).subscribe({
      next: (response) => {
          if (response.success && response.data) {
             const currentSubject = response.data.find(s => s.id === this.subjectId);
             if (currentSubject) {
                this.subjectName = currentSubject.name;
                this.authorities = currentSubject.authorities;
             } else { this.authorities = []; }
          } else { this.authorities = []; }
          this.isLoading = false;
          this.cdr.detectChanges();
      },
      error: (err) => {}
    });
  }

  public OnSelectAuthority(authorityId: number, authorityName: string): void {
    this.router.navigate([
        '/subject',
        this.subjectId,
        'authority',
        authorityId,
        'cases'
    ], {
      queryParams: { authorityName }
    });
  }
}