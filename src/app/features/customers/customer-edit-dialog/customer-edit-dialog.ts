import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Customer } from '../../../core/services/customer';

@Component({
    selector: 'app-customer-edit-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatDialogModule,
        MatButtonModule,
        MatFormFieldModule,
        MatInputModule
    ],
    template: `
    <h2 mat-dialog-title>Edit Customer</h2>
    <mat-dialog-content>
      <div class="edit-form-container">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Customer Name</mat-label>
          <input matInput [(ngModel)]="data.name" placeholder="John Doe" required>
        </mat-form-field>
        
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Phone (WhatsApp)</mat-label>
          <input matInput [(ngModel)]="data.whatsapp" placeholder="9876543210" disabled>
          <mat-hint>Phone number cannot be changed as it acts as ID.</mat-hint>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Email Address</mat-label>
          <input matInput [(ngModel)]="data.email" type="email" placeholder="john@example.com">
        </mat-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="!data.name" (click)="onSave()">Save Changes</button>
    </mat-dialog-actions>
  `,
    styles: [`
    .edit-form-container {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding-top: 10px;
      min-width: 300px;
    }
    .full-width {
      width: 100%;
    }
  `]
})
export class CustomerEditDialogComponent {
    constructor(
        public dialogRef: MatDialogRef<CustomerEditDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Customer
    ) { }

    onCancel(): void {
        this.dialogRef.close();
    }

    onSave(): void {
        this.dialogRef.close(this.data);
    }
}
