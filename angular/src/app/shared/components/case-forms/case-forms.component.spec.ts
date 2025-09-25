import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CaseFormsComponent } from './case-forms.component';

describe('CaseFormsComponent', () => {
  let component: CaseFormsComponent;
  let fixture: ComponentFixture<CaseFormsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CaseFormsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CaseFormsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
