import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { CustomerService, Customer } from '../../../core/services/customer';

@Component({
  selector: 'app-customer-add-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>Add New Customer</h2>
    <mat-dialog-content>
      <div class="add-form-container">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Phone Number (WhatsApp)*</mat-label>
          <input matInput type="tel" [(ngModel)]="phone" placeholder="9876543210" required>
          <mat-icon matSuffix>phone</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Name (Optional)</mat-label>
          <input matInput type="text" [(ngModel)]="name" placeholder="John Doe">
          <mat-icon matSuffix>person</mat-icon>
        </mat-form-field>
        
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Email Address (Optional)</mat-label>
          <input matInput [(ngModel)]="email" type="email" placeholder="john@example.com">
          <mat-icon matSuffix>email</mat-icon>
        </mat-form-field>

        <div class="message error" *ngIf="errorMessage">
            <mat-icon>error</mat-icon> {{ errorMessage }}
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="isSubmitting || !phone" (click)="onSave()">
        <span *ngIf="!isSubmitting">Save Customer</span>
        <span *ngIf="isSubmitting">Saving...</span>
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .add-form-container {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding-top: 10px;
      min-width: 300px;
    }
    .full-width {
      width: 100%;
    }
    .message {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 0.9rem;
      margin-top: 8px;
    }
    .error {
      background-color: #fee2e2;
      color: #991b1b;
      border: 1px solid #f87171;
    }
  `]
})
export class CustomerAddDialogComponent {
  name: string = '';
  phone: string = '';
  email: string = '';

  isSubmitting: boolean = false;
  errorMessage: string = '';

  private customerService = inject(CustomerService);

  constructor(
    public dialogRef: MatDialogRef<CustomerAddDialogComponent>
  ) { }

  onCancel(): void {
    this.dialogRef.close();
  }

  onSave(): void {
    this.errorMessage = '';

    const sanitizedPhone = this.phone.replace(/[\s-]/g, '');
    if (!sanitizedPhone || sanitizedPhone.length < 10) {
      this.errorMessage = 'Please enter a valid 10-digit phone number.';
      return;
    }

    this.isSubmitting = true;

    this.customerService.getCustomerByPhone(sanitizedPhone).then((existing: Customer | null) => {
      if (existing) {
        this.errorMessage = 'A customer with this phone number already exists.';
        this.isSubmitting = false;
      } else {
        const newCustomer: Customer = {
          name: this.name || 'Valued Customer',
          whatsapp: sanitizedPhone,
          email: this.email,
          totalVisits: 0,
          totalSpend: 0,
          firstVisit: new Date(),
          points: 0,
          createdAt: new Date()
        };

        this.customerService.createCustomer(newCustomer).subscribe({
          next: () => {
            this.isSubmitting = false;
            this.dialogRef.close(newCustomer); // Pass back indicating success
          },
          error: (err: any) => {
            this.isSubmitting = false;
            this.errorMessage = 'Error saving customer. Please try again.';
            console.error(err);
          }
        });
      }
    });
  }
}
