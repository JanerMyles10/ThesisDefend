import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductService } from '../../../services/sellerpage';
import { FormsModule } from '@angular/forms';

declare var bootstrap: any;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit, OnDestroy {
  today: number = Date.now();
  currentUserId: string | null = null;
  
  // New Status Variables
  shopStatus: string = 'Approved'; 
  shopName: string = '';

  totalUnread: number = 0;
  totalOrders: number = 0;
  totalProducts: number = 0;
  orderProduct = '';
  orderQuantity = 1;
  orderTotal = 0;
  isBoosted: boolean = false;
  
  // Chat Variables
  contactList: any[] = [];
  currentMessages: any[] = [];
  activeChatUser: any = null;
  replyText: string = '';

  private refreshInterval: any;

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.currentUserId = localStorage.getItem('userId');
    if (!this.currentUserId) return;

    // 1. Check Shop Status first
    this.checkShopStatus();

    this.totalProducts = parseInt(localStorage.getItem('sellerProductCount') || '0');

    // Load Data
    this.productService.getTotalOrders(this.currentUserId).subscribe(res => {
      this.totalOrders = res.totalOrders;
    });

    this.productService.getTotalProducts(this.currentUserId).subscribe(res => {
      this.totalProducts = res.totalProducts;
    });

    this.loadContacts();
    this.updateUnreadCount();

    // Auto-refresh logic
    this.refreshInterval = setInterval(() => {
      // Only refresh if shop is approved to save resources
      if (this.shopStatus === 'Approved') {
        this.loadContacts();
        this.updateUnreadCount();
        this.checkShopStatus();
      }
    }, 10000);
  }

checkShopStatus() {
  if (!this.currentUserId) return;

  this.productService.getShopByOwner(this.currentUserId).subscribe({
    next: (shop) => {
      this.shopStatus = shop ? shop.status : 'Approved';
      this.shopName = shop ? shop.shopName : 'My Shop';
      
      // NEW: Store the boosted status
      this.isBoosted = shop ? shop.isBoosted : false; 
    },
    error: (err) => {
      console.warn("Dashboard: Shop not found, bypassing lockout.");
      this.shopStatus = 'Approved';
    }
  });
}
  ngOnDestroy(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  }

  // --- REST OF YOUR EXISTING LOGIC (Unchanged) ---
  updateUnreadCount() {
    if (this.currentUserId) {
      this.productService.getUnreadCount(this.currentUserId).subscribe(res => {
        this.totalUnread = res.count;
      });
    }
  }

  loadContacts() {
    if (!this.currentUserId) return;
    this.productService.getMyConversations(this.currentUserId).subscribe(messages => {
      const contactsMap = new Map();
      messages.forEach(msg => {
        const isMeSender = msg.senderId === this.currentUserId;
        const otherId = isMeSender ? msg.receiverId : msg.senderId;
        let displayName = "Guest Buyer";
        if (!isMeSender && msg.senderName) displayName = msg.senderName;
        if (!contactsMap.has(otherId)) {
          contactsMap.set(otherId, {
            id: otherId,
            name: isMeSender ? "Guest Buyer" : displayName,
            lastMessage: msg.messageBody,
            lastMessageTime: msg.timestamp,
            unread: 0
          });
        }
        const contact = contactsMap.get(otherId);
        if (msg.receiverId === this.currentUserId && !msg.isRead) contact.unread++;
      });
      this.contactList = Array.from(contactsMap.values());
    });
  }

  openChat(contact: any) {
    this.activeChatUser = contact;
    if (this.currentUserId) {
      this.productService.markMessagesAsRead(this.currentUserId, contact.id).subscribe(() => {
         this.updateUnreadCount();
      });
      if (contact.unread > 0) {
          this.totalUnread = Math.max(0, this.totalUnread - contact.unread);
          contact.unread = 0;
      }
      this.productService.getChatHistory(this.currentUserId, contact.id).subscribe(msgs => {
        this.currentMessages = msgs;
        this.scrollToBottom();
      });
    }
  }

  sendReply() {
    if (!this.replyText.trim() || !this.activeChatUser || !this.currentUserId) return;
    const msgData = {
      senderId: this.currentUserId,
      receiverId: this.activeChatUser.id,
      messageBody: this.replyText,
      productId: null, productName: null, shopName: null
    };
    this.productService.sendMessage(msgData).subscribe(res => {
      this.currentMessages.push({
        senderId: this.currentUserId,
        messageBody: this.replyText,
        timestamp: new Date()
      });
      this.replyText = '';
      this.scrollToBottom();
    });
  }

  scrollToBottom() {
    setTimeout(() => {
      const container = document.getElementById('dashboardMsgContainer');
      if (container) container.scrollTop = container.scrollHeight;
    }, 100);
  }

  openCreateOrder() {
    const modalEl = document.getElementById('createOrderModal');
    const modal = new bootstrap.Modal(modalEl!);
    modal.show();
  }

  confirmOrder() {
    if (!this.activeChatUser || !this.currentUserId) return;
    const orderData = {
      sellerId: this.currentUserId,
      buyerId: this.activeChatUser.name,
      productName: this.orderProduct,
      quantity: this.orderQuantity,
      total: this.orderTotal,
      status: 'Completed'
    };
    this.productService.createOrder(orderData).subscribe({
      next: () => {
        alert('✅ Item marked as SOLD');
        const modalEl = document.getElementById('createOrderModal');
        bootstrap.Modal.getInstance(modalEl!)?.hide();
        this.orderProduct = ''; this.orderQuantity = 1; this.orderTotal = 0;
      },
      error: () => alert('❌ Failed to save order')
    });
  }

  sendFile(event: any) {
    const file = event.target.files[0];
    if (!file || !this.activeChatUser || !this.currentUserId) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('senderId', this.currentUserId);
    formData.append('receiverId', this.activeChatUser.id);
    formData.append('messageBody', '📎 File sent');
    formData.append('shopName', this.activeChatUser.name || '');
    this.productService.sendFile(formData).subscribe({
      next: (res: any) => {
        this.currentMessages.push({
          senderId: this.currentUserId,
          messageBody: '📎 File sent',
          fileUrl: res.fileUrl,
          fileName: file.name,
          timestamp: new Date()
        });
        this.scrollToBottom();
      },
      error: (err) => alert('Failed to send file.')
    });
    event.target.value = '';
  }
}