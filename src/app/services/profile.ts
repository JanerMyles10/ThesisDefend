import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private apiUrl = 'http://localhost:5000/api/user';

  constructor(private http: HttpClient) {}

  getUserProfile(email: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile/${email}`);
  }

  updateUserProfile(formData: FormData): Observable<any> {
    return this.http.put(`${this.apiUrl}/update`, formData);
  }
}
