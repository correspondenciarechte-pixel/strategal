import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '@app/core/services/api.service';
import { ToastService } from '@app/core/services/toast.service';
import { AuthService } from '@app/core/services/auth.service';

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

  @Input() isVisible: boolean = false;
  @Output() isVisibleChange = new EventEmitter<boolean>();
  @Output() caseCreated = new EventEmitter<any>();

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

  constructor() {
    this.caseForm = this.fb.group({
      caseNumber: ['', [Validators.required]],
      location: [''],
      filingDate: [''],
      observations: [''],
      subjectId: ['', [Validators.required]],
      authorityId: ['', [Validators.required]],
      userId: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    if (this.isVisible) {
      this.LoadInitialData();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible'] && changes['isVisible'].currentValue === true) {
      this.LoadInitialData();
    }
  }

  protected async LoadInitialData(): Promise<void> {
    this.isLoading = true;

    try {
      await Promise.all([
        this.LoadSubjects(),
        this.LoadAuthorities()
      ]);
    } catch (error) {
      console.error('Error al cargar los datos iniciales:', error);
      this.toastService.ShowError('Error al cargar los datos iniciales');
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
      this.caseForm.get('userId')?.setValue(this.selectedUsers.map(u => u.id));
    }
    this.userSearchQuery = '';
    this.showUserDropdown = false;
    this.filteredUsers = [];
    this.cdr.detectChanges();
  }

  RemoveSelectedUser(userId: number): void {
    this.selectedUsers = this.selectedUsers.filter(u => u.id !== userId);
    this.caseForm.get('userId')?.setValue(this.selectedUsers.map(u => u.id));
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

  protected async OnSubjectChange(): Promise<void> {
    this.caseForm.get('authorityId')?.setValue('');
    await this.LoadAuthorities();
    this.cdr.detectChanges();
  }

  protected OnSubmit(): void {
    if (this.caseForm.valid) {
      this.isSubmitting = true;

      const formData = this.BuildFormData();
      this.CreateCaseFile(formData);
    } else {
      this.MarkFormGroupTouched();
      console.warn('Formulario inválido - faltan campos requeridos');
      this.toastService.ShowError('Formulario inválido - faltan campos requeridos');
    }
  }

  private BuildFormData(): FormData {
    const formValues = this.caseForm.value;
    const formData = new FormData();

    const userIds = this.AddCurrentUserToUserIdList();
    if (userIds.length > 0) formData.append('userId', JSON.stringify(userIds));
    
    formData.append('caseNumber', formValues.caseNumber);
    if (formValues.location) formData.append('location', formValues.location);
    if (formValues.filingDate) formData.append('filingDate', formValues.filingDate);
    if (formValues.observations) formData.append('observations', formValues.observations);
    if (formValues.subjectId) formData.append('subjectId', formValues.subjectId.toString());
  
    if (formValues.authorityId) {
      formData.append('authorityId', formValues.authorityId.toString());
    }

    return formData;
  }

  private AddCurrentUserToUserIdList(): number[] {
    const currentUser = this.authService.GetCurrentUser();
    const selectedUserIds = this.caseForm.get('userId')?.value || [];
    
    const userIds = selectedUserIds.map((id: any) => parseInt(id, 10)).filter((id: number) => !isNaN(id));    
    if (currentUser && !userIds.includes(currentUser.id))  userIds.push(currentUser.id);
    
    return userIds;
  }

  private async CreateCaseFile(formData: FormData): Promise<void> {
    try {
      const response = await firstValueFrom(this.apiService.Post('case-files', formData));
      this.HandleSuccess(response);
    } catch (error) {
      this.toastService.ShowError('Error al crear el caso');
      console.error('Error al crear el caso:', error);
    } finally {
      this.isSubmitting = false;
      this.cdr.detectChanges();
    }
  }

  private HandleSuccess(response: any): void {
    this.caseCreated.emit(response.data);
    this.CloseModal();
    this.ResetForm();
  }

  protected CloseModal(): void {
    this.isVisible = false;
    this.isVisibleChange.emit(false);
    this.ResetForm();
  }

  private ResetForm(): void {
    this.caseForm.reset();
    this.filteredAuthorities = [...this.authorities];
    this.selectedUsers = [];
    this.userSearchQuery = '';
    this.showUserDropdown = false;
    this.filteredUsers = [];
    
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
    }
    return null;
  }

  PreventInputBlur(event: MouseEvent): void {
    event.preventDefault();
  }

}