import { Component, OnInit } from '@angular/core';
import { ProductService } from '../../services/sellerpage';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './productlist.html',
  styleUrl: './productlist.css'
})
export class ProductList implements OnInit {
  sellerId: string | null = null;
  shopInfo: any = null;
  shopProducts: any[] = [];
  isLoading: boolean = true;

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService
  ) {}

  ngOnInit(): void {
    this.sellerId = this.route.snapshot.paramMap.get('id');
    if (this.sellerId) {
      this.loadShopContent();
    }
  }

  loadShopContent() {
    this.isLoading = true;

    // Fetching both Shop Info and Products simultaneously
    forkJoin({
      shop: this.productService.getShopByOwner(this.sellerId!),
      allProducts: this.productService.getProducts()
    }).subscribe({
      next: (res) => {
        this.shopInfo = res.shop;
        this.shopProducts = res.allProducts.filter(p =>
  String(p.ownerId) === String(this.sellerId)
);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading shop:', err);
        this.isLoading = false;
      }
    });
  }

  addToCart(product: any) {
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');

    // Check if item already exists
    const index = cart.findIndex((i: any) => i._id === product._id);
    if (index > -1) {
      cart[index].quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    alert(`Added ${product.name} to cart!`);
  }
}

