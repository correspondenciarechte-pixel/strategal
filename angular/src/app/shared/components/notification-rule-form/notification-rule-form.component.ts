import { Component, OnInit, ViewEncapsulation, ChangeDetectorRef, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { NotificationRulesService } from '../../../core/services/notification-rules.service';
import { NotificationRule } from '../../../core/services/notification-rules.service';
import { ToastService } from '../../../core/services/toast.service';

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

  Rules: NotificationRule[] = [];
  filteredRules: NotificationRule[] = [];
  paginatedRules: NotificationRule[] = [];
  
  Subjects: Subject[] = [];

  Authorities: Authority[] = [];
  FilteredAuthorities: Authority[] = [];

  // Filtros
  selectedTriggerType: string = 'all';
  selectedSubjectId: number | null = null;
  selectedAuthId: number | null = null;

  // Paginación
  currentPage: number = 1;
  rulesPerPage: number = 10;
  totalPages: number = 0;
  totalRules: number = 0;
  pageSizeOptions: number[] = [5, 10, 25, 50, 100];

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

  private readonly toastService = inject(ToastService);

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private rulesService: NotificationRulesService
  ) {}

  async ngOnInit(): Promise<void> {
    this.InitForm();
    await this.LoadSubjects();
    await this.LoadRules();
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
      lagTimeType: ['before'], // 'before' o 'after'
      lagDays: [null],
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

  private normalizeNumberValue(value: any): number | undefined {
    if (value === null || value === undefined || value === '' || value === 'null' || value === 'undefined') {
      return undefined;
    }
    const numValue = Number(value);
    return isNaN(numValue) ? undefined : numValue;
  }

async LoadRules(): Promise<void> {
    try {
      const response: any = await firstValueFrom(this.rulesService.GetAll());
      const dbRules = Array.isArray(response) ? response : (response.data || []);
      
      // Normalizar los datos del backend
      this.Rules = dbRules.map((rule: any) => ({
        ...rule,
        DaysBeforeLag: this.normalizeNumberValue(rule.DaysBeforeLag),
        DaysAfterLag: this.normalizeNumberValue(rule.DaysAfterLag),
        TableId: this.normalizeNumberValue(rule.TableId),
        HeaderId: this.normalizeNumberValue(rule.HeaderId),
      }));
      
      // Cargar autoridades únicas de las reglas (después de cargar materias)
      if (this.Subjects.length > 0) {
        await this.LoadAllAuthoritiesFromRules();
      }
      
      this.ApplyFilters();
      this.cdr.markForCheck();
    } catch (error) {
      console.error('Error loading notification rules:', error);
      this.Rules = [];
      this.filteredRules = [];
      this.paginatedRules = [];
      this.totalRules = 0;
      this.totalPages = 0;
      this.cdr.markForCheck();
    }
  }

  ApplyFilters(): void {
    let filtered = [...this.Rules];

    // Filtro por tipo de trigger
    if (this.selectedTriggerType !== 'all') {
      const triggerType = this.selectedTriggerType === 'evento' ? 1 : 2;
      filtered = filtered.filter(rule => rule.TriggerType === triggerType);
    }

    // Filtro por materia
    if (this.selectedSubjectId !== null) {
      filtered = filtered.filter(rule => rule.SubjectId === this.selectedSubjectId);
    }

    // Filtro por autoridad
    if (this.selectedAuthId !== null) {
      filtered = filtered.filter(rule => rule.AuthId === this.selectedAuthId);
    }

    this.filteredRules = filtered;
    this.totalRules = filtered.length;
    this.totalPages = Math.ceil(this.totalRules / this.rulesPerPage);
    
    // Aplicar paginación
    this.ApplyPagination();
  }

  ApplyPagination(): void {
    const startIndex = (this.currentPage - 1) * this.rulesPerPage;
    const endIndex = startIndex + this.rulesPerPage;
    this.paginatedRules = this.filteredRules.slice(startIndex, endIndex);
  }

  OnTriggerTypeFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedTriggerType = target.value;
    this.currentPage = 1;
    this.ApplyFilters();
  }

  OnSubjectFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedSubjectId = target.value ? parseInt(target.value, 10) : null;
    this.currentPage = 1;
    this.ApplyFilters();
  }

  OnAuthorityFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.selectedAuthId = target.value ? parseInt(target.value, 10) : null;
    this.currentPage = 1;
    this.ApplyFilters();
  }

  // Métodos de paginación
  GoToFirstPage(): void {
    if (this.currentPage !== 1) {
      this.currentPage = 1;
      this.ApplyPagination();
    }
  }

  GoToLastPage(): void {
    if (this.currentPage !== this.totalPages) {
      this.currentPage = this.totalPages;
      this.ApplyPagination();
    }
  }

  GoToPreviousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.ApplyPagination();
    }
  }

  GoToNextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.ApplyPagination();
    }
  }

  GoToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.currentPage = page;
      this.ApplyPagination();
    }
  }

  OnPageSizeChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const newPageSize = parseInt(target.value, 10);
    
    if (newPageSize !== this.rulesPerPage) {
      this.rulesPerPage = newPageSize;
      this.currentPage = 1;
      this.ApplyFilters();
    }
  }

  GetPageNumbers(): number[] {
    const pages: number[] = [];
    const maxPagesToShow = 5;
    const halfPages = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, this.currentPage - halfPages);
    let endPage = Math.min(this.totalPages, this.currentPage + halfPages);

    if (this.currentPage <= halfPages) {
      endPage = Math.min(maxPagesToShow, this.totalPages);
    }

    if (this.currentPage > this.totalPages - halfPages) {
      startPage = Math.max(1, this.totalPages - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  GetStartIndex(): number {
    return this.totalRules === 0 ? 0 : (this.currentPage - 1) * this.rulesPerPage + 1;
  }

  GetEndIndex(): number {
    const endIndex = this.currentPage * this.rulesPerPage;
    return Math.min(endIndex, this.totalRules);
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

  async LoadAllAuthoritiesFromRules(): Promise<void> {
    // Extraer IDs únicos de autoridades de las reglas
    const authorityIds = new Set<number>();
    this.Rules.forEach(rule => {
      if (rule.AuthId) {
        authorityIds.add(rule.AuthId);
      }
    });

    // Cargar autoridades de todas las materias para tener los nombres completos
    const allAuthorities = new Map<number, string>();
    
    for (const subject of this.Subjects) {
      try {
        const response = await firstValueFrom(
          this.apiService.Get<any>(`Authorities/GetAllAuthoritiesBySubjectId/${subject.id}`)
        );
        const authorities = response?.data || (Array.isArray(response) ? response : []);
        
        authorities.forEach((auth: any) => {
          if (authorityIds.has(auth.id) && !allAuthorities.has(auth.id)) {
            allAuthorities.set(auth.id, auth.name);
          }
        });
      } catch (error) {
        // Continuar con la siguiente materia si hay error
        console.warn(`Error loading authorities for subject ${subject.id}:`, error);
      }
    }

    // Actualizar la lista de autoridades
    allAuthorities.forEach((name, id) => {
      if (!this.Authorities.find(a => a.id === id)) {
        this.Authorities.push({ id, name });
      }
    });

    // Ordenar por nombre
    this.Authorities.sort((a, b) => a.name.localeCompare(b.name));
    this.cdr.markForCheck();
  }

  async LoadAllTablesAndHeadersFromRules(): Promise<void> {
    // Extraer combinaciones únicas de (subjectId, authId) para reglas que no sean tracking
    const workflowTableKeys = new Set<string>();
    const trackingTableKeys = new Set<string>();
    
    this.Rules.forEach(rule => {
      const key = `${rule.SubjectId}-${rule.AuthId || 'null'}`;
      if (rule.IsTrackingTable) {
        trackingTableKeys.add(key);
      } else if (rule.TableId) {
        workflowTableKeys.add(key);
      }
    });

    // Cargar tablas de workflow
    for (const key of workflowTableKeys) {
      const [subjectIdStr, authIdStr] = key.split('-');
      const subjectId = parseInt(subjectIdStr, 10);
      const authId = authIdStr === 'null' ? null : parseInt(authIdStr, 10);
      
      try {
        let params: any = { subjectId };
        if (authId) {
          params.authorityId = authId;
        }

        const response = await firstValueFrom(
          this.apiService.Get<any>('SubWorkflowTables', params)
        );
        
        const tables = (response && response.data) ? response.data : (Array.isArray(response) ? response : []);
        
        // Agregar tablas que no estén ya en WorkflowTables
        tables.forEach((table: any) => {
          if (!this.WorkflowTables.find(t => t.id === table.id)) {
            this.WorkflowTables.push({
              id: table.id,
              tableName: table.tableName,
              description: table.description,
              isActive: table.isActive,
              headers: table.headers || []
            });
          }
        });
      } catch (error) {
        console.warn(`Error loading workflow tables for subject ${subjectId}, auth ${authId}:`, error);
      }
    }

    // Cargar headers de tracking
    for (const key of trackingTableKeys) {
      const [subjectIdStr, authIdStr] = key.split('-');
      const subjectId = parseInt(subjectIdStr, 10);
      const authId = authIdStr === 'null' ? null : parseInt(authIdStr, 10);
      
      try {
        let params: any = { subjectId };
        if (authId) {
          params.authorityId = authId;
        }

        const response = await firstValueFrom(
          this.apiService.Get<TrackingHeader[]>('TrackingCaseFile/headers', params)
        );
        
        const headers = (response && response.data) ? response.data : (Array.isArray(response) ? response : []);
        
        // Agregar headers que no estén ya en TrackingHeaders
        headers.forEach((header: any) => {
          if (!this.TrackingHeaders.find(h => h.id === header.id)) {
            this.TrackingHeaders.push({
              id: header.id,
              headerName: header.headerName,
              displayOrder: header.displayOrder,
              color: header.color,
              lagDays: header.lagDays
            });
          }
        });
      } catch (error) {
        console.warn(`Error loading tracking headers for subject ${subjectId}, auth ${authId}:`, error);
      }
    }

    this.cdr.markForCheck();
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
      lagTimeType: 'before',
      lagDays: null,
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
    
    const lagTimeType = rule.DaysBeforeLag !== undefined ? 'before' : 'after';
    const lagDays = rule.DaysBeforeLag !== undefined ? rule.DaysBeforeLag : rule.DaysAfterLag;
    
    this.RuleForm.patchValue({
      subjectId: rule.SubjectId,
      authId: rule.AuthId || null,
      tableId: rule.IsTrackingTable ? this.TRACKING_TABLE_ID : (rule.TableId || null),
      headerId: rule.HeaderId || null,
      isSendToUsers: rule.IsSendToUsers,
      isSendToClients: rule.IsSendToClients,
      triggerType: rule.TriggerType,
      lagTimeType: lagTimeType,
      lagDays: lagDays || null,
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
    const lagDaysControl = this.RuleForm.get('lagDays');

    if (triggerType === 2) { 
      lagDaysControl?.setValidators([Validators.required, Validators.min(0)]);
    } else { 
      lagDaysControl?.clearValidators();
      lagDaysControl?.setValue(null);
    }

    lagDaysControl?.updateValueAndValidity();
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

  async OnSubmit(): Promise<void> {
    if (this.RuleForm.invalid || !this.HasAtLeastOneRecipient || !this.HasAtLeastOneChannel) {
      console.error('Formulario inválido');
      return;
    }

    const formValue = this.RuleForm.value;

    let frequencyValue: string | undefined = undefined;
    if (formValue.triggerType === 2) {
      if (formValue.frequency === 'custom') {
        const month = formValue.customMonth || '*';
        const day = formValue.customDay || '*';
        const hour = formValue.customHour || '0';
        frequencyValue = `0 ${hour} ${day} ${month} *`;
      } else if (formValue.frequency && formValue.frequency !== 'custom') {
        frequencyValue = formValue.frequency;
      } else {
        frequencyValue = '0 9 * * *';
      }
    }
    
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
      EventKey: formValue.triggerType === 1 ? formValue.eventKey : undefined,
      Frequency: frequencyValue,
      DaysBeforeLag: formValue.triggerType === 2 && formValue.lagTimeType === 'before' ? formValue.lagDays : undefined,
      DaysAfterLag: formValue.triggerType === 2 && formValue.lagTimeType === 'after' ? formValue.lagDays : undefined,
      Channel: channels,
      Template: formValue.template,
      IsActive: formValue.isActive
    };

    try {
      if (this.IsEditMode && this.EditingRuleId) {
        await firstValueFrom(this.rulesService.Update(this.EditingRuleId, rule));
        this.toastService.ShowSuccess('Regla actualizada correctamente', 'Éxito');
      } else {
        await firstValueFrom(this.rulesService.Create(rule));
        this.toastService.ShowSuccess('Regla creada correctamente', 'Éxito');
      }

      await this.LoadRules();
      this.ApplyFilters();
      
      this.CloseModal();
    } catch (error: any) {
      console.error('Error al guardar:', error);
      const errorMessage = error?.message || error?.error?.message || 'Ocurrió un error al guardar la regla';
      this.toastService.ShowError(errorMessage, 'Error al guardar');
    }
  }

  async ToggleRuleStatus(rule: NotificationRule, event?: Event): Promise<void> {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (!rule.Id) {
      console.error('No se puede actualizar una regla sin ID');
      this.toastService.ShowError('No se puede actualizar una regla sin ID', 'Error');
      return;
    }

    // Obtener el nuevo estado del checkbox (invertir el estado actual)
    const newStatus = !rule.IsActive;
    const previousStatus = rule.IsActive;

    console.log('ToggleRuleStatus llamado:', { ruleId: rule.Id, newStatus, previousStatus });

    // Actualizar estado localmente primero (optimistic update)
    rule.IsActive = newStatus;
    this.cdr.markForCheck();

    try {
      console.log('Llamando al backend para actualizar estado...');
      // Actualizar en el backend solo el campo IsActive
      const response = await firstValueFrom(
        this.rulesService.Update(rule.Id, { IsActive: newStatus } as NotificationRule)
      );
      console.log('Respuesta del backend:', response);
      
      // Recargar las reglas para asegurar sincronización
      await this.LoadRules();
      this.ApplyFilters();
      
      this.toastService.ShowSuccess(
        `Regla ${newStatus ? 'activada' : 'desactivada'} correctamente`,
        'Estado actualizado'
      );
    } catch (error: any) {
      console.error('Error al actualizar el estado de la regla:', error);
      // Revertir el cambio si falla
      rule.IsActive = previousStatus;
      this.cdr.markForCheck();
      
      const errorMessage = error?.message || error?.error?.message || 'Error al actualizar el estado de la regla';
      this.toastService.ShowError(errorMessage, 'Error al actualizar estado');
    }
  }

  async DeleteRule(ruleId: number): Promise<void> {
    if (confirm('¿Estás seguro de que deseas eliminar esta regla?')) {
      try {
        await firstValueFrom(this.rulesService.Delete(ruleId));
        this.toastService.ShowSuccess('Regla eliminada correctamente', 'Éxito');
        
        await this.LoadRules();
        this.ApplyFilters();
      } catch (error: any) {
        console.error('Error eliminando:', error);
        const errorMessage = error?.message || error?.error?.message || 'Error al eliminar la regla';
        this.toastService.ShowError(errorMessage, 'Error al eliminar');
      }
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

  HasValidDaysBeforeLag(rule: NotificationRule): boolean {
    const value = rule.DaysBeforeLag;
    if (value === null || value === undefined) return false;
    if (typeof value === 'string' && value === '') return false;
    const numValue = Number(value);
    return !isNaN(numValue);
  }

  HasValidDaysAfterLag(rule: NotificationRule): boolean {
    const value = rule.DaysAfterLag;
    if (value === null || value === undefined) return false;
    if (typeof value === 'string' && value === '') return false;
    const numValue = Number(value);
    return !isNaN(numValue);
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