import { Injectable, inject } from '@angular/core';
import { Firestore, collection, doc, setDoc, getDoc, updateDoc, increment, onSnapshot, query, orderBy } from '@angular/fire/firestore';
import { Observable, BehaviorSubject, from } from 'rxjs';
import { MenuService, MenuItem } from './menu';

export interface InventoryItem {
    itemId: string;
    name: string;
    stock: number;
    lowStockThreshold: number;
}

@Injectable({
    providedIn: 'root'
})
export class InventoryService {
    private firestore: Firestore = inject(Firestore);
    private menuService: MenuService = inject(MenuService);
    private inventoryCollection = collection(this.firestore, 'inventory');

    private inventorySubject = new BehaviorSubject<InventoryItem[]>([]);
    inventory$ = this.inventorySubject.asObservable();

    constructor() {
        this.subscribeToInventory();
    }

    // Real-time sync
    private subscribeToInventory() {
        const q = query(this.inventoryCollection, orderBy('name'));
        onSnapshot(q, (snapshot) => {
            const items = snapshot.docs.map(doc => doc.data() as InventoryItem);
            this.inventorySubject.next(items);
        });
    }

    // Initialize inventory for all menu items
    async seedInventory() {
        const menuItems = this.menuService.getMenu();

        for (const item of menuItems) {
            const itemDoc = doc(this.firestore, 'inventory', item.id);
            const snapshot = await getDoc(itemDoc);

            if (!snapshot.exists()) {
                await setDoc(itemDoc, {
                    itemId: item.id,
                    name: item.name,
                    stock: 50, // Default start stock
                    lowStockThreshold: 10
                });
            }
        }
        console.log('Inventory Seeded/Verified');
    }

    // Update stock manually (Restock or Correction)
    updateStock(itemId: string, newStock: number): Observable<void> {
        const itemDoc = doc(this.firestore, 'inventory', itemId);
        return from(updateDoc(itemDoc, { stock: newStock }));
    }

    // Deduct stock (when ordering)
    // We can pass a negative number to increment() to decrement
    deductStock(itemId: string, quantity: number): Observable<void> {
        const itemDoc = doc(this.firestore, 'inventory', itemId);
        return from(updateDoc(itemDoc, { stock: increment(-quantity) }));
    }

    // Get current stock snapshot (synchronous check usually needed for validation, but we can stick to async/observable)
    getStockSnapshot(): InventoryItem[] {
        return this.inventorySubject.value;
    }
}
