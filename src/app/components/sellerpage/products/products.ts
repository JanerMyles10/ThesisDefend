import { Component, OnInit } from '@angular/core';
import { ProductService } from '../../../services/sellerpage';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

declare var bootstrap: any;

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class Products implements OnInit {
  // --- Shop Status Variables ---
  shopStatus: string = 'Approved';
  shopName: string = '';

  // --- Variables for Adding Products ---
  // Added isCustomizable here to track the toggle state
  newProduct: any = {
    name: '',
    price: null,
    size: '',
    description: '',
    image: null,
    isCustomizable: false
  };

  // --- Variables for Listing ---
  sellerProducts: any[] = [];
  currentOwnerId: string | null = null;

  // --- Variables for Editing ---
  productToEdit: any = {};
  editImageFile: File | null = null;

  constructor(private productService: ProductService) {}

  ngOnInit(): void {
    this.currentOwnerId = localStorage.getItem('userId');

    // 1. Check Shop Status
    this.checkShopStatus();

    // 2. Load the products
    this.loadSellerProducts();
  }

  // --- FETCH SHOP STATUS ---
  checkShopStatus() {
    if (!this.currentOwnerId) return;

    this.productService.getShopByOwner(this.currentOwnerId).subscribe({
      next: (shop) => {
        this.shopStatus = shop ? shop.status : 'Approved';
        this.shopName = shop ? shop.shopName : 'My Shop';
      },
      error: (err) => {
        console.warn("Products Page: API Error (likely 404), bypassing lockout.", err);
        this.shopStatus = 'Approved';
      }
    });
  }

  // --- FETCH PRODUCTS ---
  loadSellerProducts() {
    this.productService.getProducts().subscribe({
      next: (products) => {
        if (this.currentOwnerId) {
          this.sellerProducts = products.filter(p => p.ownerId === this.currentOwnerId);
          localStorage.setItem(`seller_${this.currentOwnerId}_productCount`, this.sellerProducts.length.toString());
        }
      },
      error: (err) => console.error('Error loading products:', err)
    });
  }

  // --- FILE HANDLING ---
  onFileSelected(event: any) {
    const files = event?.target?.files;
    if (files && files.length > 0) {
      this.newProduct.image = files[0];
    }
  }

  // --- SAVE PRODUCT ---
  saveProduct() {
    if (this.shopStatus === 'Disabled') return;

    if (!this.newProduct.name || !this.newProduct.price || !this.newProduct.image) {
      alert('Please fill in Name, Price and Image.');
      return;
    }

    const formData = new FormData();
    formData.append('name', this.newProduct.name);
    formData.append('price', this.newProduct.price.toString());
    formData.append('description', this.newProduct.description || '');
    formData.append('ownerId', this.currentOwnerId!);
    formData.append('image', this.newProduct.image);

    // ✅ CRITICAL: Append the customization status to the form data
    formData.append('isCustomizable', String(this.newProduct.isCustomizable));

    this.productService.addProduct(formData).subscribe({
      next: () => {
        alert('✅ Product Added Successfully!');
        // Reset form including the customization toggle
        this.newProduct = {
          name: '',
          price: null,
          size: '',
          description: '',
          image: null,
          isCustomizable: false
        };
        const modalEl = document.getElementById('addProductModal');
        bootstrap.Modal.getInstance(modalEl!)?.hide();
        this.loadSellerProducts();
      },
      error: (err) => alert('Failed to save product.')
    });
  }

  // --- EDIT PRODUCT ---
  openEditModal(product: any) {
    // Spread the product so we include the existing isCustomizable value
    this.productToEdit = { ...product };
    this.editImageFile = null;
    const modal = new bootstrap.Modal(document.getElementById('editProductModal'));
    modal.show();
  }

  onEditFileSelected(event: any) {
    const files = event?.target?.files;
    if (files && files.length > 0) {
      this.editImageFile = files[0];
    }
  }

  saveEditedProduct() {
    const formData = new FormData();
    formData.append('name', this.productToEdit.name);
    formData.append('price', this.productToEdit.price);
    formData.append('description', this.productToEdit.description);

    // ✅ ADD THIS: Allow updating the customization status during edit
    formData.append('isCustomizable', String(this.productToEdit.isCustomizable));

    if (this.editImageFile) formData.append('image', this.editImageFile);

    this.productService.updateProduct(this.productToEdit._id, formData).subscribe({
      next: () => {
        alert('✅ Product Updated Successfully!');
        const modalEl = document.getElementById('editProductModal');
        bootstrap.Modal.getInstance(modalEl!)?.hide();
        this.loadSellerProducts();
      },
      error: (err) => alert('Failed to update product.')
    });
  }

  // --- DELETE PRODUCT ---
  deleteProduct(productId: string) {
    if (confirm('Are you sure you want to delete this product?')) {
      this.productService.deleteProduct(productId).subscribe({
        next: () => this.loadSellerProducts(),
        error: (err) => alert('Failed to delete product.')
      });
    }
  }
}
