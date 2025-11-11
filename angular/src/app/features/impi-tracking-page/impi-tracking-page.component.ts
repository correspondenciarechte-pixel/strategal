import { Component } from '@angular/core';
import { ImpiTrackingBoardComponent } from '@app/shared/components/impi-tracking-board/impi-tracking-board.component';

@Component({
  selector: 'app-impi-tracking-page',
  standalone: true,
  imports: [ImpiTrackingBoardComponent],
  templateUrl: './impi-tracking-page.component.html',
  styleUrl: './impi-tracking-page.component.scss',
})
export class ImpiTrackingPageComponent {}


