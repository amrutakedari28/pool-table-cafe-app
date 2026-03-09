import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatListModule } from '@angular/material/list';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FormsModule } from '@angular/forms';

import { TableNode } from '../../shared/components/table-node/table-node';
import { MenuService, MenuItem } from '../../core/services/menu';
import { BillingService, BillBreakdown } from '../../core/services/billing';
import { TableService } from '../../core/services/table';
import { TransactionService, Transaction } from '../../core/services/transaction';
import { CustomerService, Customer } from '../../core/services/customer';
import { LoyaltyService, Reward } from '../../core/services/loyalty';
import { InventoryService, InventoryItem } from '../../core/services/inventory';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { CustomerAssignDialogComponent } from './customer-assign-dialog/customer-assign-dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MoveTableDialogComponent } from './move-table-dialog/move-table-dialog';
import { BillDialogComponent } from './bill-dialog/bill-dialog';

import { OrderItem } from './table.models';

// Remove local OrderItem definition


@Component({
  selector: 'app-table-details',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatListModule,
    MatSlideToggleModule,
    FormsModule,
    MatDialogModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './table-details.html',
  styleUrls: ['./table-details.css']
})
export class TableDetailsComponent implements OnChanges, OnInit, OnDestroy {
  @Input() table: TableNode | null = null;
  @Output() closePanel = new EventEmitter<void>();

  menuItems: MenuItem[] = [];
  inventoryItems: InventoryItem[] = [];
  currentOrders: OrderItem[] = [];

  // Search State
  searchQuery: string = '';

  // Checkout State
  isGstEnabled: boolean = false;
  showReceipt: boolean = false;
  finalBill: BillBreakdown | null = null;
  customRate: number = 0; // Editable rate
  selectedPaymentMethod: 'cash' | 'upi' | 'card' | 'pay_later' = 'cash';

  // Loyalty State
  availableRewards: Reward[] = [];
  selectedReward: Reward | null = null;
  discountAmount: number = 0;
  manualDiscount: number = 0;
  manualDiscountReason: string = '';

  // Customer State
  selectedCustomer: Customer | null = null;
  isLoadingCustomer: boolean = false; // NEW: Loader State

  manualTableFee: number | null = null; // NEW: Editable Table Fee
  playerCount: number = 1; // NEW: For PS5

  private searchSubject = new Subject<string>();
  private searchSubscription: Subscription | undefined;

  constructor(
    private menuService: MenuService,
    private billingService: BillingService,
    private tableService: TableService,
    private transactionService: TransactionService,
    private customerService: CustomerService,
    private loyaltyService: LoyaltyService,
    private inventoryService: InventoryService,
    private dialog: MatDialog,
    private cd: ChangeDetectorRef
  ) {
    this.menuItems = this.menuService.getMenu();
  }

  ngOnInit() {
    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(query => {
      // Menu search
    });

    // Subscribe to Inventory
    this.inventoryService.inventory$.subscribe(items => {
      this.inventoryItems = items;
    });
  }

  ngOnDestroy() {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['table']) {
      const prev = changes['table'].previousValue;
      const curr = changes['table'].currentValue;

      // Only full restore/reset if the Table ID changes
      if (!prev || (curr && prev.id !== curr.id)) {
        this.restoreState();
      } else {
        // Same table update (e.g. time tick or status change)
        this.updateTableData();
      }
    }
  }

  updateTableData() {
    if (!this.table) return;
    // ... rest of function

    // If session just started (Free -> Running), we might need to sync customer if we didn't have one locally
    // but usually local state is "more fresh" for things like selectedCustomer before start.

    // However, if we are VIEWING a running session, we should trust DB orders/customer
    if (this.table.status !== 'free') {
      // If DB has orders, sync them. But be careful not to overwrite 'draft' orders if we prefer local?
      // Actually for 'running' tables, DB is truth.
      if (this.table.orders) {
        const newOrders = this.table.orders.map(o => ({
          ...o,
          price: o.price !== undefined ? o.price : o.menuItem.price
        }));

        // Simple check: if lengths differ or total differs, update. 
        // For now, let's just sync to ensure we see what other devices see.
        // Check if we are "editing" locally? 
        // Let's just update currentOrders to match DB for running tables.
        this.currentOrders = newOrders;
      }

      // Sync Customer if DB has one and it differs?
      // If we already have selectedCustomer matching DB, do nothing.
      // We'll leave this simple for now: Trust DB for running tables.
    }
  }

  restoreState() {
    this.resetPanel();
    if (this.table) {
      // Restore Player Count (for PS5) - Do this BEFORE resetRate so getSmartRate has correct count
      this.playerCount = this.table.playerCount || 1;

      // Set default rate based on type
      this.resetRate();

      if (this.table.orders) {
        // Map old orders to new structure if needed (ensure price exists)
        this.currentOrders = this.table.orders.map(o => ({
          ...o,
          price: o.price !== undefined ? o.price : o.menuItem.price
        }));
      }

      // Restore Customer
      if (this.table.customerId && this.table.customerName) {
        this.isLoadingCustomer = true; // Start loading
        // We need to fetch full customer details to get stats
        this.customerService.getCustomerByPhone(this.table.customerId).then(customer => {
          this.isLoadingCustomer = false; // Stop loading
          if (customer) {
            this.selectCustomer(customer, false); // Don't persist on restore
          } else {
            // Fallback if not found
            this.selectedCustomer = {
              id: this.table!.customerId,
              name: this.table!.customerName!,
              whatsapp: this.table!.customerId!,
              totalVisits: 0,
              totalSpend: 0,
              firstVisit: new Date(),
              points: 0,
              createdAt: new Date()
            };
          }
        }).catch(err => {
          console.error('Error fetching customer for table:', err);
          this.isLoadingCustomer = false; // Stop loading on error
        });
      }
    }
  }

  resetRate() {
    if (!this.table) return;

    // If session is running/paused and has a saved rate, use it
    if ((this.table.status === 'running' || this.table.status === 'paused') && this.table.currentRate !== undefined) {
      this.customRate = this.table.currentRate;
    } else {
      // Smart Default Rates based on Time
      this.customRate = this.getSmartRate(this.table.type);
    }
  }

  getSmartRate(type: 'snooker' | 'pool' | 'ps5' | 'cafe'): number {
    const now = new Date();
    const hour = now.getHours();

    if (type === 'ps5') {
      return this.calculatePS5Rate(this.playerCount, now);
    }

    if (type === 'cafe') return 0;

    // Happy Hour Logic
    // 12 PM - 5 PM (17:00)
    // 5 PM (17:00) - 12 AM (24:00)
    // 12 AM (00:00) - 6 AM (06:00)

    if (type === 'pool') {
      if (hour >= 12 && hour < 17) return 150;
      if (hour >= 17 && hour <= 23) return 200;
      if (hour >= 0 && hour < 6) return 220;
      return 150; // Fallback/Morning
    }

    if (type === 'snooker') {
      if (hour >= 12 && hour < 17) return 250;
      if (hour >= 17 && hour <= 23) return 300;
      if (hour >= 0 && hour < 6) return 320;
      return 250; // Fallback/Morning
    }

    return 0;
  }

  calculatePS5Rate(playerCount: number, date: Date = new Date()): number {
    const hour = date.getHours();

    // Slot 1: 10 AM - 12 AM (00:00) -> Hours 10 to 23
    // Slot 2: 12 AM - 9 AM -> Hours 0 to 8

    if (hour >= 10 && hour <= 23) {
      // Slot 1
      return playerCount > 1 ? 230 : 150;
    } else {
      // Slot 2 (Midnight to Morning)
      // Covers 0 to 9.
      return playerCount > 1 ? 250 : 170;
    }
  }

  get filteredMenuItems(): MenuItem[] {
    if (!this.searchQuery) return this.menuItems;
    const lowerQuery = this.searchQuery.toLowerCase();
    return this.menuItems.filter(item =>
      item.name.toLowerCase().includes(lowerQuery) ||
      item.category.toLowerCase().includes(lowerQuery)
    );
  }

  getStock(item: MenuItem): number {
    const stockItem = this.inventoryItems.find(i => i.itemId === item.id);
    return stockItem ? stockItem.stock : 0;
  }

  setPs5Players(count: number) {
    if (this.playerCount === count) return;
    this.playerCount = count;

    // Recalculate Rate
    // Use Start Time if running, else Now.
    const refTime = (this.table && (this.table.status === 'running' || this.table.status === 'paused') && this.table.startTime)
      ? this.table.startTime
      : new Date();

    this.customRate = this.calculatePS5Rate(this.playerCount, refTime);

    // If running, persist changes
    if (this.table && (this.table.status === 'running' || this.table.status === 'paused')) {
      this.tableService.updateTableStatus(
        this.table.id,
        this.table.status,
        undefined,
        undefined,
        undefined,
        this.table.accumulatedPausedTime,
        this.table.lastPauseTime,
        this.customRate, // New Rate
        this.playerCount // New Player Count
      ).subscribe({
        next: () => console.log('PS5 Settings Updated'),
        error: (err) => console.error('Error updating PS5 settings:', err)
      });
    }
  }

  resetPanel() {
    this.currentOrders = [];
    this.showReceipt = false;
    this.finalBill = null;
    this.isGstEnabled = false;
    this.searchQuery = '';
    this.customRate = 0;
    this.selectedPaymentMethod = 'cash';

    this.availableRewards = [];
    this.selectedReward = null;
    this.discountAmount = 0;
    this.manualDiscount = 0;
    this.manualDiscountReason = '';

    // Reset Customer State
    this.selectedCustomer = null;
    this.isLoadingCustomer = false;

    this.manualTableFee = null; // Reset manual fee
    this.playerCount = 1; // Default
  }

  get hourlyRate(): number {
    return this.customRate;
  }

  seedData(event: Event) {
    event.preventDefault();
    this.customerService.seedCustomers();
  }

  openCustomerDialog() {
    const dialogRef = this.dialog.open(CustomerAssignDialogComponent, {
      width: '400px',
      panelClass: 'custom-dialog-container'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.selectCustomer(result, true); // Persist on new assignment
      }
    });
  }


  selectCustomer(customer: Customer, persist: boolean = true) {
    // Defer UI update to avoid timing issues
    setTimeout(() => {
      try {
        this.selectedCustomer = customer;

        // Check Loyalty
        try {
          this.availableRewards = this.loyaltyService.checkRewardEligibility(customer.totalVisits || 0);
          if (this.availableRewards.length > 0) {
            this.selectedReward = this.availableRewards[0];
          } else {
            this.selectedReward = null;
          }
        } catch (err) {
          console.error('Loyalty check failed', err);
        }

        this.cd.detectChanges();
      } catch (e) {
        console.error('Error in selectCustomer', e);
      }

      // New: If persist is true (user action) AND session is active
      if (persist && this.table && (this.table.status === 'running' || this.table.status === 'paused')) {
        this.isLoadingCustomer = true; // Start loading

        this.table.customerId = customer.id;
        this.table.customerName = customer.name;

        this.tableService.updateTableStatus(
          this.table.id,
          this.table.status,
          undefined, // keep start time
          customer.id,
          customer.name,
          this.table.accumulatedPausedTime, // Keep paused time
          this.table.lastPauseTime, // Keep last pause time
          this.table.currentRate, // Keep current rate
          this.table.type === 'ps5' ? this.table.playerCount : undefined // Keep player count if PS5
        ).subscribe({
          next: () => {
            console.log('Customer assigned successfully');
            this.isLoadingCustomer = false; // Stop loading
            this.cd.detectChanges();
          },
          error: (err) => {
            console.error('Error assigning customer:', err);
            this.isLoadingCustomer = false; // Stop loading on error
            this.cd.detectChanges();
          }
        });
      }
    });
  }

  clearCustomer() {
    this.selectedCustomer = null;
    this.availableRewards = [];
    this.selectedReward = null;

    // NEW: If session is active, remove customer from Firestore
    if (this.table && (this.table.status === 'running' || this.table.status === 'paused')) {
      this.isLoadingCustomer = true; // Start loading

      this.table.customerId = undefined;
      this.table.customerName = undefined;

      this.tableService.updateTableStatus(
        this.table.id,
        this.table.status,
        undefined,
        null, // null to remove field in Firestore
        null
      ).subscribe({
        next: () => {
          console.log('Customer removed from active session');
          this.isLoadingCustomer = false; // Stop loading
        },
        error: (err) => {
          console.error('Error removing customer:', err);
          this.isLoadingCustomer = false; // Stop loading on error
        }
      });
    }
  }

  // --- Order Logic ---
  addToOrder(item: MenuItem) {
    // Check Stock
    const stockItem = this.inventoryItems.find(i => i.itemId === item.id);
    const currentStock = stockItem ? stockItem.stock : 0;

    if (currentStock <= 0) {
      alert(`Out of Stock: ${item.name}`);
      return;
    }

    const existing = this.currentOrders.find(o => o.menuItem.id === item.id);
    if (existing) {
      existing.quantity++;
    } else {
      this.currentOrders.push({
        menuItem: item,
        quantity: 1,
        price: item.price // Initialize with menu price
      });
    }

    // Deduct Stock
    this.inventoryService.deductStock(item.id, 1);
    this.persistOrders();
  }

  removeFromOrder(item: OrderItem) {
    item.quantity--;

    // Restore Stock
    this.inventoryService.deductStock(item.menuItem.id, -1); // Negative deduct = add

    if (item.quantity === 0) {
      this.currentOrders = this.currentOrders.filter(o => o !== item);
    }
    this.persistOrders();
  }

  persistOrders() {
    if (this.table) {
      // Save current orders to Firestore
      this.tableService.updateTableOrders(this.table.id, this.currentOrders).subscribe({
        error: (err) => console.error('Error updating orders:', err)
      });
    }
  }

  get orderTotal(): number {
    // Use editable price
    return this.currentOrders.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  // --- Session & Billing ---
  startSession() {
    if (this.table) {
      // Optimistic update
      this.table.status = 'running';
      this.table.startTime = new Date();
      this.table.accumulatedPausedTime = 0;
      this.table.lastPauseTime = undefined;
      // For Pool/Snooker, we don't save a single static rate anymore, but we can save the TYPE or 0/null to indicate dynamic?
      // Or we continue saving the 'start' rate but billing uses dynamic?
      // Decision: Save 0 or a flag if dynamic? 
      // Better: Save 'currentRate' as the BASE rate if overridden, or keep it as is.
      // But for Dynamic Billing, we recalculate on the fly.

      // For PS5:
      if (this.table.type === 'ps5') {
        this.table.playerCount = this.playerCount;
        // Recalculate rate at start time to ensure it matches the live display/time slot
        this.customRate = this.calculatePS5Rate(this.playerCount, this.table.startTime);
        this.table.currentRate = this.customRate;
      } else {
        // Pool/Snooker
        this.table.currentRate = this.customRate;
      }

      if (this.selectedCustomer) {
        this.table.customerId = this.selectedCustomer.id;
        this.table.customerName = this.selectedCustomer.name;
      }

      // Persist to Firebase
      this.tableService.updateTableStatus(
        this.table.id,
        'running',
        this.table.startTime,
        this.selectedCustomer?.id,
        this.selectedCustomer?.name,
        0, // accumulatedPausedTime
        null, // lastPauseTime
        this.table.currentRate, // Pass the rate
        this.table.type === 'ps5' ? this.playerCount : undefined // Pass Player Count
      ).subscribe({
        next: () => console.log('Session Started Successfully in DB'),
        error: (err) => {
          console.error('Error starting session:', err);
          alert('FAILED to save Session to Database! ' + err.message);
        }
      });
    }
  }

  updateRate() {
    if (!this.table || (this.table.status !== 'running' && this.table.status !== 'paused')) return;

    // Debounce or just update? For simplicity, update directly. 
    // Ideally we debounce but if user types slowly it's okay.
    this.tableService.updateTableStatus(
      this.table.id,
      this.table.status,
      undefined, // startTime
      undefined, // customerId
      undefined, // customerName
      this.table.accumulatedPausedTime,
      this.table.lastPauseTime,
      this.customRate // Update Rate
    ).subscribe({
      error: (err) => console.error('Error updating rate:', err)
    });
  }

  pauseSession() {
    if (!this.table || this.table.status !== 'running') return;

    this.table.status = 'paused';
    this.table.lastPauseTime = new Date();

    this.tableService.updateTableStatus(
      this.table.id,
      'paused',
      undefined, // keep existing start time
      undefined,
      undefined,
      this.table.accumulatedPausedTime,
      this.table.lastPauseTime
    ).subscribe({
      next: () => console.log('Session Paused'),
      error: (err) => console.error('Error pausing session:', err)
    });
  }

  resumeSession() {
    if (!this.table || this.table.status !== 'paused' || !this.table.lastPauseTime) return;

    const now = new Date();
    const pauseDuration = now.getTime() - this.table.lastPauseTime.getTime();

    this.table.accumulatedPausedTime = (this.table.accumulatedPausedTime || 0) + pauseDuration;
    this.table.status = 'running';
    this.table.lastPauseTime = undefined;

    this.tableService.updateTableStatus(
      this.table.id,
      'running',
      undefined,
      undefined,
      undefined,
      this.table.accumulatedPausedTime,
      null // clear lastPauseTime
    ).subscribe({
      next: () => console.log('Session Resumed'),
      error: (err) => console.error('Error resuming session:', err)
    });
  }

  stopSession() {
    if (!this.table || !this.table.startTime) return;

    // Use current accumulated paused time
    const currentPausedTime = this.table.accumulatedPausedTime || 0;

    const dialogRef = this.dialog.open(BillDialogComponent, {
      width: '550px',
      maxHeight: '90vh',
      disableClose: true,
      panelClass: 'bill-dialog-container',
      data: {
        table: this.table,
        orders: this.currentOrders,
        // Use the manually edited rate (customRate) as the source of truth for the bill
        customRate: this.customRate,
        customer: this.selectedCustomer,
        accumulatedPausedTime: currentPausedTime,
        playerCount: this.table.type === 'ps5' ? this.playerCount : undefined // Pass player count
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && result.success) {
        // Checkout completed in dialog
        this.resetPanel();
        this.closePanel.emit();
      }
    });
  }

  openMoveTableDialog() {
    if (!this.table) return;

    const dialogRef = this.dialog.open(MoveTableDialogComponent, {
      width: '400px',
      data: { currentTableId: this.table.id }
    });

    dialogRef.afterClosed().subscribe((targetTable: TableNode) => {
      if (targetTable && this.table) {
        if (confirm(`Move session from ${this.table.name} to ${targetTable.name}?`)) {
          this.performTableMove(targetTable);
        }
      }
    });
  }

  performTableMove(targetTable: TableNode) {
    if (!this.table) return;

    this.tableService.moveTable(this.table.id, targetTable.id).subscribe({
      next: () => {
        console.log('Table Moved Successfully');
        this.closePanel.emit(); // Close panel as the source table is now free
      },
      error: (err) => {
        console.error('Error moving table:', err);
        alert('Failed to move table: ' + err);
      }
    });
  }

  toggleReward(reward: Reward) {
    // Loyalty logic now primarily in Dialog/Service
  }
}
