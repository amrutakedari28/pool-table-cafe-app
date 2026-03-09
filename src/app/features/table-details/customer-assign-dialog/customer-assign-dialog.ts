import { Component, Inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CustomerService, Customer } from '../../../core/services/customer';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
    selector: 'app-customer-assign-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatButtonModule,
        MatIconModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        MatProgressSpinnerModule
    ],
    templateUrl: './customer-assign-dialog.html',
    styleUrls: ['./customer-assign-dialog.css']
})
export class CustomerAssignDialogComponent implements OnInit {
    // State
    customerSearchQuery: string = '';
    foundCustomers: Customer[] = [];
    isLoading: boolean = false; // NEW: Search Loader

    // New Customer State
    isAddingNewCustomer: boolean = false;
    newCustomerName: string = '';
    newCustomerPhone: string = '';

    private searchSubject = new Subject<string>();

    constructor(
        public dialogRef: MatDialogRef<CustomerAssignDialogComponent>,
        private customerService: CustomerService,
        private cd: ChangeDetectorRef
    ) {
        this.searchSubject.pipe(
            debounceTime(300),
            distinctUntilChanged()
        ).subscribe(query => {
            this.executeSearch(query);
        });
    }

    ngOnInit() {
        this.isLoading = true;
        this.customerService.getRecentCustomers().then(customers => {
            setTimeout(() => { // Force next tick
                if (!this.customerSearchQuery) {
                    // If no recent customers, try to search for *any* to fill the list
                    if (customers.length === 0) {
                        this.customerService.searchCustomers('').then(all => {
                            this.foundCustomers = all;
                            this.isLoading = false;
                            this.cd.detectChanges();
                        });
                    } else {
                        this.foundCustomers = customers;
                        this.isLoading = false;
                        this.cd.detectChanges();
                    }
                } else {
                    this.isLoading = false;
                    this.cd.detectChanges();
                }
            });
        }).catch(() => {
            this.isLoading = false;
            this.cd.detectChanges();
        });
    }

    onSearchInput(value: string) {
        this.customerSearchQuery = value;
        this.isLoading = true; // Start loading immediately on input
        this.searchSubject.next(value);
    }

    executeSearch(query: string) {
        if (query.length > 1) {
            const sanitizedQuery = query.replace(/[\s-]/g, '');
            const isPhone = !isNaN(Number(sanitizedQuery)) && sanitizedQuery.length > 3;

            if (isPhone) {
                this.customerService.getCustomerByPhone(sanitizedQuery).then(customer => {
                    this.foundCustomers = customer ? [customer] : [];
                    this.isLoading = false;
                    this.cd.detectChanges();
                }).catch(() => {
                    this.isLoading = false;
                    this.cd.detectChanges();
                });
            } else {
                this.customerService.searchCustomers(query).then(customers => {
                    this.foundCustomers = customers;
                    this.isLoading = false;
                    this.cd.detectChanges();
                });
            }
        } else {
            // Restore recent if cleared
            this.isLoading = true;
            this.customerService.getRecentCustomers().then(customers => {
                this.foundCustomers = customers;
                this.isLoading = false;
                this.cd.detectChanges();
            }).catch(() => {
                this.isLoading = false;
                this.cd.detectChanges();
            });
        }
    }

    selectCustomer(customer: Customer) {
        this.dialogRef.close(customer);
    }

    enableNewCustomerMode() {
        this.isAddingNewCustomer = true;

        // Smart Pre-fill
        const isNumeric = /^\d+$/.test(this.customerSearchQuery.replace(/\s/g, ''));
        if (isNumeric) {
            this.newCustomerPhone = this.customerSearchQuery;
            this.newCustomerName = '';
        } else {
            this.newCustomerName = this.customerSearchQuery;
            this.newCustomerPhone = '';
        }
    }

    cancelNewCustomer() {
        this.isAddingNewCustomer = false;
    }

    saveNewCustomer() {
        if (!this.newCustomerName || this.newCustomerName.trim().length < 3) {
            alert('Please enter a valid Name (at least 3 characters)');
            return;
        }

        const sanitizedPhone = this.newCustomerPhone.replace(/[\s-]/g, '');
        if (!sanitizedPhone || sanitizedPhone.length < 10) {
            alert('Please enter a valid Phone Number (at least 10 digits)');
            return;
        }

        this.isLoading = true;
        this.cd.detectChanges();

        const newCustomer: Customer = {
            name: this.newCustomerName,
            whatsapp: sanitizedPhone,
            totalVisits: 0,
            totalSpend: 0,
            firstVisit: new Date(),
            points: 0,
            createdAt: new Date()
        };

        this.customerService.addCustomer(newCustomer).subscribe({
            next: () => {
                newCustomer.id = newCustomer.whatsapp;
                this.isLoading = false;
                this.cd.detectChanges();
                this.dialogRef.close(newCustomer);
            },
            error: (err) => {
                console.error('Error creating customer:', err);
                alert('Failed to create customer: ' + err.message);
                this.isLoading = false;
                this.cd.detectChanges();
            }
        });
    }
}
