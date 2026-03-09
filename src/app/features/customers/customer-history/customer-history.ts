import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

import { CustomerService, Customer } from '../../../core/services/customer';
import { TransactionService, Transaction } from '../../../core/services/transaction';

@Component({
    selector: 'app-customer-history',
    standalone: true,
    imports: [
        CommonModule,
        MatButtonModule,
        MatIconModule,
        MatTableModule,
        MatTooltipModule
    ],
    templateUrl: './customer-history.html',
    styleUrls: ['./customer-history.css']
})
export class CustomerHistoryComponent implements OnInit {
    customerId: string | null = null;
    customer: Customer | null = null;
    transactions: Transaction[] = [];
    isLoading: boolean = true;

    displayedColumns: string[] = ['date', 'table', 'amount', 'status', 'comment'];

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private customerService: CustomerService,
        private transactionService: TransactionService
    ) { }

    ngOnInit() {
        this.customerId = this.route.snapshot.paramMap.get('id');
        if (this.customerId) {
            this.loadCustomerData(this.customerId);
        }
    }

    async loadCustomerData(id: string) {
        this.isLoading = true;
        try {
            // 1. Get Customer Profile
            this.customer = await this.customerService.getCustomerByPhone(id);

            if (this.customer) {
                // 2. Get Transaction History
                this.transactions = await this.transactionService.getTransactionsByCustomer(id);
            }
        } catch (error) {
            console.error('Error loading customer history', error);
        } finally {
            this.isLoading = false;
        }
    }

    goBack() {
        this.router.navigate(['/customers']);
    }
}
