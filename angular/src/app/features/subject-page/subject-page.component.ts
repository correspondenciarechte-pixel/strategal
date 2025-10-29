import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component';

interface DashboardCard {
  title: string;
  description: string;
  route: string;
}

@Component({
  selector: 'app-subject-page',
  standalone: true,
  imports: [
    CommonModule,
    NonWorkingCalendarComponent,
    RouterLink
  ],
  templateUrl: './subject-page.component.html',
  styleUrls: ['./subject-page.component.scss']
})
export class SubjectPageComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);

  protected subjectId!: number;
  
  protected dashboardCards: DashboardCard[] = [
    {
      title: 'Seguimiento de Expedientes',
      description: 'Lista de casos y expedientes',
      route: '/tracking-board-page'
    },
  ];
  
  ngOnInit(): void {
    this.subjectId = Number(this.route.snapshot.paramMap.get('subjectId'));
  }
}