import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '@app/core/services/api.service';

interface Subject {
  id: number;
  name: string;
}

interface Authority {
  id: number;
  name: string;
  type?: string;
  subjectId?: number;
}


interface CreateCaseFileRequest {
  caseNumber: string;
  location?: string;
  filingDate?: Date;
  observations?: string;
  subjectId?: number;
  authorityIds?: number[];
}

@Component({
  selector: 'app-case-forms',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './case-forms.component.html',
  styleUrl: './case-forms.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CaseFormsComponent implements OnInit, OnChanges {
  private readonly apiService = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly fb = inject(FormBuilder);

  @Input() isVisible: boolean = false;
  @Output() isVisibleChange = new EventEmitter<boolean>();
  @Output() caseCreated = new EventEmitter<any>();

  protected caseForm: FormGroup;
  protected subjects: Subject[] = [];
  protected authorities: Authority[] = [];
  protected filteredAuthorities: Authority[] = [];
  protected isLoading: boolean = false;
  protected isSubmitting: boolean = false;
  protected error: string | null = null;

  constructor() {
    this.caseForm = this.fb.group({
      caseNumber: ['', [Validators.required]],
      location: [''],
      filingDate: [''],
      observations: [''],
      subjectId: ['', [Validators.required]],
      authorityIds: ['', [Validators.required]]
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
    this.error = null;

    try {
      await Promise.all([
        this.LoadSubjects(),
        this.LoadAuthorities()
      ]);
    } catch (error) {
      this.HandleError('Error al cargar los datos iniciales');
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  private async LoadSubjects(): Promise<void> {
    try {
      const response = await firstValueFrom(this.apiService.Get<Subject[]>('subjects'));
      this.subjects = response.data || [];
      console.log('Subjects loaded:', this.subjects);
    } catch (error) {
      console.error('Error loading subjects:', error);
      this.subjects = [];
    }
  }

  private async LoadAuthorities(): Promise<void> {
    try {
      const response = await firstValueFrom(this.apiService.Get<Authority[]>('authorities'));
      this.authorities = response.data || [];
      this.filteredAuthorities = [...this.authorities];
      console.log('Authorities loaded:', this.authorities);
    } catch (error) {
      console.error('Error loading authorities:', error);
      this.authorities = [];
      this.filteredAuthorities = [];
    }
  }


  protected OnSubjectChange(): void {
    const subjectId = this.caseForm.get('subjectId')?.value;
    if (subjectId) {
      this.filteredAuthorities = this.authorities.filter(auth => auth.subjectId === subjectId);
    } else {
      this.filteredAuthorities = [...this.authorities];
    }
    this.caseForm.get('authorityIds')?.setValue('');
    this.cdr.detectChanges();
  }

  protected OnSubmit(): void {
    if (this.caseForm.valid) {
      this.isSubmitting = true;
      this.error = null;

      const formData = this.BuildFormData();
      this.CreateCaseFile(formData);
    } else {
      this.MarkFormGroupTouched();
      this.error = 'Por favor completa todos los campos requeridos';
    }
  }

  private BuildFormData(): FormData {
    const formValues = this.caseForm.value;
    const formData = new FormData();

    // Agregar campos básicos
    formData.append('caseNumber', formValues.caseNumber);
    if (formValues.location) formData.append('location', formValues.location);
    if (formValues.filingDate) formData.append('filingDate', formValues.filingDate);
    if (formValues.observations) formData.append('observations', formValues.observations);
    if (formValues.subjectId) formData.append('subjectId', formValues.subjectId.toString());

    // Agregar arrays
    if (formValues.authorityIds) {
      formData.append('authorityIds', JSON.stringify([formValues.authorityIds]));
    }

    return formData;
  }

  private async CreateCaseFile(formData: FormData): Promise<void> {
    try {
      const response = await firstValueFrom(this.apiService.Post('case-files', formData));
      this.HandleSuccess(response);
    } catch (error) {
      this.HandleError('Error al crear el caso');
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

  private HandleError(message: string): void {
    this.error = message;
    this.isSubmitting = false;
  }

  protected CloseModal(): void {
    this.isVisible = false;
    this.isVisibleChange.emit(false);
    this.ResetForm();
  }

  private ResetForm(): void {
    this.caseForm.reset();
    this.error = null;
    this.filteredAuthorities = [...this.authorities];
    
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
}
