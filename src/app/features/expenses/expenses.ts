import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatCardModule } from '@angular/material/card';
import { ExpenseService, Expense } from '../../core/services/expense';

@Component({
    selector: 'app-expenses',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatButtonModule,
        MatDatepickerModule,
        MatNativeDateModule,
        MatIconModule,
        MatTableModule,
        MatCardModule
    ],
    templateUrl: './expenses.html',
    styleUrls: ['./expenses.css']
})
export class ExpensesPageComponent implements OnInit {
    expense: Expense = {
        amount: 0,
        category: 'Inventory',
        description: '',
        date: new Date(),
        paymentMethod: 'Cash'
    };

    categories = ['Inventory', 'Utilities', 'Maintenance', 'Salaries', 'Rent', 'Other'];
    paymentMethods = ['Cash', 'Online', 'Card'];

    recentExpenses: Expense[] = [];
    displayedColumns: string[] = ['date', 'category', 'description', 'amount', 'method'];

    totalToday: number = 0;
    totalMonthly: number = 0; // Placeholder for now

    constructor(private expenseService: ExpenseService) { }

    ngOnInit() {
        this.loadTodayExpenses();
    }

    loadTodayExpenses() {
        this.expenseService.getTodayExpenses().subscribe(data => {
            this.recentExpenses = data;
            this.calculateTotals();
        });
    }

    calculateTotals() {
        this.totalToday = this.recentExpenses.reduce((sum, item) => sum + item.amount, 0);
    }

    onSubmit() {
        if (this.expense.amount <= 0) {
            alert('Please enter a valid amount.');
            return;
        }

        this.expenseService.addExpense(this.expense).subscribe(() => {
            alert('Expense Added Successfully!');
            this.loadTodayExpenses();
            this.resetForm();
        }, err => {
            console.error('Error adding expense:', err);
            alert('Failed to add expense.');
        });
    }

    resetForm() {
        this.expense = {
            amount: 0,
            category: 'Inventory',
            description: '',
            date: new Date(),
            paymentMethod: 'Cash'
        };
    }
}
