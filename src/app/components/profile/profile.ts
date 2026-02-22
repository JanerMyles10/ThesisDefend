import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProfileService } from '../../services/profile';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class Profile implements OnInit {
  private profileService = inject(ProfileService); // 2. Renamed to profileService
  private router = inject(Router);

  user: any = {
    fullName: '',
    email: '',
    phoneNumber: '',
    address: '',
    bio: ''
  };

  previewImage: string | ArrayBuffer | null = null;
  selectedFile: File | null = null;
  successMessage: string = '';

  ngOnInit() {
    const email = localStorage.getItem('userEmail');
    if (email) {
      this.loadData(email);
    } else {
      this.router.navigate(['/login']);
    }
  }

  loadData(email: string) {
    // 3. Added types (data: any) and (err: any) to stop TS errors
    this.profileService.getUserProfile(email).subscribe({
      next: (data: any) => {
        this.user = data;
        if (data.profilePicUrl) {
          this.previewImage = data.profilePicUrl;
        }
      },
      error: (err: any) => console.error('Load failed:', err)
    });
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = () => this.previewImage = reader.result;
      reader.readAsDataURL(file);
    }
  }

  saveProfile() {
    const formData = new FormData();
    formData.append('email', this.user.email);
    formData.append('fullName', this.user.fullName || '');
    formData.append('phoneNumber', this.user.phoneNumber || '');
    formData.append('address', this.user.address || '');
    formData.append('bio', this.user.bio || '');

    if (this.selectedFile) {
      formData.append('profilePic', this.selectedFile);
    }

    // 4. Added types (res: any) and (err: any)
    this.profileService.updateUserProfile(formData).subscribe({
      next: (res: any) => {
        this.successMessage = 'Profile updated successfully!';
        localStorage.setItem('name', this.user.fullName);
        setTimeout(() => this.successMessage = '', 3000);
      },
      error: (err: any) => alert('Failed to update profile')
    });
  }

  goBack() {
    this.router.navigate(['/homeprod']);
  }
}
