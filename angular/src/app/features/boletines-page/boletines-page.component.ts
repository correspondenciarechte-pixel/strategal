import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject, forkJoin, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil, switchMap, map, catchError } from 'rxjs/operators';
import { 
  CaseFileService, 
  CaseFileInformation, 
  SubjectSummary, 
  AuthoritySummary,
  CaseFileBasic
} from '@app/core/services/case-file.service';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';

interface CaseFileViewModel extends CaseFileInformation {
  authority?: { id: number; name: string };
  authorityId?: number;
}

@Component({
  selector: 'app-boletines-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    PageHeaderComponent,
    BreadcrumbComponent,
    PageContainerComponent
  ],
  templateUrl: './boletines-page.component.html',
  styleUrls: ['./boletines-page.component.scss']
})
export class BoletinesPageComponent implements OnInit, OnDestroy {

  private readonly _caseFileService = inject(CaseFileService);
  private readonly _destroy$ = new Subject<void>();
  private readonly _searchSubject = new Subject<string>();

  public expedientes = signal<CaseFileViewModel[]>([]);
  public subjects = signal<SubjectSummary[]>([]);
  public authoritiesList = signal<AuthoritySummary[]>([]);

  public isLoading = signal<boolean>(false);
  public isLoadingFilters = signal<boolean>(false);

  public page = signal<number>(1);
  public limit = signal<number>(10);
  public total = signal<number>(0);
  public totalPages = signal<number>(0);

  public searchTerm = signal<string>('');
  public selectedSubjectId = signal<number | null>(null);
  public selectedAuthorityId = signal<number | null>(null);

  public pageSizeOptions = [5, 10, 25, 50, 100];

  ngOnInit(): void {
    this._loadFilters();
    this._setupSearch();
    this._loadCaseFiles();
  }

  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }

  private _loadFilters(): void {
    this.isLoadingFilters.set(true);

    this._caseFileService.GetSubjectsAndAuthoritiesSummaryAll()
      .pipe(takeUntil(this._destroy$))
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.subjects.set(response.data);
            this._updateAuthoritiesList();
          }
          this.isLoadingFilters.set(false);
        },
        error: () => this.isLoadingFilters.set(false)
      });
  }

  private _loadCaseFiles(): void {
    this.isLoading.set(true);

    const params = {
      page: this.page(),
      limit: this.limit(),
      search: this.searchTerm(),
      authorityId: this.selectedAuthorityId() || undefined,
      sortBy: 'id',
      sortOrder: 'DESC' as const
    };

    this._caseFileService.GetCaseFilesPaginated(params)
      .pipe(
        takeUntil(this._destroy$),
        switchMap(response => {
          if (!response.success || !response.data || response.data.cases.length === 0) {
            this.total.set(0);
            this.totalPages.set(0);
            return of([]);
          }

          const { total, totalPages, cases } = response.data;

          this.total.set(total);
          this.totalPages.set(totalPages);

          const detailRequests = cases.map(c =>
            this._caseFileService.GetCaseFileById(c.id).pipe(
              map(res => res.success ? res.data : null),
              catchError(() => of(null))
            )
          );

          return forkJoin(detailRequests).pipe(
            map(details => {
              return cases.map((original, index) => {
                const detail = details[index];
                return {
                  ...original,
                  authority: detail?.authority,
                  authorityId: detail?.authority?.id
                } as CaseFileViewModel;
              });
            })
          );
        })
      )
      .subscribe({
        next: enriched => {
          this.expedientes.set(enriched);
          this.isLoading.set(false);
        },
        error: () => {
          this.expedientes.set([]);
          this.isLoading.set(false);
        }
      });
  }

  private _setupSearch(): void {
    this._searchSubject.pipe(
      debounceTime(500),
      distinctUntilChanged(),
      takeUntil(this._destroy$)
    )
    .subscribe(term => {
      this.searchTerm.set(term);
      this.page.set(1);
      this._loadCaseFiles();
    });
  }

  private _updateAuthoritiesList(): void {
    const subjectId = this.selectedSubjectId();

    if (subjectId) {
      const subject = this.subjects().find(s => s.id === subjectId);
      this.authoritiesList.set(subject?.authorities || []);
    } else {
      const allAuths = this.subjects().flatMap(s => s.authorities);
      this.authoritiesList.set(allAuths);
    }
  }

  public onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this._searchSubject.next(input.value);
  }

  public onSubjectChange(subjectId: number): void {
    this.selectedSubjectId.set(subjectId || null);
    this.selectedAuthorityId.set(null);
    this._updateAuthoritiesList();
  }

  public onAuthorityChange(authorityId: number): void {
    this.selectedAuthorityId.set(authorityId || null);
    this.page.set(1);
    this._loadCaseFiles();
  }

  public onPageChange(page: number): void {
    this.page.set(page);
    this._loadCaseFiles();
  }

  public onLimitChange(limit: number): void {
    this.limit.set(limit);
    this.page.set(1);
    this._loadCaseFiles();
  }

  public clearFilters(): void {
    this._searchSubject.next('');
    const input = document.getElementById('searchInput') as HTMLInputElement;
    if (input) input.value = '';

    this.selectedSubjectId.set(null);
    this.selectedAuthorityId.set(null);

    this._updateAuthoritiesList();
    this.page.set(1);
    this._loadCaseFiles();
  }

  public getMainLawyer(expediente: CaseFileInformation): string {
    if (!expediente.users?.length) return 'Sin asignar';

    const sorted = [...expediente.users].sort(
      (a, b) => (b.role?.accessLevel || 0) - (a.role?.accessLevel || 0)
    );

    const main = sorted[0];
    return `${main.firstName || ''} ${main.lastName || ''}`.trim() || main.name;
  }

  public getSubjectName(item: CaseFileViewModel): string {
    const authorityId = item.authority?.id ?? item.authorityId;
    if (!authorityId) return '-';

    const subject = this.subjects().find(s =>
      s.authorities.some(a => a.id === authorityId)
    );

    return subject?.name ?? '-';
  }

  public getAuthorityName(item: CaseFileViewModel): string {
    return item.authority?.name || '-';
  }
}
