import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component';

@Component({
  selector: 'app-subject-page',
  standalone: true,
  imports: [
    CommonModule,
    NonWorkingCalendarComponent
  ],
  templateUrl: './subject-page.component.html',
  styleUrls: ['./subject-page.component.scss']
})
export class SubjectPageComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);

  protected subjectId!: number;
  
  ngOnInit(): void {
    this.subjectId = Number(this.route.snapshot.paramMap.get('subjectId'));
  }
}
