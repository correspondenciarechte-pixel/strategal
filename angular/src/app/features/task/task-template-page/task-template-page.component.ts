import { Component } from '@angular/core';
import { TaskTemplateComponent } from '@app/shared/components/task-template/task-template.component';

@Component({
  selector: 'app-task-template-page',
  standalone: true,
  imports: [TaskTemplateComponent],
  templateUrl: './task-template-page.component.html',
  styleUrls: ['./task-template-page.component.scss']
})
export class TaskTemplatePageComponent {

}
