import { Component } from '@angular/core';
import { TrackingBoardComponent } from '@app/shared/components/tracking-board/tracking-board.component';

@Component({
  selector: 'app-tracking-board-page',
  imports: [TrackingBoardComponent],
  templateUrl: './tracking-board-page.component.html',
  styleUrls: ['./tracking-board-page.component.scss'],
})
export class TrackingBoardPageComponent { }
