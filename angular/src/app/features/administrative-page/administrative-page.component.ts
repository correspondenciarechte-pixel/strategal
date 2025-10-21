import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '@app/core/services/api.service';
import { NonWorkingCalendarComponent } from '../../shared/components/non-working-calendar/non-working-calendar.component';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { FormsModule } from '@angular/forms'; 

@Component({
  selector: 'app-administrative-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule, 
    MatFormFieldModule, 
    MatSelectModule,
    NonWorkingCalendarComponent
  ],
  templateUrl: './administrative-page.component.html',
  styleUrls: ['./administrative-page.component.scss']
})
export class AdministrativePageComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly apiService = inject(ApiService);

  protected subjectId!: number;
  protected authorities = signal<any[]>([]); 
  protected selectedAuthorityId = signal<number | null>(null); 

  
  ngOnInit(): void {
    this.subjectId = Number(this.route.snapshot.paramMap.get('subjectId'));
    if (this.subjectId) {
      this.LoadAuthorities();
    }
  }

  private LoadAuthorities(): void {
    this.apiService.Get<any>(`authorities/by-subject/${this.subjectId}`).subscribe(response => {
      const authoritiesList = response.data || response;
      this.authorities.set(authoritiesList);

      if (authoritiesList.length > 0) {
        this.selectedAuthorityId.set(authoritiesList[0].id);
      }
    });
  }
}