import { Component, EventEmitter, Input, Output, ChangeDetectorRef, inject, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SubWorkflowTableSummary } from '@app/core/services/sub-workflow.service';
import { TrackingValueType } from '@app/core/services/tracking.service';

export interface EditRecord {
  expediente: string;
  caseFileId: number;
  campo: string;
  valorAnterior: string;
  valorNuevo: string;
  timestamp: Date;
  generarTarea: boolean;
  generarTareaLabel?: string;
  mandarPendientes: boolean;
  subWorkflowTableId?: number | null;
  comentarios: boolean;
  comentariosTexto: string;
  archivo: File | null;
  trackingRecordId?: number;
  valueType: TrackingValueType;
}

@Component({
  selector: 'app-tracking-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tracking-modal.component.html',
  styleUrls: ['./tracking-modal.component.scss']
})
export class TrackingModalComponent implements OnChanges {
  private readonly cdr = inject(ChangeDetectorRef);

  @Input() editedCases: EditRecord[] = [];
  @Input() subWorkflowTables: SubWorkflowTableSummary[] = [];
  @Output() onFinalizar = new EventEmitter<void>();
  @Output() onCancelar = new EventEmitter<void>();

  @Input() checkboxesDisabled: boolean = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['subWorkflowTables']) {
      this.cdr.detectChanges();
    }
  }

  get hasSubWorkflowTables(): boolean {
    if (!this.subWorkflowTables) {
      return false;
    }
    return Array.isArray(this.subWorkflowTables) && this.subWorkflowTables.length > 0;
  }


  currentPageModal: number = 1;
  itemsPerPageModal: number = 5;

  GetPaginatedEditedCases(): EditRecord[] {
    const startIndex = (this.currentPageModal - 1) * this.itemsPerPageModal;
    const endIndex = startIndex + this.itemsPerPageModal;
    return this.editedCases.slice(startIndex, endIndex);
  }

  GetTotalPagesModal(): number {
    return Math.ceil(this.editedCases.length / this.itemsPerPageModal);
  }

  GoToFirstPageModal(): void {
    if (this.currentPageModal !== 1) {
      this.currentPageModal = 1;
      this.cdr.detectChanges();
    }
  }

  GoToLastPageModal(): void {
    const totalPages = this.GetTotalPagesModal();
    if (this.currentPageModal !== totalPages) {
      this.currentPageModal = totalPages;
      this.cdr.detectChanges();
    }
  }

  GoToPageModal(page: number): void {
    if (page >= 1 && page <= this.GetTotalPagesModal() && page !== this.currentPageModal) {
      this.currentPageModal = page;
      this.cdr.detectChanges();
    }
  }

  PreviousPageModal(): void {
    if (this.currentPageModal > 1) {
      this.currentPageModal--;
      this.cdr.detectChanges();
    }
  }

  NextPageModal(): void {
    if (this.currentPageModal < this.GetTotalPagesModal()) {
      this.currentPageModal++;
      this.cdr.detectChanges();
    }
  }

  GetPageNumbersModal(): number[] {
    const totalPages = this.GetTotalPagesModal();
    const maxPagesToShow = 5;
    const pages: number[] = [];
    const halfPages = Math.floor(maxPagesToShow / 2);

    let startPage = Math.max(1, this.currentPageModal - halfPages);
    let endPage = Math.min(totalPages, this.currentPageModal + halfPages);

    if (this.currentPageModal <= halfPages) {
      endPage = Math.min(maxPagesToShow, totalPages);
    }

    if (this.currentPageModal > totalPages - halfPages) {
      startPage = Math.max(1, totalPages - maxPagesToShow + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }

  GetStartIndexModal(): number {
    return this.editedCases.length === 0 ? 0 : (this.currentPageModal - 1) * this.itemsPerPageModal + 1;
  }

  GetEndIndexModal(): number {
    const endIndex = this.currentPageModal * this.itemsPerPageModal;
    return Math.min(endIndex, this.editedCases.length);
  }

  OnFileSelected(event: Event, record: EditRecord): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      record.archivo = input.files[0];
      this.cdr.detectChanges();
    }
  }

  OnSubWorkflowTableChange(value: any, record: EditRecord): void {
    if (value === null || value === '' || value === 'null') {
      record.subWorkflowTableId = null;
    } else {
      const numValue = Number(value);
      record.subWorkflowTableId = isNaN(numValue) ? null : numValue;
    }
    this.cdr.detectChanges();
  }

  GetCampoLabel(campo: string): string {
    const labels: { [key: string]: string } = {
      'admision': 'Admisión',
      'aclaracionAdmision': 'Aclaración de admisión',
      'contestacion': 'Contestación',
      'ampliacion': 'Ampliación',
      'admisionContestacion': 'Admisión Contestación',
      'alegatos': 'Alegatos',
      'sentencia': 'Sentencia',
      'aclaracionSentencia': 'Aclaración de sentencia',
      'voluntarios': 'Voluntarios'
    };
    return labels[campo] || campo;
  }

  GetTableName(tableId: number | null | undefined): string | null {
    if (!tableId) {
      return null;
    }
    const table = this.subWorkflowTables.find(t => t.id === tableId);
    return table?.tableName || null;
  }

  FinalizarRegistro(): void {
    this.onFinalizar.emit();
  }

  CancelarRegistro(): void {
    this.onCancelar.emit();
  }
}