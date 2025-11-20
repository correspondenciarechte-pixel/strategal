import {
  Directive,
  ElementRef,
  Input,
  NgZone,
  OnDestroy,
  OnInit,
  Renderer2,
} from '@angular/core';

@Directive({
  selector: '[appColumnResize]',
  standalone: true,
})
export class ColumnResizeDirective implements OnInit, OnDestroy {
  @Input() appColumnResize!: string;
  @Input() appColumnResizeTableKey!: string;

  private startX = 0;
  private startWidth = 0;
  private resizing = false;
  private columnKey = '';
  private handle: HTMLDivElement | null = null;
  private tableElement?: HTMLTableElement;
  private columnIndex = 0;
  private cleanupMouseMove?: () => void;
  private cleanupMouseUp?: () => void;

  constructor(
    private readonly host: ElementRef<HTMLElement>,
    private readonly ngZone: NgZone,
    private readonly renderer: Renderer2
  ) {}

  ngOnInit(): void {
    this.columnKey = `${this.appColumnResizeTableKey || 'table'}::${this.appColumnResize}`;
    const th = this.host.nativeElement as HTMLTableCellElement;
    this.tableElement = th.closest('table') as HTMLTableElement | undefined;
    this.columnIndex = th.cellIndex ?? 0;
    
    // Asegurar que la tabla tenga table-layout: fixed y width: auto
    if (this.tableElement) {
      this.tableElement.style.tableLayout = 'fixed';
      this.tableElement.style.width = 'auto';
    }
    
    // Inicializar anchos de todas las columnas si no están definidos
    this.InitializeColumnWidths();
    
    this.CreateHandle();
    this.RestoreWidth();
    
    // Actualizar el ancho de la tabla después de restaurar los anchos
    // Usar setTimeout para asegurar que el DOM se haya actualizado
    setTimeout(() => {
      this.UpdateTableWidth();
    }, 100);
  }

  ngOnDestroy(): void {
    this.RemoveListeners();
    if (this.handle && this.handle.parentNode) {
      this.handle.parentNode.removeChild(this.handle);
    }
  }

  private CreateHandle(): void {
    const th = this.host.nativeElement as HTMLTableCellElement;
    
    // Asegurar que el th tenga position relative
    if (getComputedStyle(th).position === 'static') {
      th.style.position = 'relative';
    }

    this.handle = document.createElement('div');
    this.handle.classList.add('column-resize-handle');
    
    // Estilos inline para asegurar que el handle sea visible y funcional
    this.handle.style.position = 'absolute';
    this.handle.style.top = '0';
    this.handle.style.right = '0';
    this.handle.style.width = '6px';
    this.handle.style.height = '100%';
    this.handle.style.cursor = 'col-resize';
    this.handle.style.userSelect = 'none';
    this.handle.style.zIndex = '1000';
    this.handle.style.background = 'transparent';
    
    th.appendChild(this.handle);

    this.ngZone.runOutsideAngular(() => {
      this.handle!.addEventListener('mousedown', this.OnMouseDown.bind(this), { passive: false });
    });
  }

  private RemoveListeners(): void {
    if (this.cleanupMouseMove) {
      this.cleanupMouseMove();
      this.cleanupMouseMove = undefined;
    }
    if (this.cleanupMouseUp) {
      this.cleanupMouseUp();
      this.cleanupMouseUp = undefined;
    }
    if (this.handle) {
      this.handle.removeEventListener('mousedown', this.OnMouseDown.bind(this));
    }
  }

  private OnMouseDown(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    
    const th = this.host.nativeElement as HTMLTableCellElement;
    
    // Capturar la posición X del borde derecho de la columna (no del mouse)
    const thRect = th.getBoundingClientRect();
    this.startX = thRect.right;
    
    // Obtener el ancho actual desde el estilo o calcularlo
    const styleWidth = th.style.width;
    if (styleWidth) {
      this.startWidth = parseFloat(styleWidth);
    } else {
      this.startWidth = th.offsetWidth || th.clientWidth;
    }
    
    // Asegurar que todas las columnas tengan anchos fijos antes de redimensionar
    this.LockAllColumnWidths();
    
    this.resizing = true;
    
    // Agregar listeners globales
    this.ngZone.runOutsideAngular(() => {
      this.cleanupMouseMove = this.renderer.listen('document', 'mousemove', (e: MouseEvent) => {
        this.OnMouseMove(e);
      });
      
      this.cleanupMouseUp = this.renderer.listen('document', 'mouseup', () => {
        this.OnMouseUp();
      });
    });
    
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
  }

  private OnMouseMove(event: MouseEvent): void {
    if (!this.resizing || !this.tableElement) {
      return;
    }
    
    // Calcular el delta desde el borde derecho de la columna
    const delta = event.pageX - this.startX;
    const newWidth = Math.max(80, this.startWidth + delta);
    
    this.ngZone.run(() => {
      this.ApplyWidth(newWidth);
      this.PersistWidth(newWidth);
      // Actualizar startX para el próximo movimiento para evitar saltos
      const th = this.host.nativeElement as HTMLTableCellElement;
      const thRect = th.getBoundingClientRect();
      this.startX = thRect.right;
      this.startWidth = newWidth;
    });
  }

  private OnMouseUp(): void {
    if (!this.resizing) {
      return;
    }
    
    this.resizing = false;
    
    if (this.cleanupMouseMove) {
      this.cleanupMouseMove();
      this.cleanupMouseMove = undefined;
    }
    
    if (this.cleanupMouseUp) {
      this.cleanupMouseUp();
      this.cleanupMouseUp = undefined;
    }
    
    document.body.style.userSelect = '';
    document.body.style.cursor = '';
  }

  private PersistWidth(width: number): void {
    try {
      localStorage.setItem(this.columnKey, width.toString());
    } catch {
      // ignore storage errors
    }
  }

  private RestoreWidth(): void {
    try {
      const stored = localStorage.getItem(this.columnKey);
      if (stored) {
        const width = parseInt(stored, 10);
        if (!Number.isNaN(width) && width > 0) {
          this.ApplyWidth(width);
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  private ApplyWidth(width: number): void {
    if (!this.tableElement) {
      return;
    }
    
    const px = `${width}px`;
    const th = this.host.nativeElement as HTMLTableCellElement;
    
    // Aplicar ancho al th con !important para sobrescribir otros estilos
    th.style.setProperty('width', px, 'important');
    th.style.setProperty('min-width', px, 'important');
    th.style.setProperty('max-width', px, 'important');
    th.style.setProperty('flex', 'none', 'important');

    // Aplicar ancho a todas las celdas de la misma columna en todas las filas
    const rows = this.tableElement.querySelectorAll('tr');
    rows.forEach(row => {
      const cells = row.querySelectorAll('th, td');
      if (cells[this.columnIndex]) {
        const cell = cells[this.columnIndex] as HTMLElement;
        cell.style.setProperty('width', px, 'important');
        cell.style.setProperty('min-width', px, 'important');
        cell.style.setProperty('max-width', px, 'important');
        cell.style.setProperty('flex', 'none', 'important');
      }
    });
    
    // Calcular y actualizar el ancho total de la tabla
    this.UpdateTableWidth();
  }
  
  private InitializeColumnWidths(): void {
    if (!this.tableElement) {
      return;
    }
    
    // Inicializar anchos de todas las columnas si no están definidos
    const headerRow = this.tableElement.querySelector('thead tr');
    if (!headerRow) {
      return;
    }
    
    const headerCells = headerRow.querySelectorAll('th');
    headerCells.forEach((th, index) => {
      const thElement = th as HTMLElement;
      if (!thElement.style.width) {
        // Si no tiene ancho definido, usar el ancho actual
        const currentWidth = thElement.offsetWidth || thElement.clientWidth;
        if (currentWidth > 0) {
          const px = `${currentWidth}px`;
          thElement.style.width = px;
          thElement.style.minWidth = px;
          
          // Aplicar también a las celdas del body
          const rows = this.tableElement!.querySelectorAll('tr');
          rows.forEach(row => {
            const cells = row.querySelectorAll('th, td');
            if (cells[index]) {
              const cell = cells[index] as HTMLElement;
              cell.style.width = px;
              cell.style.minWidth = px;
            }
          });
        }
      }
    });
  }
  
  private LockAllColumnWidths(): void {
    if (!this.tableElement) {
      return;
    }
    
    // Asegurar que todas las columnas tengan anchos fijos
    const headerRow = this.tableElement.querySelector('thead tr');
    if (!headerRow) {
      return;
    }
    
    const headerCells = headerRow.querySelectorAll('th');
    headerCells.forEach((th, index) => {
      const thElement = th as HTMLElement;
      let width = parseFloat(thElement.style.width);
      
      if (Number.isNaN(width) || width === 0) {
        width = thElement.offsetWidth || thElement.clientWidth;
      }
      
      if (width > 0) {
        const px = `${width}px`;
        thElement.style.setProperty('width', px, 'important');
        thElement.style.setProperty('min-width', px, 'important');
        
        // Aplicar también a las celdas del body
        const rows = this.tableElement!.querySelectorAll('tr');
        rows.forEach(row => {
          const cells = row.querySelectorAll('th, td');
          if (cells[index]) {
            const cell = cells[index] as HTMLElement;
            cell.style.setProperty('width', px, 'important');
            cell.style.setProperty('min-width', px, 'important');
          }
        });
      }
    });
  }
  
  private UpdateTableWidth(): void {
    if (!this.tableElement) {
      return;
    }
    
    // Obtener todas las columnas del header (th) para calcular el ancho total
    const headerRow = this.tableElement.querySelector('thead tr');
    if (!headerRow) {
      return;
    }
    
    const headerCells = headerRow.querySelectorAll('th');
    let totalWidth = 0;
    
    headerCells.forEach(cell => {
      // Priorizar el ancho definido en el estilo
      const styleWidth = (cell as HTMLElement).style.width;
      if (styleWidth) {
        const widthValue = parseFloat(styleWidth);
        if (!Number.isNaN(widthValue)) {
          totalWidth += widthValue;
        }
      } else {
        // Si no hay ancho definido, usar el ancho calculado
        const computedStyle = getComputedStyle(cell);
        const width = parseFloat(computedStyle.width) || cell.offsetWidth || cell.clientWidth;
        totalWidth += width;
      }
    });
    
    // Aplicar el ancho total calculado a la tabla
    if (totalWidth > 0) {
      const finalWidth = Math.max(totalWidth, 1600);
      this.tableElement.style.width = `${finalWidth}px`;
      this.tableElement.style.minWidth = `${finalWidth}px`;
    }
  }
}

