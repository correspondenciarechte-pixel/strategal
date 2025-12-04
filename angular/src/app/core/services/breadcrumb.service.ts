import { Injectable, inject, signal } from '@angular/core';
import { Router, NavigationEnd, ActivatedRouteSnapshot } from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { Subscription } from 'rxjs';

export interface BreadcrumbItem {
  label: string;
  route: string;
  isActive?: boolean;
}

const STORAGE_KEY = 'breadcrumb_history';

@Injectable({
  providedIn: 'root'
})
export class BreadcrumbService {
  private readonly router = inject(Router);
  
  private readonly _breadcrumbs = signal<BreadcrumbItem[]>([]);
  public readonly breadcrumbs = this._breadcrumbs.asReadonly();
  
  private navigationHistory: string[] = [];
  private customLabels: Map<string, string> = new Map();
  private routerSubscription?: Subscription;
  private previousUrl: string = '';

  constructor() {
    this.InitializeNavigationTracking();
  }

  /**
   * ✅ Inicializa el seguimiento de navegación
   */
  private InitializeNavigationTracking(): void {
    this.LoadHistoryFromStorage();
    
    this.previousUrl = this.router.url;
    
    this.routerSubscription = this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        map(event => event as NavigationEnd)
      )
      .subscribe((event: NavigationEnd) => {
        this.HandleNavigation(event.url);
        this.previousUrl = event.url;
      });
    
    this.ProcessCurrentRoute();
  }

  /**
   * ✅ Maneja la navegación y actualiza el historial
   */
  private HandleNavigation(currentUrl: string): void {
    const cleanCurrentUrl = this.CleanUrl(currentUrl);
    const cleanPreviousUrl = this.CleanUrl(this.previousUrl);
    
    if (this.IsSameUrl(cleanCurrentUrl, cleanPreviousUrl)) {
      return;
    }

    if (this.IsBackNavigation(cleanCurrentUrl)) {
      this.RemoveBreadcrumbsUntil(cleanCurrentUrl);
    } else {
      this.AddBreadcrumb(cleanCurrentUrl);
    }
    
    this.SaveHistoryToStorage();
  }

 
  /**
   * ✅ Predicado: Detecta si la navegación es hacia atrás
   */
  private IsBackNavigation(cleanCurrentUrl: string): boolean {
    const index = this.navigationHistory.findIndex(url => this.CleanUrl(url) === cleanCurrentUrl);
    return index !== -1 && index < this.navigationHistory.length - 1;
  }

 
  /**
   * ✅ Predicado: Verifica si dos URLs son iguales
   */
  private IsSameUrl(cleanUrl1: string, cleanUrl2: string): boolean {
    return cleanUrl1 === cleanUrl2;
  }


  /**
   * ✅ Agrega un breadcrumb al historial
   */
  private AddBreadcrumb(url: string): void {
    const cleanUrl = this.CleanUrl(url);
    
    // Validar que la URL no esté vacía
    if (!cleanUrl || cleanUrl === '' || cleanUrl === '/') {
      return;
    }

    // Verificar si ya existe en el historial (comparando URLs limpias)
    if (this.IsDuplicateUrl(cleanUrl)) {
      return;
    }

    this.navigationHistory.push(cleanUrl);
    
    // Obtener label: primero verificar si hay uno personalizado, sino usar el default
    const label = this.customLabels.get(cleanUrl) || this.GetRouteLabel(cleanUrl);
    
    // Validar que el label no esté vacío
    if (!label || label.trim() === '') {
      return;
    }

    const breadcrumb: BreadcrumbItem = {
      label: label.trim(),
      route: cleanUrl,
      isActive: true
    };

    const currentBreadcrumbs = this._breadcrumbs();
    const updatedBreadcrumbs: BreadcrumbItem[] = currentBreadcrumbs
      .map(item => ({
        label: item.label,
        route: this.CleanUrl(item.route),
        isActive: false
      }))
      .filter(item => this.IsValidBreadcrumb(item));

    updatedBreadcrumbs.push(breadcrumb);
    this._breadcrumbs.set(updatedBreadcrumbs);
  }

  /**
   * ✅ Predicado: Verifica si la URL es duplicada consecutiva
   */
  private IsDuplicateUrl(cleanUrl: string): boolean {
    if (this.navigationHistory.length === 0) {
      return false;
    }
    
    const lastUrl = this.CleanUrl(this.navigationHistory[this.navigationHistory.length - 1]);
    return lastUrl === cleanUrl;
  }

  /**
   * ✅ Predicado: Verifica si un breadcrumb es válido
   */
  private IsValidBreadcrumb(item: BreadcrumbItem): boolean {
    return item.label !== undefined && 
           item.label !== null && 
           item.label.trim() !== '' &&
           item.route !== undefined && 
           item.route !== null && 
           item.route.trim() !== '';
  }

  /**
   * ✅ Elimina breadcrumbs hasta llegar a la URL especificada
   */
  private RemoveBreadcrumbsUntil(targetUrl: string): void {
    const cleanTargetUrl = this.CleanUrl(targetUrl);
    
    // Buscar la URL limpia en el historial
    const targetIndex = this.navigationHistory.findIndex(url => this.CleanUrl(url) === cleanTargetUrl);
    
    if (targetIndex === -1) {
      return;
    }

    this.navigationHistory = this.navigationHistory.slice(0, targetIndex + 1);
    
    const currentBreadcrumbs = this._breadcrumbs();
    const updatedBreadcrumbs = currentBreadcrumbs
      .map(item => {
        const cleanRoute = this.CleanUrl(item.route);
        // Aplicar label personalizado si existe
        const customLabel = this.customLabels.get(cleanRoute);
        return {
          ...item,
          route: cleanRoute,
          label: customLabel || item.label
        };
      })
      .filter(item => this.IsValidBreadcrumb(item) && this.ShouldKeepBreadcrumb(item, targetIndex))
      .map((item, index, array): BreadcrumbItem => ({
        ...item,
        isActive: (index === array.length - 1) as boolean
      }));
    
    this._breadcrumbs.set(updatedBreadcrumbs);
  }

  /**
   * ✅ Predicado: Verifica si se debe mantener un breadcrumb
   */
  private ShouldKeepBreadcrumb(item: BreadcrumbItem, targetIndex: number): boolean {
    const cleanItemRoute = this.CleanUrl(item.route);
    const index = this.navigationHistory.findIndex(url => this.CleanUrl(url) === cleanItemRoute);
    return index !== -1 && index <= targetIndex;
  }

  /**
   * ✅ Procesa la ruta actual para generar breadcrumbs
   */
  private ProcessCurrentRoute(): void {
    const currentUrl = this.router.url;
    const cleanCurrentUrl = this.CleanUrl(currentUrl);
    
    if (this.IsHistoryEmpty()) {
      if (this.ShouldAddDashboard(cleanCurrentUrl)) {
        this.AddBreadcrumb('/dashboard');
      } else {
        this.AddBreadcrumb(cleanCurrentUrl);
      }
    } else {
      this.SyncCurrentRouteWithHistory(cleanCurrentUrl);
    }
  }

  /**
   * ✅ Predicado: Verifica si el historial está vacío
   */
  private IsHistoryEmpty(): boolean {
    return this.navigationHistory.length === 0;
  }

  /**
   * ✅ Predicado: Verifica si se debe agregar dashboard
   */
  private ShouldAddDashboard(url: string): boolean {
    return url === '/' || url === '';
  }

  /**
   * ✅ Sincroniza la ruta actual con el historial guardado
   */
  private SyncCurrentRouteWithHistory(cleanCurrentUrl: string): void {
    const lastHistoryUrl = this.navigationHistory[this.navigationHistory.length - 1];
    const cleanLastHistoryUrl = this.CleanUrl(lastHistoryUrl);
    
    if (cleanCurrentUrl !== cleanLastHistoryUrl) {
      const index = this.FindUrlInHistory(cleanCurrentUrl);
      
      if (index !== -1) {
        this.RemoveBreadcrumbsUntil(this.navigationHistory[index]);
      } else {
        this.AddBreadcrumb(cleanCurrentUrl);
      }
    }
  }

  /**
   * ✅ Busca una URL en el historial (sin query params)
   */
  private FindUrlInHistory(targetUrl: string): number {
    return this.navigationHistory.findIndex(url => {
      const cleanUrl = this.CleanUrl(url);
      return cleanUrl === targetUrl;
    });
  }

  /**
   * ✅ Limpia una URL removiendo query params y fragmentos
   */
  private CleanUrl(url: string): string {
    return url.split('?')[0].split('#')[0];
  }

  /**
   * ✅ Obtiene una etiqueta legible para una ruta
   */
  private GetRouteLabel(url: string): string {
    const cleanUrl = this.CleanUrl(url);
    
    // ✅ Mapeo de rutas estáticas a etiquetas
    const staticRouteLabel = this.GetStaticRouteLabel(cleanUrl);
    if (staticRouteLabel) {
      return staticRouteLabel;
    }

    const routeSegments = cleanUrl.split('/').filter(segment => segment);
    
    if (routeSegments.length === 0) {
      return 'Inicio';
    }

    // ✅ Manejo de rutas dinámicas
    const dynamicLabel = this.GetDynamicRouteLabel(cleanUrl, routeSegments);
    if (dynamicLabel) {
      return dynamicLabel;
    }

    // ✅ Fallback: usar el último segmento capitalizado
    return this.CapitalizeLastSegment(routeSegments);
  }

  /**
   * ✅ Obtiene etiqueta para rutas estáticas
   */
  private GetStaticRouteLabel(cleanUrl: string): string | null {
    const routeLabels: { [key: string]: string } = {
      '/dashboard': 'Inicio',
      '/clients': 'Clientes',
      '/users': 'Usuarios',
      '/reports': 'Reportes',
      '/settings': 'Configuración',
      '/configuraciones': 'Configuraciones',
      '/tools': 'Herramientas',
      '/tasks': 'Tareas',
      '/notifications': 'Avisos',
      '/scheduled-notifications': 'Avisos Programados',
      '/privacy-policy': 'Política de Privacidad'
    };

    return routeLabels[cleanUrl] || null;
  }

  /**
   * ✅ Obtiene etiqueta para rutas dinámicas
   */
  private GetDynamicRouteLabel(cleanUrl: string, routeSegments: string[]): string | null {
    if (cleanUrl.startsWith('/subject/')) {
      const subjectId = routeSegments[1];
      if (routeSegments.length === 2) {
        return `Materia ${subjectId}`;
      }
      // Rutas con authority: /subject/:subjectId/authority/:authorityId/...
      if (routeSegments.length >= 4 && routeSegments[2] === 'authority') {
        const authorityId = routeSegments[3];
        // Si es la ruta de cases o tracking, usar el ID como fallback
        if (routeSegments[4] === 'cases' || routeSegments[4] === 'tracking') {
          return `Autoridad ${authorityId}`;
        }
        return `Autoridad ${authorityId}`;
      }
    }

    if (cleanUrl.startsWith('/case-client/')) {
      const clientId = routeSegments[1];
      return `Cliente ${clientId}`;
    }

    if (cleanUrl.startsWith('/case-file/')) {
      const fileId = routeSegments[1];
      return `Expediente ${fileId}`;
    }

    if (cleanUrl.startsWith('/task-detail/')) {
      const taskId = routeSegments[1];
      return `Tarea ${taskId}`;
    }

    return null;
  }

  /**
   * ✅ Capitaliza el último segmento de la ruta
   */
  private CapitalizeLastSegment(routeSegments: string[]): string {
    const lastSegment = routeSegments[routeSegments.length - 1];
    return lastSegment.charAt(0).toUpperCase() + lastSegment.slice(1).replace(/-/g, ' ');
  }


  /**
   * ✅ Carga el historial desde el storage
   */
  private LoadHistoryFromStorage(): void {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        
        const history = (data.history || []).map((url: string) => this.CleanUrl(url)).filter((url: string) => url && url !== '');
        this.navigationHistory = history;
        
        if (data.customLabels) {
          this.customLabels = new Map(Object.entries(data.customLabels));
        }
        
        const breadcrumbs = (data.breadcrumbs || [])
          .map((item: BreadcrumbItem) => {
            const cleanRoute = this.CleanUrl(item.route);
            const customLabel = this.customLabels.get(cleanRoute);
            return {
              ...item,
              route: cleanRoute,
              label: (customLabel || item.label || '').trim()
            };
          })
          .filter((item: BreadcrumbItem) => this.IsValidBreadcrumb(item));
        
        this._breadcrumbs.set(breadcrumbs);
      }
    } catch (error) {
      console.warn('Error al cargar historial de breadcrumbs:', error);
      this.navigationHistory = [];
      this._breadcrumbs.set([]);
      this.customLabels.clear();
    }
  }

  
  /**
   * ✅ Guarda el historial en el storage
   */
  private SaveHistoryToStorage(): void {
    try {
      const customLabelsObj = Object.fromEntries(this.customLabels);
      const data = {
        history: this.navigationHistory,
        breadcrumbs: this._breadcrumbs(),
        customLabels: customLabelsObj
      };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.warn('Error al guardar historial de breadcrumbs:', error);
    }
  }


  /**
   * ✅ Establece manualmente una etiqueta para una ruta
   */
  public SetCustomLabel(url: string, label: string): void {
    if (!label || label.trim() === '') {
      return;
    }

    const cleanUrl = this.CleanUrl(url);
    const trimmedLabel = label.trim();
    
    this.customLabels.set(cleanUrl, trimmedLabel);
    
    const currentBreadcrumbs = this._breadcrumbs();
    const updatedBreadcrumbs = currentBreadcrumbs
      .map(item => {
        const cleanItemRoute = this.CleanUrl(item.route);
        if (cleanItemRoute === cleanUrl) {
          return { ...item, label: trimmedLabel };
        }
        return item;
      })
      .filter(item => this.IsValidBreadcrumb(item));
    
    this._breadcrumbs.set(updatedBreadcrumbs);
    this.SaveHistoryToStorage();
  }


  /**
   * ✅ Limpia el historial de breadcrumbs
   */
  public ClearHistory(): void {
    this.navigationHistory = [];
    this._breadcrumbs.set([]);
    this.customLabels.clear();
    sessionStorage.removeItem(STORAGE_KEY);
  }

  
  /**
   * ✅ Destruye el servicio y limpia suscripciones
   */
  public Destroy(): void {
    if (this.routerSubscription) {
      this.routerSubscription.unsubscribe();
    }
  }
}
