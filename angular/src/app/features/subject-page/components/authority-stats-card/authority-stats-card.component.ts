import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-authority-stats-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './authority-stats-card.component.html',
  styleUrls: ['./authority-stats-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuthorityStatsCardComponent {
  @Input({ required: true }) authorityName!: string;
  @Input() casesCount = 0;
  @Input() delayedCount = 0;
  @Input() authorityType?: string;
  
  @Output() cardClicked = new EventEmitter<void>();

  protected OnCardClick(): void {
    this.cardClicked.emit();
  }
}
