import { ChangeDetectionStrategy, Component, OnInit, OnDestroy, AfterViewInit, ChangeDetectorRef, Input, Output, EventEmitter, signal, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { TaskService } from '../../../core/services/task.service';
import { FileContentService } from '../../../core/services/file-content.service';
import { CommonModule } from '@angular/common';
import { firstValueFrom, Observable, Subject, of, EMPTY } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import { RouterModule } from '@angular/router';
import { CreateTaskDto } from '../../../core/models/task.model';
import { ToastService } from '../../../core/services/toast.service';
import { AuthService } from '../../../core/services/auth.service';
import { TaskTemplate } from '../task-template/task-template.component';
import { decodeFileName } from '@app/core/utils/encoding.utils';

interface Requisito {
  id: string;
  label: string;
  checked: boolean;
  file: File | null;
  fileName: string;
  editing: boolean;
  isRequirement?: boolean;
  isFromTemplate?: boolean;
  observations?: string;
  url?: string;
}

interface Instruccion {
  id: string;
  titulo: string;
  descripcion: string;
  editing: boolean;
}

interface PoliticasProcedimientos {
  fileName: string;
  content: string;
  plainText: string;
  contentLength: number;
  file?: File; // New property to store the actual file
  url?: string; // New property to store the server URL
}

@Component({
  selector: 'app-taskcard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule],
  templateUrl: './taskcard.component.html',
  styleUrl: './taskcard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskcardComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  @Input() caseFileId?: number;
  @Output() taskCreated = new EventEmitter<any>();
  @Input() templateData?: TaskTemplate;
  @Input() mode: 'create-task' | 'save-to-template' | 'use-template' = 'create-task';



  taskForm: FormGroup;
  users: any[] = [];
  filteredUsers: any[] = [];
  selectedUsers: any[] = [];
  searchQuery: string = '';
  showUserDropdown: boolean = false;

  priorities: any[] = [];
  loadingPriorities = false;

  cases: any[] = [];
  filteredCases: any[] = [];
  selectedCase: any = null;
  caseSearchQuery: string = '';
  showCaseDropdown: boolean = false;
  submitting = false;
  requisitos: Requisito[] = [];
  documentosApoyo: Requisito[] = [];
  instrucciones: Instruccion[] = [];
  protected politicasProcedimientos: PoliticasProcedimientos | null = null;
  private politicasObjectURL: string | null = null;
  isReadingFile = signal<boolean>(false);
  loading = false;

  // Almacenar labels originales para detectar cambios
  private originalDocumentLabels: Map<string, string> = new Map();

  // Stepper properties
  currentStep: number = 1;
  totalSteps: number = 4;

  // Template form data (for save-to-template mode)
  templateForm: FormGroup;
  subjects: Array<{ id: number; name: string }> = [];
  authorities: Array<{ id: number; name: string }> = [];
  selectedSubjectId: number | null = null;
  selectedAuthorityId: number | null = null;
  pendingTemplateId: number | null = null;

  private userSearchSubject = new Subject<string>();
  private caseSearchSubject = new Subject<string>();

  private userSearchTimeout: any;
  private caseSearchTimeout: any;
  private userBlurTimeout: any;
  private caseBlurTimeout: any;

  constructor(
    // private fb: FormBuilder, // Removed due to inject
    private apiService: ApiService,
    private taskService: TaskService,
    private fileContentService: FileContentService,
    private cdr: ChangeDetectorRef,
    private toastService: ToastService,
    private authService: AuthService,
    private sanitizer: DomSanitizer
  ) {
    this.taskForm = this.fb.group({
      title: ['', Validators.required],
      description: [''],
      priority: [null, Validators.required],
      dueDate: [null],
      caseId: [null]
    });

    // Template form for save-to-template mode
    this.templateForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(255)]],
      authority: ['', [Validators.required, Validators.maxLength(255)]],
      subject: ['', [Validators.required, Validators.maxLength(255)]],
      description: ['']
    });
  }


  async ngOnInit(): Promise<void> {
    this.users = [];
    await this.LoadPriorities();
    this.SetupSearchDebounce();

    // Adjust total steps if in save-to-template mode
    if (this.mode === 'save-to-template') {
      this.totalSteps = 5;
      this.currentStep = 0; // Start at template data step
      await this.LoadSubjects();
      // En modo plantilla, hacer title y priority opcionales
      this.taskForm.get('title')?.clearValidators();
      this.taskForm.get('priority')?.clearValidators();
      this.taskForm.get('title')?.updateValueAndValidity({ emitEvent: false });
      this.taskForm.get('priority')?.updateValueAndValidity({ emitEvent: false });
    } else {
      this.totalSteps = 4;
      this.currentStep = 1;
      // En modo crear tarea, mantener validaciones requeridas
      this.taskForm.get('title')?.setValidators([Validators.required]);
      this.taskForm.get('priority')?.setValidators([Validators.required]);
      this.taskForm.get('title')?.updateValueAndValidity({ emitEvent: false });
      this.taskForm.get('priority')?.updateValueAndValidity({ emitEvent: false });
    }

    // Load template data if editing
    if (this.templateData) {
      if (this.mode === 'save-to-template' && this.templateData.id) {
        // Editing existing template - sincronizar valores del formulario
        // Asegurar que subjects esté cargado antes de sincronizar
        if (this.subjects.length === 0) {
          await this.LoadSubjects();
        }

        // Sincronizar valores usando el método dedicado
        await this.SyncTemplateFormValues();

        this.currentStep = 1; // Skip template step if editing
      }

      if (this.templateData.policyDocumentLink) {
        this.politicasProcedimientos = {
          fileName: this.templateData.policyDocumentLink.fileName,
          content: '',
          plainText: '',
          contentLength: 0,
          url: this.templateData.policyDocumentLink.url
        };
      }

      // Inicializar labels originales cuando hay documentLinks en la plantilla
      if (this.templateData.documentLinks?.length) {
        this.originalDocumentLabels.clear();
        this.templateData.documentLinks.forEach(docLink => {
          this.originalDocumentLabels.set(docLink.fileName, docLink.label || docLink.fileName);
        });
      }

      if ((this.templateData as any).parsedTaskData) {
        this.LoadFromSavedTaskData((this.templateData as any).parsedTaskData);
      } else if (this.mode === 'use-template' && this.templateData.documentLinks?.length) {
        if (this.documentosApoyo.length === 0) {
          this.documentosApoyo = this.templateData.documentLinks.map((docLink) => ({
            id: docLink.fileName,
            label: docLink.label || docLink.fileName,
            checked: false,
            editing: false,
            file: null,
            fileName: docLink.fileName,
            isRequirement: false,
            isFromTemplate: true,
            observations: '',
            url: docLink.url
          }));
          this.cdr.detectChanges();
        } else {
          const docMap = new Map(this.templateData.documentLinks.map(doc => [doc.fileName, doc]));
          this.documentosApoyo = this.documentosApoyo.map(doc => {
            const templateDoc = docMap.get(doc.fileName);
            if (templateDoc && !doc.file) {
              return {
                ...doc,
                label: templateDoc.label || doc.label || doc.fileName,
                url: templateDoc.url || doc.url
              };
            }
            return doc;
          });
          this.cdr.detectChanges();
        }
      }
    }
  }


  ngAfterViewInit(): void {
    setTimeout(() => {
      this.cdr.detectChanges();
    }, 100);
  }


  ngOnDestroy(): void {
    this.userSearchSubject.complete();
    this.caseSearchSubject.complete();

    if (this.userSearchTimeout) clearTimeout(this.userSearchTimeout);
    if (this.caseSearchTimeout) clearTimeout(this.caseSearchTimeout);
    if (this.userBlurTimeout) clearTimeout(this.userBlurTimeout);
    if (this.caseBlurTimeout) clearTimeout(this.caseBlurTimeout);
  }


  SetupSearchDebounce(): void {
    this.userSearchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(query => {
        if (query.length >= 2) {
          // Si hay un caseFileId, buscar solo usuarios asignados al expediente
          if (this.caseFileId) {
            return this.apiService.Get<any[]>(`users/GetUsersByCaseFile/${this.caseFileId}`, { search: query, limit: 20 });
          }
          // Si hay un expediente seleccionado, buscar solo usuarios asignados al expediente
          const caseId = this.selectedCase?.id || this.taskForm.get('caseId')?.value;
          if (caseId) {
            return this.apiService.Get<any[]>(`users/GetUsersByCaseFile/${caseId}`, { search: query, limit: 20 });
          }
          // Si no hay expediente, buscar en todos los usuarios
          return this.apiService.Get<any[]>('users/GetAllUsersBySearch', { search: query, limit: 20 });
        }
        return of({ data: [] });
      }),
      catchError(err => {
        console.error('Error in user search:', err);
        this.toastService.ShowError('Error al buscar usuarios');
        return of({ data: [] });
      })
    ).subscribe({
      next: (response) => {
        this.filteredUsers = response?.data || [];
        this.cdr.detectChanges();
      }
    });

    this.caseSearchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(query => {
        if (query.length >= 2) {
          return this.apiService.Get<any[]>('case-files/GetCaseBySearch', { search: query });
        }
        return of({ data: [] });
      }),
      catchError(err => {
        console.error('Error in case search:', err);
        this.toastService.ShowError('Error al buscar casos');
        return of({ data: [] });
      })
    ).subscribe({
      next: (response) => {
        this.filteredCases = response?.data || [];
        this.cdr.detectChanges();
      }
    });
  }

  async LoadPriorities(): Promise<void> {
    this.loadingPriorities = true;

    try {
      const response = await firstValueFrom(
        this.apiService.Get<any[]>('priorities', null, 300000)
      );

      this.priorities = response.data || [];

      const currentPriority = this.taskForm.get('priority')?.value;
      if (this.priorities.length > 0 && !currentPriority) {
        const defaultPriority = this.priorities.find(p => p.name === 'Baja') || this.priorities[0];
        if (defaultPriority) {
          this.taskForm.patchValue({ priority: defaultPriority.id }, { emitEvent: false });
        }
      }
    } catch (err) {
      this.toastService.ShowError('Error al cargar prioridades');
    } finally {
      this.loadingPriorities = false;
      this.cdr.detectChanges();
    }
  }

  OnFileSelected(event: any, section: string): void {
    const file = event.target.files[0];
    if (file) {
      let requisito = this.requisitos.find(r => r.id === section);

      if (!requisito) requisito = this.documentosApoyo.find(r => r.id === section);

      if (requisito) {
        requisito.file = file;
        requisito.fileName = file.name;
        
        // Si el label es el valor por defecto o está vacío, poner el nombre del archivo como título
        const defaultLabels = ['Nuevo documento de apoyo', 'Nuevo requisito', ''];
        if (defaultLabels.includes(requisito.label?.trim() || '')) {
          requisito.label = file.name;
        }
        
        this.cdr.detectChanges();
      }
    }
  }

  AddInfo(section: string): void {
    if (section === 'requisitos') {
      const newId = `requisito_${Date.now()}`;
      const newRequisito: Requisito = {
        id: newId,
        label: 'Nuevo requisito',
        checked: false,
        file: null,
        fileName: '',
        editing: true,
        isRequirement: true
      };
      this.requisitos.push(newRequisito);
      this.cdr.detectChanges();
    } else if (section === 'documentos-apoyo') {
      const newId = `apoyo_${Date.now()}`;
      const newDocumento: Requisito = {
        id: newId,
        label: 'Nuevo documento de apoyo',
        checked: false,
        file: null,
        fileName: '',
        editing: true,
        isRequirement: false
      };
      this.documentosApoyo.push(newDocumento);
      this.cdr.detectChanges();
    } else if (section === 'instrucciones') {
      const newId = `instruccion_${Date.now()}`;
      const newInstruccion: Instruccion = {
        id: newId,
        titulo: '',
        descripcion: '',
        editing: true
      };
      this.instrucciones.push(newInstruccion);
      this.cdr.detectChanges();
    }
  }

  removedDocumentFileNames: string[] = [];

  async RemoveRequisito(index: number, section: string = 'requisitos'): Promise<void> {
    if (section === 'documentos-apoyo') {
      const removed = this.documentosApoyo[index];
      if (removed && removed.fileName && !removed.file) {
        this.removedDocumentFileNames.push(removed.fileName);
      }
      this.documentosApoyo.splice(index, 1);
      this.cdr.detectChanges();

      if (this.templateData?.id && !removed.file) {
        await this.UploadTemplateDocuments();
      }
    } else if (section === 'requisitos') {
      this.requisitos.splice(index, 1);
    } else if (section === 'instrucciones') {
      this.instrucciones.splice(index, 1);
    }
    this.cdr.detectChanges();
  }

  RemoveInstruccion(index: number): void {
    this.instrucciones.splice(index, 1);
    this.cdr.detectChanges();
  }

  StartEdit(index: number, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos[index].editing = true;
    } else if (section === 'documentos-apoyo') {
      this.documentosApoyo[index].editing = true;
    } else if (section === 'instrucciones') {
      this.instrucciones[index].editing = true;
    }
    this.cdr.detectChanges();

    setTimeout(() => {
      const input = document.getElementById(`edit-input-${section}-${index}`) as HTMLInputElement;
      if (input) {
        input.focus();
        input.select();
      }
    }, 100);
  }

  SaveEdit(index: number, newLabel: string, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos = [...this.requisitos];
      this.requisitos[index] = {
        ...this.requisitos[index],
        label: newLabel || this.requisitos[index].label,
        editing: false
      };
    } else if (section === 'documentos-apoyo') {
      this.documentosApoyo = [...this.documentosApoyo];
      this.documentosApoyo[index] = {
        ...this.documentosApoyo[index],
        label: newLabel || this.documentosApoyo[index].label,
        editing: false
      };
    } else if (section === 'instrucciones') {
      this.instrucciones = [...this.instrucciones];
      this.instrucciones[index] = {
        ...this.instrucciones[index],
        titulo: newLabel || this.instrucciones[index].titulo,
        editing: false
      };
    }
    this.cdr.detectChanges();
  }

  SaveInstruccion(index: number, titulo: string, descripcion: string): void {
    this.instrucciones[index].titulo = titulo;
    this.instrucciones[index].descripcion = descripcion?.trim() || 'Sin descripción';
    this.instrucciones[index].editing = false;
    this.cdr.detectChanges();
  }

  CancelEdit(index: number, section: string = 'requisitos'): void {
    if (section === 'requisitos') {
      this.requisitos[index].editing = false;
    } else if (section === 'documentos-apoyo') {
      this.documentosApoyo[index].editing = false;
    } else if (section === 'instrucciones') {
      this.instrucciones[index].editing = false;
    }
    this.cdr.detectChanges();
  }

  RemoveFile(requisitoId: string): void {
    let requisito = this.requisitos.find(r => r.id === requisitoId);

    if (!requisito) {
      requisito = this.documentosApoyo.find(r => r.id === requisitoId);
    }

    if (requisito) {
      requisito.file = null;
      requisito.fileName = '';

      const fileInput = document.getElementById(`file-${requisitoId}`) as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }

      this.cdr.detectChanges();
    }
  }

  async OnPoliticasFileSelected(event: any): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['.txt', '.docx', '.doc', '.pdf'];

    if (!allowedExtensions.includes(fileExtension)) {
      this.toastService.ShowError('Formato no soportado. Use .txt, .doc, .pdf o .docx');
      this.ResetPoliticasFileInput(event.target);
      return;
    }

    // Validar tamaño
    if (!this.fileContentService.ValidateFileSize(file, 10)) {
      this.toastService.ShowError('El archivo es demasiado grande. Máximo 10MB');
      this.ResetPoliticasFileInput(event.target);
      return;
    }

    await this.ReadFileContent(file, event.target);
  }

  private async ReadFileContent(file: File, inputElement?: HTMLInputElement): Promise<void> {
    try {
      this.isReadingFile.set(true);

      const fileInfo = this.fileContentService.GetFileInfo(file);
      const isTextOrDoc = fileInfo.extension === 'txt' || fileInfo.extension === 'doc' || fileInfo.extension === 'docx';

      let content = '';
      let plainText = '';
      let contentLength = 0;

      // Only try to read content if it's a text-based format
      if (isTextOrDoc) {
        try {
          const parsedContent = await this.fileContentService.ReadFileContent(file);
          content = this.NormalizeHtml(parsedContent.html);
          plainText = parsedContent.text;
          contentLength = parsedContent.text.length;
        } catch (readError) {
          console.warn('Could not read file content for preview, treating as generic file:', readError);
        }
      }

      this.politicasProcedimientos = {
        fileName: fileInfo.name,
        content: content,
        plainText: plainText,
        contentLength: contentLength,
        file: file
      };

      this.cdr.markForCheck();
      this.cdr.detectChanges();
      this.toastService.ShowSuccess('Archivo cargado correctamente');
    } catch (error) {
      console.error('Error al leer el archivo:', error);
      this.toastService.ShowError('Error al leer el contenido del archivo');
      this.ResetPoliticasFileInput(inputElement as HTMLInputElement);
    } finally {
      this.isReadingFile.set(false);
      this.cdr.markForCheck();
      this.cdr.detectChanges();
    }
  }

  private ResetPoliticasFileInput(inputElement?: HTMLInputElement): void {
    if (inputElement) {
      inputElement.value = '';
    } else {
      const fileInput = document.getElementById('politicas-file') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
    }
    this.cdr.markForCheck();
  }



  RemovePoliticasProcedimientos(): void {
    this.politicasProcedimientos = null;

    const fileInput = document.getElementById('politicas-file') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }

    // Forzar detección de cambios con OnPush
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  OnUserSearch(event: any): void {
    this.searchQuery = event.target.value;

    if (this.userSearchTimeout) clearTimeout(this.userSearchTimeout);

    if (this.searchQuery.length >= 2) {
      this.showUserDropdown = true;
      this.cdr.detectChanges();

      this.userSearchTimeout = setTimeout(() => {
        this.SearchUsersDirect(this.searchQuery);
      }, 300);
    } else {
      this.filteredUsers = [];
      this.showUserDropdown = false;
    }

    this.cdr.detectChanges();
  }


  async SearchUsersDirect(query: string): Promise<void> {
    try {
      const searchParams = { search: query, limit: 20 };
      let response;

      // Si hay un caseFileId, buscar solo usuarios asignados al expediente
      if (this.caseFileId) {
        response = await firstValueFrom(
          this.apiService.Get<any[]>(`users/GetUsersByCaseFile/${this.caseFileId}`, searchParams)
        );
      }
      // Si hay un expediente seleccionado, buscar solo usuarios asignados al expediente
      else if (this.selectedCase?.id || this.taskForm.get('caseId')?.value) {
        const caseId = this.selectedCase?.id || this.taskForm.get('caseId')?.value;
        response = await firstValueFrom(
          this.apiService.Get<any[]>(`users/GetUsersByCaseFile/${caseId}`, searchParams)
        );
      }
      // Si no hay expediente, buscar en todos los usuarios
      else {
        response = await firstValueFrom(
          this.apiService.Get<any[]>('users/GetAllUsersBySearch', searchParams)
        );
      }

      this.filteredUsers = response.data || [];

      if (this.filteredUsers.length > 0) {
        this.showUserDropdown = true;
      }
    } catch (err) {
      this.filteredUsers = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  async SearchCasesDirect(query: string): Promise<void> {
    try {
      const searchParams = { search: query };
      const response = await firstValueFrom(
        this.apiService.Get<any[]>('case-files/GetCaseBySearch', searchParams)
      );
      this.filteredCases = response.data || [];

      if (this.filteredCases.length > 0) {
        this.showCaseDropdown = true;
      }
    } catch (err) {
      this.filteredCases = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  FilterUsers(): void {
    if (!this.searchQuery.trim()) {
      this.filteredUsers = [...this.users];
      return;
    }

    const query = this.searchQuery.toLowerCase();
    this.filteredUsers = this.users.filter(user =>
      user.firstName?.toLowerCase().includes(query) ||
      user.lastName?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query)
    );
  }

  SelectUser(user: any): void {
    if (this.userBlurTimeout) {
      clearTimeout(this.userBlurTimeout);
    }

    this.selectedUsers = [user];
    this.searchQuery = '';
    this.showUserDropdown = false;
    this.filteredUsers = [];
    this.cdr.detectChanges();
  }

  RemoveSelectedUser(userId: number): void {
    this.selectedUsers = [];
    this.cdr.detectChanges();
  }

  OnUserInputFocus(): void {
    if (this.searchQuery.length > 0) {
      this.showUserDropdown = true;
    }
  }

  OnUserInputBlur(): void {
    if (this.selectedUsers.length === 0) {
      if (this.userBlurTimeout) clearTimeout(this.userBlurTimeout);

      this.userBlurTimeout = setTimeout(() => {
        if (this.filteredUsers.length === 0 || this.searchQuery.length < 2) {
          this.showUserDropdown = false;
          this.cdr.detectChanges();
        }
      }, 300);
    }
  }

  OnCaseSearch(event: any): void {
    this.caseSearchQuery = event.target.value;

    if (this.caseSearchTimeout) clearTimeout(this.caseSearchTimeout);

    if (this.caseSearchQuery.length >= 2) {
      this.showCaseDropdown = true;
      this.cdr.detectChanges();

      this.caseSearchTimeout = setTimeout(() => {
        this.SearchCasesDirect(this.caseSearchQuery);
      }, 500);
    } else {
      this.filteredCases = [];
      this.showCaseDropdown = false;
    }

    this.cdr.detectChanges();
  }


  SelectCase(caseItem: any): void {
    if (this.caseBlurTimeout) clearTimeout(this.caseBlurTimeout);

    this.selectedCase = caseItem;
    this.taskForm.get('caseId')?.setValue(caseItem.id);
    const normalizedCaseNumber = this.NormalizeCaseNumber(caseItem.caseNumber);
    this.caseSearchQuery = normalizedCaseNumber || (caseItem.id ? `ID: ${caseItem.id}` : '');
    this.showCaseDropdown = false;
    this.filteredCases = [];

    // Limpiar usuarios seleccionados y filtrados cuando se cambia el expediente
    // para que solo se muestren usuarios del nuevo expediente
    this.selectedUsers = [];
    this.filteredUsers = [];
    this.searchQuery = '';
    this.showUserDropdown = false;

    this.cdr.detectChanges();
  }

  RemoveSelectedCase(): void {
    this.selectedCase = null;
    this.taskForm.get('caseId')?.setValue(null);
    this.caseSearchQuery = '';
    this.cdr.detectChanges();
  }

  OnCaseInputFocus(): void {
    if (this.caseSearchQuery.length > 0) {
      this.showCaseDropdown = true;
    }
  }

  OnCaseInputBlur(): void {
    if (!this.selectedCase) {
      if (this.caseBlurTimeout) clearTimeout(this.caseBlurTimeout);

      this.caseBlurTimeout = setTimeout(() => {
        if (this.filteredCases.length === 0 || this.caseSearchQuery.length < 2) {
          this.showCaseDropdown = false;
          this.cdr.detectChanges();
        }
      }, 300);
    }
  }

  async OnSubmit(): Promise<void> {
    // If in template mode and on step 0, create template first
    if (this.mode === 'save-to-template' && this.currentStep === 0) {
      // Validar campos requeridos usando selectedSubjectId y selectedAuthorityId
      const nameValue = this.templateForm.get('name')?.value;
      const nameValid = nameValue && nameValue.trim().length > 0;
      const subjectValid = this.selectedSubjectId !== null && this.selectedSubjectId !== undefined;
      const authorityValid = this.selectedAuthorityId !== null && this.selectedAuthorityId !== undefined;

      if (!nameValid || !subjectValid || !authorityValid) {
        this.templateForm.markAllAsTouched();
        if (!nameValid) {
          this.templateForm.get('name')?.markAsTouched();
        }
        if (!subjectValid) {
          this.templateForm.get('subject')?.markAsTouched();
        }
        if (!authorityValid) {
          this.templateForm.get('authority')?.markAsTouched();
        }
        this.toastService.ShowError('Por favor completa todos los campos requeridos');
        return;
      }

      await this.CreateOrUpdateTemplate();
      if (this.templateData) {
        this.currentStep = 1; // Move to task details step
        this.cdr.markForCheck();
      }
      return;
    }

    // Validate current step
    if (!this.IsStepValid(this.currentStep)) {
      if (this.currentStep === 1) {
        this.MarkFormGroupTouched();
      }
      return;
    }

    // Determinar el último paso del formulario de tarea
    // En modo save-to-template: steps son 0 (datos plantilla), 1-4 (formulario de tarea), el último paso del formulario es 4
    // En modo normal: steps son 1-4 (formulario de tarea), el último paso es 4
    const lastTaskFormStep = 4;

    // Si no estamos en el último paso del formulario de tarea, avanzar al siguiente
    if (this.currentStep < lastTaskFormStep) {
      this.NextStep();
      return;
    }

    // Final submission - estamos en el último paso del formulario de tarea
    if (this.mode !== 'save-to-template' && !this.taskForm.valid) {
      this.MarkFormGroupTouched();
      return;
    }

    this.submitting = true;

    try {
      const validationResult = this.ValidateSubmissionData();
      if (!validationResult.isValid) {
        this.HandleSubmissionError(validationResult.errorMessage || 'Error de validación');
        return;
      }

      const taskData = await this.BuildTaskDataFromForm(validationResult.formData);
      await this.ProcessTaskSubmission(taskData, validationResult.caseId);

    } catch (error) {
      this.HandleSubmissionError('Error al procesar los datos de la tarea');
    }
  }

  /**
   * Valida los datos de envío del formulario
   * @returns { isValid: boolean; formData?: any; caseId?: number; errorMessage?: string }
   */
  private ValidateSubmissionData(): { isValid: boolean; formData?: any; caseId?: number; errorMessage?: string } {
    const formValues = this.taskForm.value;
    const priorityId = formValues.priority ? Number(formValues.priority) : null;
    const priority = priorityId ? this.priorities.find(p => p.id === priorityId) : null;
    const currentUser = this.authService.GetCurrentUser();
    const caseId = this.ResolveCaseId(formValues);

    if (!currentUser) {
      return { isValid: false, errorMessage: 'Usuario no autenticado' };
    }

    // En modo plantilla, la prioridad es opcional
    if (this.mode !== 'save-to-template') {
      if (!priority || !priorityId) {
        return { isValid: false, errorMessage: 'Por favor selecciona una prioridad válida' };
      }
    }

    return {
      isValid: true,
      formData: { formValues, priorityId, currentUser },
      caseId: caseId || undefined
    };
  }

  private async BuildTaskDataFromForm(formData: any): Promise<any> {
    const { formValues, priorityId, currentUser } = formData;
    const isUsingTemplate = this.mode === 'use-template' && this.templateData;

    const caseId = this.ResolveCaseId(formValues);

    const { taskData, documentosApoyoWithObservations } = await this.taskService.BuildTaskData(
      formValues,
      this.selectedUsers[0],
      this.politicasProcedimientos,
      this.instrucciones,
      this.documentosApoyo,
      priorityId,
      parseInt(currentUser.id, 10),
      isUsingTemplate ? this.templateData!.id : undefined
    );


    const enrichedTaskData = {
      ...taskData,
      caseId: caseId || null,
      politicasFileName: this.politicasProcedimientos?.fileName,
      documentosApoyoWithObservations
    };

    return enrichedTaskData;
  }

  private EnrichTaskData(taskData: any, caseId?: number): any {
    if (this.politicasProcedimientos?.fileName) {
      taskData.politicasFileName = this.politicasProcedimientos.fileName;
    }

    if (caseId) taskData.caseId = caseId;

    return taskData;
  }


  private async ProcessTaskSubmission(taskData: any, caseId?: number): Promise<void> {
    if (this.mode !== 'save-to-template') {
      if (!this.taskService.ValidateTaskData(taskData)) {
        this.HandleSubmissionError('Por favor completa todos los campos requeridos');
        return;
      }
    }

    const shouldSaveToTemplate = this.mode === 'save-to-template';
    if (shouldSaveToTemplate) {
      this.SaveTaskDataToTemplate(taskData);
    } else {
      await this.CreateTaskFromData(taskData, caseId);
    }
  }


  private async CreateTaskFromData(taskData: any, caseId?: number): Promise<void> {
    if (!caseId) {
      this.HandleSubmissionError('Debes asignar la tarea a un expediente');
      return;
    }

    // Usar documentosApoyoWithObservations que ya viene procesado desde BuildTaskData
    // Esto incluye los labels de los documentos de plantilla como observaciones
    const documentosApoyoWithObservations = taskData.documentosApoyoWithObservations;

    // Limpiar taskData eliminando campos que no deben enviarse en el DTO
    const { documentosApoyoWithObservations: _, documentosApoyo: __, ...cleanTaskData } = taskData;

    this.taskService.CreateTaskForCaseFileWithFiles(caseId, cleanTaskData, documentosApoyoWithObservations).subscribe({
      next: (response) => this.HandleTaskSubmitSuccess({ data: response, message: 'Tarea creada correctamente' }),
      error: (err) => this.toastService.ShowError(this.GetErrorMessage(err)),
      complete: () => { this.submitting = false; this.cdr.detectChanges(); }
    });
  }


  private HandleSubmissionError(message: string): void {
    this.toastService.ShowError(message);
    this.submitting = false;
    this.cdr.detectChanges();
  }

  private SaveTaskDataToTemplate(taskData: any): void {
    if (!this.templateData?.id) {
      this.toastService.ShowError('Error: No se encontró la plantilla');
      this.submitting = false;
      this.cdr.detectChanges();
      return;
    }

    // Limpiar taskData para la plantilla - solo guardar campos que el usuario agregó
    // No guardar campos específicos de tarea como caseId, assignedToId, assignedById, etc.
    const cleanTaskData: any = {};

    // Campos que SÍ deben guardarse en la plantilla (solo si existen y tienen valor)
    if (taskData.title && taskData.title.trim()) {
      cleanTaskData.title = taskData.title.trim();
    }
    if (taskData.description && taskData.description.trim()) {
      cleanTaskData.description = taskData.description.trim();
    }
    if (taskData.priorityId) {
      cleanTaskData.priorityId = taskData.priorityId;
    }
    if (taskData.dueDate) {
      cleanTaskData.dueDate = taskData.dueDate;
    }
    if (taskData.politicasProcedimientos && taskData.politicasProcedimientos.trim()) {
      cleanTaskData.politicasProcedimientos = taskData.politicasProcedimientos.trim();
    }
    if (taskData.instructions && Array.isArray(taskData.instructions) && taskData.instructions.length > 0) {
      cleanTaskData.instructions = taskData.instructions;
    }

    // NO guardar en la plantilla (campos que NO deben estar en el JSON):
    // - caseId (específico de cada tarea)
    // - assignedToId (específico de cada tarea)
    // - assignedById (específico de cada tarea)
    // - politicasFileName (metadata, no necesario)
    // - documentosApoyoWithObservations (se guardan en documentLinks por separado)
    // - documentosApoyo (se guardan en documentLinks por separado)

    const taskDataJson = JSON.stringify(cleanTaskData);

    // Asegurar que los labels originales estén inicializados si no lo están
    if (this.originalDocumentLabels.size === 0) {
      // Primero intentar desde templateData.documentLinks
      if (this.templateData?.documentLinks?.length) {
        this.templateData.documentLinks.forEach(docLink => {
          this.originalDocumentLabels.set(docLink.fileName, docLink.label || docLink.fileName);
        });
      }
      // Si aún no hay labels originales, inicializar desde los documentos actuales
      // Esto puede pasar cuando se está creando una nueva plantilla
      if (this.originalDocumentLabels.size === 0 && this.documentosApoyo.length > 0) {
        this.documentosApoyo.forEach(doc => {
          if (doc.fileName && !doc.file) {
            this.originalDocumentLabels.set(doc.fileName, doc.label || doc.fileName);
          }
        });
      }
      console.log('[SaveTaskDataToTemplate] Labels originales inicializados:', Array.from(this.originalDocumentLabels.entries()));
    }

    const updatedLabels: Array<{ fileName: string; label: string }> = [];

    const existingDocLabels = this.documentosApoyo
      .filter(doc => {
        if (!doc.fileName || doc.file) return false;

        // Comparar con el label original para detectar cambios
        const originalLabel = this.originalDocumentLabels.get(doc.fileName);
        const currentLabel = doc.label || doc.fileName;

        // Si no hay label original guardado, usar el fileName como original
        // Esto puede pasar cuando se carga una plantilla nueva
        if (originalLabel === undefined) {
          // Si no hay label original, inicializar con el label actual (no el fileName)
          this.originalDocumentLabels.set(doc.fileName, currentLabel);
          // No es un cambio si acabamos de inicializarlo
          return false;
        }

        // Incluir solo si el label cambió
        const hasChanged = originalLabel !== currentLabel;
        if (hasChanged) {
          console.log(`[SaveTaskDataToTemplate] Label cambiado para ${doc.fileName}: "${originalLabel}" -> "${currentLabel}"`);
        }
        return hasChanged;
      })
      .map(doc => ({
        fileName: doc.fileName!,
        label: doc.label || doc.fileName!
      }));

    // Labels de archivos nuevos (con archivo pendiente de subir)
    const newDocLabels = this.documentosApoyo
      .filter(doc => doc.file && doc.fileName)
      .map(doc => ({
        fileName: doc.fileName!, // Nombre del archivo original
        label: doc.label || doc.fileName! // Label editado por el usuario
      }));

    updatedLabels.push(...existingDocLabels, ...newDocLabels);

    console.log('[SaveTaskDataToTemplate] Labels actualizados a enviar:', updatedLabels);

    this.apiService.Put(`task-templates/${this.templateData.id}/taskdata`, { taskData: taskDataJson }).subscribe({
      next: async (response: any) => {
        if (response?.success) {
          const hasPoliticaFile = !!this.politicasProcedimientos?.file;
          const hasFileChanges = this.documentosApoyo.some(doc => doc.file) ||
            this.removedDocumentFileNames.length > 0 ||
            hasPoliticaFile;
          const hasLabelChanges = updatedLabels.length > 0;

          // Sincronizar labels si hay cambios reales, incluso sin cambios de archivos
          if (hasFileChanges || hasLabelChanges) {
            await this.UploadTemplateDocuments(updatedLabels);

            // Actualizar los labels originales después de guardar exitosamente
            if (hasLabelChanges) {
              updatedLabels.forEach(updated => {
                this.originalDocumentLabels.set(updated.fileName, updated.label);
              });
            }
          }

          this.HandleTaskSubmitSuccess({ data: response.data, message: 'Tarea guardada en plantilla correctamente' });
        }
      },
      error: (err) => {
        this.toastService.ShowError(this.GetErrorMessage(err));
        this.submitting = false;
        this.cdr.detectChanges();
      }
    });
  }
  private HandleTaskSubmitSuccess(response: any): void {
    const message = response?.message || 'Tarea creada correctamente';

    alert(message);

    const defaultPriority = this.priorities.find(p => p.name === 'Baja') || this.priorities[0];

    this.taskForm.reset({
      priority: defaultPriority?.id || null
    });

    this.requisitos = [];
    this.documentosApoyo = [];
    this.instrucciones = [];
    this.politicasProcedimientos = null;
    this.selectedUsers = [];
    this.searchQuery = '';
    this.showUserDropdown = false;
    this.selectedCase = null;
    this.caseSearchQuery = '';
    this.showCaseDropdown = false;
    this.filteredCases = [];

    this.taskCreated.emit(response.data);
    this.cdr.detectChanges();
  }



  private GetErrorMessage(error: any): string {
    if (error?.error?.message) {
      return error.error.message;
    }

    if (error?.message) {
      return error.message;
    }

    if (error?.status) {
      switch (error.status) {
        case 400:
          return 'Datos inválidos enviados al servidor';
        case 401:
          return 'No autorizado. Por favor inicia sesión nuevamente';
        case 403:
          return 'No tienes permisos para realizar esta acción';
        case 404:
          return 'Recurso no encontrado';
        case 422:
          return 'Error de validación en los datos';
        case 500:
          return 'Error interno del servidor';
        case 503:
          return 'Servicio no disponible temporalmente';
        default:
          return `Error del servidor (${error.status})`;
      }
    }

    if (error?.name === 'TimeoutError') {
      return 'Tiempo de espera agotado. Verifica tu conexión';
    }

    return 'Error inesperado. Por favor intenta nuevamente';
  }

  private MarkFormGroupTouched(): void {
    Object.keys(this.taskForm.controls).forEach(key => {
      const control = this.taskForm.get(key);
      if (control) {
        control.markAsTouched();
      }
    });
  }

  /**
   * Normaliza el número de expediente, convirtiendo null, undefined o el string "null" a null
   * @param caseNumber - El número de expediente a normalizar
   * @returns string | null - El número normalizado o null si está vacío
   */
  protected DecodeFileName(name: string | undefined | null): string {
    return decodeFileName(name);
  }

  private NormalizeCaseNumber(caseNumber: string | null | undefined): string | null {
    if (caseNumber === null || caseNumber === undefined) {
      return null;
    }

    // Si es el string "null", retornar null
    if (typeof caseNumber === 'string' && caseNumber.trim().toLowerCase() === 'null') {
      return null;
    }

    // Si es un string vacío después de trim, retornar null
    if (typeof caseNumber === 'string' && caseNumber.trim() === '') {
      return null;
    }

    return caseNumber.trim();
  }

  /**
   *  Resuelve el ID del expediente a usar para la tarea
   * @param formValues - Valores del formulario
   * @returns number | null - ID del expediente o null si no se encuentra
   */
  private ResolveCaseId(formValues: any): number | null {
    if (this.caseFileId) return this.caseFileId;
    if (formValues.caseId) return formValues.caseId;
    if (this.selectedCase?.id) return this.selectedCase.id;

    return null;
  }

  private LoadFromSavedTaskData(savedData: any): void {
    const priorityId = savedData.priorityId || null;
    const finalPriorityId = priorityId ||
      (this.priorities.find(p => p.name === 'Baja')?.id) ||
      (this.priorities[0]?.id);

    this.taskForm.patchValue({
      title: savedData.title || '',
      description: savedData.description || '',
      priority: finalPriorityId,
      dueDate: savedData.dueDate ? savedData.dueDate.split('T')[0] : null,
    });

    if (savedData.policiesAndProcedures) {
      const content = this.NormalizeHtml(this.ConvertPlainTextToHtml(savedData.policiesAndProcedures));
      this.politicasProcedimientos = {
        fileName: 'Políticas desde plantilla',
        content: content,
        plainText: savedData.policiesAndProcedures,
        contentLength: savedData.policiesAndProcedures.length
      };
    }

    if (savedData.caseId) {
      this.taskForm.patchValue({ caseId: savedData.caseId });

      this.apiService.Get(`case-files/${savedData.caseId}`).subscribe({
        next: (response: any) => {
          if (response?.data) {
            this.selectedCase = response.data;
            // Normalizar caseNumber: convertir null, undefined, o string "null" a string vacío
            this.caseSearchQuery = this.NormalizeCaseNumber(response.data.caseNumber) || '';
            this.cdr.detectChanges();
          }
        },
        error: (err) => {
          this.selectedCase = {
            id: savedData.caseId,
            caseNumber: `Expediente ID: ${savedData.caseId}`
          };
          this.caseSearchQuery = `Expediente ID: ${savedData.caseId}`;
          this.cdr.detectChanges();
        }
      });
    }

    if (savedData.assignedToId) {
      this.apiService.Get(`users/${savedData.assignedToId}`).subscribe({
        next: (response: any) => {
          if (response?.data) {
            this.selectedUsers = [response.data];
            this.cdr.detectChanges();
          }
        },
        error: (err) => this.toastService.ShowError('Error al cargar usuario')
      });
    }

    if (savedData.assignedToId) {
      this.apiService.Get(`users/${savedData.assignedToId}`).subscribe({
        next: (response: any) => {
          if (response?.data) {
            this.selectedUsers = [response.data];
            this.cdr.detectChanges();
          }
        },
        error: (err) => this.toastService.ShowError('Error al cargar usuario')
      });
    }

    if (savedData.instructions?.length) {
      this.instrucciones = savedData.instructions.map((inst: any, index: number) => ({
        id: `instruccion_${Date.now()}_${index}`,
        titulo: inst.title || inst.titulo || '', // Soporta ambos nombres
        descripcion: inst.description || inst.descripcion || '',
        editing: false
      }));
    }

    if (this.templateData?.documentLinks?.length) {
      // Guardar labels originales de la plantilla para comparar cambios después
      this.originalDocumentLabels.clear();
      this.templateData.documentLinks.forEach(docLink => {
        this.originalDocumentLabels.set(docLink.fileName, docLink.label || docLink.fileName);
      });

      if (this.documentosApoyo.length === 0) {
        // Cargar documentos desde la plantilla
        this.documentosApoyo = this.templateData.documentLinks.map((docLink) => ({
          id: docLink.fileName,
          label: docLink.label || docLink.fileName,
          checked: false,
          editing: false,
          file: null,
          fileName: docLink.fileName,
          isRequirement: false,
          isFromTemplate: true,
          observations: '',
          url: docLink.url
        }));
      } else {
        // Sincronizar labels de documentos existentes con los de la plantilla
        const docMap = new Map(this.templateData.documentLinks.map(doc => [doc.fileName, doc]));
        this.documentosApoyo = this.documentosApoyo.map(doc => {
          const templateDoc = docMap.get(doc.fileName);
          if (templateDoc && !doc.file) {
            // Solo actualizar si no hay un archivo nuevo y el label de la plantilla es diferente
            return {
              ...doc,
              label: templateDoc.label || doc.label || doc.fileName,
              url: templateDoc.url || doc.url
            };
          }
          return doc;
        });

        // Agregar nuevos documentos de la plantilla que no estén en la lista local
        const existingFileNames = new Set(this.documentosApoyo.map(doc => doc.fileName));
        const newDocs = this.templateData.documentLinks
          .filter(docLink => !existingFileNames.has(docLink.fileName))
          .map((docLink) => ({
            id: docLink.fileName,
            label: docLink.label || docLink.fileName,
            checked: false,
            editing: false,
            file: null,
            fileName: docLink.fileName,
            isRequirement: false,
            url: docLink.url
          }));

        if (newDocs.length > 0) {
          this.documentosApoyo = [...this.documentosApoyo, ...newDocs];
        }
      }
    }

    if (this.templateData?.policyDocumentLink) {
      this.politicasProcedimientos = {
        fileName: this.templateData.policyDocumentLink.fileName,
        content: '',
        plainText: '',
        contentLength: 0,
        url: this.templateData.policyDocumentLink.url
      };
    } else if (savedData.politicasProcedimientos) {
      const politicas = savedData.politicasProcedimientos;

      if (typeof politicas === 'string') {
        this.politicasProcedimientos = this.CreatePoliticasProcedimientos(
          savedData.politicasFileName || 'Políticas y Procedimientos.txt',
          politicas
        );
      } else if (typeof politicas === 'object') {
        const fileName = politicas.fileName || 'Políticas y Procedimientos.txt';
        const content = politicas.content || politicas.html || '';
        const plain = politicas.plainText || politicas.text;

        this.politicasProcedimientos = this.CreatePoliticasProcedimientos(
          fileName,
          content,
          plain
        );
      }
    }

    this.cdr.detectChanges();
  }


  private async UploadTemplateDocuments(updatedLabels?: Array<{ fileName: string; label: string }>): Promise<void> {
    const newDocs = this.documentosApoyo.filter(d => d.file);
    const removedFileNames = [...this.removedDocumentFileNames];

    // Usar updatedLabels si se proporciona explícitamente (incluso si es array vacío),
    // de lo contrario, calcular desde documentosApoyo
    let labelsToUpdate: Array<{ fileName: string; label: string }> = [];

    if (updatedLabels !== undefined) {
      labelsToUpdate = updatedLabels;
    } else {
      const existingDocLabels = this.documentosApoyo
        .filter(doc => doc.fileName && !doc.file) // Solo documentos existentes, no nuevos
        .map(doc => ({
          fileName: doc.fileName!,
          label: doc.label || doc.fileName!
        }));

      // Incluir labels de archivos nuevos (usando el fileName del archivo como clave)
      const newDocLabels = newDocs
        .filter(doc => doc.file && doc.fileName)
        .map(doc => ({
          fileName: doc.fileName!, // Este es el nombre del archivo original (file.name)
          label: doc.label || doc.fileName! // El label editado por el usuario
        }));

      labelsToUpdate = [...existingDocLabels, ...newDocLabels];
    }

    console.log('[UploadTemplateDocuments] Labels a actualizar:', labelsToUpdate);

    // Si no hay cambios en archivos pero sí en labels, enviar solo los labels
    const hasPoliticaFile = !!this.politicasProcedimientos?.file;
    const hasFileChanges = newDocs.length > 0 || removedFileNames.length > 0 || hasPoliticaFile;
    const hasLabelChanges = labelsToUpdate.length > 0;

    if (!hasFileChanges && !hasLabelChanges) return;

    const formData = new FormData();

    if (hasPoliticaFile) {
      formData.append('politicaFile', this.politicasProcedimientos!.file!, this.politicasProcedimientos!.fileName);
    }

    newDocs.forEach(doc => {
      if (doc.file) formData.append('files', doc.file, doc.fileName);
    });

    if (removedFileNames.length > 0) {
      formData.append('removedIds', JSON.stringify(removedFileNames));
    }

    if (labelsToUpdate.length > 0) {
      formData.append('updatedLabels', JSON.stringify(labelsToUpdate));
    }

    try {
      const response: any = await firstValueFrom(
        this.apiService.Post(`task-templates/${this.templateData!.id}/upload-documents`, formData)
      );

      if (response?.success && response?.data?.documentLinks) {
        // Preservar los labels editados localmente antes de actualizar
        const labelMap = new Map<string, string>();
        this.documentosApoyo.forEach(doc => {
          if (doc.fileName && doc.label) {
            labelMap.set(doc.fileName, doc.label);
          }
        });

        this.documentosApoyo = response.data.documentLinks.map((docLink: any) => {
          // Usar el label de la respuesta, pero preservar el editado si existe
          const preservedLabel = labelMap.get(docLink.fileName);
          const finalLabel = preservedLabel || docLink.label || docLink.fileName;

          // Actualizar los labels originales con los valores guardados
          if (docLink.fileName) {
            this.originalDocumentLabels.set(docLink.fileName, finalLabel);
          }

          return {
            id: docLink.fileName,
            label: finalLabel,
            checked: false,
            editing: false,
            file: null,
            fileName: docLink.fileName,
            isRequirement: false,
            url: docLink.url
          };
        });

        this.removedDocumentFileNames = [];
      }
    } catch (error) {
      this.toastService.ShowError('Error al actualizar documentos');
    }
  }

  GetPoliticasPreview(): string {
    if (!this.politicasProcedimientos?.plainText) return '';

    const preview = this.politicasProcedimientos.plainText.substring(0, 100);
    return preview + (this.politicasProcedimientos.plainText.length > 100 ? '...' : '');
  }

  GetPoliticasPreviewHTML(): SafeHtml {
    if (!this.politicasProcedimientos) {
      return this.sanitizer.bypassSecurityTrustHtml('<div class="empty-preview">Selecciona un archivo para ver la vista previa</div>');
    }

    // Si tiene un archivo local o una URL (archivo en el servidor)
    if (this.politicasProcedimientos.file || this.politicasProcedimientos.url) {
      const fileName = this.politicasProcedimientos.fileName;
      const ext = fileName.split('.').pop()?.toLowerCase();

      if (ext === 'pdf') {
        let src = this.politicasProcedimientos.url;
        if (this.politicasProcedimientos.file && !src) {
          if (this.politicasObjectURL) {
            URL.revokeObjectURL(this.politicasObjectURL);
          }
          this.politicasObjectURL = URL.createObjectURL(this.politicasProcedimientos.file);
          src = this.politicasObjectURL;
        }

        if (src) {
          return this.sanitizer.bypassSecurityTrustHtml(`
            <div class="pdf-preview-container">
              <iframe src="${src}" style="width: 100%; height: 500px; border: none;"></iframe>
            </div>
          `);
        }
      }

      // Si no tenemos contenido de texto (es un archivo en el servidor)
      if (this.politicasProcedimientos.url && !this.politicasProcedimientos.content) {
        const icon = ext === 'pdf' ? 'picture_as_pdf' : 'description';
        const typeLabel = ext === 'pdf' ? 'Archivo PDF' : 'Documento';

        return this.sanitizer.bypassSecurityTrustHtml(`
            <div class="pdf-preview-placeholder">
              <span class="material-symbols-outlined" style="font-size: 48px;">${icon}</span>
              <p>${typeLabel}: <strong>${fileName}</strong></p>
              <p class="text-muted">La vista previa se mostrará al consultar la tarea.</p>
            </div>
          `);
      }
    }

    const extension = this.politicasProcedimientos.fileName.split('.').pop()?.toLowerCase() || '';

    if (extension === 'doc' || extension === 'pdf') {
      return this.sanitizer.bypassSecurityTrustHtml(`
        <div class="politicas-preview-fallback">
          <div class="fallback-icon">
            <span class="material-symbols-outlined">${extension === 'pdf' ? 'picture_as_pdf' : 'description'}</span>
          </div>
          <div class="fallback-text">
            <h4>${this.politicasProcedimientos.fileName}</h4>
            <p>Este formato no se puede previsualizar directamente aquí, pero se incluirá en la tarea.</p>
          </div>
        </div>
      `);
    }

    if (this.politicasProcedimientos.content) {
      return this.sanitizer.bypassSecurityTrustHtml(this.politicasProcedimientos.content);
    }

    const plainText = this.politicasProcedimientos.plainText || '';
    const previewText = plainText.substring(0, 500);

    // Si el contenido es HTML (aunque no esté en .content parsed), usarlo, si no, convertirlo
    if (plainText.includes('<')) {
      return this.sanitizer.bypassSecurityTrustHtml(plainText.substring(0, 2000) + (plainText.length > 2000 ? '...' : ''));
    }

    // Convertir texto plano a HTML básico
    const lines = previewText.split('\n').slice(0, 10); // Máximo 10 líneas
    const html = lines.map(line => {
      const trimmed = line.trim();
      if (!trimmed) return '<br>';
      return '<p>' + this.EscapeHtml(trimmed) + '</p>';
    }).join('');

    return this.sanitizer.bypassSecurityTrustHtml(html + (plainText.length > 500 ? '<p class="text-muted">...</p>' : ''));
  }

  private CreatePoliticasProcedimientos(
    fileName: string,
    content: string,
    plainTextOverride?: string
  ): PoliticasProcedimientos {
    const normalizedContent = content || '';
    const isHtml = this.ContainsHtml(normalizedContent);
    const htmlContent = this.NormalizeHtml(normalizedContent);
    const plainText = plainTextOverride ?? (isHtml ? this.ExtractPlainText(normalizedContent) : normalizedContent);

    return {
      fileName,
      content: htmlContent,
      plainText,
      contentLength: plainText.length
    };
  }

  private NormalizeHtml(content: string): string {
    const trimmed = content?.trim() || '';
    if (!trimmed) {
      return '';
    }

    if (this.ContainsHtml(trimmed)) {
      return trimmed;
    }

    return this.ConvertPlainTextToHtml(trimmed);
  }

  private ContainsHtml(content: string): boolean {
    return /<\/?[a-z][\s\S]*>/i.test(content);
  }

  private ConvertPlainTextToHtml(text: string): string {
    const escaped = this.EscapeHtml(text);
    return escaped.replace(/\r?\n/g, '<br>');
  }

  private EscapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Stepper methods
  NextStep(): void {
    if (this.CanGoToNextStep()) {
      this.currentStep++;
      this.cdr.detectChanges();
    }
  }

  PreviousStep(): void {
    const minStep = this.mode === 'save-to-template' ? 0 : 1;
    if (this.currentStep > minStep) {
      this.currentStep--;
      this.cdr.detectChanges();
    }
  }

  async GoToStep(step: number): Promise<void> {
    const minStep = this.mode === 'save-to-template' ? 0 : 1;
    if (step >= minStep && step <= this.totalSteps && this.CanGoToStep(step)) {
      // Si va al step 0 y está editando, asegurar que los valores estén sincronizados
      if (step === 0 && this.mode === 'save-to-template' && this.templateData?.id) {
        await this.SyncTemplateFormValues();
      }
      this.currentStep = step;
      this.cdr.detectChanges();
    }
  }

  CanGoToNextStep(): boolean {
    switch (this.currentStep) {
      case 0:
        if (this.mode !== 'save-to-template') return true;
        const nameValue = this.templateForm.get('name')?.value;
        const nameValid = nameValue && nameValue.trim().length > 0;
        const subjectValid = this.selectedSubjectId !== null && this.selectedSubjectId !== undefined;
        const authorityValid = this.selectedAuthorityId !== null && this.selectedAuthorityId !== undefined;
        return !!(nameValid && subjectValid && authorityValid);
      case 1:
        // En modo plantilla, todos los campos son opcionales
        if (this.mode === 'save-to-template') {
          return true; // Permitir avanzar sin completar título ni prioridad
        }
        return !!(this.taskForm.get('title')?.valid && this.taskForm.get('priority')?.valid);
      case 2:
      case 3:
        return true;
      case 4:
        return true;
      default:
        return false;
    }
  }

  CanGoToStep(step: number): boolean {
    const minStep = this.mode === 'save-to-template' ? 0 : 1;
    // Solo puedes ir a pasos anteriores o al siguiente si está validado
    if (step < this.currentStep) {
      return true;
    }
    if (step === this.currentStep + 1) {
      return this.CanGoToNextStep();
    }
    if (step < minStep) {
      return false;
    }
    return false;
  }

  IsStepValid(step: number): boolean {
    switch (step) {
      case 0:
        // Template form step (only for save-to-template mode)
        if (this.mode !== 'save-to-template') return true;
        // Validar campos requeridos usando selectedSubjectId y selectedAuthorityId
        const nameValue = this.templateForm.get('name')?.value;
        const nameValid = nameValue && nameValue.trim().length > 0;
        const subjectValid = this.selectedSubjectId !== null && this.selectedSubjectId !== undefined;
        const authorityValid = this.selectedAuthorityId !== null && this.selectedAuthorityId !== undefined;
        return !!(nameValid && subjectValid && authorityValid);
      case 1:
        // En modo plantilla, todos los campos son opcionales
        if (this.mode === 'save-to-template') {
          return true; // Permitir avanzar sin completar título ni prioridad
        }
        return !!(this.taskForm.get('title')?.valid && this.taskForm.get('priority')?.valid);
      default:
        return true;
    }
  }

  GetMinStep(): number {
    return this.mode === 'save-to-template' ? 0 : 1;
  }

  OnTemplateFormChange(): void {
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  private ExtractPlainText(html: string): string {
    if (typeof window === 'undefined') {
      return html.replace(/<[^>]+>/g, '');
    }

    const div = window.document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  }

  // ==================== MÉTODOS DE PLANTILLA ====================

  private async LoadSubjects(): Promise<void> {
    return new Promise((resolve) => {
      this.apiService.Get<Array<{ id: number; name: string }>>('subjects/GetAllSubjects').subscribe({
        next: (response: any) => {
          const data = response?.data?.data ?? response?.data ?? [];
          this.subjects = Array.isArray(data) ? data : [];
          this.cdr.markForCheck();
          resolve();
        },
        error: () => {
          this.subjects = [];
          this.cdr.markForCheck();
          resolve();
        }
      });
    });
  }

  /**
   * Sincroniza los valores de templateData con el formulario y los IDs seleccionados
   * Útil cuando el usuario vuelve al step 0 durante la edición
   * Respeta los valores del formulario si han sido modificados
   */
  private async SyncTemplateFormValues(): Promise<void> {
    if (!this.templateData || !this.templateData.id) {
      return;
    }

    // Asegurar que subjects esté cargado
    if (this.subjects.length === 0) {
      await this.LoadSubjects();
    }

    // Usar los valores del formulario si están presentes y son diferentes, 
    // de lo contrario usar los de templateData
    const formSubject = this.templateForm.get('subject')?.value;
    const formAuthority = this.templateForm.get('authority')?.value;

    const subjectToUse = formSubject && formSubject !== this.templateData.subject
      ? formSubject
      : (this.templateData.subject || '');
    const authorityToUse = formAuthority && formAuthority !== this.templateData.authority
      ? formAuthority
      : (this.templateData.authority || '');

    // Sincronizar valores del formulario
    this.templateForm.patchValue({
      name: this.templateForm.get('name')?.value || this.templateData.name || '',
      subject: subjectToUse,
      authority: authorityToUse,
      description: this.templateForm.get('description')?.value || this.templateData.description || ''
    });

    // Buscar y establecer selectedSubjectId basado en el valor a usar
    if (subjectToUse) {
      const subject = this.subjects.find(s => s.name === subjectToUse);
      if (subject) {
        this.selectedSubjectId = subject.id;
        // Cargar autoridades para este subject
        await this.LoadAuthoritiesForSubject(subject.id);

        // Buscar y establecer selectedAuthorityId basado en el valor a usar
        if (authorityToUse) {
          const authority = this.authorities.find(a => a.name === authorityToUse);
          if (authority) {
            this.selectedAuthorityId = authority.id;
          } else {
            // Si no se encuentra, limpiar
            this.selectedAuthorityId = null;
          }
        } else {
          this.selectedAuthorityId = null;
        }
      } else {
        this.selectedSubjectId = null;
        this.selectedAuthorityId = null;
        this.authorities = [];
      }
    } else {
      this.selectedSubjectId = null;
      this.selectedAuthorityId = null;
      this.authorities = [];
    }

    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  protected OnSubjectIdChange(subjectId: number | null): void {
    this.selectedSubjectId = subjectId;
    this.OnSubjectChange();
  }

  protected OnSubjectChange(): void {
    if (!this.selectedSubjectId) {
      this.templateForm.patchValue({ subject: '', authority: '' });
      this.templateForm.get('subject')?.updateValueAndValidity();
      this.templateForm.get('authority')?.updateValueAndValidity();
      this.authorities = [];
      this.selectedAuthorityId = null;
      // Actualizar templateData local si existe
      if (this.templateData) {
        this.templateData = { ...this.templateData, subject: '', authority: '' };
      }
      this.cdr.markForCheck();
      this.cdr.detectChanges();
      return;
    }

    const subject = this.subjects.find(s => s.id === this.selectedSubjectId);
    if (subject) {
      this.templateForm.patchValue({ subject: subject.name });
      this.templateForm.get('subject')?.updateValueAndValidity();
      this.templateForm.get('subject')?.markAsTouched();
      // Actualizar templateData local si existe
      if (this.templateData) {
        this.templateData = { ...this.templateData, subject: subject.name, authority: '' };
      }
    }
    this.selectedAuthorityId = null;
    this.templateForm.patchValue({ authority: '' });
    this.templateForm.get('authority')?.updateValueAndValidity();
    this.LoadAuthoritiesForSubject(this.selectedSubjectId).then(() => {
      this.cdr.markForCheck();
      this.cdr.detectChanges();
    });
  }

  private LoadAuthoritiesForSubject(subjectId: number): Promise<void> {
    return new Promise((resolve) => {
      this.apiService.Get<Array<{ id: number; name: string }>>(`Authorities/GetAllAuthoritiesBySubjectId/${subjectId}`).subscribe({
        next: (response: any) => {
          const data = response?.data?.data ?? response?.data ?? [];
          this.authorities = Array.isArray(data) ? data : [];
          this.cdr.markForCheck();
          resolve();
        },
        error: () => {
          this.authorities = [];
          this.cdr.markForCheck();
          resolve();
        }
      });
    });
  }

  protected OnAuthorityIdChange(authorityId: number | null): void {
    this.selectedAuthorityId = authorityId;
    this.OnAuthorityChange(authorityId);
  }

  protected OnAuthorityChange(authorityId: number | null): void {
    const authority = this.authorities.find(a => a.id === authorityId);
    if (authority) {
      this.templateForm.patchValue({ authority: authority.name });
      this.templateForm.get('authority')?.updateValueAndValidity();
      this.templateForm.get('authority')?.markAsTouched();
      // Actualizar templateData local si existe
      if (this.templateData) {
        this.templateData = { ...this.templateData, authority: authority.name };
      }
    } else {
      this.templateForm.patchValue({ authority: '' });
      this.templateForm.get('authority')?.updateValueAndValidity();
      if (this.templateData) {
        this.templateData = { ...this.templateData, authority: '' };
      }
    }
    this.cdr.markForCheck();
    this.cdr.detectChanges();
  }

  private async CreateOrUpdateTemplate(): Promise<void> {
    // Validar campos requeridos usando selectedSubjectId y selectedAuthorityId
    const nameValue = this.templateForm.get('name')?.value;
    const nameValid = nameValue && nameValue.trim().length > 0;
    const subjectValid = this.selectedSubjectId !== null && this.selectedSubjectId !== undefined;
    const authorityValid = this.selectedAuthorityId !== null && this.selectedAuthorityId !== undefined;

    if (!nameValid || !subjectValid || !authorityValid) {
      this.toastService.ShowError('Por favor completa todos los campos requeridos de la plantilla');
      return;
    }

    // Sincronizar valores desde los IDs seleccionados a los nombres del formulario
    // Esto asegura que los valores estén disponibles incluso si OnSubjectChange/OnAuthorityChange no se llamaron
    let subjectName = this.templateForm.get('subject')?.value;
    let authorityName = this.templateForm.get('authority')?.value;

    // Convertir IDs a número para comparación robusta (los selects pueden devolver strings)
    const subjectId = this.selectedSubjectId !== null && this.selectedSubjectId !== undefined
      ? Number(this.selectedSubjectId)
      : null;
    const authorityId = this.selectedAuthorityId !== null && this.selectedAuthorityId !== undefined
      ? Number(this.selectedAuthorityId)
      : null;

    // Obtener los nombres desde los arrays si no están en el formulario
    if (!subjectName && subjectId !== null) {
      const subject = this.subjects.find(s => Number(s.id) === subjectId);
      if (subject) {
        subjectName = subject.name;
        // Actualizar el formulario para mantener sincronización
        this.templateForm.patchValue({ subject: subject.name });
      }
    }

    if (!authorityName && authorityId !== null) {
      const authority = this.authorities.find(a => Number(a.id) === authorityId);
      if (authority) {
        authorityName = authority.name;
        // Actualizar el formulario para mantener sincronización
        this.templateForm.patchValue({ authority: authority.name });
      }
    }

    // Validar que tengamos los nombres
    if (!subjectName || !authorityName) {
      console.error('Error al obtener nombres:', {
        selectedSubjectId: this.selectedSubjectId,
        selectedAuthorityId: this.selectedAuthorityId,
        subjectName,
        authorityName,
        subjectsCount: this.subjects.length,
        authoritiesCount: this.authorities.length
      });
      this.toastService.ShowError('Error: No se encontraron la materia o autoridad seleccionadas. Por favor, vuelve a seleccionarlas.');
      return;
    }

    // Construir el objeto de datos explícitamente
    const templateData = {
      name: nameValue.trim(),
      subject: subjectName,
      authority: authorityName,
      description: this.templateForm.get('description')?.value || ''
    };

    return new Promise((resolve) => {
      if (this.templateData?.id) {
        // Update existing template
        this.apiService.Put(`task-templates/${this.templateData.id}`, templateData).subscribe({
          next: (res: any) => {
            const innerResponse = res.data;
            if (innerResponse?.success && innerResponse.data) {
              this.templateData = innerResponse.data;
              this.toastService.ShowSuccess('Plantilla actualizada correctamente');
              this.cdr.markForCheck();
              resolve();
            } else {
              this.toastService.ShowError('Error al actualizar la plantilla');
              resolve();
            }
          },
          error: (err) => {
            const errorMessage = this.GetErrorMessage(err) || 'Error al actualizar la plantilla';
            this.toastService.ShowError(errorMessage);
            console.error('Error al actualizar plantilla:', err);
            resolve();
          }
        });
      } else {
        // Create new template
        this.apiService.Post('task-templates', templateData).subscribe({
          next: (res: any) => {
            const innerResponse = res.data;
            if (innerResponse?.success && innerResponse.data) {
              this.templateData = innerResponse.data;
              this.pendingTemplateId = innerResponse.data.id;
              this.toastService.ShowSuccess('Plantilla creada correctamente');
              this.cdr.markForCheck();
              resolve();
            } else {
              this.toastService.ShowError('Error al crear la plantilla');
              resolve();
            }
          },
          error: (err) => {
            const errorMessage = this.GetErrorMessage(err) || 'Error al crear la plantilla';
            this.toastService.ShowError(errorMessage);
            console.error('Error al crear plantilla:', err);
            resolve();
          }
        });
      }
    });
  }
}