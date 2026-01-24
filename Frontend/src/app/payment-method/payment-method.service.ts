import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface PaymentMethodDto {
  id: number;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class PaymentMethodService {
  private apiUrl = `${environment.baseUrl}/payment-method`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<{ data: PaymentMethodDto[] } | PaymentMethodDto[]> {
    return this.http.get<{ data: PaymentMethodDto[] } | PaymentMethodDto[]>(`${this.apiUrl}`);
  }

  getOne(id: number): Observable<PaymentMethodDto> {
    return this.http.get<PaymentMethodDto>(`${this.apiUrl}/${id}`);
  }
}
