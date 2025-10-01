import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-cases-card',
  imports: [CommonModule],
  templateUrl: './cases-card.component.html',
  styleUrl: './cases-card.component.scss'
})
export class CasesCardComponent {
  @Output() createCase = new EventEmitter<void>();
  @Output() createTask = new EventEmitter<void>();

  protected OnCreateCase(): void {
    this.createCase.emit();
  }

  protected OnCreateTask(): void {
    this.createTask.emit();
  }
}