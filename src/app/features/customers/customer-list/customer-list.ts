import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { CustomerService, Customer } from '../../../core/services/customer';
import { CustomerEditDialogComponent } from '../customer-edit-dialog/customer-edit-dialog';
import { CustomerAddDialogComponent } from '../customer-add-dialog/customer-add-dialog';

@Component({
    selector: 'app-customer-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterModule,
        MatTableModule,
        MatButtonModule,
        MatIconModule,
        MatInputModule,
        MatFormFieldModule,
        MatDialogModule,
        MatSnackBarModule,
        MatTooltipModule
    ],
    templateUrl: './customer-list.html',
    styleUrls: ['./customer-list.css']
})
export class CustomerListComponent implements OnInit {
    customers: Customer[] = [];
    filteredCustomers: Customer[] = [];
    searchQuery: string = '';
    isLoading: boolean = true;

    displayedColumns: string[] = ['name', 'phone', 'visits', 'spend', 'points', 'actions'];

    constructor(
        private customerService: CustomerService,
        private router: Router,
        private cd: ChangeDetectorRef,
        private dialog: MatDialog,
        private snackBar: MatSnackBar
    ) { }

    ngOnInit() {
        this.loadCustomers();
    }


    async loadCustomers() {
        this.isLoading = true;
        try {
            const result = await this.customerService.getRecentCustomers();
            // Wrap in setTimeout to ensure we are in a new tick if needed, though usually await breaks stack enough
            setTimeout(() => {
                this.customers = result;
                this.filteredCustomers = [...this.customers];
                this.isLoading = false;
                this.cd.detectChanges();
            });
        } catch (error) {
            console.error('Error loading customers', error);
            this.isLoading = false;
            this.cd.detectChanges();
        }
    }


    onSearchInput(query: string) {
        this.searchQuery = query;
        if (!query) {
            this.filteredCustomers = [...this.customers];
            return;
        }

        const lowerQuery = query.toLowerCase();
        this.filteredCustomers = this.customers.filter(c =>
            c.name.toLowerCase().includes(lowerQuery) ||
            c.whatsapp.includes(lowerQuery)
        );

        // If local search yields nothing, maybe we should trigger a DB search (Phase 2)
        // For now, relies on 'Limit 50' fetched + Local filter. 
        // Ideally update `loadCustomers` to search DB if query > 3 chars.
        if (this.filteredCustomers.length === 0 && query.length > 3) {
            this.doRemoteSearch(query);
        }
    }

    async doRemoteSearch(query: string) {
        // Re-use logic from customerService.searchCustomers
        try {
            const results = await this.customerService.searchCustomers(query);
            // If search is by customer ID (phone), existing service handles it
            // OR if by name.
            if (results && results.length > 0) {
                this.filteredCustomers = results;
                this.cd.detectChanges();
            } else {
                // Try exact phone match if numeric
                const sanitized = query.replace(/\D/g, '');
                if (sanitized.length >= 10) {
                    const exact = await this.customerService.getCustomerByPhone(sanitized);
                    if (exact) {
                        this.filteredCustomers = [exact];
                        this.cd.detectChanges();
                    }
                }
            }
        } catch (err) {
            console.error(err);
        }
    }

    clearSearch() {
        this.searchQuery = '';
        this.filteredCustomers = [...this.customers];
    }

    viewHistory(customer: Customer) {
        this.router.navigate(['/customers', customer.whatsapp]);
    }

    editCustomer(customer: Customer) {
        const dialogRef = this.dialog.open(CustomerEditDialogComponent, {
            width: '400px',
            data: { ...customer } // Pass a copy to avoid immediate bindings bypassing save
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.customerService.updateCustomerProfile(result.whatsapp, result.name, result.email)
                    .subscribe({
                        next: () => {
                            this.snackBar.open('Customer updated successfully', 'Close', { duration: 3000 });
                            this.loadCustomers(); // Reload list
                        },
                        error: (err) => {
                            console.error(err);
                            this.snackBar.open('Failed to update customer', 'Close', { duration: 3000 });
                        }
                    });
            }
        });
    }

    deleteCustomer(customer: Customer) {
        if (confirm(`Are you sure you want to delete ${customer.name}?`)) {
            this.customerService.deleteCustomer(customer.whatsapp).subscribe({
                next: () => {
                    this.snackBar.open('Customer deleted successfully', 'Close', { duration: 3000 });
                    this.loadCustomers(); // Reload list
                },
                error: (err) => {
                    console.error(err);
                    this.snackBar.open('Failed to delete customer', 'Close', { duration: 3000 });
                }
            });
        }
    }

    openAddCustomerDialog() {
        const dialogRef = this.dialog.open(CustomerAddDialogComponent, {
            width: '400px'
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result) {
                this.snackBar.open('Customer added successfully', 'Close', { duration: 3000 });
                this.loadCustomers();
            }
        });
    }
}
