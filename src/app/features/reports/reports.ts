import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormGroup, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TransactionService, Transaction } from '../../core/services/transaction';
import { CustomerService } from '../../core/services/customer';

import { MatTooltipModule } from '@angular/material/tooltip';

@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [
        CommonModule,
        MatButtonModule,
        MatIconModule,
        MatCardModule,
        MatTableModule,
        MatDatepickerModule,
        MatNativeDateModule,
        MatFormFieldModule,
        ReactiveFormsModule,
        MatTooltipModule
    ],
    templateUrl: './reports.html',
    styleUrls: ['./reports.css']
})
export class ReportsComponent implements OnInit {
    todayTransactions: Transaction[] = [];

    range = new FormGroup({
        start: new FormControl<Date | null>(null),
        end: new FormControl<Date | null>(null),
    });

    totalRevenue: number = 0;
    snookerRevenue: number = 0;
    poolRevenue: number = 0;
    cafeRevenue: number = 0;

    displayedColumns: string[] = ['time', 'customer', 'table', 'duration', 'tableFee', 'orders', 'status', 'amount', 'comment'];

    newCustomersCount: number = 0;

    constructor(
        private transactionService: TransactionService,
        private customerService: CustomerService,
        private router: Router,
        private cdr: ChangeDetectorRef
    ) { }

    ngOnInit() {
        console.log('Reports: Initializing...');
        this.loadData();
    }

    async loadData() {
        try {
            if (this.range.value.start && this.range.value.end) {
                console.log('Reports: Fetching specific date range...');
                const start = this.range.value.start;
                const end = new Date(this.range.value.end);
                end.setHours(23, 59, 59, 999);

                // Parallel fetch
                const [transactions, newCustCount] = await Promise.all([
                    this.transactionService.getTransactionsByDateRange(start, end),
                    this.customerService.getNewCustomersCount(start, end)
                ]);

                this.todayTransactions = transactions;
                this.newCustomersCount = newCustCount;

            } else {
                console.log('Reports: Fetching recent transactions...');

                // Default to Today for New Customers Count if just loading initial view
                const start = new Date();
                start.setHours(0, 0, 0, 0);
                const end = new Date();
                end.setHours(23, 59, 59, 999);

                const [transactions, newCustCount] = await Promise.all([
                    this.transactionService.getRecentTransactions(),
                    this.customerService.getNewCustomersCount(start, end)
                ]);

                this.todayTransactions = transactions;
                this.newCustomersCount = newCustCount;
            }

            console.log('Reports: Fetched transactions:', this.todayTransactions);

            this.calculateTotals();
            this.cdr.detectChanges(); // Force UI Update
        } catch (error) {
            console.error('Reports: Error loading data', error);
        }
    }

    calculateTotals() {
        this.totalRevenue = 0;
        this.snookerRevenue = 0;
        this.poolRevenue = 0;
        this.cafeRevenue = 0;

        for (const t of this.todayTransactions) {
            // Only count towards revenue if PAID (or legacy data with no status)
            if (!t.paymentStatus || t.paymentStatus === 'paid') {
                this.totalRevenue += t.grandTotal;

                // "Snooker" & "Pool" Cards now represent TABLE FEES only
                if (t.tableName.toLowerCase().includes('snooker')) {
                    this.snookerRevenue += t.tableFee;
                } else if (t.tableName.toLowerCase().includes('pool')) {
                    this.poolRevenue += t.tableFee;
                }

                // "Café" Card now represents ALL F&B ORDERS (from any table)
                this.cafeRevenue += t.orderTotal;
            }
        }
    }

    goBack() {
        this.router.navigate(['/dashboard']);
    }

    exportToCSV() {
        if (!this.todayTransactions || this.todayTransactions.length === 0) {
            alert('No data to export!');
            return;
        }

        const headers = ['Date', 'Time', 'Customer', 'Phone', 'Table', 'Duration (min)', 'Table Fee', 'F&B Orders', 'Total Amount', 'Status', 'Method', 'Comment'];
        const csvRows = [];
        csvRows.push(headers.join(','));

        for (const t of this.todayTransactions) {
            const dateStr = t.timestamp ? t.timestamp.toLocaleDateString() : '';
            const timeStr = t.endTime ? t.endTime.toLocaleTimeString() : '';

            const row = [
                dateStr,
                timeStr,
                t.customerName || 'Walk-in',
                t.customerPhone || '',
                t.tableName,
                t.durationMinutes,
                t.tableFee,
                t.orderTotal,
                t.grandTotal,
                t.paymentStatus || 'paid',
                t.paymentMethod || 'cash',
                t.comment || ''
            ];
            csvRows.push(row.join(','));
        }

        const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "cafe_reports.csv");
        document.body.appendChild(link); // Required for FF
        link.click();
        document.body.removeChild(link);
    }
}
