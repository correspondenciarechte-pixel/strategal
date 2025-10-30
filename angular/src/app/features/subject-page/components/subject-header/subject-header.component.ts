import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-subject-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './subject-header.component.html',
  styleUrls: ['./subject-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SubjectHeaderComponent {
  @Input({ required: true }) subjectName!: string;
  @Input() totalCases = 0;
  @Input() delayedCases = 0;
  @Input() icon?: string;
}
