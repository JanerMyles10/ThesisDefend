import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../../services/sellerpage';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders.html',
  styleUrl: './orders.css'
})
export class Orders implements OnInit {
  shopStatus: string = 'Approved'; 
  orders: any[] = [];
  totalOrders = 0;
  totalAmount = 0;
  completedOrders = 0;
  
  shopName: string = '';
  currentUserId: string | null = null;

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    // FIX 1: Assign the variable here inside ngOnInit
    this.currentUserId = localStorage.getItem('userId');

    if (!this.currentUserId) return;

    // FIX 2: You MUST call this function for it to work!
    this.checkShopStatus();

    // Load orders data
    this.productService.getSellerOrders(this.currentUserId)
      .subscribe(res => {
        this.orders = res;

        // Calculate stats
        this.totalOrders = res.length;
        this.totalAmount = res.reduce((acc: any, order: any) => acc + order.total, 0);
        this.completedOrders = res.filter((o: any) => o.status === 'Completed').length;
      });
  }

  checkShopStatus() {
    if (!this.currentUserId) return;

    this.productService.getShopByOwner(this.currentUserId).subscribe({
      next: (shop) => {
        // If shop exists, use its status. If the user just enabled it via admin, 
        // the status should now be "Approved" or "Active".
        this.shopStatus = shop ? shop.status : 'Approved'; 
      },
      error: (err) => {
        console.warn("API Error on Orders page, bypassing lockout:", err);
        // FORCE 'Approved' here so the 404 doesn't hide your data
        this.shopStatus = 'Approved'; 
      }
    });
  }

  loadOrders() {
    this.productService.getSellerOrders(this.currentUserId!)
      .subscribe(res => {
        this.orders = res;
        this.totalOrders = res.length;
        this.totalAmount = res.reduce((acc: any, order: any) => acc + order.total, 0);
        this.completedOrders = res.filter((o: any) => o.status === 'Completed').length;
      });
  }
}
