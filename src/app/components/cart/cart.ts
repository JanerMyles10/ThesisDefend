import { ProductService } from './../../services/sellerpage';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Location } from '@angular/common';
import { CartService } from '../../services/cart';
import { Router } from '@angular/router';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cart.html',
  styleUrl: './cart.css'
})
export class Cart implements OnInit {
  savedItems: any[] = [];
  userEmail: string | null = localStorage.getItem('userEmail');

  constructor(
    private cartService: CartService,
    private location: Location,
    private productService: ProductService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.userEmail) {
      this.loadItems();
    }
  }

  loadItems() {
    this.cartService.getCartItems(this.userEmail!).subscribe(data => {
      this.savedItems = data;
    });
  }

  removeItem(id: string) {
    this.cartService.removeFromCart(id, this.userEmail!).subscribe(() => {
      this.loadItems();
    });
  }

  get totalPrice() {
    return this.savedItems.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0);
  }

  goBack(): void {
    this.location.back();
  }

  contactSellersForOrder() {
    const currentUserId = localStorage.getItem('userId');
    const currentUserName = localStorage.getItem('name') || 'A Buyer';

    if (!currentUserId) return alert("Please log in first.");

    // Group items by seller
    const itemsBySeller = this.savedItems.reduce((acc: any, item: any) => {
      if (!acc[item.ownerId]) acc[item.ownerId] = [];
      acc[item.ownerId].push(item);
      return acc;
    }, {});

    Object.keys(itemsBySeller).forEach((ownerId: string) => {
      const items = itemsBySeller[ownerId];
      const shopName = items[0].shopName;

      // FIXED: Added (item: any) type here
      const itemSummary = items.map((item: any) => `- ${item.quantity}x ${item.name}`).join('\n');

      const messageData = {
        senderId: currentUserId,
        senderName: currentUserName,
        receiverId: ownerId,
        shopName: shopName,
        messageBody: `📦 NEW ORDER REQUEST:\n${itemSummary}\n\nCan we discuss the total and shipping?`,
        imageUrl: items[0].imageUrl
      };

      this.productService.sendMessage(messageData).subscribe({
        next: () => console.log(`Inquiry sent to ${shopName}`),
        error: (err: any) => console.error("Chat failed", err)
      });
    });

    alert("Inquiry sent to artisans! Check your messages to finalize.");
    this.router.navigate(['/home']);
  }
}
