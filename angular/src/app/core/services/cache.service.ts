// ✅ Jarabesoft Standard: HTTP Cache Service for Performance
import { Injectable, inject } from '@angular/core';
import { Observable, of, shareReplay, timer } from 'rxjs';
import { map, takeUntil } from 'rxjs/operators';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  observable?: Observable<T>;
}

@Injectable({
  providedIn: 'root'
})
export class CacheService {
  private cache = new Map<string, CacheEntry<any>>();
  private readonly defaultTtl = 5 * 60 * 1000; // 5 minutes

  // ✅ Get cached data or execute observable
  GetOrSet<T>(
    key: string, 
    observable: Observable<T>, 
    ttlMs: number = this.defaultTtl
  ): Observable<T> {
    const cached = this.cache.get(key);
    const now = Date.now();

    // ✅ Return valid cached data
    if (cached && (now - cached.timestamp) < cached.ttl) {
      if (cached.observable) {
        return cached.observable;
      }
      return of(cached.data);
    }

    // ✅ Create new observable with cache
    const shared = observable.pipe(
      map(data => {
        this.cache.set(key, {
          data,
          timestamp: now,
          ttl: ttlMs
        });
        return data;
      }),
      shareReplay(1),
      takeUntil(timer(ttlMs))
    );

    // ✅ Store observable for concurrent requests
    this.cache.set(key, {
      data: null,
      timestamp: now,
      ttl: ttlMs,
      observable: shared
    });

    return shared;
  }

  // ✅ Set data directly in cache
  Set<T>(key: string, data: T, ttlMs: number = this.defaultTtl): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttlMs
    });
  }

  // ✅ Get cached data directly
  Get<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (!cached) return null;

    const now = Date.now();
    if ((now - cached.timestamp) >= cached.ttl) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  // ✅ Invalidate specific cache entry
  Invalidate(key: string): void {
    this.cache.delete(key);
  }

  // ✅ Invalidate all cache entries matching pattern
  InvalidatePattern(pattern: RegExp): void {
    for (const key of this.cache.keys()) {
      if (pattern.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  // ✅ Clear all cache
  Clear(): void {
    this.cache.clear();
  }

  // ✅ Clean expired entries
  CleanExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if ((now - entry.timestamp) >= entry.ttl) {
        this.cache.delete(key);
      }
    }
  }

  // ✅ Get cache statistics
  GetStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}