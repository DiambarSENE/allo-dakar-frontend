import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ChecklistComponent, ChecklistStep } from './checklist.component';

function render(steps: ChecklistStep[]) {
  TestBed.configureTestingModule({ imports: [ChecklistComponent], providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(ChecklistComponent);
  fixture.componentRef.setInput('steps', steps);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const step = (label: string, done: boolean): ChecklistStep => ({ label, hint: '', done, route: '/x', cta: 'Go' });

describe('ChecklistComponent', () => {
  it('propose uniquement l’étape suivante', () => {
    const el = render([step('Vérification', true), step('Véhicule', false), step('Trajet', false)]);
    expect(el.querySelectorAll('a.btn').length).toBe(1);
    expect(el.textContent).toContain('1 / 3');
  });

  it('disparaît quand tout est fait', () => {
    const el = render([step('Vérification', true), step('Véhicule', true)]);
    expect(el.querySelector('section')).toBeNull();
  });
});
