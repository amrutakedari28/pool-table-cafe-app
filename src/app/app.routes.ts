import { Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard';
import { ReportsComponent } from './features/reports/reports';
import { CustomerEntryComponent } from './features/customer-entry/customer-entry';
import { CustomerListComponent } from './features/customers/customer-list/customer-list';
import { CustomerHistoryComponent } from './features/customers/customer-history/customer-history';
import { InventoryPageComponent } from './features/inventory/inventory';

export const routes: Routes = [
    { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
    { path: 'join', component: CustomerEntryComponent },
    { path: 'dashboard', component: DashboardComponent },
    { path: 'reports', component: ReportsComponent },
    { path: 'customers', component: CustomerListComponent },
    { path: 'customers/:id', component: CustomerHistoryComponent },
    { path: 'inventory', component: InventoryPageComponent },
    { path: 'expenses', loadComponent: () => import('./features/expenses/expenses').then(m => m.ExpensesPageComponent) },
    { path: '**', redirectTo: 'dashboard' }
];
