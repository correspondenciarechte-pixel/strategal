import { Component, EventEmitter, Output, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CaseFileService, SubjectSummary } from '@app/core/services/case-file.service';
import { ToastService } from '@app/core/services/toast.service';
import { AuthService } from '@app/core/services/auth.service';
import { Router } from '@angular/router';


@Component({
  selector: 'app-cases-card',
  imports: [CommonModule],
  templateUrl: './cases-card.component.html',
  styleUrl: './cases-card.component.scss'
})
export class CasesCardComponent implements OnInit {
  private readonly caseFileService = inject(CaseFileService);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);


  @Output() createCase = new EventEmitter<void>();
  @Output() createTask = new EventEmitter<void>();

  protected readonly subjects = signal<SubjectSummary[]>([]);
  protected readonly isLoading = signal<boolean>(true);

  protected readonly currentUser = this.authService.currentUser;

  ngOnInit(): void {
    this.LoadSubjectsAndAuthorities();
  }

   protected NavigateToSubject(subjectId: number): void {
    if (subjectId) {
      this.router.navigate(['/subject', subjectId]);
    }
  }

  public LoadSubjectsAndAuthorities(): void {
    const currentUser = this.currentUser();
    
    if (!currentUser?.id) {
      this.toastService.ShowError('Usuario no autenticado');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    
    this.caseFileService.GetSubjectsAndAuthoritiesSummary(Number(currentUser.id)).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.subjects.set(response.data);
        }
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error al cargar materias y autoridades:', error);
        this.toastService.ShowError('Error al cargar la información de materias y autoridades');
        this.isLoading.set(false);
      }
    });
  }


  protected GetSubjectsWithData(): SubjectSummary[] {
    return this.subjects().filter(subject => 
      subject.totalCases > 0 || subject.pendingTasksCount > 0
    );
  }

  protected OnCreateCase(): void {
    this.createCase.emit();
  }

  protected OnCreateTask(): void {
    this.createTask.emit();
  }

  }