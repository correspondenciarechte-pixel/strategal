import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal, ChangeDetectorRef, ViewChild, ElementRef, SecurityContext } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TaskService } from '@app/core/services/task.service';
import { ToastService } from '@app/core/services/toast.service';
import { FileContentService } from '@app/core/services/file-content.service';
import { Task, TaskDocument, TaskFile } from '@app/core/models/task.model';
import { User } from '@app/core/models/user.model';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';
import { BreadcrumbService } from '@app/core/services/breadcrumb.service';
import { finalize } from 'rxjs'
import { environment } from '@environments/environment';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '@app/core/services/auth.service';
import { EvaluateTaskComponent } from '../evaluate-task/evaluate-task.component';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { decodeFileName } from '@app/core/utils/encoding.utils';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, BreadcrumbComponent, FormsModule, PageContainerComponent],
  templateUrl: './task-detail.component.html',
  styleUrls: ['./task-detail.component.scss']
})
export class TaskDetailComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly breadcrumbService = inject(BreadcrumbService);
  private readonly fileContentService = inject(FileContentService);

  protected readonly task = signal<Task | null>(null);
  protected readonly isLoading = signal<boolean>(true);
  protected readonly isTimerRunning = signal<boolean>(false);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly selectedSupportFile = signal<File | null>(null);
  protected supportFileObservation: string = '';
  protected readonly isSupportUploadMode = signal<boolean>(false);
  protected userRole: string | null = null;
  protected readonly authorityName = signal<string>('');
  protected readonly policyDocHtml = signal<SafeHtml | null>(null);

  @ViewChild('supportFileInput') supportFileInputRef!: ElementRef<HTMLInputElement>;
  @ViewChild('policiesContent') policiesContentRef!: ElementRef<HTMLDivElement>;

  private static readonly TASK_STATUS = {
    ASIGNADA: 'Asignada',
    EN_REVISION: 'En revisión',
    ENTREGADA: 'Entregada',
    CON_COMENTARIOS: 'Con Comentarios',
    COMPLETADA: 'Completada'
  } as const;
  protected readonly timerTime = signal<string>('00:00');
  protected readonly documents = signal<TaskDocument[]>([]);
  protected readonly expandedInstructions = signal<Set<string>>(new Set(['requisitos']));
  protected readonly fileBaseUrl: string = environment.apiUrl.replace(/\/api$/, '');
  protected readonly currentInstructionIndex = signal<number>(0);
  protected readonly showPoliciesModal = signal<boolean>(false);
  protected readonly showPoliciesButton = signal<boolean>(false);

  private timerInterval: any;
  private startTime: Date | null = null;

  ngOnInit(): void {
    this.userRole = this.authService.userRole();

    const qp = this.route.snapshot.queryParamMap;
    const authorityNameQP = qp.get('authorityName');
    if (authorityNameQP) this.authorityName.set(authorityNameQP);

    this.LoadTaskDetails();
  }

  private LoadTaskDetails(): void {
    const taskId = this.route.snapshot.paramMap.get('id');
    if (!taskId) {
      this.toastService.ShowError('ID de tarea no válido');
      this.router.navigate(['/dashboard']);
      return;
    }

    this.isLoading.set(true);
    this.taskService.GetTaskById(+taskId).subscribe({
      next: (task: Task) => {
        this.task.set(task);
        this.documents.set(task.documents || []);
        this.currentInstructionIndex.set(0);
        this.isLoading.set(false);
        this.cdr.detectChanges();

        // Cargar vista previa de política si es un documento
        this.LoadPolicyPreview();

        // Verificar si el contenido de políticas excede el espacio después de que el DOM se haya actualizado
        setTimeout(() => {
          this.checkPoliciesContentOverflow();
          this.cdr.detectChanges();
        }, 200);
      },
      error: (error: any) => {
        this.toastService.ShowError('Error al cargar los detalles de la tarea');
        this.isLoading.set(false);
        this.cdr.detectChanges();
        this.router.navigate(['/dashboard']);
      }
    });
  }

  protected OpenReviewModal(): void {
    const currentTask = this.task();
    if (!currentTask) {
      this.toastService.ShowError('No se ha podido identificar la tarea actual.');
      return;
    }

    const dialogRef = this.dialog.open<EvaluateTaskComponent, { taskId: number }, boolean>(EvaluateTaskComponent, {
      width: '450px',
      data: { taskId: currentTask.id }
    }) as any;

    (dialogRef.afterClosed() as any).subscribe((result: boolean | undefined) => {
      if (result === true) {
        this.toastService.ShowSuccess('Tarea actualizada. Recargando...');
        this.LoadTaskDetails();
      }
    });
  }

  protected OnFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile.set(input.files[0]);
    }
  }

  protected OnSupportFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedSupportFile.set(input.files[0]);
    }
  }

  protected StartSupportUpload(): void {
    this.isSupportUploadMode.set(true);
    setTimeout(() => {
      if (this.supportFileInputRef?.nativeElement) {
        this.supportFileInputRef.nativeElement.click();
      }
    }, 0);
  }

  protected CancelSupportUpload(): void {
    this.isSupportUploadMode.set(false);
    this.selectedSupportFile.set(null);
    this.supportFileObservation = '';
    if (this.supportFileInputRef?.nativeElement) {
      this.supportFileInputRef.nativeElement.value = '';
    }
  }

  protected OnRemoveSupportFile(): void {
    this.selectedSupportFile.set(null);
    this.supportFileObservation = '';
    if (this.supportFileInputRef?.nativeElement) {
      this.supportFileInputRef.nativeElement.value = '';
    }
  }

  protected OnUploadSupportDocument(): void {
    const currentTask = this.task();
    const fileToUpload = this.selectedSupportFile();
    const observation = this.supportFileObservation?.trim() || '';

    if (!currentTask) {
      this.toastService.ShowError('No se ha podido identificar la tarea actual.');
      return;
    }

    if (!fileToUpload) {
      this.toastService.ShowError('Por favor, selecciona un archivo para subir.');
      return;
    }

    this.isLoading.set(true);
    this.taskService.UploadSupportDocument(currentTask.id, fileToUpload, observation)
      .pipe(
        finalize(() => {
          this.isLoading.set(false);
        })
      )
      .subscribe({
        next: () => {
          this.toastService.ShowSuccess('Documento de apoyo subido con éxito.');
          this.selectedSupportFile.set(null);
          this.supportFileObservation = '';
          this.isSupportUploadMode.set(false);
          this.LoadTaskDetails();
        },
        error: (err) => {
          console.error('Error al subir documento de apoyo:', err);
          this.toastService.ShowError('No se pudo subir el documento de apoyo.');
        }
      });
  }

  protected OnSendToReview(): void {
    const currentTask = this.task();
    const fileToUpload = this.selectedFile();

    if (!currentTask || !fileToUpload) {
      this.toastService.ShowError(!fileToUpload ? 'Por favor, selecciona un archivo para enviar.' : 'No se ha podido identificar la tarea actual.');
      return;
    }

    this.isLoading.set(true);
    this.taskService.UploadDocumentAndReview(currentTask.id, fileToUpload)
      .pipe(
        finalize(() => {
          this.isLoading.set(false);
        })
      )
      .subscribe({
        next: () => {
          this.toastService.ShowSuccess('Tarea enviada a revisión con éxito.');
          this.selectedFile.set(null);
          this.LoadTaskDetails();
        },
        error: (err) => {
          console.error('Error al enviar a revisión:', err);
          this.toastService.ShowError('No se pudo enviar la tarea a revisión.');
        }
      });
  }

  protected StartTimer(): void {
    if (this.isTimerRunning()) {
      this.StopTimer();
      return;
    }
    this.isTimerRunning.set(true);
    this.startTime = new Date();

    this.timerInterval = setInterval(() => {
      if (this.startTime) {
        const elapsed = new Date().getTime() - this.startTime.getTime();
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        this.timerTime.set(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }
    }, 1000);
  }

  protected StopTimer(): void {
    this.isTimerRunning.set(false);
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  protected ResetTimer(): void {
    this.StopTimer();
    this.timerTime.set('00:00');
    this.startTime = null;
  }

  protected MarkAsReviewed(): void {
    const currentTask = this.task();
    if (!currentTask) return;

    this.taskService.UpdateTask(currentTask.id, { status: 'completada' }).subscribe({
      next: (updatedTask: Task) => {
        this.task.set(updatedTask);
        this.toastService.ShowSuccess('Tarea marcada como completada');
      },
      error: (error: any) => {
        console.error('Error actualizando la tarea:', error);
        this.toastService.ShowError('Error al actualizar la tarea');
      }
    });
  }

  protected BuildFileUrl(file?: TaskFile | null): string | null {
    if (!file?.url) {
      return null;
    }
    const baseUrl = this.fileBaseUrl.endsWith('/')
      ? this.fileBaseUrl.slice(0, -1)
      : this.fileBaseUrl;
    const relativePath = file.url.startsWith('/')
      ? file.url
      : `/${file.url}`;
    return `${baseUrl}${relativePath}`;
  }

  protected IsPdf(file?: TaskFile | null): boolean {
    if (!file) {
      return false;
    }
    const mime = file.mime?.toLowerCase() ?? '';
    if (mime.includes('pdf')) {
      return true;
    }
    const name = file.name?.toLowerCase() ?? '';
    const url = file.url?.toLowerCase() ?? '';
    return name.endsWith('.pdf') || url.endsWith('.pdf');
  }

  protected DownloadFile(fileLike: any): void {
    if (!fileLike) {
      this.toastService.ShowError('Archivo no disponible para descargar.');
      return;
    }

    const file: TaskFile | undefined = fileLike?.file ?? fileLike;

    if (file?.url) {
      const fileUrl = this.BuildFileUrl(file);
      if (!fileUrl) {
        this.toastService.ShowError('No se encontró la ruta del archivo.');
        return;
      }

      const decodedName = this.DecodeName(file.name);
      if (this.IsPdf(file) && typeof document !== 'undefined') {
        const link = document.createElement('a');
        link.href = fileUrl;
        link.download = decodedName || 'documento.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        this.toastService.ShowInfo(`Descargando ${decodedName || 'archivo'}...`);
      } else if (typeof window !== 'undefined') {
        window.open(fileUrl, '_blank');
        this.toastService.ShowInfo(`Abriendo ${decodedName || 'archivo'}...`);
      }
      return;
    }

    if (fileLike?.folderLink && typeof window !== 'undefined') {
      window.open(fileLike.folderLink, '_blank');
      this.toastService.ShowInfo('Abriendo enlace del documento...');
      return;
    }

    this.toastService.ShowError('No fue posible procesar el archivo solicitado.');
  }

  protected DecodeName(name: string | undefined): string {
    return decodeFileName(name);
  }

  protected OpenCaseFile(): void {
    const currentTask = this.task();
    const caseId = currentTask?.caseFile?.id;
    if (!caseId) {
      this.toastService.ShowError('No se encontró el expediente asociado.');
      return;
    }
    const url = `/case-file/${caseId}`;
    window.open(url, '_blank');
  }

  protected ToggleInstruction(instructionId: string): void {
    const expanded = new Set(this.expandedInstructions());
    if (expanded.has(instructionId)) {
      expanded.delete(instructionId);
    } else {
      expanded.add(instructionId);
    }
    this.expandedInstructions.set(expanded);
  }

  protected IsInstructionExpanded(instructionId: string): boolean {
    return this.expandedInstructions().has(instructionId);
  }

  protected NextInstruction(): void {
    const currentTask = this.task();
    if (!currentTask?.instructions) return;
    const maxIndex = currentTask.instructions.length - 1;
    const currentIndex = this.currentInstructionIndex();
    if (currentIndex < maxIndex) {
      this.currentInstructionIndex.set(currentIndex + 1);
    }
  }

  protected PreviousInstruction(): void {
    const currentIndex = this.currentInstructionIndex();
    if (currentIndex > 0) {
      this.currentInstructionIndex.set(currentIndex - 1);
    }
  }

  protected GetCurrentInstruction(): any {
    const currentTask = this.task();
    if (!currentTask?.instructions) return null;
    return currentTask.instructions[this.currentInstructionIndex()] || null;
  }

  protected GoBack(): void {
    this.router.navigate(['/dashboard']);
  }

  protected GetSupportDocuments(): TaskDocument[] {
    const task = this.task();
    if (!task?.documents) return [];
    const supportDocs = task.documents.filter(doc => doc.documentType?.name === 'Documentos de Apoyo' && doc.file);
    return supportDocs;
  }

  protected GetPriorityClass(priority?: any): string {
    const priorityName = priority?.name || priority;
    switch (priorityName?.toLowerCase()) {
      case 'alta':
        return 'priority-high';
      case 'media':
        return 'priority-medium';
      case 'baja':
        return 'priority-low';
      default:
        return 'priority-low';
    }
  }

  protected getTaskDocuments(documents: TaskDocument[] | undefined): TaskDocument[] {
    if (!documents) {
      return [];
    }
    return documents.filter(doc =>
      (doc.documentType?.name === 'Tareas' || doc.documentType?.name === 'Correcciones Hechas Por Encargado/a') && doc.file
    );
  }

  /**
   * Determina si el botón debe estar deshabilitado
   * El botón estará deshabilitado cuando el status sea "Asignada" o "Completada"
   */
  protected IsButtonDisabled(): boolean {
    const currentTask = this.task();
    if (!currentTask?.statusTask?.name) return false;

    const statusName = currentTask.statusTask.name;
    return statusName === TaskDetailComponent.TASK_STATUS.ASIGNADA ||
      statusName === TaskDetailComponent.TASK_STATUS.COMPLETADA;
  }


  protected CanAttachFile(): boolean {
    const currentTask = this.task();
    const statusName = currentTask?.statusTask?.name;
    const role = this.userRole ?? '';

    const isTaskActive = statusName !== 'Completada' && statusName !== 'Entregada';
    if (!isTaskActive) return false;
    const rolesConPermiso = ['Abogado', 'Gerente', 'Socio', 'Auxiliar Juridico'];

    if (rolesConPermiso.includes(role) || this.IsCurrentUserAssignedToTask()) {
      return true;
    }

    return this.IsCurrentUserAssignedToTask();
  }


  protected CanUploadSupportDocuments(): boolean {
    if (this.userRole === 'Gerente' || this.userRole === 'Socio') {
      return true;
    }

    if (this.userRole !== 'Abogado') {
      return false;
    }

    return !this.IsCurrentUserAssignedToTask();
  }

  protected CanReviewTask(): boolean {
    const role = this.userRole ?? '';
    if (role === 'Gerente' || role === 'Socio') return true;

    if (role === 'Abogado' && !this.IsCurrentUserAssignedToTask()) {
      return true;
    }

    return false;
  }

  protected CanDeliverTask(): boolean {
    const currentTask = this.task();
    const statusName = currentTask?.statusTask?.name;
    const role = this.userRole ?? '';

    if (statusName === 'Entregada' || statusName === 'Completada') return false;

    const rolesConPermiso = ['Abogado', 'Gerente', 'Socio', 'Auxiliar Juridico'];

    return rolesConPermiso.includes(role) || this.IsCurrentUserAssignedToTask();
  }

  protected GetPolicyDocument(): TaskDocument | null {
    const currentTask = this.task();
    if (!currentTask || !currentTask.documents) return null;
    return currentTask.documents.find(doc =>
      doc.documentType?.name === 'Políticas y Procedimientos'
    ) || null;
  }

  protected GetPoliciesHtml(content?: string | null): SafeHtml {
    const policyDoc = this.GetPolicyDocument();

    if (!content && !policyDoc) {
      return this.sanitizer.bypassSecurityTrustHtml('<p class="text-muted">No hay políticas y procedimientos cargadas</p>');
    }

    if (policyDoc && policyDoc.file) {
      const fileName = this.DecodeName(policyDoc.file.name);
      const isPdf = this.IsPdf(policyDoc.file);
      const url = this.BuildFileUrl(policyDoc.file);

      if (isPdf && url) {
        // En lugar de solo confiar en el fragmento HTMl, usamos un src seguro
        return this.sanitizer.bypassSecurityTrustHtml(`
          <div class="policy-pdf-container">
            <iframe src="${url}" class="policy-iframe" style="width: 100%; height: 500px; border: none;"></iframe>
            <div class="mt-2 text-center">
              <a href="${url}" target="_blank" class="btn btn-sm btn-outline-primary">
                Abrir en nueva pestaña
              </a>
            </div>
          </div>
        `);
      } else if (fileName.endsWith('.docx') || fileName.endsWith('.doc')) {
        const renderedHtml = this.policyDocHtml();
        if (renderedHtml) {
          return renderedHtml;
        }
        return this.sanitizer.bypassSecurityTrustHtml(`
          <div class="policy-file-preview">
            <span class="material-symbols-outlined">description</span>
            <p><strong>${fileName}</strong></p>
            <p class="text-muted small">Cargando vista previa...</p>
            <a href="${url}" target="_blank" class="btn btn-sm btn-outline-primary mt-2">
              Descargar documento
            </a>
          </div>
        `);
      } else {
        return this.sanitizer.bypassSecurityTrustHtml(`
          <div class="policy-file-preview">
            <span class="material-symbols-outlined">description</span>
            <p><strong>${fileName}</strong></p>
            <a href="${url}" target="_blank" class="btn btn-sm btn-outline-primary mt-2">
              Ver documento
            </a>
          </div>
        `);
      }
    }

    const normalized = this.NormalizePoliciesContent(content || '');
    const sanitized = this.sanitizer.sanitize(SecurityContext.HTML, normalized);

    if (!sanitized) {
      return this.sanitizer.bypassSecurityTrustHtml('<p class="text-muted">Contenido no disponible</p>');
    }

    return this.sanitizer.bypassSecurityTrustHtml(sanitized);
  }

  private NormalizePoliciesContent(content: string): string {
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
  protected IsCurrentUserAssignedToTask(): boolean {
    const currentTask = this.task();
    if (!currentTask) {
      return false;
    }

    const currentUser = this.authService.currentUser() as User | null;
    const currentUserId = currentUser?.id;
    if (!currentUserId) {
      return false;
    }

    const assignedUserId = currentTask.assignedTo?.id;
    if (assignedUserId == null) {
      return false;
    }

    return Number(assignedUserId) === Number(currentUserId);
  }

  protected checkPoliciesContentOverflow(): void {
    if (!this.policiesContentRef?.nativeElement) {
      return;
    }
    const element = this.policiesContentRef.nativeElement;
    // Verificar si el contenido excede el espacio visible (hay scroll)
    const hasVerticalScroll = element.scrollHeight > element.clientHeight;
    this.showPoliciesButton.set(hasVerticalScroll);
  }

  protected GetSafeUrl(url: string | null): any {
    if (!url) return '';
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  private async LoadPolicyPreview(): Promise<void> {
    const policyDoc = this.GetPolicyDocument();
    if (!policyDoc || !policyDoc.file) return;

    const fileName = this.DecodeName(policyDoc.file.name);
    if (fileName.endsWith('.docx') || fileName.endsWith('.txt')) {
      const url = this.BuildFileUrl(policyDoc.file);
      if (!url) return;

      try {
        const parsed = await this.fileContentService.ReadRemoteFileContent(url);
        if (parsed.html) {
          const sanitized = this.sanitizer.sanitize(SecurityContext.HTML, parsed.html);
          if (sanitized) {
            this.policyDocHtml.set(this.sanitizer.bypassSecurityTrustHtml(sanitized));
            this.cdr.detectChanges();
            this.checkPoliciesContentOverflow();
          }
        }
      } catch (error) {
        console.error('Error cargando vista previa de política:', error);
      }
    }
  }

}