import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface BillComSyncLog {
  id: number;
  type: string;
  method: string;
  requestPayload: any;
  responsePayload: any;
  error: string | null;
  createdDate: Date;
  updatedDate?: Date;
}

export interface BillComSyncLogFilters {
  limit?: number;
  offset?: number;
  type?: string;
  method?: string;
  orderBy?: string;
  orderDirection?: 'ASC' | 'DESC';
}

export interface BillComSyncLogResponse {
  data: BillComSyncLog[];
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class BillComService {
  private apiUrl = `${environment.baseUrl}/billcom/sync-logs`;

  constructor(private http: HttpClient) {}

  /**
   * Get all sync logs with optional filtering and pagination
   * GET /billcom/sync-logs
   */
  getAllSyncLogs(filters: BillComSyncLogFilters = {}): Observable<BillComSyncLogResponse> {
    let params = new HttpParams();
    
    if (filters.limit) params = params.set('limit', filters.limit.toString());
    if (filters.offset) params = params.set('offset', filters.offset.toString());
    if (filters.type) params = params.set('type', filters.type);
    if (filters.method) params = params.set('method', filters.method);
    if (filters.orderBy) params = params.set('orderBy', filters.orderBy);
    if (filters.orderDirection) params = params.set('orderDirection', filters.orderDirection);

    return this.http.get<BillComSyncLogResponse>(this.apiUrl, { params });
  }

  /**
   * Get sync log by ID
   * GET /billcom/sync-logs/:id
   */
  getSyncLogById(id: number): Observable<BillComSyncLog> {
    return this.http.get<BillComSyncLog>(`${this.apiUrl}/${id}`);
  }

  /**
   * Get sync logs by type
   * GET /billcom/sync-logs/type/:type
   */
  getSyncLogsByType(type: string, limit?: number): Observable<BillComSyncLog[]> {
    let params = new HttpParams();
    if (limit) params = params.set('limit', limit.toString());
    
    return this.http.get<BillComSyncLog[]>(`${this.apiUrl}/type/${type}`, { params });
  }

  /**
   * Get sync logs by method
   * GET /billcom/sync-logs/method/:method
   */
  getSyncLogsByMethod(method: string, limit?: number): Observable<BillComSyncLog[]> {
    let params = new HttpParams();
    if (limit) params = params.set('limit', limit.toString());
    
    return this.http.get<BillComSyncLog[]>(`${this.apiUrl}/method/${method}`, { params });
  }

  /**
   * Get sync logs with errors
   * GET /billcom/sync-logs/errors
   */
  getSyncLogsWithErrors(limit?: number): Observable<BillComSyncLog[]> {
    let params = new HttpParams();
    if (limit) params = params.set('limit', limit.toString());
    
    return this.http.get<BillComSyncLog[]>(`${this.apiUrl}/errors`, { params });
  }

  /**
   * Get recent sync logs
   * GET /billcom/sync-logs/recent
   */
  getRecentSyncLogs(limit: number = 50): Observable<BillComSyncLog[]> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<BillComSyncLog[]>(`${this.apiUrl}/recent`, { params });
  }
}

