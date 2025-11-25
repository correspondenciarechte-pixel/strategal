import { Component, OnInit, ViewEncapsulation, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

interface NotificationRule {
  Id?: number;
  SubjectId: number;
  AuthId: number | null;
  TableId?: number | null;
  HeaderId?: number | null;
  IsTrackingTable: boolean;
  IsSendToUsers: boolean;
  IsSendToClients: boolean;
  TriggerType: 1 | 2; 
  DaysBeforeLag?: number;
  DaysAfterLag?: number;
  Channel: string[];
  Template: string;
  LastTriggerAt?: Date;
  IsActive: boolean;
}

interface Authority {
  id: number;
  name: string;
}

interface Subject {
  id: number;
  name: string;
}

interface WorkflowTable {
  id: number;
  tableName: string;
  description?: string;
  isActive: boolean;
  headers: WorkflowHeader[];
}

interface WorkflowHeader {
  id: number;
  headerName: string;
  displayOrder: number;
  color: string | null;
  lagDays: number | null;
}

interface TrackingHeader {
  id: number;
  headerName: string;
  displayOrder: number;
  color: string | null;
  lagDays: number | null;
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
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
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
      TableId: null,
      HeaderId: null,
      IsTrackingTable: true,
      IsSendToUsers: false,
      IsSendToClients: true,
      TriggerType: 1,
      Channel: ['mail', 'platform'],
      Template: 'Hola {nombreCliente}, su expediente {numeroExpediente} está en Admisión',
      IsActive: true
    },
    {
      Id: 2,
      SubjectId: 3,
      AuthId: 7,
      TableId: 1,
      HeaderId: 5,
      IsTrackingTable: false,
      IsSendToUsers: true,
      IsSendToClients: false,
      TriggerType: 2,
      DaysBeforeLag: 5,
      DaysAfterLag: 3,
      Channel: ['mail'],
      Template: 'Recordatorio de rezago',
      IsActive: false
    }
  ];
  
  Subjects: Subject[] = [];

  Authorities: Authority[] = [];
  FilteredAuthorities: Authority[] = [];

  WorkflowTables: WorkflowTable[] = [];
  FilteredTables: any[] = [];
  
  TrackingHeaders: TrackingHeader[] = [];
  FilteredHeaders: any[] = [];

  IsLoadingAuthorities = false;
  IsLoadingTables = false;
  IsLoadingHeaders = false;

  AuthorityHasTrackingHeaders = false;
  IsCheckingTrackingHeaders = false;

  TemplateVariables: TemplateVariable[] = [
    { Key: '{nombreCliente}', Description: 'Nombre completo del cliente' },
    { Key: '{numeroExpediente}', Description: 'Número de expediente' },
    { Key: '{estado}', Description: 'Estado actual del expediente' },
    { Key: '{fechaActualizacion}', Description: 'Fecha de última actualización' },
    { Key: '{asignadoA}', Description: 'Usuario asignado' },
    { Key: '{comentarios}', Description: 'Comentarios del caso' }
  ];

  ShowVariablesHelper = false;

  readonly TRACKING_TABLE_ID = 'tracking';

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.InitForm();
    this.LoadSubjects();
  }

  InitForm(): void {
    this.RuleForm = this.fb.group({
      subjectId: [null, Validators.required],
      authId: [null, Validators.required],
      tableId: [null, Validators.required],
      headerId: [null, Validators.required],
      isSendToUsers: [false],
      isSendToClients: [true],
      triggerType: [1, Validators.required],
      daysBeforeLag: [null],
      daysAfterLag: [null],
      channelEmail: [true],
      channelPlatform: [true],
      template: ['Hola {nombreCliente},\n\nTu expediente {numeroExpediente} ha sido actualizado.\n\nEstado actual: {estado}\n\nSaludos.', Validators.required],
      isActive: [true]
    });

    this.RuleForm.get('triggerType')?.valueChanges.subscribe(value => {
      this.OnTriggerTypeChange(value);
    });

    this.RuleForm.get('subjectId')?.valueChanges.subscribe(() => {
      this.OnSubjectChange();
    });

    this.RuleForm.get('authId')?.valueChanges.subscribe(() => {
      this.OnAuthorityChange();
    });

    this.RuleForm.get('tableId')?.valueChanges.subscribe(() => {
      this.OnTableChange();
    });
  }

  async LoadSubjects(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.apiService.Get<any>('subjects/GetAllSubjects')
      );
      
      const subjects = response?.data || [];
      
      this.Subjects = subjects.map((s: any) => ({
        id: s.id,
        name: s.name
      }));
      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error loading subjects:', error);
      this.Subjects = [];
      this.cdr.markForCheck();
    }
  }

  async OnSubjectChange(): Promise<void> {
    const subjectId = this.RuleForm.get('subjectId')?.value;
    
    this.RuleForm.patchValue({
      authId: null,
      tableId: null,
      headerId: null
    });
    
    this.FilteredAuthorities = [];
    this.FilteredTables = [];
    this.FilteredHeaders = [];
    this.AuthorityHasTrackingHeaders = false;

    if (subjectId) {
      await this.LoadAuthorities(subjectId);
    }
  }

  async LoadAuthorities(subjectId: number): Promise<void> {
    try {
      this.IsLoadingAuthorities = true;
      this.cdr.markForCheck();

      const response = await firstValueFrom(
        this.apiService.Get<any>(`Authorities/GetAllAuthoritiesBySubjectId/${subjectId}`)
      );

      const authorities: Authority[] = (response && response.data) ? response.data : (Array.isArray(response) ? response : []);

      this.Authorities = authorities || [];
      this.FilteredAuthorities = [...this.Authorities];
      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error loading authorities:', error);
      this.Authorities = [];
      this.FilteredAuthorities = [];
      this.cdr.markForCheck();
    } finally {
      this.IsLoadingAuthorities = false;
      this.cdr.markForCheck();
    }
  }

  async OnAuthorityChange(): Promise<void> {
    const subjectId = this.RuleForm.get('subjectId')?.value;
    const authId = this.RuleForm.get('authId')?.value;

    this.RuleForm.patchValue({
      tableId: null,
      headerId: null
    });

    this.FilteredTables = [];
    this.FilteredHeaders = [];

    if (subjectId && authId) {
      this.AuthorityHasTrackingHeaders = false;
      this.cdr.markForCheck();
      await this.CheckAuthorityHasTrackingHeaders(authId, subjectId);
      
      await this.LoadTables(subjectId, authId);
    } else {
      this.AuthorityHasTrackingHeaders = false;
      this.cdr.markForCheck();
    }
  }

  async CheckAuthorityHasTrackingHeaders(authorityId: number, subjectId: number): Promise<void> {
    try {
      this.IsCheckingTrackingHeaders = true;
      this.cdr.markForCheck();

      const response = await firstValueFrom(
        this.apiService.Get<any>('TrackingCaseFile/headers', {
          authorityId,
          subjectId
        })
      );

      const headers = (response && response.data) ? response.data : (Array.isArray(response) ? response : []);
      this.AuthorityHasTrackingHeaders = headers.length > 0;
      
      console.log(`Autoridad ${authorityId} tiene tracking headers:`, this.AuthorityHasTrackingHeaders);
      
      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error al verificar tracking headers:', error);
      this.AuthorityHasTrackingHeaders = false;
      this.cdr.markForCheck();
    } finally {
      this.IsCheckingTrackingHeaders = false;
      this.cdr.markForCheck();
    }
  }

  async LoadTables(subjectId: number, authId: number | null): Promise<void> {
    try {
      this.IsLoadingTables = true;
      this.cdr.markForCheck();
      
      let params: any = { subjectId };
      if (authId) {
        params.authorityId = authId;
      }

      const response = await firstValueFrom(
        this.apiService.Get<any>('SubWorkflowTables', params)
      );
      
      this.WorkflowTables = (response && response.data) ? response.data : (Array.isArray(response) ? response : []);

      this.FilteredTables = [];

      if (!authId || this.AuthorityHasTrackingHeaders) {
        this.FilteredTables.push({
          id: this.TRACKING_TABLE_ID,
          tableName: 'Seguimiento de Expedientes',
          isTracking: true
        });
      }

      this.FilteredTables.push(...this.WorkflowTables.map(table => ({
        id: table.id,
        tableName: table.tableName,
        isTracking: false,
        headers: table.headers
      })));
      
      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error loading tables:', error);
      this.FilteredTables = [];
      
      if (!authId || this.AuthorityHasTrackingHeaders) {
        this.FilteredTables.push({
          id: this.TRACKING_TABLE_ID,
          tableName: 'Seguimiento de Expedientes',
          isTracking: true
        });
      }
      
      this.cdr.markForCheck();
    } finally {
      this.IsLoadingTables = false;
      this.cdr.markForCheck();
    }
  }

  async OnTableChange(): Promise<void> {
    const tableId = this.RuleForm.get('tableId')?.value;
    
    this.RuleForm.patchValue({ headerId: null });
    this.FilteredHeaders = [];

    if (!tableId) return;

    if (tableId === this.TRACKING_TABLE_ID) {
      await this.LoadTrackingHeaders();
    } else {
      this.LoadWorkflowHeaders(tableId);
    }
  }

  async LoadTrackingHeaders(): Promise<void> {
    try {
      this.IsLoadingHeaders = true;
      this.cdr.markForCheck();
      
      const subjectId = this.RuleForm.get('subjectId')?.value;
      const authId = this.RuleForm.get('authId')?.value;

      if (!subjectId) return;

      let params: any = { subjectId };
      if (authId) {
        params.authorityId = authId;
      }

      const response = await firstValueFrom(
        this.apiService.Get<TrackingHeader[]>('TrackingCaseFile/headers', params)
      );

      this.TrackingHeaders = (response && response.data) ? response.data : (Array.isArray(response) ? response : []);
      this.FilteredHeaders = this.TrackingHeaders.map(h => ({
        id: h.id,
        headerName: h.headerName,
        displayOrder: h.displayOrder,
        color: h.color,
        isTracking: true
      }));
      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error loading tracking headers:', error);
      this.FilteredHeaders = [];
      this.cdr.markForCheck();
    } finally {
      this.IsLoadingHeaders = false;
      this.cdr.markForCheck();
    }
  }

  LoadWorkflowHeaders(tableId: number): void {
    const selectedTable = this.WorkflowTables.find(t => t.id === tableId);
    
    if (selectedTable && selectedTable.headers) {
      this.FilteredHeaders = selectedTable.headers.map(h => ({
        id: h.id,
        headerName: h.headerName,
        displayOrder: h.displayOrder,
        color: h.color,
        isTracking: false
      }));
    } else {
      this.FilteredHeaders = [];
    }
    this.cdr.markForCheck();
  }

  OpenCreateModal(): void {
    this.IsEditMode = false;
    this.EditingRuleId = undefined;
    this.RuleForm.reset({
      subjectId: null,
      authId: null,
      tableId: null,
      headerId: null,
      triggerType: 1,
      daysBeforeLag: null,
      daysAfterLag: null,
      isSendToClients: true,
      isSendToUsers: false,
      channelEmail: true,
      channelPlatform: true,
      isActive: true,
      template: 'Hola {nombreCliente},\n\nTu expediente {numeroExpediente} ha sido actualizado.\n\nEstado actual: {estado}\n\nSaludos.'
    });
    this.FilteredAuthorities = [];
    this.FilteredTables = [];
    this.FilteredHeaders = [];
    this.AuthorityHasTrackingHeaders = false;
    this.ShowModal = true;
    this.cdr.markForCheck();
  }

  async OpenEditModal(rule: NotificationRule): Promise<void> {
    this.IsEditMode = true;
    this.EditingRuleId = rule.Id;
    
    this.RuleForm.patchValue({
      subjectId: rule.SubjectId,
      authId: rule.AuthId || null,
      tableId: rule.IsTrackingTable ? this.TRACKING_TABLE_ID : (rule.TableId || null),
      headerId: rule.HeaderId || null,
      isSendToUsers: rule.IsSendToUsers,
      isSendToClients: rule.IsSendToClients,
      triggerType: rule.TriggerType,
      daysBeforeLag: rule.DaysBeforeLag || null,
      daysAfterLag: rule.DaysAfterLag || null,
      channelEmail: rule.Channel.includes('mail'),
      channelPlatform: rule.Channel.includes('platform'),
      template: rule.Template,
      isActive: rule.IsActive
    });
    
    await this.LoadAuthorities(rule.SubjectId);
    
    if (rule.AuthId) {
      await this.CheckAuthorityHasTrackingHeaders(rule.AuthId, rule.SubjectId);
    } else {
      this.AuthorityHasTrackingHeaders = true;
    }
    
    await this.LoadTables(rule.SubjectId, rule.AuthId);
    
    if (rule.IsTrackingTable) {
      await this.LoadTrackingHeaders();
    } else if (rule.TableId) {
      this.LoadWorkflowHeaders(rule.TableId);
    }
    
    this.ShowModal = true;
    this.cdr.markForCheck();
  }

  CloseModal(): void {
    this.ShowModal = false;
    this.RuleForm.reset();
    this.AuthorityHasTrackingHeaders = false;
    this.cdr.markForCheck();
  }

  OnTriggerTypeChange(triggerType: number): void {
    const daysBeforeLagControl = this.RuleForm.get('daysBeforeLag');
    const daysAfterLagControl = this.RuleForm.get('daysAfterLag');

    if (triggerType === 2) { 
      daysBeforeLagControl?.setValidators([Validators.required, Validators.min(0)]);
      daysAfterLagControl?.setValidators([Validators.required, Validators.min(0)]);
    } else { 
      daysBeforeLagControl?.clearValidators();
      daysAfterLagControl?.clearValidators();
      daysBeforeLagControl?.setValue(null);
      daysAfterLagControl?.setValue(null);
    }

    daysBeforeLagControl?.updateValueAndValidity();
    daysAfterLagControl?.updateValueAndValidity();
  }

  InsertVariable(variable: string): void {
    const templateControl = this.RuleForm.get('template');
    const currentValue = templateControl?.value || '';
    const cursorPosition = (document.getElementById('templateTextarea') as HTMLTextAreaElement)?.selectionStart || currentValue.length;
    
    const newValue = currentValue.slice(0, cursorPosition) + variable + currentValue.slice(cursorPosition);
    templateControl?.setValue(newValue);
    this.ShowVariablesHelper = false;
    this.cdr.markForCheck();
  }

  ToggleVariablesHelper(): void {
    this.ShowVariablesHelper = !this.ShowVariablesHelper;
    this.cdr.markForCheck();
  }

  OnCancel(): void {
    this.CloseModal();
  }

  OnSubmit(): void {
    if (this.RuleForm.invalid || !this.HasAtLeastOneRecipient || !this.HasAtLeastOneChannel) {
      console.error('Formulario inválido');
      return;
    }

    const formValue = this.RuleForm.value;
    
    const channels: string[] = [];
    if (formValue.channelEmail) channels.push('mail');
    if (formValue.channelPlatform) channels.push('platform');

    const isTrackingTable = formValue.tableId === this.TRACKING_TABLE_ID;
    
    const rule: NotificationRule = {
      SubjectId: formValue.subjectId,
      AuthId: formValue.authId,
      TableId: isTrackingTable ? null : formValue.tableId,
      HeaderId: formValue.headerId,
      IsTrackingTable: isTrackingTable,
      IsSendToUsers: formValue.isSendToUsers,
      IsSendToClients: formValue.isSendToClients,
      TriggerType: formValue.triggerType,
      DaysBeforeLag: formValue.triggerType === 2 ? formValue.daysBeforeLag : undefined,
      DaysAfterLag: formValue.triggerType === 2 ? formValue.daysAfterLag : undefined,
      Channel: channels,
      Template: formValue.template,
      IsActive: formValue.isActive
    };

    if (this.IsEditMode && this.EditingRuleId) {
      rule.Id = this.EditingRuleId;
      const index = this.Rules.findIndex(r => r.Id === this.EditingRuleId);
      if (index !== -1) {
        this.Rules[index] = rule;
        console.log('Regla actualizada:', rule);
        alert('Regla actualizada correctamente');
      }
    } else {
      rule.Id = this.Rules.length > 0 ? Math.max(...this.Rules.map(r => r.Id || 0)) + 1 : 1;
      this.Rules.push(rule);
      console.log('Regla creada:', rule);
      alert('Regla creada correctamente');
    }

    this.CloseModal();
    this.cdr.markForCheck();
  }

  ToggleRuleStatus(rule: NotificationRule): void {
    rule.IsActive = !rule.IsActive;
    this.cdr.markForCheck();
  }

  DeleteRule(ruleId: number): void {
    if (confirm('¿Estás seguro de que deseas eliminar esta regla?')) {
      this.Rules = this.Rules.filter(r => r.Id !== ruleId);
      alert('Regla eliminada correctamente');
      this.cdr.markForCheck();
    }
  }

  GetSubjectName(id: number): string {
    return this.Subjects.find(s => s.id === id)?.name || '-';
  }

  GetAuthorityName(id: number | null): string {
    if (!id) return '-';
    return this.Authorities.find(a => a.id === id)?.name || '-';
  }

  GetTableName(rule: NotificationRule): string {
    if (rule.IsTrackingTable) return 'Seguimiento de Expedientes';
    if (!rule.TableId) return '-';
    const table = this.WorkflowTables.find(t => t.id === rule.TableId);
    return table?.tableName || '-';
  }

  GetHeaderName(rule: NotificationRule): string {
    if (!rule.HeaderId) return '-';
    
    if (rule.IsTrackingTable) {
      const header = this.TrackingHeaders.find(h => h.id === rule.HeaderId);
      return header?.headerName || '-';
    } else {
      const table = this.WorkflowTables.find(t => t.id === rule.TableId);
      const header = table?.headers.find(h => h.id === rule.HeaderId);
      return header?.headerName || '-';
    }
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

  get ShowNoTrackingHeadersMessage(): boolean {
    const authId = this.RuleForm.get('authId')?.value;
    return !!authId && !this.IsCheckingTrackingHeaders && !this.AuthorityHasTrackingHeaders;
  }

  get IsTableSelectDisabled(): boolean {
    const subjectId = this.RuleForm.get('subjectId')?.value;
    const authId = this.RuleForm.get('authId')?.value;
    
    if (!subjectId) return true;
    if (!authId) return true;
    if (this.IsLoadingTables) return true;
    if (this.IsCheckingTrackingHeaders) return true;
    if (!this.AuthorityHasTrackingHeaders) return true;
    
    return false;
  }

  get IsHeaderSelectDisabled(): boolean {
    const tableId = this.RuleForm.get('tableId')?.value;
    const authId = this.RuleForm.get('authId')?.value;
    if (!authId) return true; 
    if (!tableId) return true;
    if (this.IsLoadingHeaders) return true;
    if (this.IsCheckingTrackingHeaders) return true;
    if (!this.AuthorityHasTrackingHeaders) return true;
    
    return false;
  }
}