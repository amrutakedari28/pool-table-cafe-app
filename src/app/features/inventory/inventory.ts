import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';

import { InventoryService, InventoryItem } from '../../core/services/inventory';

@Component({
    selector: 'app-inventory',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatButtonModule,
        MatIconModule,
        MatInputModule,
        MatTableModule
    ],
    templateUrl: './inventory.html',
    styleUrls: ['./inventory.css']
})
export class InventoryPageComponent implements OnInit {
    inventory: InventoryItem[] = [];
    displayedColumns: string[] = ['name', 'stock', 'actions'];

    constructor(private inventoryService: InventoryService) { }

    ngOnInit() {
        this.inventoryService.inventory$.subscribe(items => {
            this.inventory = items;
            if (items.length === 0) {
                // Auto-seed if empty
                this.inventoryService.seedInventory();
            }
        });
    }

    updateStock(item: InventoryItem, delta: number) {
        const newStock = item.stock + delta;
        if (newStock < 0) return;
        this.inventoryService.updateStock(item.itemId, newStock);
    }

    seedInventory() {
        this.inventoryService.seedInventory();
    }
}
