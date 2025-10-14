import { Component, OnInit, inject, signal, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { environment } from '@environments/environment';
import { ToastService } from '@app/core/services/toast.service';
import { AuthService } from '@app/core/services/auth.service';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

@Component({
  selector: 'app-non-working-calendar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule
  ],
  providers: [DatePipe],
  templateUrl: './non-working-calendar.component.html',
  styleUrls: ['./non-working-calendar.component.scss']
})
export class NonWorkingCalendarComponent implements OnInit {

  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly http = inject(HttpClient);
  private readonly datePipe = inject(DatePipe);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);

  @ViewChild('dialogTemplate') dialogTemplate!: TemplateRef<any>;

  private apiUrl = environment.apiUrl;
  private authorityId!: number;
  
  protected readonly authority = signal<any | null>(null);
  protected readonly nonWorkingDays = signal<Date[]>([]);
  protected readonly isLoading = signal<boolean>(true);
  
  protected currentDate = new Date();
  protected calendarDays: any[] = [];
  protected monthAndYearDisplay = '';
  protected newDate = { date: null as Date | null, description: '' };
  protected readonly currentUser = this.authService.currentUser;
  
  ngOnInit(): void {
    this.authorityId = Number(this.route.snapshot.paramMap.get('authorityId'));
    if (this.authorityId) {
      this.LoadInitialData();
    }
  }

  protected CanEditCalendar(): boolean {
    const user = this.currentUser();
    
    if (!user || !user.role) {
      return false;
    }

    const allowedRoles: string[] = ['Socio', 'Gerente', 'Abogado'];
    return allowedRoles.includes(user.role);
  }

  protected LoadInitialData(): void {
    this.isLoading.set(true);
    const authorityDetails$ = this.http.get<any>(`${this.apiUrl}/Authorities/${this.authorityId}`);
    const nonWorkingDays$ = this.http.get<any>(`${this.apiUrl}/non-working-days/authority/${this.authorityId}`);

    forkJoin([authorityDetails$, nonWorkingDays$]).subscribe({
      next: ([authorityResponse, nonWorkingDaysResponse]) => {
        this.authority.set(authorityResponse.data);
        if (nonWorkingDaysResponse && Array.isArray(nonWorkingDaysResponse.data)) {
          this.nonWorkingDays.set(nonWorkingDaysResponse.data.map((d: any) => new Date(d.date)));
        }
        this.GenerateCalendar();
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error("Error al cargar datos:", err);
        this.toastService.ShowError('No se pudieron cargar los datos del calendario.');
        this.isLoading.set(false);
      }
    });
  }

  protected GenerateCalendar(): void {
    this.calendarDays = [];
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    
    const monthName = this.datePipe.transform(this.currentDate, 'MMMM yyyy') || '';
    this.monthAndYearDisplay = monthName.charAt(0).toUpperCase() + monthName.slice(1);

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const startDayOfWeek = firstDayOfMonth.getDay();

    for (let i = 0; i < startDayOfWeek; i++) {
        this.calendarDays.push({ isOtherMonth: true });
    }

    for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
        const date = new Date(year, month, day);
        this.calendarDays.push({
            date: date,
            dayNumber: day,
            isToday: this.IsSameDay(date, new Date()),
            isNonWorkingDay: this.IsNonWorkingDay(date),
            isOtherMonth: false
        });
    }
  }

  protected IsSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
  }

  protected IsNonWorkingDay(date: Date): boolean {
    return this.nonWorkingDays().some(d => this.IsSameDay(d, date));
  }
  
  protected PreviousMonth(): void {
    this.currentDate.setMonth(this.currentDate.getMonth() - 1);
    this.GenerateCalendar();
  }

  protected NextMonth(): void {
    this.currentDate.setMonth(this.currentDate.getMonth() + 1);
    this.GenerateCalendar();
  }

  protected ShowModal(): void {
    this.newDate = { date: null, description: '' };
    const dialogRef = this.dialog.open(this.dialogTemplate, {
      width: '450px',
      disableClose: true,
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result === 'save') {
        this.SaveNonWorkingDay();
      }
    });
  }
  
  private SaveNonWorkingDay(): void {
    const payload = {
      date: this.datePipe.transform(this.newDate.date, 'yyyy-MM-dd'),
      description: this.newDate.description,
      authorityId: this.authorityId
    };
    
    this.http.post(`${this.apiUrl}/non-working-days`, payload).subscribe({
      next: () => {
        this.toastService.ShowSuccess('Fecha guardada exitosamente');
        this.LoadInitialData();
        this.newDate = { date: new Date(), description: '' };
      },
      error: (err) => {
        console.error("Error al guardar:", err);
        this.toastService.ShowError('No se pudo guardar la fecha.');
      }
    });
  }
}