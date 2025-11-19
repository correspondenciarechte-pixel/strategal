import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { PageHeaderComponent, BreadcrumbItem } from '@app/shared/components/page-header/page-header.component';
import { ClientCasesTabComponent } from '@app/shared/components/client-cases-tab/client-cases-tab.component';
import { CaseFileService, ClientDetail } from '@app/core/services/case-file.service';

@Component({
  selector: 'app-client-cases-page',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, ClientCasesTabComponent],
  templateUrl: './client-cases-page.component.html',
  styleUrls: ['./client-cases-page.component.scss']
})
export class ClientCasesPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly caseFileService = inject(CaseFileService);

  protected clientId = signal<number>(0);
  protected clientName = signal<string>('Cliente');
  protected clientDetail = signal<ClientDetail | null>(null);
  protected subjectId = signal<number | null>(null);
  protected subjectName = signal<string>('');
  protected authorityId = signal<number | null>(null);
  protected authorityName = signal<string>('');

  get breadcrumbs(): BreadcrumbItem[] {
    const breadcrumbs: BreadcrumbItem[] = [
      { label: this.authorityName() || 'Autoridad', route: `/subject/${this.subjectId()}`, isActive: false }
    ];

    if (this.authorityId()) {
      breadcrumbs.push({
        label: 'Seguimiento',
        route: `/subject/${this.subjectId()}/authority/${this.authorityId()}/tracking`,
        isActive: false
      });
    }

    breadcrumbs.push({
      label: this.clientName() || 'Cliente',
      isActive: true
    });

    return breadcrumbs;
  }


  ngOnInit(): void {
    this.initPage();
  }

  private initPage() {
    const id = Number(this.route.snapshot.paramMap.get('clientId'));
    const name = this.route.snapshot.queryParamMap.get('clientName');
    const subject = this.route.snapshot.queryParamMap.get('subject');
    const subjectIdParam = this.route.snapshot.queryParamMap.get('subjectId');
    const authorityIdParam = this.route.snapshot.queryParamMap.get('authorityId');
    const authorityNameParam = this.route.snapshot.queryParamMap.get('authorityName');
    
    if (!isNaN(id)) this.clientId.set(id);
    if (name) this.clientName.set(name);
    if (subject) this.subjectName.set(subject);
    if (subjectIdParam) this.subjectId.set(Number(subjectIdParam));
    if (authorityIdParam) this.authorityId.set(Number(authorityIdParam));
    if (authorityNameParam) this.authorityName.set(authorityNameParam);

    if (!isNaN(id)) {
      this.caseFileService.GetClientById(id).subscribe({
        next: (resp) => {
          let clientDetail: ClientDetail | null = null;
          if (resp?.success && resp.data) {
            const data = resp.data as any;
            if (data.data && typeof data.data === 'object' && data.data.id) {
              clientDetail = data.data as ClientDetail;
            } else if (data.id) {
              clientDetail = data as ClientDetail;
            }
          }
          
          if (clientDetail) {
            console.log('Cliente extraído:', clientDetail);
            this.clientDetail.set(clientDetail);
            if (clientDetail.name) {
              this.clientName.set(clientDetail.name);
            }
          } else {
            console.error('No se pudo extraer el cliente de la respuesta:', resp);
          }
        },
        error: (error) => {
          console.error('Error loading client detail:', error);
        }
      });
    }
  }
}
