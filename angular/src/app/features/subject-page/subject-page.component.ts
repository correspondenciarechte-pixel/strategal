import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component';
import { SubjectDashboardComponent } from './components/subject-dashboard/subject-dashboard.component';
import { CaseFileService, SubjectSummary } from '@app/core/services/case-file.service';
import { AuthService } from '@app/core/services/auth.service';
import { ToastService } from '@app/core/services/toast.service';

@Component({
  selector: 'app-subject-page',
  standalone: true,
  imports: [
    CommonModule,
    NonWorkingCalendarComponent,
    SubjectDashboardComponent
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

  protected readonly subjectData = signal<SubjectSummary | null>(null);
  protected readonly isLoading = signal<boolean>(true);
  protected subjectId!: number;
  
  ngOnInit(): void {
    this.subjectId = Number(this.route.snapshot.paramMap.get('subjectId'));
    this.LoadSubjectData();
  }

  private LoadSubjectData(): void {
    const currentUser = this.authService.currentUser();
    
    if (!currentUser?.id) {
      this.toastService.ShowError('Usuario no autenticado');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    
    this.caseFileService.GetSubjectsAndAuthoritiesSummary(Number(currentUser.id)).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          const subject = response.data.find(s => s.id === this.subjectId);
          if (subject) {
            this.subjectData.set(subject);
          } else {
            this.toastService.ShowError('Materia no encontrada');
          }
        }
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error al cargar datos de la materia:', error);
        this.toastService.ShowError('Error al cargar la información de la materia');
        this.isLoading.set(false);
      }
    });
  }

  protected OnAuthoritySelected(authorityId: number): void {
    console.log('Autoridad seleccionada:', authorityId);
  }
}
