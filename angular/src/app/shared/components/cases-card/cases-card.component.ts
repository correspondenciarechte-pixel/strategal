import { Component, EventEmitter, Output, OnInit, inject, signal, computed } from '@angular/core';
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
  protected readonly currentPage = signal<number>(0);
  protected readonly cardsPerPage = 6;

  protected readonly currentUser = this.authService.currentUser;
  
  protected get canCreateTasks(): boolean {
    const role = this.authService.userRole();
    return role !== 'Auxiliar jurídico';
  }

  protected readonly totalPages = computed(() => {
    const totalCards = this.GetSubjectsWithData().length;
    return Math.ceil(totalCards / this.cardsPerPage);
  });

  protected readonly hasMoreCards = computed(() => {
    return this.GetSubjectsWithData().length > this.cardsPerPage;
  });

  protected readonly visibleCards = computed(() => {
    const allCards = this.GetSubjectsWithData();
    const startIndex = this.currentPage() * this.cardsPerPage;
    const endIndex = startIndex + this.cardsPerPage;
    return allCards.slice(startIndex, endIndex);
  });

  protected readonly canGoPrevious = computed(() => {
    return this.currentPage() > 0;
  });

  protected readonly canGoNext = computed(() => {
    return this.currentPage() < this.totalPages() - 1;
  });

  protected goToPrevious(): void {
    if (this.canGoPrevious()) {
      this.currentPage.set(this.currentPage() - 1);
    }
  }

  protected goToNext(): void {
    if (this.canGoNext()) {
      this.currentPage.set(this.currentPage() + 1);
    }
  }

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
          this.currentPage.set(0); // Resetear a la primera página cuando se cargan nuevos datos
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
    if (!this.canCreateTasks) {
      this.toastService.ShowError('No tienes permisos para crear tareas.');
      return;
    }
    this.createTask.emit();
  }

  }