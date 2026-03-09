import { Injectable, inject } from '@angular/core';
import { Firestore, collection, doc, setDoc, getDoc, updateDoc, increment, query, where, getDocs, orderBy, limit } from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';
import { collectionData } from '@angular/fire/firestore';
export interface Customer {
    id?: string; // Phone number effectively
    name: string;
    searchName?: string; // Lowercase name for search
    whatsapp: string; // The ID
    email?: string;

    // Stats
    totalVisits: number;
    totalSpend: number;
    firstVisit: Date;
    lastVisit?: Date;

    points: number; // For future loyalty
    createdAt: Date;
}

@Injectable({
    providedIn: 'root'
})
export class CustomerService {
    private firestore: Firestore = inject(Firestore);
    private customersCollection = collection(this.firestore, 'customers');

    constructor() { }

    // Create a NEW customer (Initializes stats to 0)
    createCustomer(customer: Customer): Observable<void> {
        const customerId = customer.whatsapp;
        const customerDoc = doc(this.firestore, 'customers', customerId);

        return from(setDoc(customerDoc, {
            ...customer,
            id: customerId,
            searchName: customer.name.toLowerCase(),
            createdAt: new Date(),
            totalVisits: 0,
            totalSpend: 0,
            firstVisit: new Date(),
            points: 0
        }));
    }

    // Update EXISTING customer profile (Name, Email) - PROTECT STATS
    updateCustomerProfile(phone: string, name: string, email?: string): Observable<void> {
        const customerDoc = doc(this.firestore, 'customers', phone);
        return from(updateDoc(customerDoc, {
            name: name,
            searchName: name.toLowerCase(),
            email: email || ''
        }));
    }

    // DEPRECATED: Use createCustomer or updateCustomerProfile instead
    // Kept briefly for compatibility if needed, but we will remove usage.
    addCustomer(customer: Customer): Observable<void> {
        return this.createCustomer(customer);
    }

    // Delete a customer document
    deleteCustomer(phone: string): Observable<void> {
        const customerDoc = doc(this.firestore, 'customers', phone);
        return from(import('@angular/fire/firestore').then(m => m.deleteDoc(customerDoc)));
    }

    // Search by exact phone number (WhatsApp) - Direct Doc Lookup
    async getCustomerByPhone(phone: string): Promise<Customer | null> {
        const customerDoc = doc(this.firestore, 'customers', phone);
        const snapshot = await getDoc(customerDoc);

        if (!snapshot.exists()) return null;

        return { id: snapshot.id, ...snapshot.data() } as Customer;
    }

    // Update stats after a checkout
    updateStats(phone: string, spendAmount: number): Observable<void> {
        const customerDoc = doc(this.firestore, 'customers', phone);
        return from(updateDoc(customerDoc, {
            totalVisits: increment(1),
            totalSpend: increment(spendAmount),
            lastVisit: new Date()
        }));
    }

    // Simple search by name (prefix match simulated or exact match)
    // Firestore doesn't support substring search natively without third-party services like Algolia.
    // We will do a simple start-with query or retrieve recent ones.
    async searchCustomers(namePrefix: string): Promise<Customer[]> {
        const lowerPrefix = namePrefix.toLowerCase();
        // Basic range query for "starts with" on searchName
        const q = query(
            this.customersCollection,
            orderBy('searchName'),
            where('searchName', '>=', lowerPrefix),
            where('searchName', '<=', lowerPrefix + '\uf8ff'),
            limit(10)
        );

        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer));
    }

    async seedCustomers() {
        const dummies = [
            { name: 'Rahul Sharma', whatsapp: '9876543210' },
            { name: 'Amit Verma', whatsapp: '9876543211' },
            { name: 'Priya Singh', whatsapp: '9876543212' },
            { name: 'Sneha Gupta', whatsapp: '9876543213' },
            { name: 'Vikram Malhotra', whatsapp: '9876543214' }
        ];

        for (const d of dummies) {
            await this.createCustomer({
                ...d,
                totalVisits: 0,
                totalSpend: 0,
                firstVisit: new Date(),
                points: 0,
                createdAt: new Date()
            } as Customer);
        }
        console.log('seeded customers');
    }

    // Get New Customers Count (Already Added)
    async getNewCustomersCount(start: Date, end: Date): Promise<number> {
        const q = query(
            this.customersCollection,
            where('createdAt', '>=', start),
            where('createdAt', '<=', end)
        );
        const snapshot = await getDocs(q);
        return snapshot.size;
    }

    // Get Recent/All Customers (Limit to 50 for performance)
    // Get Recent/All Customers (Limit to 50 for performance)
    async getRecentCustomers(): Promise<Customer[]> {
        // Order by 'createdAt' to show newest customers first
        const q = query(this.customersCollection, orderBy('createdAt', 'desc'), limit(50));

        try {
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer));
        } catch (error) {
            console.error('Error fetching recent customers:', error);
            // Fallback: If index is missing for createdAt, try fetching without order
            if (String(error).includes('index')) {
                console.log('Fallback: Fetching without sort');
                const qFallback = query(this.customersCollection, limit(50));
                const snapshotFallback = await getDocs(qFallback);
                return snapshotFallback.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer));
            }
            return [];
        }
    }

    getCustomersRealtime(): Observable<Customer[]> {

        const q = query(
            this.customersCollection,
            orderBy('createdAt', 'desc'),
            limit(50)
        );

        return collectionData(q, { idField: 'id' }) as Observable<Customer[]>;
    }
}
