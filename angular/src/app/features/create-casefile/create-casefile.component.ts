import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TaskcardComponent } from "@app/shared/components/taskcard/taskcard.component";


@Component({
  selector: 'app-create-casefile',
  imports: [CommonModule, ReactiveFormsModule, RouterModule, TaskcardComponent, TaskcardComponent],
  templateUrl: './create-casefile.component.html',
  styleUrl: './create-casefile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateCasefileComponent { 

}