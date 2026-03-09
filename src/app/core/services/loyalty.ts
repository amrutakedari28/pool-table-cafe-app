import { Injectable, inject } from '@angular/core';
import { Firestore, collection, getDocs, limit, query, where } from '@angular/fire/firestore';

export interface Reward {
    id: string;
    description: string;
    type: 'discount_percent' | 'discount_flat' | 'free_item';
    value: number; // e.g. 10 for 10%
    triggerType: 'visits' | 'spend';
    threshold: number; // e.g. 5 for 5 visits
}

@Injectable({
    providedIn: 'root'
})
export class LoyaltyService {
    private firestore: Firestore = inject(Firestore);

    // Hardcoded rules - DISABLED for now as per user request (Manual Mode)
    private rewards: Reward[] = [];

    constructor() { }

    // Check if customer is eligible for any reward
    // Returns empty for manual mode
    checkRewardEligibility(totalVisits: number): Reward[] {
        return [];
    }

    // Calculate discount amount
    calculateDiscount(reward: Reward, tableFee: number, cafeTotal: number, hourlyRate: number): number {
        if (reward.type === 'free_item') {
            // value represents Hours to be free
            return Math.min(tableFee, hourlyRate * reward.value);
        } else if (reward.type === 'discount_flat') {
            return reward.value;
        } else if (reward.type === 'discount_percent') {
            return Math.round((tableFee + cafeTotal) * (reward.value / 100));
        }
        return 0;
    }
}
