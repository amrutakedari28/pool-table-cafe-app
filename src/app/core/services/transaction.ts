import { Injectable, inject } from '@angular/core';
import { Firestore, collection, addDoc, query, where, getDocs, orderBy } from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';

export type PaymentStatus = 'paid' | 'pending' | 'failed';
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'pay_later';

export interface Transaction {
    id?: string;
    tableId: string;
    tableName: string;
    startTime: Date;
    endTime: Date;
    durationMinutes: number;

    // Financials
    tableFee: number;
    orderTotal: number;
    grandTotal: number;

    // Payment Info
    paymentStatus: PaymentStatus;
    paymentMethod: PaymentMethod;

    // Customer Info (Optional)
    customerId?: string;
    customerName?: string;
    customerPhone?: string;

    timestamp: Date; // Use Date for easier sorting in app (Firestore stores as Timestamp)
    comment?: string,
}

@Injectable({
    providedIn: 'root'
})
export class TransactionService {
    private firestore: Firestore = inject(Firestore);
    private transactionsCollection = collection(this.firestore, 'transactions');

    constructor() { }

    // Save a completed session
    addTransaction(transaction: Transaction): Observable<any> {
        return from(addDoc(this.transactionsCollection, {
            ...transaction,
            // Convert Dates to ISO strings or Timestamps if needed, 
            // but Firestore SDK usually handles Date objects fine (stored as Timestamp).
        }));
    }

    // Get recent transactions (Last 50)
    async getRecentTransactions(): Promise<Transaction[]> {
        console.log('TransactionService: Querying Firestore for recent transactions...');
        const q = query(this.transactionsCollection, orderBy('timestamp', 'desc'));
        const snapshot = await getDocs(q);
        console.log(`TransactionService: Found ${snapshot.size} documents.`);

        const all = snapshot.docs.map(doc => {
            const data = doc.data();
            // Helper to safely convert Firestore Timestamp or String to Date
            const toDate = (val: any) => {
                if (!val) return null;
                if (typeof val.toDate === 'function') return val.toDate();
                return new Date(val);
            };

            return {
                id: doc.id,
                ...data,
                timestamp: toDate(data['timestamp']),
                startTime: toDate(data['startTime']),
                endTime: toDate(data['endTime'])
            } as Transaction;
        });

        // Return top 50 mostly
        return all.slice(0, 50);
    }

    // Get transactions by Date Range
    async getTransactionsByDateRange(start: Date, end: Date): Promise<Transaction[]> {
        console.log(`TransactionService: Querying from ${start.toISOString()} to ${end.toISOString()}`);

        const q = query(
            this.transactionsCollection,
            where('timestamp', '>=', start),
            where('timestamp', '<=', end),
            orderBy('timestamp', 'desc')
        );

        const snapshot = await getDocs(q);
        console.log(`TransactionService: Found ${snapshot.size} documents in range.`);

        const all = snapshot.docs.map(doc => {
            const data = doc.data();
            // Helper to safely convert Firestore Timestamp or String to Date
            const toDate = (val: any) => {
                if (!val) return null;
                if (typeof val.toDate === 'function') return val.toDate();
                return new Date(val);
            };

            return {
                id: doc.id,
                ...data,
                timestamp: toDate(data['timestamp']),
                startTime: toDate(data['startTime']),
                endTime: toDate(data['endTime'])
            } as Transaction;
        });

        return all;
    }
    // Get Transactions by Customer (History)
    async getTransactionsByCustomer(customerId: string): Promise<Transaction[]> {
        const q = query(
            this.transactionsCollection,
            where('paymentStatus', '!=', null), // Dummy filter to allow subsequent ordering if needed, or just simple filter
            where('customerPhone', '==', customerId), // Assuming customerId is phone for now, based on earlier context
            orderBy('timestamp', 'desc')
        );

        // Note: Firestore requires composite index for 'customerPhone' + 'timestamp' desc.
        // If not present, it will throw an error with a link to create it.
        // Fallback: Client-side sort if index is an issue for now.

        try {
            const snapshot = await getDocs(q);
            return snapshot.docs.map(doc => {
                const data = doc.data();
                const toDate = (val: any) => {
                    if (!val) return null;
                    if (typeof val.toDate === 'function') return val.toDate();
                    return new Date(val);
                };
                return {
                    id: doc.id,
                    ...data,
                    timestamp: toDate(data['timestamp']),
                    startTime: toDate(data['startTime']),
                    endTime: toDate(data['endTime'])
                } as Transaction;
            });
        } catch (e) {
            console.error('Index missing or query failed, falling back to client-side filtering', e);
            // Fallback: Query only by customerPhone (needs simple index) and sort in JS
            const qSimple = query(this.transactionsCollection, where('customerPhone', '==', customerId));
            const snapshot = await getDocs(qSimple);
            const results = snapshot.docs.map(doc => {
                const data = doc.data();
                const toDate = (val: any) => {
                    if (!val) return null;
                    if (typeof val.toDate === 'function') return val.toDate();
                    return new Date(val);
                };
                return {
                    id: doc.id,
                    ...data,
                    timestamp: toDate(data['timestamp']),
                    startTime: toDate(data['startTime']),
                    endTime: toDate(data['endTime'])
                } as Transaction;
            });
            return results.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        }
    }
}
