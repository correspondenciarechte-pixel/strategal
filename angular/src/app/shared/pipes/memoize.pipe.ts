// ✅ Jarabesoft Standard: Memoization Pipe for Performance
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'memoize',
  standalone: true,
  pure: true
})
export class MemoizePipe implements PipeTransform {
  private cache = new Map<string, any>();

  transform<T>(value: T, fn: (value: T) => any): any {
    const key = JSON.stringify(value);
    
    if (this.cache.has(key)) {
      return this.cache.get(key);
    }

    const result = fn(value);
    this.cache.set(key, result);
    
    // ✅ Limit cache size to prevent memory leaks
    if (this.cache.size > 100) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    return result;
  }
}