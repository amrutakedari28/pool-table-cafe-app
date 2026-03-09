import { Injectable, inject } from '@angular/core';
import { Firestore, collection, addDoc, query, where, getDocs, orderBy, Timestamp } from '@angular/fire/firestore';
import { Observable, from, map } from 'rxjs';

export interface Expense {
    id?: string;
    amount: number;
    category: string; // e.g., 'Inventory', 'Utilities', 'Maintenance', 'Salaries', 'Other'
    description: string;
    date: Date;
    paymentMethod: string; // 'Cash', 'Online'
    recordedBy?: string; // Optional user name
}

@Injectable({
    providedIn: 'root'
})
export class ExpenseService {
    private firestore: Firestore = inject(Firestore);

    constructor() { }

    // Add a new expense
    addExpense(expense: Expense): Observable<string> {
        const expensesCollection = collection(this.firestore, 'expenses');
        return from(addDoc(expensesCollection, {
            ...expense,
            date: Timestamp.fromDate(expense.date) // Convert Date to Firestore Timestamp
        })).pipe(
            map(docRef => docRef.id)
        );
    }

    // Get expenses for a date range
    getExpenses(startDate: Date, endDate: Date): Observable<Expense[]> {
        const expensesCollection = collection(this.firestore, 'expenses');

        // Create query with date range
        const q = query(
            expensesCollection,
            where('date', '>=', Timestamp.fromDate(startDate)),
            where('date', '<=', Timestamp.fromDate(endDate)),
            orderBy('date', 'desc')
        );

        return from(getDocs(q)).pipe(
            map(snapshot => {
                return snapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        ...data,
                        date: (data['date'] as Timestamp).toDate() // Convert back to JS Date
                    } as Expense;
                });
            })
        );
    }

    // Helper: Get expenses for today
    getTodayExpenses(): Observable<Expense[]> {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        return this.getExpenses(start, end);
    }
}
