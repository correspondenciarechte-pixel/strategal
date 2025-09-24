import { CommonModule } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Task } from '@app/core/models/task.model';
import { TaskService } from '@app/core/services/task.service';

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  tasks: Task[];
  overdueTasks: Task[];
}

@Component({
  selector: 'app-task-calendar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './task-calendar.component.html',
  styleUrls: ['./task-calendar.component.scss']
})
export class TaskCalendarComponent implements OnInit {
  private readonly taskService = inject(TaskService);

  // Input signals
  selectedDate = input<Date>(new Date());
  showOverdueOnly = input<boolean>(false);

  // Component state
  currentDate = signal(new Date());
  calendarDays = signal<CalendarDay[]>([]);
  allTasks = signal<Task[]>([]);
  isLoading = signal(true);

  // Computed properties
  currentMonth = computed(() => {
    const date = this.currentDate();
    return date.toLocaleDateString('es-ES', { 
      month: 'long', 
      year: 'numeric' 
    });
  });

  overdueTasksCount = computed(() => {
    return this.allTasks().filter(task => this.isTaskOverdue(task)).length;
  });

  ngOnInit(): void {
    this.loadTasks();
  }

  private loadTasks(): void {
    this.isLoading.set(true);
    this.taskService.getTasks().subscribe({
      next: (tasks) => {
        this.allTasks.set(tasks);
        this.generateCalendar();
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading tasks:', error);
        this.isLoading.set(false);
      }
    });
  }

  private generateCalendar(): void {
    const currentDate = this.currentDate();
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // Get first day of month and calculate starting date for calendar grid
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay()); // Start from Sunday

    const calendarDays: CalendarDay[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Generate 42 days (6 weeks) for the calendar grid
    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);

      const dayTasks = this.getTasksForDate(date);
      const overdueTasks = dayTasks.filter(task => this.isTaskOverdue(task));

      calendarDays.push({
        date: new Date(date),
        isCurrentMonth: date.getMonth() === month,
        isToday: date.getTime() === today.getTime(),
        isPast: date < today && !this.isToday(date),
        tasks: dayTasks,
        overdueTasks: overdueTasks
      });
    }

    this.calendarDays.set(calendarDays);
  }

  private getTasksForDate(date: Date): Task[] {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    return this.allTasks().filter(task => {
      if (!task.dueDate) return false;
      
      const taskDate = new Date(task.dueDate);
      taskDate.setHours(0, 0, 0, 0);
      
      return taskDate.getTime() === targetDate.getTime();
    });
  }

  private isTaskOverdue(task: Task): boolean {
    if (!task.dueDate || task.status === 'completada') {
      return false;
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(task.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    
    return dueDate < today;
  }

  private isToday(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  }

  // Navigation methods
  goToPreviousMonth(): void {
    const currentDate = this.currentDate();
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() - 1);
    this.currentDate.set(newDate);
    this.generateCalendar();
  }

  goToNextMonth(): void {
    const currentDate = this.currentDate();
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + 1);
    this.currentDate.set(newDate);
    this.generateCalendar();
  }

  goToToday(): void {
    this.currentDate.set(new Date());
    this.generateCalendar();
  }

  // Task-related methods
  getTaskPriorityColor(priority: string): string {
    switch (priority.toLowerCase()) {
      case 'alta':
        return 'danger';
      case 'media':
        return 'warning';
      case 'baja':
        return 'success';
      default:
        return 'secondary';
    }
  }

  getDayClasses(day: CalendarDay): string[] {
    const classes = ['calendar-day'];
    
    if (!day.isCurrentMonth) {
      classes.push('other-month');
    }
    
    if (day.isToday) {
      classes.push('today');
    }
    
    if (day.isPast) {
      classes.push('past');
    }
    
    if (day.tasks.length > 0) {
      classes.push('has-tasks');
    }
    
    if (day.overdueTasks.length > 0) {
      classes.push('has-overdue');
    }
    
    return classes;
  }

  // Get tasks for a specific day
  getTasksForDay(day: CalendarDay): Task[] {
    return this.showOverdueOnly() ? day.overdueTasks : day.tasks;
  }

  // Refresh calendar when tasks change
  refreshCalendar(): void {
    this.loadTasks();
  }
}
