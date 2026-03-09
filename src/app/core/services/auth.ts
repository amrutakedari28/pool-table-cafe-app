import { Injectable } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    private _isAuthenticated = false;
    private _role = 'guest'; // 'admin', 'staff', 'guest'

    constructor() {
        // Check localStorage for persisted session (simple mocking)
        const storedAuth = localStorage.getItem('isAuthenticated');
        if (storedAuth === 'true') {
            this._isAuthenticated = true;
            this._role = localStorage.getItem('userRole') || 'staff';
        }
    }

    // Simple hardcoded login for MVP
    login(username: string, pass: string): boolean {
        if (username === 'admin' && pass === 'Admin123') {
            this.setSession(true, 'admin');
            return true;
        }
        if (username === 'staff' && pass === 'Staff123') {
            this.setSession(true, 'staff');
            return true;
        }
        return false;
    }

    logout() {
        this.setSession(false, 'guest');
        localStorage.clear();
    }

    isAuthenticated(): boolean {
        return this._isAuthenticated;
    }

    getUserRole(): string {
        return this._role;
    }

    private setSession(isAuth: boolean, role: string) {
        this._isAuthenticated = isAuth;
        this._role = role;
        if (isAuth) {
            localStorage.setItem('isAuthenticated', 'true');
            localStorage.setItem('userRole', role);
        }
    }
}
