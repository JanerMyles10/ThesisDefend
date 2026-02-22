import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterOutlet } from '@angular/router';


// Services
import { ProductService } from '../../services/sellerpage';
import { CartService } from '../../services/cart';

declare var bootstrap: any;

@Component({
  selector: 'app-homeproducts',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet, RouterLink],
  templateUrl: './homeproducts.html',
  styleUrl: './homeproducts.css'
})
export class Homeproducts implements OnInit, OnDestroy {
  readonly SERVER_URL = 'http://localhost:5000';

  // Product & User Data
  products: any[] = [];
  cartCount = 0;
  searchTerm: string = '';
  userEmail: string | null = null;
  name: string | null = null;
  currentUserId: string | null = null;
  isSeller: boolean = false;

  // Selected Item & Modal State
  selectedProduct: any = null;
  selectedQuantity: number = 1;
  viewingFullImage: string | null = null;

  // Review & Message Input
  reviewRating: number = 0;
  reviewText: string = '';
  messageText: string = '';

  // Chat Widget Data
  isChatOpen: boolean = false;
  unreadCount: number = 0;
  contactList: any[] = [];
  currentMessages: any[] = [];
  activeChatUser: any = null;
  replyText: string = '';
  customizationNotes: string = '';

  private chatInterval: any;

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.userEmail = localStorage.getItem('userEmail');
    this.name = localStorage.getItem('name');
    this.currentUserId = localStorage.getItem('userId');

    // 1. Load Chat & Start Polling
    if (this.currentUserId) {
      this.loadContacts();
      this.chatInterval = setInterval(() => { this.loadContacts(); }, 5000);
    }

    // 2. Check Seller Status
    if (this.userEmail) {
      this.productService.getShopStatus(this.userEmail).subscribe({
        next: (response: any) => {
          if (response && (response.status === 'Approved' || response.status === 'approved')) {
            this.isSeller = true;
          }
        }
      });
    }

    // 3. Load Products & SORT by date (Newest First)
    this.productService.getProducts().subscribe((data) => {
    this.products = data.sort((a: any, b: any) => {
    // 1. Check boost status first
    if (a.isBoosted !== b.isBoosted) {
      return a.isBoosted ? -1 : 1; // Put boosted (true) at the top
    }
    // 2. If both are boosted (or both aren't), sort by date
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
});

    this.cartService.cartCount$.subscribe(count => { this.cartCount = count; });
  }

  ngOnDestroy(): void {
    if (this.chatInterval) clearInterval(this.chatInterval);
  }
  get recommendedProducts() {
    if (!this.selectedProduct) return [];
    return this.products
      .filter(p => p.isBoosted && p._id !== this.selectedProduct._id)
      .slice(0, 3); // Show top 3 boosted items
  }
  /**
   * Logic: Check if product was created within the last 24 hours
   */
  isNewArrival(createdAt: string): boolean {
    if (!createdAt) return false;

    const productDate = new Date(createdAt).getTime();
    const now = new Date().getTime();
    const diffInMs = now - productDate;

    // 24 hours in milliseconds (1000ms * 60s * 60m * 24h)
    const twentyFourHours = 24 * 60 * 60 * 1000;

    return diffInMs >= 0 && diffInMs < twentyFourHours;
  }

  // ==========================================
  //  URL & IMAGE HELPERS
  // ==========================================
  getFullUrl(fileUrl: string | undefined): string {
    if (!fileUrl) return '';
    if (fileUrl.startsWith('http')) return fileUrl;
    let path = fileUrl.replace(/^\/+/, '');
    if (!path.toLowerCase().startsWith('uploads/')) { path = 'uploads/' + path; }
    return `${this.SERVER_URL}/${path}`;
  }

  isImage(url: string | undefined): boolean {
    if (!url) return false;
    const extension = url.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(extension || '');
  }

  openImageViewer(url: string) { this.viewingFullImage = url; }
  closeImageViewer() { this.viewingFullImage = null; }

  // ==========================================
  //  CHAT LOGIC
  // ==========================================
  loadContacts() {
    if (!this.currentUserId) return;
    this.productService.getMyConversations(this.currentUserId).subscribe(messages => {
      const contactsMap = new Map();
      messages.forEach(msg => {
        const isMeSender = msg.senderId === this.currentUserId;
        const otherId = isMeSender ? msg.receiverId : msg.senderId;

        if (!contactsMap.has(otherId)) {
          contactsMap.set(otherId, {
            id: otherId,
            name: msg.shopName || 'Seller',
            lastMessage: msg.messageBody,
            lastMessageTime: msg.timestamp,
            initial: (msg.shopName || 'S').charAt(0).toUpperCase(),
            unread: 0
          });
        }

        const contact = contactsMap.get(otherId);
        const isViewing = this.activeChatUser && this.activeChatUser.id === otherId;

        if (!isViewing && msg.receiverId === this.currentUserId && msg.senderId !== this.currentUserId && !msg.isRead) {
            contact.unread++;
        }
      });
      this.contactList = Array.from(contactsMap.values());
      this.unreadCount = this.contactList.reduce((sum, c) => sum + c.unread, 0);
    });
  }

  openChat(contact: any) {
    this.activeChatUser = contact;
    if(this.currentUserId) {
      this.productService.markMessagesAsRead(this.currentUserId, contact.id).subscribe();
      this.productService.getChatHistory(this.currentUserId, contact.id).subscribe(msgs => {
        this.currentMessages = msgs;
        this.scrollToBottom();
      });
    }
  }

  toggleChat() {
    this.isChatOpen = !this.isChatOpen;
    if (this.isChatOpen) this.loadContacts();
  }

  backToContacts() { this.activeChatUser = null; }

  sendReply() {
    if (!this.replyText.trim() || !this.activeChatUser || !this.currentUserId) return;
    const msgData = {
      senderId: this.currentUserId,
      receiverId: this.activeChatUser.id,
      messageBody: this.replyText,
      shopName: this.activeChatUser.name
    };
    this.productService.sendMessage(msgData).subscribe(() => {
      this.currentMessages.push({ senderId: this.currentUserId, messageBody: this.replyText, timestamp: new Date() });
      this.replyText = '';
      this.scrollToBottom();
    });
  }

  sendFile(event: any) {
    const file = event.target.files[0];
    if (!file || !this.activeChatUser) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('senderId', this.currentUserId!);
    formData.append('receiverId', this.activeChatUser.id);
    formData.append('messageBody', 'FILE_ATTACHMENT');
    this.productService.sendFile(formData).subscribe((res: any) => {
      this.currentMessages.push({ senderId: this.currentUserId, messageBody: 'FILE_ATTACHMENT', fileUrl: res.fileUrl, timestamp: new Date() });
      this.scrollToBottom();
    });
  }

  // ==========================================
  //  PRODUCT ACTIONS & MODALS
  // ==========================================
  viewProduct(product: any) {
  this.selectedProduct = product;
  this.customizationNotes = ''; // <--- Reset this every time modal opens

  const modalElement = document.getElementById('viewProductModal');
  if (modalElement) {
    const modalInstance = bootstrap.Modal.getOrCreateInstance(modalElement);
    modalInstance.show();
    const scrollContainer = modalElement.querySelector('.col-lg-7');
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }
  }
}

  addToCart(product: any) {
    this.selectedProduct = product;
    this.selectedQuantity = 1;

    const modalElement = document.getElementById('addToCartModal');
    if (modalElement) {
      // Use getOrCreateInstance instead of 'new' to prevent backdrop ghosting
      const modalInstance = bootstrap.Modal.getOrCreateInstance(modalElement);
      modalInstance.show();
    } else {
      console.warn("addToCartModal not found in HTML!");
    }
  }

 confirmAddToCart() {
  if (this.selectedProduct && this.userEmail) {
    const cartData = {
      userEmail: this.userEmail,
      productId: this.selectedProduct._id,
      name: this.selectedProduct.name,
      ownerId: this.selectedProduct.ownerId,
      price: this.selectedProduct.price,
      imageUrl: this.selectedProduct.imageUrl,
      shopName: this.selectedProduct.shopName,
      quantity: this.selectedQuantity,
      customNote: this.selectedProduct.isCustomizable ? this.customizationNotes : ''
    };

    // 1. You MUST subscribe or the request is never sent
    this.cartService.addToCart(cartData).subscribe({
      next: (response) => {
        console.log('Success! Data is now in MongoDB:', response);
        this.showToast('Item Saved to Cart!');

        // 2. Fix the "Blocked aria-hidden" error
        const modalElement = document.getElementById('addToCartModal');
        if (modalElement) {
          const modalInstance = bootstrap.Modal.getOrCreateInstance(modalElement);

          // Remove focus from the button so it doesn't conflict with aria-hidden
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }

          modalInstance.hide();
        }
      },
      error: (err) => {
        console.error('Request failed. Check Network Tab:', err);
      }
    });
  }
}

  openMessageModal(product: any) {
    this.selectedProduct = product;
    this.messageText = `Hi, is this ${product.name} still available?`;
    const viewModal = bootstrap.Modal.getInstance(document.getElementById('viewProductModal'));
    if (viewModal) viewModal.hide();
    new bootstrap.Modal(document.getElementById('messageModal')).show();
  }

  sendMessage() {
    if (!this.currentUserId) return alert("Please log in.");
    const messageData = {
      senderId: this.currentUserId,
      receiverId: this.selectedProduct.ownerId,
      productId: this.selectedProduct._id,
      productName: this.selectedProduct.name,
      productImage: this.selectedProduct.imageUrl,
      shopName: this.selectedProduct.shopName,
      messageBody: this.messageText
    };
    this.productService.sendMessage(messageData).subscribe(() => {
      bootstrap.Modal.getInstance(document.getElementById('messageModal')).hide();
      this.isChatOpen = true;
      this.openChat({ id: this.selectedProduct.ownerId, name: this.selectedProduct.shopName });
    });
  }

  // ==========================================
  //  REVIEW SYSTEM
  // ==========================================
  setRating(star: number) {
  this.reviewRating = star;
}

submitReview() {
  if (this.reviewRating === 0) return alert("Please select a rating!");

  const reviewData = {
    productId: this.selectedProduct._id,
    shopName: this.selectedProduct.shopName,
    rating: this.reviewRating,
    comment: this.reviewText,
    user: this.name || 'Guest User'
  };

  this.productService.addReview(reviewData).subscribe(() => {
    alert('Review submitted successfully!');

    // Reset fields
    this.reviewRating = 0;
    this.reviewText = '';

    // Close the review modal manually
    const modal = document.getElementById('writeReviewModal');
    if (modal) {
       const modalInstance = (window as any).bootstrap.Modal.getInstance(modal);
       if (modalInstance) modalInstance.hide();
    }
  });
}
  // ==========================================
  //  MISC
  // ==========================================
  scrollToBottom() {
    setTimeout(() => {
      const container = document.getElementById('msgContainer');
      if(container) container.scrollTop = container.scrollHeight;
    }, 100);
  }
  updateCart() { this.router.navigate(['/cart']); }
  showToast(msg: string) { alert(msg); }
  logout() { localStorage.clear(); this.router.navigate(['/']); }

  get filteredProducts() {
    return this.searchTerm ? this.products.filter(p => p.name.toLowerCase().includes(this.searchTerm.toLowerCase())) : this.products;
  }
  openReviewModal() {
  // This manually triggers the Review Modal to open on top of the product modal
  const modalElement = document.getElementById('writeReviewModal');
  if (modalElement) {
    const modalInstance = bootstrap.Modal.getOrCreateInstance(modalElement);
    modalInstance.show();
  }
}
}
