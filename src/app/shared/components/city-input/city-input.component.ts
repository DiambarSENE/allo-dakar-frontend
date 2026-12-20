import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { canonicalCity, findCities } from '../../constants/cities';

/**
 * Champ ville avec suggestions insensibles aux accents (« kebemer » propose « Kébémer »).
 * Remplace le <datalist> natif, dont le filtrage tient compte des accents. En quittant le champ,
 * une ville connue saisie sans accents reprend son orthographe officielle.
 */
@Component({
  selector: 'app-city-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './city-input.component.html',
  styleUrl: './city-input.component.scss',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CityInputComponent), multi: true }],
})
export class CityInputComponent implements ControlValueAccessor {
  /** id du champ, relié au <label for> du formulaire. */
  readonly inputId = input.required<string>();
  readonly placeholder = input('');

  protected readonly value = signal('');
  protected readonly suggestions = signal<string[]>([]);
  protected readonly active = signal(-1);
  protected readonly disabled = signal(false);

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  protected onInput(text: string): void {
    this.update(text);
    this.suggestions.set(findCities(text));
    this.active.set(-1);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const list = this.suggestions();
    if (!list.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      this.active.set((this.active() + step + list.length) % list.length);
    } else if (event.key === 'Enter' && this.active() >= 0) {
      event.preventDefault();
      this.choose(list[this.active()]);
    } else if (event.key === 'Escape') {
      this.close();
    }
  }

  /** mousedown (et non click) : choisit avant que le champ ne perde le focus. */
  protected choose(city: string): void {
    this.update(city);
    this.close();
  }

  protected onBlur(): void {
    const canonical = canonicalCity(this.value());
    if (canonical !== this.value()) this.update(canonical);
    this.close();
    this.onTouched();
  }

  protected optionId(index: number): string {
    return `${this.inputId()}-option-${index}`;
  }

  private update(value: string): void {
    this.value.set(value);
    this.onChange(value);
  }

  private close(): void {
    this.suggestions.set([]);
    this.active.set(-1);
  }
}
