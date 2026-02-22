import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private cartCount = new BehaviorSubject<number>(0);
  cartCount$ = this.cartCount.asObservable();
  private apiUrl = 'http://localhost:5000/api/cart';

  constructor(private http: HttpClient) {
    const email = localStorage.getItem('userEmail');
    if (email) this.refreshCount(email);
  }

  addToCart(item: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/add`, item).pipe(
      tap(() => this.refreshCount(item.userEmail))
    );
  }

  getCartItems(email: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${email}`).pipe(
      tap(items => this.cartCount.next(items.length))
    );
  }

  removeFromCart(id: string, email: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/remove/${id}`).pipe(
      tap(() => this.refreshCount(email))
    );
  }

  private refreshCount(email: string) {
    this.getCartItems(email).subscribe();
  }
}
