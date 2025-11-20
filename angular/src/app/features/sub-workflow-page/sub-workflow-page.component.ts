import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SubWorkflowBoardComponent } from '@app/shared/components/sub-workflow-board/sub-workflow-board.component';

@Component({
  selector: 'app-sub-workflow-page',
  standalone: true,
  imports: [CommonModule, SubWorkflowBoardComponent],
  templateUrl: './sub-workflow-page.component.html',
  styleUrl: './sub-workflow-page.component.scss',
})
export class SubWorkflowPageComponent {}

