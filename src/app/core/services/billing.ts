import { Injectable } from '@angular/core';

export interface BillBreakdown {
  timeCost: number;
  orderTotal: number;
  subTotal: number; // time + order
  gstAmount: number;
  grandTotal: number;
  durationMinutes: number;
  startTime: Date;
  endTime: Date;
}

@Injectable({
  providedIn: 'root'
})
export class BillingService {

  constructor() { }

  calculateBill(startTime: Date, endTime: Date, hourlyRate: number, orderTotal: number, isGstEnabled: boolean, pausedDurationMs: number = 0): BillBreakdown {
    let diffMs = endTime.getTime() - startTime.getTime();

    // Deduct Paused Time
    if (pausedDurationMs > 0) {
      diffMs -= pausedDurationMs;
    }

    // Calculate minutes, rounding up for simplicity or standard implementation
    // For now, using direct minute calculation.
    // Calculate minutes, rounding UP to ensure even 1 second is charged as 1 minute
    // logic: Math.ceil(diffMs / 60000)
    let minutes = Math.ceil(diffMs / 60000);
    if (minutes < 0) minutes = 0;

    // Cost = (Rate / 60) * minutes
    const timeCost = Math.ceil((hourlyRate / 60) * minutes);

    const subTotal = timeCost + orderTotal;

    // 18% GST (9% CGST + 9% SGST)
    const gstRate = isGstEnabled ? 0.18 : 0;
    const gstAmount = Math.round(subTotal * gstRate);

    const grandTotal = subTotal + gstAmount;

    return {
      timeCost,
      orderTotal,
      subTotal,
      gstAmount,
      grandTotal,
      durationMinutes: minutes,
      startTime,
      endTime
    };
  }

  // --- Dynamic Billing Logic ---

  // PS5 Billing
  calculatePS5Bill(startTime: Date, endTime: Date, playerCount: number, orderTotal: number, isGstEnabled: boolean, pausedDurationMs: number = 0): BillBreakdown {
    // 1 Player = 120, 2+ Players = 200
    const rate = playerCount > 1 ? 200 : 120;
    return this.calculateBill(startTime, endTime, rate, orderTotal, isGstEnabled, pausedDurationMs);
  }

  // Happy Hour Billing (Pool/Snooker)
  calculateDynamicBill(startTime: Date, endTime: Date, type: 'pool' | 'snooker', orderTotal: number, isGstEnabled: boolean, pausedDurationMs: number = 0): BillBreakdown {
    // Define Segments
    // 12 PM - 5 PM (17:00)
    // 5 PM (17:00) - 12 AM (24:00)
    // 12 AM (00:00) - 6 AM (06:00)

    const POOL_RATES = {
      slot1: 150, // 12pm - 5pm
      slot2: 200, // 5pm - 12am
      slot3: 220  // 12am - 6am
    };

    const SNOOKER_RATES = {
      slot1: 250,
      slot2: 300,
      slot3: 320
    };

    const rates = type === 'pool' ? POOL_RATES : SNOOKER_RATES;

    let totalTimeCost = 0;
    let current = new Date(startTime);
    // Adjust start time for paused duration? 
    // Complexity: Paused time might span across slots. 
    // Simplified approach: Deduct paused time from the END of the session or proportionally?
    // Accurate approach: track pause intervals.
    // pragmatic approach for MVP: Calculate raw cost based on wall clock, then deduct value based on average rate?
    // OR: Just subtract pausedMs from duration, and calculate cost for remaining duration starting from startTime?
    // Let's go with: Effective Duration = End - Start - Pause.
    // We walk from StartTime up to StartTime + EffectiveDuration.

    let effectiveDurationMs = (endTime.getTime() - startTime.getTime()) - pausedDurationMs;
    if (effectiveDurationMs < 0) effectiveDurationMs = 0;

    // We iterate minute by minute (or larger chunks)
    // Minute-by-minute is safest for transitions

    const minutes = Math.ceil(effectiveDurationMs / 60000);

    // Iterate 'minutes' times starting from startTime
    let tempTime = new Date(startTime);

    for (let i = 0; i < minutes; i++) {
      const hour = tempTime.getHours();
      let rate = 0;

      // Logic for slots
      if (hour >= 12 && hour < 17) {
        rate = rates.slot1;
      } else if (hour >= 17 && hour <= 23) {
        rate = rates.slot2;
      } else {
        // 00 to 11. But specifically 00 to 06 is slot 3.
        // What about 6am to 12pm? Assumption: Shop closed or rate 1?
        // Let's assume 6am-12pm uses Slot 1 (Day rate) or Slot 3?
        // User said: 12am to 6am. 
        // Let's map 0-6 to slot3. 6-12 -> maybe slot 1?
        if (hour >= 0 && hour < 6) {
          rate = rates.slot3;
        } else {
          rate = rates.slot1; // Fallback for morning
        }
      }

      // Add per-minute cost
      totalTimeCost += (rate / 60);

      // Increment tempTime by 1 minute
      tempTime.setMinutes(tempTime.getMinutes() + 1);
    }

    totalTimeCost = Math.ceil(totalTimeCost);

    const subTotal = totalTimeCost + orderTotal;
    const gstRate = isGstEnabled ? 0.18 : 0;
    const gstAmount = Math.round(subTotal * gstRate);
    const grandTotal = subTotal + gstAmount;

    return {
      timeCost: totalTimeCost,
      orderTotal,
      subTotal,
      gstAmount,
      grandTotal,
      durationMinutes: minutes,
      startTime,
      endTime
    };
  }
}
