import { Component } from '@angular/core';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component'

@Component({
  selector: 'app-administrative-page',
  standalone: true,
  imports: [
    NonWorkingCalendarComponent,
  ],
  templateUrl: './administrative-page.component.html',
  styleUrls: ['./administrative-page.component.scss']
})
export class AdministrativePageComponent {
}
