import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../../services/sellerpage'; // Import your service

export interface ProfileData {
  name: string;
  shopName: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  profilePic: string;
  memberSince: string;
  
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrls: ['./profile.css']
})
export class SellerProfile implements OnInit {
  // --- NEW: Shop Status Variables ---
  shopStatus: string = 'Approved'; 
  shopName: string = '';
  currentUserId: string | null = null;

  isEditing: boolean = false;
  
  seller: ProfileData = {
    name: 'Maria Makiling',
    shopName: 'Makiling Artisan Crafts',
    email: 'maria@handicrafts.ph',
    phone: '0912 345 6789',
    location: 'Laguna, Philippines',
    bio: 'I have been weaving traditional baskets and creating bamboo home decor for over 10 years.',
    profilePic: 'https://cdn-icons-png.flaticon.com/512/1946/1946429.png',
    memberSince: 'August 2023'
  };

  constructor(private productService: ProductService) {} // Inject Service

  ngOnInit(): void {
    this.currentUserId = localStorage.getItem('userId');
    this.checkShopStatus();
  }

  // --- NEW: Status Check ---
  checkShopStatus() {
    if (!this.currentUserId) return;

    this.productService.getShopByOwner(this.currentUserId).subscribe({
      next: (shop) => {
        // If shop exists, use its status. If not, default to 'Approved'
        this.shopStatus = shop ? shop.status : 'Approved';
        this.shopName = shop ? shop.shopName : 'My Shop';
      },
      error: (err) => {
        // Log a warning instead of an error to keep the console cleaner
        console.warn("Profile Page: Shop record not found. Bypassing lockout.", err);
        
        // IMPORTANT: Set to 'Approved' so the user can still edit their profile
        this.shopStatus = 'Approved'; 
      }
    });
  }

  toggleEdit() {
    // Extra guard: Prevent entering edit mode if disabled
    if (this.shopStatus === 'Disabled') {
      alert('Editing is restricted because your shop is disabled.');
      return;
    }

    if (this.isEditing) {
      this.saveProfile();
    }
    this.isEditing = !this.isEditing;
  }

  saveProfile() {
    console.log('Saving:', this.seller);
    alert('Profile updated successfully!');
  }

  onFileSelected(event: any) {
    if (this.shopStatus === 'Disabled') return;
    const file = event.target.files[0];
    if (file) {
      alert('Photo upload logic goes here');
    }
  }
}