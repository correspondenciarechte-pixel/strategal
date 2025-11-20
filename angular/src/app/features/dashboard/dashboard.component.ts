import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, ViewChild } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { ToastService } from '@app/core/services/toast.service';
import { NotificationCardComponent } from '@app/shared/components/notification-card/notification-card.component';
import { CasesStatsCardComponent } from '@app/shared/components/cases-stats-card/cases-stats-card.component';
import { CasesCardComponent } from '@app/shared/components/cases-card/cases-card.component';
import { CaseFormsComponent } from '@app/shared/components/case-forms/case-forms.component';
import { TaskService } from '@app/core/services/task.service';
import { Task } from '@app/core/models/task.model';
import { TaskListComponent } from '../task/task-list/task-list.component';
import { TaskcardComponent } from '@app/shared/components/taskcard/taskcard.component';
import { TaskTemplatePageComponent } from '../task/task-template-page/task-template-page.component';

@Component({
    selector: 'app-dashboard',
    imports: [CommonModule, TaskListComponent, RouterModule, NotificationCardComponent, CasesStatsCardComponent, CasesCardComponent, CaseFormsComponent, TaskcardComponent],
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {

    private readonly toastService = inject(ToastService);
    private readonly taskService = inject(TaskService);
    private readonly router = inject(Router);

    @ViewChild(CasesCardComponent) private casesCard!: CasesCardComponent;
    @ViewChild(CasesStatsCardComponent) private casesStatsCard!: CasesStatsCardComponent;
    @ViewChild(NotificationCardComponent) private notificationCard!: NotificationCardComponent;
    @ViewChild(TaskListComponent) private taskList!: TaskListComponent;

    protected showCreateCaseModal: boolean = false;
    protected showCreateTaskModal: boolean = false;

    ngOnInit(): void {
    }

    protected OnCreateCase(): void {
        this.showCreateCaseModal = true;
    }

    protected OnCreateTask(): void {
        this.showCreateTaskModal = true;
    }

    protected OnTaskCreated(taskData: any): void {
        if (taskData) {
            this.toastService.ShowSuccess('Tarea creada exitosamente');
            this.RefreshAllDashboardComponents();
        }
        this.showCreateTaskModal = false;
    }

    protected OnCaseCreated(caseData: any): void {
        this.toastService.ShowSuccess('Expediente creado exitosamente');
        this.RefreshAllDashboardComponents();

        if (this.casesCard) {
          this.casesCard.LoadSubjectsAndAuthorities();
        }
        if (this.casesStatsCard) {
          this.casesStatsCard.LoadStats();
        }
        if (this.notificationCard) {
          this.notificationCard.LoadNotifications();
        }
        if (this.taskList) {
           this.taskList.LoadTasks();
        }
    }

    private RefreshAllDashboardComponents(): void {
        if (this.casesCard) {
          this.casesCard.LoadSubjectsAndAuthorities();
        }
        
        if (this.casesStatsCard) {
          this.casesStatsCard.LoadStats();
        }

        if (this.taskList) {
          this.taskList.LoadTasks();
        }
    }

    protected GetStatusIcon(status: string): string {
        switch (status.toLowerCase()) {
            case 'completada':
                return 'bi-check-circle';
            case 'en_progreso':
                return 'bi-arrow-clockwise';
            case 'pendiente':
                return 'bi-clock';
            case 'cancelada':
                return 'bi-x-circle';
            default:
                return 'bi-question-circle';
        }
    }

   
    protected NavigateToTask(taskId: number): void {
        this.router.navigate(['/tarea', taskId]);
    }
} 