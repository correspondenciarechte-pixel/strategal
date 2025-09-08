import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CaseFileService } from '../../../core/services/taskcard.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-taskcard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './taskcard.component.html',
  styleUrl: './taskcard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskcardComponent {

  caseForm: FormGroup;

  requisitos = [
    { id: 'interes_juridico', label: 'Interés jurídico', checked: true },
    { id: 'existencia_acto', label: 'Existencia del acto impugnado', checked: true },
    { id: 'constancia_notificacion', label: 'Constancia de notificación', checked: true },
    { id: 'solicitudes_transparencia', label: 'Solicitudes de transparencia', checked: true },
    { id: 'recibo_pago', label: 'Recibo de pago', checked: true },
    { id: 'otras_pruebas', label: 'Otras pruebas que apoyen el objetivo del juicio', checked: true }
  ];

  constructor(
    private fb: FormBuilder,
    private caseFileService: CaseFileService
  ) {
    this.caseForm = this.fb.group({
      module: ['TJAJAL', Validators.required],
      caseNumber: ['', Validators.required],
      courtroom: [''],
      location: [''],
      currentStage: [''],
      observations: [''],
      filingDate: [''],        
      lastUpdateDate: [''], 
       
    });
  }

  OnFileSelected(event: any, section: string): void {
    const file = event.target.files[0];
    if (file) {
      console.log(`Archivo seleccionado para ${section}:`, file.name);
    }
  }

  AddInfo(section: string): void {
    console.log(`Botón de información clickeado para: ${section}`);
  }

  onSubmit(): void {
    if (this.caseForm.valid) {
      this.caseFileService.CreateCaseFile(this.caseForm.value).subscribe({
        next: (res) => {
          console.log('Expediente guardado ', res);
          alert(res.message || 'Caso guardado correctamente');
          this.caseForm.reset({ module: 'TJAJAL' });
        },
        error: (err) => {
          console.error('Error al guardar ', err);
          alert('Error al guardar el caso');
        }
      });
    }
  }
}
