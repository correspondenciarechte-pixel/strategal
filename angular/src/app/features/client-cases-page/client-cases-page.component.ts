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
  protected subjectName = signal<string>('Materia');

  get breadcrumbs(): BreadcrumbItem[] {
    return [
      { label: 'Inicio', route: '/dashboard', isActive: false },
      { label: this.subjectName(), route: '/', isActive: false }, //no esta mandando el subject correctamente
      { label: 'Seguimiento', route: '/tracking-board-page', isActive: false },
      { label: this.clientName(), isActive: true }
    ];
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('clientId'));
    const name = this.route.snapshot.queryParamMap.get('clientName');
    const subject = this.route.snapshot.queryParamMap.get('subject');
    if (!isNaN(id)) this.clientId.set(id);
    if (name) this.clientName.set(name);
    if (subject) this.subjectName.set(subject);

    if (!isNaN(id)) {
      this.caseFileService.GetClientById(id).subscribe({
        next: (resp) => {
          if (resp?.data) {
            this.clientDetail.set(resp.data);
            if (!name && resp.data.name) this.clientName.set(resp.data.name);
          }
        },
        error: (error) => {
          console.error('Error loading client detail:', error);
        }
      });
    }
  }
}


