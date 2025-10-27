import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SubjectSummary } from '@app/core/services/case-file.service';
import { SubjectHeaderComponent } from '../subject-header/subject-header.component';
import { AuthorityStatsCardComponent } from '../authority-stats-card/authority-stats-card.component';

@Component({
  selector: 'app-subject-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    SubjectHeaderComponent,
    AuthorityStatsCardComponent
  ],
  templateUrl: './subject-dashboard.component.html',
  styleUrls: ['./subject-dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SubjectDashboardComponent {
  @Input({ required: true }) subjectData!: SubjectSummary;
  
  @Output() authoritySelected = new EventEmitter<number>();

  protected OnAuthorityClick(authorityId: number): void {
    this.authoritySelected.emit(authorityId);
  }
}
