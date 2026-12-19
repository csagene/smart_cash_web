import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BrandConfigService } from '../config/brand-config.service';
import { ApiResponse } from '../models/smart-cash-api.models';

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  private readonly brandConfig = inject(BrandConfigService);

  get baseUrl(): string {
    return this.brandConfig.config().apiBaseUrl.replace(/\/+$/, '');
  }

  get<T>(path: string, params?: Record<string, string | number | boolean>): Observable<ApiResponse<T>> {
    let httpParams = new HttpParams();
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return this.http.get<ApiResponse<T>>(`${this.baseUrl}${path}`, { params: httpParams });
  }

  getBlob(path: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}${path}`, { responseType: 'blob' });
  }

  post<T>(
    path: string,
    body: unknown,
    extraHeaders?: Record<string, string>
  ): Observable<ApiResponse<T>> {
    const headers = extraHeaders ? new HttpHeaders(extraHeaders) : undefined;
    return this.http.post<ApiResponse<T>>(`${this.baseUrl}${path}`, body, { headers });
  }

  put<T>(path: string, body: unknown): Observable<ApiResponse<T>> {
    return this.http.put<ApiResponse<T>>(`${this.baseUrl}${path}`, body);
  }

  patch<T>(path: string, body: unknown = {}): Observable<ApiResponse<T>> {
    return this.http.patch<ApiResponse<T>>(`${this.baseUrl}${path}`, body);
  }
}
