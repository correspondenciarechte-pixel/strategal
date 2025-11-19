import { Component } from '@angular/core';
import { SubWorkflowBoardComponent } from '@app/shared/components/sub-workflow-board/sub-workflow-board.component';

@Component({
  selector: 'app-sub-workflow-page',
  standalone: true,
  imports: [SubWorkflowBoardComponent],
  templateUrl: './sub-workflow-page.component.html',
  styleUrl: './sub-workflow-page.component.scss',
})
export class SubWorkflowPageComponent {}

