import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '@app/core/services/api.service';
import { ToastService } from '@app/core/services/toast.service';
import { AuthService } from '@app/core/services/auth.service';
import { ClientService } from '@app/core/services/client.service';
import { Client } from '@app/core/models/client.interface';

interface Subject {
  id: number;
  name: string;
}

interface Authority {
  id: number;
  name: string;
}

interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
}

interface CaseFileForEdit {
  id: number;
  caseNumber: string;
  location: string;
  observations: string;
  caseStatus: string;
  subject?: { id: number; name: string };
  authority?: { id: number; name: string };
  room?: Room;
  client: { id: number; name: string; email: string; phoneNumber: string };
  assignedUsers: Array<{ id: number; firstName: string; lastName: string; email: string }>;
  isDirectAppeal?: boolean | null;
  isLandlord?: boolean | null;
}

interface Room {
  id: number;
  roomName: string;
  roomNumber: number;
}

@Component({
  selector: 'app-case-forms',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './case-forms.component.html',
  styleUrl: './case-forms.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CaseFormsComponent implements OnInit, OnChanges {
  private readonly apiService = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly fb = inject(FormBuilder);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly clientService = inject(ClientService);

  @Input() isVisible: boolean = false;
  @Input() caseFileId?: number;
  @Output() isVisibleChange = new EventEmitter<boolean>();
  @Output() caseCreated = new EventEmitter<any>();
  @Output() caseUpdated = new EventEmitter<any>();

  protected caseForm: FormGroup;
  protected subjects: Subject[] = [];
  protected authorities: Authority[] = [];
  protected filteredAuthorities: Authority[] = [];
  protected users: User[] = [];
  protected filteredUsers: User[] = [];
  protected selectedUsers: User[] = [];
  protected userSearchQuery: string = '';
  protected showUserDropdown: boolean = false;
  protected isLoading: boolean = false;
  protected isSubmitting: boolean = false;
  protected filteredClients: Client[] = [];
  protected clientSearchQuery: string = '';
  protected showClientDropdown: boolean = false;
  protected isClientSelected: boolean = false;
  protected isEditMode: boolean = false;
  protected filteredSourceCases: any[] = [];
  protected sourceCaseSearchQuery: string = '';
  protected showSourceCaseDropdown: boolean = false;
  private sourceCaseSearchTimeout: any;
  protected rooms: Room[] = [];
  protected filteredRooms: Room[] = [];
  protected isLoadingRooms: boolean = false;
  protected locationOptions: string[] = ['Presencial', 'En línea'];
  protected isLeaseAuthority: boolean = false;

  constructor() {
    this.caseForm = this.fb.group({
      caseNumber: [''], 
      location: [''],
      observations: [''],
      subjectId: ['', [Validators.required]],
      authorityId: ['', [Validators.required]],
      userId: ['', [Validators.required]],
      roomId: [''],
      clientSearch: [''], 
      clientId: [null], 
      newClientEmail: [{ value: '', disabled: true }, [Validators.email]],
      newClientPhone: [{ value: '', disabled: true }],
      isDirectAppeal: [null],
      sourceCaseNumber: [''],
      newClientObservations: [{ value: '', disabled: true }],
      isLandlord: [null]
    });
  }

  ngOnInit(): void {
    if (this.isVisible) {
      this.InitializeComponent();
      this.caseForm.get('authorityId')?.valueChanges.subscribe(id => {
      this.CheckIfLeaseAuthority(id);
    });
    }
  }

  private CheckIfLeaseAuthority(authorityId?: string | number): void {
    const subjectId = this.caseForm.get('subjectId')?.value;
    const subject = this.subjects.find(s => s.id == subjectId);

    if (subject && subject.name.trim().toLowerCase() === 'civil') {
      this.isLeaseAuthority = true;

      if (this.caseForm.get('isLandlord')?.value === null && !this.isEditMode) {
        this.caseForm.get('isLandlord')?.setValue(true);
      }
    } else {
      this.isLeaseAuthority = false;
      this.caseForm.get('isLandlord')?.setValue(null);
    }
    
    this.cdr.detectChanges();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible'] && changes['isVisible'].currentValue === true) {
      this.InitializeComponent();
    }
    
    if (changes['caseFileId']) {
      this.isEditMode = !!this.caseFileId;
    }
  }

  private async InitializeComponent(): Promise<void> {
    this.isEditMode = !!this.caseFileId;
    await this.LoadInitialData();
    
    if (this.isEditMode && this.caseFileId) {
      await this.LoadCaseFileForEdit(this.caseFileId);
    } else {
      const savedDraft = localStorage.getItem('CaseFormDraft');
      
      if (savedDraft) {
        this.LoadDraftData(JSON.parse(savedDraft));
      } else {
        this.PreselectCurrentUser();
      }
    }
  }

  private async LoadDraftData(draft: any): Promise<void> {
    this.caseForm.patchValue(draft.formValues);
    const subjectId = this.caseForm.get('subjectId')?.value;
    if (subjectId) {
      await Promise.all([
        this.LoadAuthorities(), 
        this.LoadRooms()       
      ]);
    }
    if (draft.selectedUsers && draft.selectedUsers.length > 0) {
      this.selectedUsers = draft.selectedUsers;
    } else {
      this.PreselectCurrentUser(); 
    }
    this.clientSearchQuery = draft.clientSearchQuery || '';
    this.isClientSelected = draft.isClientSelected;
    this.EnableNewClientFields(!this.isClientSelected && this.clientSearchQuery.length > 0);
    
    this.caseForm.markAsDirty();
    this.cdr.detectChanges();
  }

  private async LoadInitialData(): Promise<void> {
  this.isLoading = true;

  try {
    await Promise.all([
      this.LoadSubjects(),
      this.LoadAuthorities()
    ]);
    
    const subjectId = this.caseForm.get('subjectId')?.value;
    if (subjectId) {
      await this.LoadRooms();
    }
  } catch (error) {
    console.error('Error al cargar los datos iniciales:', error);
    this.toastService.ShowError('Error al cargar los datos iniciales');
  } finally {
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}

  private PreselectCurrentUser(): void {
    const currentUser = this.authService.GetCurrentUser();
    if (currentUser && !this.isEditMode) {
      const userForSelection: User = {
        id: currentUser.id,
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        email: currentUser.email,
        username: currentUser.email
      };
      
      if (!this.selectedUsers.find(u => u.id === userForSelection.id)) {
        this.selectedUsers.push(userForSelection);
        const userIdControl = this.caseForm.get('userId');
        if (userIdControl) {
          userIdControl.setValue(this.selectedUsers.map(u => u.id));
          if (userIdControl.hasError('required')) {
            userIdControl.setErrors(null);
          }
        }
        this.cdr.detectChanges();
      }
    }
  }

  private async LoadCaseFileForEdit(caseFileId: number): Promise<void> {
    try {
      this.isLoading = true;
      const response = await firstValueFrom(
        this.apiService.Get<CaseFileForEdit>(`case-files/ForEdit/${caseFileId}`)
      );
      
      const caseData = response.data;
      
      if (!caseData) {
        this.toastService.ShowError('No se encontraron datos del expediente');
        return;
      }

      if (caseData.location && !this.locationOptions.includes(caseData.location)) {
        this.locationOptions = [...this.locationOptions, caseData.location];
      }
      
      this.caseForm.patchValue({
        caseNumber: caseData.caseNumber,
        location: caseData.location || '',
        observations: caseData.observations || '',
        subjectId: caseData.subject?.id || '',
        authorityId: caseData.authority?.id || '',
        isDirectAppeal: caseData.isDirectAppeal ?? null,
        roomId: caseData.room?.id || '',
        isLandlord: caseData.isLandlord ?? null
      });

      if (caseData.subject?.id) {
      await Promise.all([
        this.LoadAuthorities(),
        this.LoadRooms() 
      ]);
      
      if (caseData.authority?.id) {
           const loadedAuth = this.authorities.find(a => a.id === caseData.authority?.id);
           if (loadedAuth && loadedAuth.name.toLowerCase().includes('arrendamiento')) {
             this.isLeaseAuthority = true;
           }
        }
    }

      if (caseData.client) {
        this.clientSearchQuery = caseData.client.name;
        this.isClientSelected = true;
        let phoneValue = caseData.client.phoneNumber || '';
        if (phoneValue.startsWith('+52')) {
          phoneValue = phoneValue.substring(3);
        } else if (phoneValue.startsWith('52')) {
          phoneValue = phoneValue.substring(2);
        }
        
        this.caseForm.patchValue({
          clientId: caseData.client.id,
          newClientEmail: caseData.client.email,
          newClientPhone: phoneValue,
          newClientObservations: (caseData.client as any).observations || ''
        });
        this.caseForm.get('clientSearch')?.disable();
        this.EnableNewClientFields(false, caseData.client as any);
      }

      if (caseData.assignedUsers && caseData.assignedUsers.length > 0) {
        this.selectedUsers = caseData.assignedUsers.map(u => ({
          id: u.id,
          firstName: u.firstName,
          lastName: u.lastName,
          email: u.email,
          username: ''
        }));
        this.caseForm.patchValue({
          userId: this.selectedUsers.map(u => u.id)
        });
      }

    } catch (error) {
      console.error('Error al cargar datos del expediente:', error);
      this.toastService.ShowError('Error al cargar datos del expediente');
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  private async LoadSubjects(): Promise<void> {
    try {
      const response = await firstValueFrom(this.apiService.Get<Subject[]>('subjects/GetAllSubjects'));
      this.subjects = response.data || [];
    } catch (error) {
      this.toastService.ShowError('Error al cargar las materias');
      console.error('Error loading subjects:', error);
      this.subjects = [];
    }
  }

  private async LoadAuthorities(): Promise<void> {
    try {
      const subjectId = this.caseForm.get('subjectId')?.value;
      
      if (subjectId) {
        const endpoint = `Authorities/GetAllAuthoritiesBySubjectId/${subjectId}`;
        const response = await firstValueFrom(this.apiService.Get<Authority[]>(endpoint));
        this.authorities = response.data || [];
        this.filteredAuthorities = [...this.authorities];
      } else {
        this.authorities = [];
        this.filteredAuthorities = [];
      }
    } catch (error) {
      console.error('Error loading authorities:', error);
      this.toastService.ShowError('Error al cargar las autoridades');
      this.authorities = [];
      this.filteredAuthorities = [];
    }
  }

  protected OnUserSearch(event: any): void {
    this.userSearchQuery = event.target.value;
    
    if (this.userSearchQuery.length > 0) {
      this.SearchUsersInBackend(this.userSearchQuery);
      this.showUserDropdown = true;
    } else {
      this.filteredUsers = [];
      this.showUserDropdown = false;
    }
    
    this.cdr.detectChanges();
  }

  async SearchUsersInBackend(query: string): Promise<void> {
    try {
      const searchParams = {
        search: query,
        limit: 20
      };

      const response = await firstValueFrom(
        this.apiService.Get<User[]>('users/GetAllUsersBySearch', searchParams)
      );

      this.filteredUsers = response.data || [];
      this.showUserDropdown = true;
    } catch (err) {
      console.error('Error al buscar usuarios:', err);
      this.toastService.ShowError('Error al buscar usuarios');
      this.filteredUsers = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  SelectUser(user: User): void {
    if (!this.selectedUsers.find(u => u.id === user.id)) {
      this.selectedUsers.push(user);
      const userIdControl = this.caseForm.get('userId');
      if (userIdControl) {
        userIdControl.setValue(this.selectedUsers.map(u => u.id));
        if (userIdControl.hasError('required')) {
          userIdControl.setErrors(null);
        }
      }
    }
    this.userSearchQuery = '';
    this.showUserDropdown = false;
    this.filteredUsers = [];
    this.cdr.detectChanges();
  }

  RemoveSelectedUser(userId: number): void {
    this.selectedUsers = this.selectedUsers.filter(u => u.id !== userId);
    const userIdControl = this.caseForm.get('userId');
    if (userIdControl) {
      if (this.selectedUsers.length === 0) {
        userIdControl.setValue('', { emitEvent: false });
        userIdControl.setErrors({ required: true });
      } else {
        userIdControl.setValue(this.selectedUsers.map(u => u.id));
        if (userIdControl.hasError('required') && this.selectedUsers.length > 0) {
          userIdControl.setErrors(null);
        }
      }
    }
    this.cdr.detectChanges();
  }

  OnUserInputFocus(): void {
    if (this.userSearchQuery.length > 0) {
      this.showUserDropdown = true;
    }
  }

  OnUserInputBlur(): void {
    setTimeout(() => {
      this.showUserDropdown = false;
      this.cdr.detectChanges();
    }, 200);
  }

  protected OnClientSearch(event: any): void {
    if (this.isEditMode) {
      return;
    }

    this.clientSearchQuery = event.target.value;
    this.isClientSelected = false;

    const clientIdControl = this.caseForm.get('clientId');
    if (clientIdControl) {
      clientIdControl.reset();
    }
    this.EnableNewClientFields(true);

    if (this.clientSearchQuery.length > 0) {
      this.SearchClientsInBackend(this.clientSearchQuery);
      this.showClientDropdown = true;
    } else {
      this.filteredClients = [];
      this.showClientDropdown = false;
    }
    
    this.cdr.detectChanges();
  }

  async SearchClientsInBackend(query: string): Promise<void> {
    try {
      const clients = await firstValueFrom(
        this.clientService.SearchByName(query)
      );
      this.filteredClients = clients || [];
      this.showClientDropdown = true;
    } catch (err) {
      console.error('Error al buscar clientes:', err);
      this.toastService.ShowError('Error al buscar clientes');
      this.filteredClients = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  SelectClient(client: Client): void {
    const clientIdControl = this.caseForm.get('clientId');
    if (clientIdControl) {
      clientIdControl.setValue(client.id);
    }
    
    this.isClientSelected = true;
    this.clientSearchQuery = client.name; 
    this.EnableNewClientFields(false, client); 

    this.showClientDropdown = false;
    this.filteredClients = [];
    this.cdr.detectChanges();
  }

  private EnableNewClientFields(enable: boolean, client: Client | null = null): void {
    const emailControl = this.caseForm.get('newClientEmail');
    const phoneControl = this.caseForm.get('newClientPhone');
    const observationsControl = this.caseForm.get('newClientObservations');

    if (emailControl && phoneControl && observationsControl) {
      if (enable) {
        emailControl.enable();
        phoneControl.enable();
        observationsControl.enable();
        emailControl.reset();
        phoneControl.reset();
        observationsControl.reset();
      } else if (client) {
        emailControl.disable();
        phoneControl.disable();
        observationsControl.disable();
        emailControl.setValue(client.email);
        let phoneValue = client.phoneNumber || '';
        if (phoneValue.startsWith('+52')) {
          phoneValue = phoneValue.substring(3);
        } else if (phoneValue.startsWith('52')) {
          phoneValue = phoneValue.substring(2);
        }
        phoneControl.setValue(phoneValue);
        observationsControl.setValue(client.observations || '');
      } else {
        emailControl.disable();
        phoneControl.disable();
        observationsControl.disable();
      }
    }
  }

  OnClientInputFocus(): void {
    if (!this.isEditMode && this.clientSearchQuery.length > 0) {
      this.showClientDropdown = true;
    }
  }

  OnClientInputBlur(): void {
    setTimeout(() => {
      this.showClientDropdown = false;
      this.cdr.detectChanges();
    }, 200);
  }

  protected OnPhoneBlur(): void {
    const phoneControl = this.caseForm.get('newClientPhone');
    if (phoneControl && phoneControl.value && !phoneControl.disabled) {
      let phoneValue = phoneControl.value.trim().replace(/\s+/g, '');
      
      if (phoneValue.startsWith('52')) {
        phoneValue = phoneValue.substring(2);
      }
      
      if (phoneValue.length > 0) {
        phoneControl.setValue(phoneValue, { emitEvent: false });
      }
    }
    this.cdr.detectChanges();
  }

  private FormatPhoneNumber(phone: string | undefined): string | undefined {
    if (!phone || !phone.trim()) {
      return undefined;
    }

    let phoneValue = phone.trim().replace(/\s+/g, '');
    
    phoneValue = phoneValue.replace(/\D/g, '');
    
    if (phoneValue.startsWith('52')) {
      phoneValue = phoneValue.substring(2);
    }
    
    if (phoneValue.length > 0) {
      return `+52${phoneValue}`;
    }
    
    return undefined;
  }

  protected async OnSubjectChange(): Promise<void> {
  this.caseForm.get('authorityId')?.setValue('');
  this.caseForm.get('roomId')?.setValue('');

  this.CheckIfLeaseAuthority();
  
  await Promise.all([
    this.LoadAuthorities(),
    this.LoadRooms()
  ]);
  
  this.cdr.detectChanges();
}

  protected OnSubmit(): void {
    this.UpdateClientValidators();
    
    if (this.selectedUsers.length === 0) {
      const userIdControl = this.caseForm.get('userId');
      if (userIdControl) {
        userIdControl.setErrors({ required: true });
        userIdControl.markAsTouched();
      }
      this.cdr.detectChanges();
    }

    if (this.caseForm.valid) {
      this.isSubmitting = true;
      const formData = this.BuildFormData();
      
      if (this.isEditMode && this.caseFileId) {
        this.UpdateCaseFile(this.caseFileId, formData);
      } else {
        this.CreateCaseFile(formData);
      }
    } else {
      this.MarkFormGroupTouched();
      console.warn('Formulario inválido - faltan campos requeridos');
      this.toastService.ShowError('Formulario inválido - faltan campos requeridos');
    }
  }

  private BuildFormData(): FormData {
    const formValues = this.caseForm.getRawValue();
    const formData = new FormData();

    const userIds = this.selectedUsers.map(u => u.id);
    
    if (userIds.length > 0) formData.append('userId', JSON.stringify(userIds));
    
    formData.append('caseNumber', formValues.caseNumber);
    if (formValues.location) formData.append('location', formValues.location);
    if (formValues.observations) formData.append('observations', formValues.observations);
    if (formValues.subjectId) formData.append('subjectId', formValues.subjectId.toString());

    if (formValues.roomId) {
    formData.append('roomId', formValues.roomId.toString());
  }
  
    if (formValues.authorityId) {
      formData.append('authorityId', formValues.authorityId.toString());
    }

    if (this.isLeaseAuthority && formValues.isLandlord !== null && formValues.isLandlord !== undefined) {
      formData.append('isLandlord', formValues.isLandlord.toString());
    }
    
    if (this.isEditMode && formValues.clientId) {
      formData.append('clientId', formValues.clientId.toString());
    }
    else if (!this.isEditMode) {
      if (this.isClientSelected && formValues.clientId) {
        formData.append('clientId', formValues.clientId.toString());
      } else if (!this.isClientSelected && this.clientSearchQuery.length > 0) {
        // Construir el objeto newClient y enviarlo como JSON stringificado
        const newClientData: any = {
          name: this.clientSearchQuery,
          email: formValues.newClientEmail
        };
        
        const formattedPhone = this.FormatPhoneNumber(formValues.newClientPhone);
        if (formattedPhone) {
          newClientData.phoneNumber = formattedPhone;
        }
        
        if (formValues.newClientObservations) {
          newClientData.observations = formValues.newClientObservations;
        }
        
        // Enviar como JSON stringificado en lugar de campos anidados
        formData.append('newClient', JSON.stringify(newClientData));
      }
    }

    if (this.IsAmparoSelected() && formValues.isDirectAppeal !== null) {
      formData.append('isDirectAppeal', formValues.isDirectAppeal.toString());
      
      if (formValues.isDirectAppeal && formValues.sourceCaseNumber) {
        formData.append('sourceCaseNumber', formValues.sourceCaseNumber.trim());
      }
    }

    return formData;
  }

  protected IsAmparoSelected(): boolean {
    const subjectId = this.caseForm.get('subjectId')?.value;
    if (!subjectId) return false;
    
    const selectedSubject = this.subjects.find(s => s.id === Number(subjectId));
    return selectedSubject?.name?.toLowerCase() === 'amparo';
  }

  protected async OnSourceCaseSearch(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const query = input.value.trim();
    this.sourceCaseSearchQuery = query;

    if (this.sourceCaseSearchTimeout) {
      clearTimeout(this.sourceCaseSearchTimeout);
    }

    const isNumeric = /^\d+$/.test(query);
    const minLength = isNumeric ? 1 : 2;

    if (query.length < minLength) {
      this.filteredSourceCases = [];
      this.showSourceCaseDropdown = false;
      this.cdr.markForCheck();
      return;
    }

    this.sourceCaseSearchTimeout = setTimeout(async () => {
      try {
        const response = await firstValueFrom(
          this.apiService.Get<any[]>('case-files/GetAmparoCaseBySearch', { search: query })
        );
        this.filteredSourceCases = response.data || [];
        this.showSourceCaseDropdown = this.filteredSourceCases.length > 0;
        this.cdr.markForCheck();
      } catch (error) {
        this.filteredSourceCases = [];
        this.showSourceCaseDropdown = false;
        this.cdr.markForCheck();
      }
    }, 300);
  }

  protected SelectSourceCase(caseFile: any): void {
    this.caseForm.patchValue({ sourceCaseNumber: caseFile.caseNumber });
    this.sourceCaseSearchQuery = caseFile.caseNumber;
    this.showSourceCaseDropdown = false;
    this.cdr.markForCheck();
  }

  protected OnSourceCaseBlur(): void {
    setTimeout(() => {
      this.showSourceCaseDropdown = false;
      this.cdr.markForCheck();
    }, 200);
  }

  private UpdateClientValidators(): void {
    const emailControl = this.caseForm.get('newClientEmail');
    const phoneControl = this.caseForm.get('newClientPhone');
    const clientIdControl = this.caseForm.get('clientId');

    if (emailControl && phoneControl && clientIdControl) {
      if (this.isEditMode) {
        emailControl.clearValidators();
        phoneControl.clearValidators();
        clientIdControl.clearValidators();
      }
      else {
        if (this.isClientSelected) {
          emailControl.removeValidators([Validators.required]);
          phoneControl.removeValidators([Validators.required]);
          clientIdControl.setValidators([Validators.required]);
        } else {
          emailControl.setValidators([Validators.required, Validators.email]);
          phoneControl.setValidators([Validators.required]);
          clientIdControl.clearValidators();
        }
      }
      
      emailControl.updateValueAndValidity({ emitEvent: false });
      phoneControl.updateValueAndValidity({ emitEvent: false });
      clientIdControl.updateValueAndValidity({ emitEvent: false });
    }
  }


  private async CreateCaseFile(formData: FormData): Promise<void> {
    try {
      const response: any = await firstValueFrom(this.apiService.Post('case-files', formData));
      
      if (response.created === false) {
        this.toastService.ShowWarning('El expediente ya existe. No se creó un nuevo expediente.');
        console.warn('Expediente ya existente:', response.data);
      } else {
        this.toastService.ShowSuccess('Expediente creado exitosamente');
        localStorage.removeItem('CaseFormDraft');
        this.caseCreated.emit(response.data);
        this.isSubmitting = true;
        this.CloseModal();
        this.ResetForm();
      }
    } catch (error: any) {
      const errorMessage = error?.error?.message || error?.message || 'Error al crear el expediente';
      this.toastService.ShowError(errorMessage);
      console.error('Error al crear el expediente:', error);
    } finally {
      this.isSubmitting = false;
      this.cdr.detectChanges();
    }
  }

  private async UpdateCaseFile(caseFileId: number, formData: FormData): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.apiService.Patch(`case-files/UpdateBasicInfo/${caseFileId}`, formData)
      );
      this.toastService.ShowSuccess('Expediente actualizado exitosamente');
      this.caseUpdated.emit(response.data);
      this.CloseModal();
      this.ResetForm();
    } catch (error: any) {
      const errorMessage = error?.error?.message || 'Error al actualizar el expediente';
      this.toastService.ShowError(errorMessage);
      console.error('Error al actualizar el expediente:', error);
    } finally {
      this.isSubmitting = false;
      this.cdr.detectChanges();
    }
  }

  protected CloseModal(saveDraft: boolean = true): void {
  if (saveDraft && this.caseForm.dirty && !this.isSubmitting) {
    const draftData = {
      formValues: this.caseForm.getRawValue(),
      selectedUsers: this.selectedUsers,
      clientSearchQuery: this.clientSearchQuery,
      isClientSelected: this.isClientSelected
    };
    localStorage.setItem('CaseFormDraft', JSON.stringify(draftData));
  } else {
    localStorage.removeItem('CaseFormDraft');
  }

  this.isVisible = false;
  this.isVisibleChange.emit(false);
  this.ResetForm();
}

  public OnCancel(): void {
    this.CloseModal(false);
  }

  private ResetForm(): void {
    this.caseForm.reset();
    this.caseForm.get('clientSearch')?.enable();
    this.filteredAuthorities = [...this.authorities];
    this.filteredRooms = []; 
    this.rooms = []; 
    this.selectedUsers = [];
    this.userSearchQuery = '';
    this.showUserDropdown = false;
    this.filteredUsers = [];
    this.filteredClients = [];
    this.clientSearchQuery = '';
    this.showClientDropdown = false;
    this.isClientSelected = false;
    this.isEditMode = false;
    this.EnableNewClientFields(false); 
    this.locationOptions = ['Presencial', 'En línea'];
    
    if (!this.isEditMode) {
      this.PreselectCurrentUser();
    }
    
    if (this.subjects.length === 0) {
      this.LoadInitialData();
    }
  }

  private MarkFormGroupTouched(): void {
    Object.keys(this.caseForm.controls).forEach(key => {
      const control = this.caseForm.get(key);
      if (control) {
        control.markAsTouched();
      }
    });
  }

  protected GetFieldError(fieldName: string): string | null {
    const field = this.caseForm.get(fieldName);
    if (field && field.invalid && field.touched) {
      if (field.errors?.['required']) {
        return 'Este campo es requerido';
      }
      if (field.errors?.['email']) {
        return 'Correo electrónico inválido';
      }
    }
    return null;
  }

  PreventInputBlur(event: MouseEvent): void {
    event.preventDefault();
  }

  private async LoadRooms(): Promise<void> {
  try {
    const subjectId = this.caseForm.get('subjectId')?.value;
    
    if (subjectId) {
      this.isLoadingRooms = true;
      const endpoint = `rooms/subject/${subjectId}`;
      const response = await firstValueFrom(this.apiService.Get<Room[]>(endpoint));
      this.rooms = response.data || [];
      this.filteredRooms = [...this.rooms];
      
      console.log(`Cargadas ${this.rooms.length} salas para subject ${subjectId}`);
    } else {
      this.rooms = [];
      this.filteredRooms = [];
    }
  } catch (error) {
    console.error('Error loading rooms:', error);
    this.toastService.ShowWarning('No se pudieron cargar las salas');
    this.rooms = [];
    this.filteredRooms = [];
  } finally {
    this.isLoadingRooms = false;
    this.cdr.detectChanges();
  }
}

  public PreventModalClose(event: MouseEvent): void {
    event.stopPropagation();
  }

  public OnBackdropClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const currentTarget = event.currentTarget as HTMLElement;

    if (target !== currentTarget) {
      return;
    }

    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) {
      return;
    }

    this.CloseModal();
  }
}