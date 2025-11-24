import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { 
  CaseFileService, 
  CaseFileInformation, 
  SubjectSummary, 
  AuthoritySummary
} from '@app/core/services/case-file.service';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header.component';
import { BreadcrumbComponent } from '@app/shared/components/breadcrumb/breadcrumb.component';
import { PageContainerComponent } from '@app/shared/components/page-container/page-container.component';

interface CaseFileViewModel extends CaseFileInformation {
  authority?: { id: number; name: string };
  subject?: { id: number; name: string };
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

  public caseFiles = signal<CaseFileViewModel[]>([]);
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

  ngOnInit(): void
  {
    this.LoadFilters();
    this.SetupSearch();
    this.LoadCaseFiles();
  }

  ngOnDestroy(): void
  {
    this._destroy$.next();
    this._destroy$.complete();
  }

  private LoadFilters(): void
  {
    this.isLoadingFilters.set(true);

    this._caseFileService.GetSubjectsAndAuthoritiesSummaryAll()
      .pipe(takeUntil(this._destroy$))
      .subscribe({
        next: (response) => {
          if (response.success && response.data)
          {
            this.subjects.set(response.data);
            this.UpdateAuthoritiesList();
          }
          this.isLoadingFilters.set(false);
        },
        error: () => this.isLoadingFilters.set(false)
      });
  }

  private LoadCaseFiles(): void
  {
    this.isLoading.set(true);

    const params = {
      page: this.page(),
      limit: this.limit(),
      search: this.searchTerm(),
      authorityId: this.selectedAuthorityId() || undefined,
      subjectId: this.selectedSubjectId() || undefined,
      sortBy: 'id',
      sortOrder: 'DESC' as const
    };

    this._caseFileService.GetCaseFilesPaginated(params)
      .pipe(takeUntil(this._destroy$))
      .subscribe({
        next: (response) => {
          if (response.success && response.data) {
            this.total.set(response.data.total);
            this.totalPages.set(response.data.totalPages);
            this.caseFiles.set(response.data.cases as CaseFileViewModel[]);
          } else {
            this.total.set(0);
            this.totalPages.set(0);
            this.caseFiles.set([]);
          }
          this.isLoading.set(false);
        },
        error: () => {
          this.caseFiles.set([]);
          this.isLoading.set(false);
        }
      });
  }

  private SetupSearch(): void
  {
    this._searchSubject.pipe(
      debounceTime(500),
      distinctUntilChanged(),
      takeUntil(this._destroy$)
    )
    .subscribe(term => {
      this.searchTerm.set(term);
      this.page.set(1);
      this.LoadCaseFiles();
    });
  }

  private UpdateAuthoritiesList(): void
  {
    const subjectId = this.selectedSubjectId();

    if (subjectId)
    {
      const subject = this.subjects().find(s => s.id === subjectId);
      this.authoritiesList.set(subject?.authorities || []);
    }
    else
    {
      const allAuths = this.subjects().flatMap(s => s.authorities);
      this.authoritiesList.set(allAuths);
    }
  }

  public OnSearch(event: Event): void
  {
    const input = event.target as HTMLInputElement;
    this._searchSubject.next(input.value);
  }

  public OnSubjectChange(subjectId: number): void
  {
    this.selectedSubjectId.set(subjectId || null);
    this.selectedAuthorityId.set(null);
    this.UpdateAuthoritiesList();
    this.page.set(1);
    this.LoadCaseFiles();
  }

  public OnAuthorityChange(authorityId: number): void
  {
    this.selectedAuthorityId.set(authorityId || null);
    this.page.set(1);
    this.LoadCaseFiles();
  }

  public OnPageChange(page: number): void
  {
    this.page.set(page);
    this.LoadCaseFiles();
  }

  public OnLimitChange(limit: number): void
  {
    this.limit.set(limit);
    this.page.set(1);
    this.LoadCaseFiles();
  }

  public ClearFilters(): void
  {
    this._searchSubject.next('');
    const input = document.getElementById('SearchInput') as HTMLInputElement;
    if (input) input.value = '';

    this.selectedSubjectId.set(null);
    this.selectedAuthorityId.set(null);

    this.UpdateAuthoritiesList();
    this.page.set(1);
    this.LoadCaseFiles();
  }

  public GetMainLawyer(expediente: CaseFileInformation): string
  {
    if (!expediente.users?.length) return 'Sin asignar';

    const sorted = [...expediente.users].sort(
      (a, b) => (b.role?.accessLevel || 0) - (a.role?.accessLevel || 0)
    );

    const main = sorted[0];
    return `${main.firstName || ''} ${main.lastName || ''}`.trim() || main.name;
  }

  public GetSubjectName(item: CaseFileViewModel): string
  {
    if (item.subject?.name) return item.subject.name;

    const authorityId = item.authority?.id ?? item.authorityId;
    if (!authorityId) return '-';

    const subject = this.subjects().find(s =>
      s.authorities.some(a => a.id === authorityId)
    );

    return subject?.name ?? '-';
  }

  public GetAuthorityName(item: CaseFileViewModel): string
  {
    return item.authority?.name || '-';
  }
}
