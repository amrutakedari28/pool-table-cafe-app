import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { CustomerService, Customer } from '../../core/services/customer';
import { ChangeDetectorRef } from '@angular/core';
import { NgZone } from '@angular/core';
@Component({
    selector: 'app-customer-entry',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatButtonModule,
        MatInputModule,
        MatFormFieldModule,
        MatIconModule,
        MatCardModule
    ],
    templateUrl: './customer-entry.html',
    styleUrls: ['./customer-entry.css']
})
export class CustomerEntryComponent {
    name: string = '';
    phone: string = '';
    email: string = '';

    isSubmitting: boolean = false;
    successMessage: string = '';
    errorMessage: string = '';

    constructor(private customerService: CustomerService ,   private cdr: ChangeDetectorRef) { }

    async submit() {
    this.successMessage = '';
    this.errorMessage = '';

    const sanitizedPhone = this.phone.replace(/[\s-]/g, '');

    if (!sanitizedPhone || sanitizedPhone.length < 10) {
        this.errorMessage = 'Please enter a valid 10-digit phone number.';
        return;
    }

    this.isSubmitting = true;

    try {

        const existing = await this.customerService.getCustomerByPhone(sanitizedPhone);

        if (existing) {

            const newName = this.name || existing.name;
            const newEmail = this.email || existing.email;

            this.customerService.updateCustomerProfile(sanitizedPhone, newName, newEmail).subscribe({
                next: () => {
                    this.successMessage = 'Welcome back! Your details have been updated.';
                    this.isSubmitting = false;
                    this.resetForm();
                    this.cdr.detectChanges();
                },
                error: () => {
                    this.errorMessage = 'Error updating profile.';
                    this.isSubmitting = false;
                    this.cdr.detectChanges();
                }
            });
            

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
                    this.successMessage = 'Customer registered successfully!';
                    this.isSubmitting = false;
                    this.resetForm();
                     this.cdr.detectChanges();
                },
                error: () => {
                    this.errorMessage = 'Error registering.';
                    this.isSubmitting = false;
                    this.cdr.detectChanges();
                }
            });
        }

    } catch (error) {
        this.errorMessage = 'Server error. Try again.';
        this.isSubmitting = false;
    }
}
    resetForm() {
        this.name = '';
        this.phone = '';
        this.email = '';
    }
}
