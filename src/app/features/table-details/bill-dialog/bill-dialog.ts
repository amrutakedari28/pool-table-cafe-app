import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';

import { TableNode } from '../../../shared/components/table-node/table-node';
import { OrderItem } from '../table.models';
import { Customer } from '../../../core/services/customer';
import { Reward, LoyaltyService } from '../../../core/services/loyalty';
import { BillingService, BillBreakdown } from '../../../core/services/billing';
import { TableService } from '../../../core/services/table';
import { TransactionService, Transaction } from '../../../core/services/transaction';
import { CustomerService } from '../../../core/services/customer';
import { InventoryService } from '../../../core/services/inventory';

export interface BillDialogData {
    table: TableNode;
    orders: OrderItem[];
    customRate: number;
    customer: Customer | null;
    accumulatedPausedTime: number;
    playerCount?: number;
}

@Component({
    selector: 'app-bill-dialog',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        MatSlideToggleModule,
        MatTooltipModule
    ],
    templateUrl: './bill-dialog.html',
    styleUrls: ['./bill-dialog.css']
})
export class BillDialogComponent implements OnInit {
    // State from Data
    table: TableNode;
    currentOrders: OrderItem[] = []; // Local copy for editing
    customRate: number;
    selectedCustomer: Customer | null;
    accumulatedPausedTime: number;

    // Billing State
    finalBill: BillBreakdown | null = null;
    isGstEnabled: boolean = false;
    manualTableFee: number | null = null;

    // Loyalty / Discount
    availableRewards: Reward[] = [];
    selectedReward: Reward | null = null;
    discountAmount: number = 0;
    tableDiscountPercent: number = 0;
    cafeDiscountPercent: number = 0;
    tableDiscountAmount: number = 0;
    cafeDiscountAmount: number = 0;

    // Payment
    selectedPaymentMethod: 'cash' | 'upi' | 'card' | 'pay_later' = 'cash';
    playerCount: number = 1;
    billComment: string = '';

    constructor(
        public dialogRef: MatDialogRef<BillDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: BillDialogData,
        private billingService: BillingService,
        private tableService: TableService,
        private transactionService: TransactionService,
        private customerService: CustomerService,
        private loyaltyService: LoyaltyService,
        private inventoryService: InventoryService
    ) {
        this.table = data.table;
        // Deep copy orders to allow local editing without affecting source until saved/completed? 
        // Actually, we want to finalize here.
        this.currentOrders = data.orders.map(o => ({ ...o }));
        this.customRate = data.customRate;
        this.selectedCustomer = data.customer;
        this.accumulatedPausedTime = data.accumulatedPausedTime;
        this.playerCount = data.playerCount || 1;
    }

    ngOnInit() {
        this.checkLoyalty();
        this.calculateBill();
    }

    checkLoyalty() {
        if (this.selectedCustomer) {
            this.availableRewards = this.loyaltyService.checkRewardEligibility(this.selectedCustomer.totalVisits || 0);
            if (this.availableRewards.length > 0) {
                this.selectedReward = this.availableRewards[0];
            }
        }
    }

    toggleReward(reward: Reward) {
        if (this.selectedReward === reward) {
            this.selectedReward = null;
        } else {
            this.selectedReward = reward;
        }
        this.calculateBill();
    }

    get orderTotal(): number {
        return this.currentOrders.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    }

    calculateBill() {
        if (!this.table || !this.table.startTime) return;

        const endTime = new Date();

        // Calculate total paused time
        let totalPaused = this.accumulatedPausedTime || 0;
        if (this.table.status === 'paused' && this.table.lastPauseTime) {
            totalPaused += (endTime.getTime() - this.table.lastPauseTime.getTime());
        }

        // 1. Calculate Base Bill
        // Simplified Logic: Use the rate passed in (customRate) which is the Session Rate.
        // For PS5, this rate is derived from player count in TableDetails and saved as currentRate.
        // For Pool/Snooker, this is the Smart Default (or manually edited) rate.
        this.finalBill = this.billingService.calculateBill(
            this.table.startTime,
            endTime,
            this.customRate,
            this.orderTotal,
            this.isGstEnabled,
            totalPaused
        );

        // 2. Apply Manual Table Fee Override
        if (this.manualTableFee !== null && this.finalBill) {
            this.finalBill.timeCost = this.manualTableFee;
            this.finalBill.subTotal = this.finalBill.timeCost + this.finalBill.orderTotal;

            const gstRate = this.isGstEnabled ? 0.18 : 0;
            this.finalBill.gstAmount = Math.round(this.finalBill.subTotal * gstRate);
            this.finalBill.grandTotal = this.finalBill.subTotal + this.finalBill.gstAmount;
        }

        // 3. Apply Discounts
        this.discountAmount = 0;
        this.tableDiscountAmount = 0;
        this.cafeDiscountAmount = 0;

        if (this.finalBill) {
            // Apply Manual Percentage Discounts
            if (this.tableDiscountPercent > 0) {
                this.tableDiscountAmount = Math.round(this.finalBill.timeCost * (this.tableDiscountPercent / 100));
            }
            if (this.cafeDiscountPercent > 0) {
                this.cafeDiscountAmount = Math.round(this.finalBill.orderTotal * (this.cafeDiscountPercent / 100));
            }

            this.discountAmount = this.tableDiscountAmount + this.cafeDiscountAmount;

            // Optional: Combine with Loyalty Rewards (if any are selected & active in strategy)
            if (this.selectedReward) {
                const loyaltyDiscount = this.loyaltyService.calculateDiscount(
                    this.selectedReward,
                    this.finalBill.timeCost,
                    this.finalBill.orderTotal,
                    this.customRate
                );
                // In a real scenario, you might restrict combining manual % with loyalty, 
                // but we add it here just to retain the loyalty functionality visually.
                this.discountAmount += loyaltyDiscount;
            }

            this.finalBill.grandTotal -= this.discountAmount;
            if (this.finalBill.grandTotal < 0) this.finalBill.grandTotal = 0;
        }
    }

    completeCheckout() {
        if (!this.table || !this.finalBill) return;

        const status = this.selectedPaymentMethod === 'pay_later' ? 'pending' : 'paid';

        // 1. Transaction Record
        const transaction: Transaction = {
            tableId: this.table.id,
            tableName: this.table.name,
            startTime: this.table.startTime!,
            endTime: new Date(),
            durationMinutes: this.finalBill.durationMinutes,
            tableFee: this.finalBill.timeCost,
            orderTotal: this.finalBill.orderTotal,
            grandTotal: this.finalBill.grandTotal,
            timestamp: new Date(),
            paymentMethod: this.selectedPaymentMethod,
            paymentStatus: status,
            comment: this.billComment,
        };

        if (this.table.customerId) transaction.customerId = this.table.customerId;
        if (this.table.customerName) transaction.customerName = this.table.customerName;
        if (this.selectedCustomer?.whatsapp) transaction.customerPhone = this.selectedCustomer.whatsapp;

        // 2. Save History
        this.transactionService.addTransaction(transaction).subscribe({
            next: () => {
                console.log('Transaction History Saved');
                if (this.selectedCustomer && status === 'paid') {
                    this.customerService.updateStats(this.selectedCustomer.whatsapp, this.finalBill!.grandTotal).subscribe();
                }
            },
            error: (err) => console.error('Failed to save history', err)
        });

        // 3. Persist Clear to Firebase
        this.tableService.updateTableStatus(
            this.table.id,
            'free',
            null, null, null, 0, null
        ).subscribe({
            next: () => {
                console.log('Table cleared');
                // 4. Close Dialog with Success
                this.dialogRef.close({ success: true });
            },
            error: (err) => alert('Failed to clear table: ' + err.message)
        });

        // Clear Orders
        this.tableService.updateTableOrders(this.table.id, []).subscribe();
    }

    printBill() {
        window.print(); // Simple browser print for now
    }
}
