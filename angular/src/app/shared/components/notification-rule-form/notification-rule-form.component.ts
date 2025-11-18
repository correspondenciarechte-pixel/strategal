import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

interface NotificationRule {
  Id?: number;
  SubjectId: number;
  AuthId: number;
  IsSendToUsers: boolean;
  IsSendToClients: boolean;
  TriggerType: 1 | 2; 
  Frequency?: string;
  EventKey?: string;
  Channel: string[];
  Template: string;
  LastTriggerAt?: Date;
  IsActive: boolean;
}

interface Subject {
  Id: number;
  Name: string;
}

interface Authority {
  Id: number;
  Name: string;
}

interface Event {
  Key: string;
  Label: string;
}

interface FrequencyOption {
  Value: string;
  Label: string;
}

interface TemplateVariable {
  Key: string;
  Description: string;
}

@Component({
  selector: 'app-notification-rule-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './notification-rule-form.component.html',
  styleUrls: ['./notification-rule-form.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class NotificationRuleFormComponent implements OnInit {
  RuleForm!: FormGroup;
  ShowModal = false;
  IsEditMode = false;
  EditingRuleId?: number;
  
  Rules: NotificationRule[] = [
    {
      Id: 1,
      SubjectId: 2,
      AuthId: 1,
      IsSendToUsers: false,
      IsSendToClients: true,
      TriggerType: 1,
      EventKey: 'expediente.admision',
      Channel: ['mail', 'platform'],
      Template: 'Hola {nombreCliente}, su expediente {numeroExpediente} está en Admisión',
      IsActive: true
    },
    {
      Id: 2,
      SubjectId: 3,
      AuthId: 7,
      IsSendToUsers: true,
      IsSendToClients: false,
      TriggerType: 2,
      Frequency: '0 9 * * *',
      Channel: ['mail'],
      Template: 'Recordatorio diario para usuarios',
      IsActive: false
    }
  ];
  
  Subjects: Subject[] = [
    { Id: 1, Name: 'PROPIEDAD INTELECTUAL' },
    { Id: 2, Name: 'MERCANTIL' },
    { Id: 3, Name: 'LABORAL' },
    { Id: 4, Name: 'FAMILIAR' },
    { Id: 5, Name: 'CORPORATIVO/IGUALAS' },
    { Id: 6, Name: 'CIVIL' },
    { Id: 7, Name: 'AMPARO' },
    { Id: 8, Name: 'ADMINISTRATIVO' },
    { Id: 9, Name: 'OTROS' }
  ];

  Authorities: Authority[] = [
    { Id: 1, Name: 'IMPI - Instituto Mexicano de la Propiedad Industrial'},
    { Id: 2, Name: 'CD Estatal - Juicios Civiles y Mercantiles'},
    { Id: 3, Name: 'Junta de Conciliación y Arbitraje' },
    { Id: 4, Name: 'Tribunal Federal de Justicia Administrativa'},
    { Id: 5, Name: 'CD Estatal - Juicios Familiares' },
    { Id: 6, Name: 'Secretaría de Economía'},
    { Id: 7, Name: 'SAT - Servicio de Administración Tributaria'},
    { Id: 8, Name: 'CNBV - Comisión Nacional Bancaria y de Valores'},
    { Id: 9, Name: 'Registro Público de la Propiedad' },
    { Id: 10, Name: 'Notarías Públicas' },
    { Id: 11, Name: 'CD Judicial Federal'},
    { Id: 12, Name: 'Suprema Corte de Justicia de la Nación'},
    { Id: 13, Name: 'TJAJAL - Tribunal de Justicia Administrativa del Estado' },
    { Id: 14, Name: 'TFJA - Tribunal Federal de Justicia Administrativa'},
    { Id: 15, Name: 'Procuraduría General de la República'},
    { Id: 16, Name: 'Comisión Nacional de los Derechos Humanos'}
  ];

  AvailableEvents: Event[] = [
    { Key: 'expediente.admision', Label: 'Expediente en Admisión' },
    { Key: 'expediente.revision', Label: 'Expediente en Revisión' },
    { Key: 'expediente.aprobado', Label: 'Expediente Aprobado' },
    { Key: 'expediente.rechazado', Label: 'Expediente Rechazado' },
    { Key: 'pago.recibido', Label: 'Pago Recibido' },
    { Key: 'documento.subido', Label: 'Documento Subido' }
  ];

  Frequencies: FrequencyOption[] = [
    { Value: '0 9 * * *', Label: 'Diario a las 9:00 AM' },
    { Value: '0 9 * * 1', Label: 'Semanal (Lunes 9:00 AM)' },
    { Value: '0 9 1 * *', Label: 'Mensual (Día 1 a las 9:00 AM)' },
    { Value: '0 */6 * * *', Label: 'Cada 6 horas' },
    { Value: 'custom', Label: 'Personalizar...' }
  ];

  TemplateVariables: TemplateVariable[] = [
    { Key: '{nombreCliente}', Description: 'Nombre completo del cliente' },
    { Key: '{numeroExpediente}', Description: 'Número de expediente' },
    { Key: '{estado}', Description: 'Estado actual del expediente' },
    { Key: '{fechaActualizacion}', Description: 'Fecha de última actualización' },
    { Key: '{asignadoA}', Description: 'Usuario asignado' },
    { Key: '{comentarios}', Description: 'Comentarios del caso' }
    
  ];

  ShowVariablesHelper = false;

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
  this.InitForm();

  this.RuleForm.get('frequency')?.valueChanges.subscribe(value => {
    if (value === 'custom') {
      this.RuleForm.get('customMonth')?.setValidators([Validators.required]);
      this.RuleForm.get('customDay')?.setValidators([Validators.required]);
      this.RuleForm.get('customHour')?.setValidators([Validators.required]);
    } else {
      this.RuleForm.get('customMonth')?.clearValidators();
      this.RuleForm.get('customDay')?.clearValidators();
      this.RuleForm.get('customHour')?.clearValidators();
    }

    this.RuleForm.get('customMonth')?.updateValueAndValidity();
    this.RuleForm.get('customDay')?.updateValueAndValidity();
    this.RuleForm.get('customHour')?.updateValueAndValidity();
  });
}


  InitForm(): void {
    this.RuleForm = this.fb.group({
      subjectId: ['', Validators.required],
      authId: ['', Validators.required],
      isSendToUsers: [false],
      isSendToClients: [true],
      triggerType: [1, Validators.required],
      frequency: [''],
      eventKey: ['', Validators.required],
      customMonth: [''],
      customDay: [''],
      customHour: [''],
      channelEmail: [true],
      channelPlatform: [true],
      template: ['Hola {nombreCliente},\n\nTu expediente {numeroExpediente} ha sido actualizado.\n\nEstado actual: {estado}\n\nSaludos.', Validators.required],
      isActive: [true]
    });

    this.RuleForm.get('triggerType')?.valueChanges.subscribe(value => {
      this.OnTriggerTypeChange(value);
    });
  }

  OpenCreateModal(): void {
    this.IsEditMode = false;
    this.EditingRuleId = undefined;
    this.RuleForm.reset({
      triggerType: 1,
      isSendToClients: true,
      channelEmail: true,
      channelPlatform: true,
      isActive: true,
      template: 'Hola {nombreCliente},\n\nTu expediente {numeroExpediente} ha sido actualizado.\n\nEstado actual: {estado}\n\nSaludos.'
    });
    this.ShowModal = true;
  }

  OpenEditModal(rule: NotificationRule): void {
    this.IsEditMode = true;
    this.EditingRuleId = rule.Id;
    
    this.RuleForm.patchValue({
      subjectId: rule.SubjectId,
      authId: rule.AuthId,
      isSendToUsers: rule.IsSendToUsers,
      isSendToClients: rule.IsSendToClients,
      triggerType: rule.TriggerType,
      frequency: rule.Frequency || '',
      eventKey: rule.EventKey || '',
      channelEmail: rule.Channel.includes('mail'),
      channelPlatform: rule.Channel.includes('platform'),
      template: rule.Template,
      isActive: rule.IsActive
    });
    
    this.ShowModal = true;
  }

  CloseModal(): void {
    this.ShowModal = false;
    this.RuleForm.reset();
  }

  OnTriggerTypeChange(triggerType: number): void {
    const frequencyControl = this.RuleForm.get('frequency');
    const eventKeyControl = this.RuleForm.get('eventKey');

    if (triggerType === 2) { 
      frequencyControl?.setValidators([Validators.required]);
      eventKeyControl?.clearValidators();
      eventKeyControl?.setValue('');
    } else { 
      eventKeyControl?.setValidators([Validators.required]);
      frequencyControl?.clearValidators();
      frequencyControl?.setValue('');
    }

    frequencyControl?.updateValueAndValidity();
    eventKeyControl?.updateValueAndValidity();
  }

  InsertVariable(variable: string): void {
    const templateControl = this.RuleForm.get('template');
    const currentValue = templateControl?.value || '';
    const cursorPosition = (document.getElementById('templateTextarea') as HTMLTextAreaElement)?.selectionStart || currentValue.length;
    
    const newValue = currentValue.slice(0, cursorPosition) + variable + currentValue.slice(cursorPosition);
    templateControl?.setValue(newValue);
    this.ShowVariablesHelper = false;
  }

  ToggleVariablesHelper(): void {
    this.ShowVariablesHelper = !this.ShowVariablesHelper;
  }

  setPreset(preset: 'daily' | 'weekly' | 'monthly'): void {
    if (!this.RuleForm) return;
    switch (preset) {
      case 'daily':
        this.RuleForm.patchValue({ customMonth: '', customDay: '', customHour: '9' });
        break;
      case 'weekly':
        this.RuleForm.patchValue({ customMonth: '', customDay: '', customHour: '9' });
        break;
      case 'monthly':
        this.RuleForm.patchValue({ customMonth: '', customDay: '1', customHour: '9' });
        break;
    }
  }

  OnSubmit(): void {
    if (this.RuleForm.valid) {
      const formValue = this.RuleForm.value;

      const channels: string[] = [];
      if (formValue.channelEmail) channels.push('mail');
      if (formValue.channelPlatform) channels.push('platform');

      let frequencyValue = formValue.frequency;

      if (formValue.triggerType === 2) { 
        if (formValue.frequency === 'custom') {
          const month = formValue.customMonth || '*';
          const day = formValue.customDay || '*';
          const hour = formValue.customHour || '0';

          frequencyValue = `0 ${hour} ${day} ${month} *`;
        }
      } else {
        frequencyValue = undefined;
      }


      const rule: NotificationRule = {
        SubjectId: formValue.subjectId,
        AuthId: formValue.authId,
        IsSendToUsers: formValue.isSendToUsers,
        IsSendToClients: formValue.isSendToClients,
        TriggerType: formValue.triggerType,
        Frequency: formValue.triggerType === 2 ? frequencyValue : undefined,
        EventKey: formValue.triggerType === 1 ? formValue.eventKey : undefined,
        Channel: channels,
        Template: formValue.template,
        IsActive: formValue.isActive
      };

      if (this.IsEditMode && this.EditingRuleId) {
        const index = this.Rules.findIndex(r => r.Id === this.EditingRuleId);
        if (index !== -1) {
          rule.Id = this.EditingRuleId;
          this.Rules[index] = rule;
          alert('Regla actualizada correctamente');
        }
      } else {
        rule.Id = this.Rules.length > 0
          ? Math.max(...this.Rules.map(r => r.Id || 0)) + 1
          : 1;
        this.Rules.push(rule);
        alert('Regla creada correctamente');
      }

      console.log('Regla guardada:', rule);
      this.CloseModal();
    } else {
      alert('Por favor completa todos los campos requeridos');
    }
}


  OnCancel(): void {
    this.CloseModal();
  }

  ToggleRuleStatus(rule: NotificationRule): void {
    rule.IsActive = !rule.IsActive;
  }

  DeleteRule(ruleId: number): void {
    if (confirm('¿Estás seguro de que deseas eliminar esta regla?')) {
      this.Rules = this.Rules.filter(r => r.Id !== ruleId);
      alert('Regla eliminada correctamente');
    }
  }

  GetSubjectName(id: number): string {
    return this.Subjects.find(s => s.Id === id)?.Name || '-';
  }

  GetAuthorityName(id: number): string {
    return this.Authorities.find(a => a.Id === id)?.Name || '-';
  }

  GetEventLabel(key: string): string {
    return this.AvailableEvents.find(e => e.Key === key)?.Label || '-';
  }

  GetFrequencyLabel(value: string): string {
    return this.Frequencies.find(f => f.Value === value)?.Label || '-';
  }

  GetRecipientsText(rule: NotificationRule): string {
    if (rule.IsSendToUsers && rule.IsSendToClients) return 'Usuarios y Clientes';
    if (rule.IsSendToUsers) return 'Usuarios';
    if (rule.IsSendToClients) return 'Clientes';
    return '-';
  }

  GetChannelsText(channels: string[]): string {
    const labels = [];
    if (channels.includes('mail')) labels.push('Email');
    if (channels.includes('platform')) labels.push('Plataforma');
    return labels.join(', ') || '-';
  }

  get IsTriggerTypeEvent(): boolean {
    return this.RuleForm.get('triggerType')?.value === 1;
  }

  get IsTriggerTypePeriodic(): boolean {
    return this.RuleForm.get('triggerType')?.value === 2;
  }

  get HasAtLeastOneRecipient(): boolean {
    return this.RuleForm.get('isSendToUsers')?.value || this.RuleForm.get('isSendToClients')?.value;
  }

  get HasAtLeastOneChannel(): boolean {
    return this.RuleForm.get('channelEmail')?.value || this.RuleForm.get('channelPlatform')?.value;
  }
}