import { Component, Input, OnDestroy, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

export type NodeStatus = 'free' | 'running' | 'booked' | 'paused';
export type NodeType = 'snooker' | 'pool' | 'ps5' | 'cafe';

export interface TableNode {
  id: string;
  name: string;
  type: NodeType;
  status: NodeStatus;
  startTime?: Date;

  // Pause State
  accumulatedPausedTime?: number; // Total ms paused (excluding current pause if active)
  lastPauseTime?: Date; // Start time of current pause

  customerId?: string; // Active customer ID
  customerName?: string; // Active customer Name
  currentRate?: number; // Active session hourly rate
  orders?: any[]; // For persistence
  playerCount?: number; // New: For PS5
}

@Component({
  selector: 'app-table-node',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './table-node.html',
  styleUrls: ['./table-node.css']
})
export class TableNodeComponent implements OnInit, OnDestroy, OnChanges {
  @Input() node!: TableNode;

  elapsedTime: string = '00:00';
  tableInitials: string = '';
  private timerInterval: any;

  ngOnInit() {
    this.checkTimer();
    this.tableInitials = this.getInitials(this.node.name);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['node']) {
      this.checkTimer();
      this.tableInitials = this.getInitials(this.node.name);
    }
  }

  ngOnDestroy() {
    this.stopTimer();
  }

  private checkTimer() {
    this.stopTimer();
    if (this.node.status === 'running') {
      // If no start time, set it to now (dummy logic for Phase 1)
      if (!this.node.startTime) {
        this.node.startTime = new Date();
      }
      this.startTimer();
    } else if (this.node.status === 'paused') {
      // If paused, just show the time accumulated so far
      this.updateTimeFromPause();
    } else {
      this.node.startTime = undefined;
      this.elapsedTime = '00:00';
    }
  }

  private updateTimeFromPause() {
    // If we have accumulated time, format it
    // If we have start time and last pause time, we can calculate total
    let totalMs = this.node.accumulatedPausedTime || 0;

    // Logic: In 'paused' state, the 'active' duration is just the time elapsed before the current pause.
    // Actually, simple way: The TableDetails logic calculates total duration.
    // For the small card, we can just show "PAUSED" or the time at moment of pause.

    // Better logic: Calculate effective duration up to lastPauseTime
    if (this.node.startTime && this.node.lastPauseTime) {
      // Total elapsed really is (lastPauseTime - startTime) - (accumulatedPausedTime BEFORE this pause)
      // But wait, accumulatedPausedTime tracks previous pauses.

      // Let's stick to a simpler display for the card, maybe just "PAUSED" or static time.
      // Let's try to calculate the Duration shown on the card.

      // Real Duration = (Now - StartTime) - TotalPaused
      // When paused: Real Duration = (PauseTime - StartTime) - PriorPaused

      const rawDiff = this.node.lastPauseTime.getTime() - this.node.startTime.getTime();
      const priorPaused = this.node.accumulatedPausedTime || 0;
      const effectiveDiff = rawDiff - priorPaused;

      this.formatDuration(effectiveDiff > 0 ? effectiveDiff : 0);
    } else {
      this.elapsedTime = "PAUSED";
    }
  }

  private startTimer() {
    this.updateTime();
    this.timerInterval = setInterval(() => {
      this.updateTime();
    }, 1000);
  }

  private stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private updateTime() {
    if (!this.node.startTime) return;
    const now = new Date();

    // Total raw time elapsed
    let diff = now.getTime() - this.node.startTime.getTime();

    // Deduct accumulated paused time
    if (this.node.accumulatedPausedTime) {
      diff -= this.node.accumulatedPausedTime;
    }

    this.formatDuration(diff);
  }

  fillPercentage: number = 0;
  elapsedHours: number[] = [];

  private formatDuration(diff: number) {
    if (diff < 0) diff = 0;

    const totalSeconds = Math.floor(diff / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    // Calculate Fill Percentage for the current hour (restarts every hour)
    const currentHourSeconds = totalSeconds % 3600;
    const percent = (currentHourSeconds / 3600) * 100;
    this.fillPercentage = percent;

    // Overtime Dots Indicator
    // Create an array with a placeholder item for each completed hour to easily use *ngFor
    this.elapsedHours = new Array(hours).fill(0);

    const pad = (n: number) => n.toString().padStart(2, '0');

    if (hours > 0) {
      this.elapsedTime = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
    } else {
      this.elapsedTime = `${pad(minutes)}:${pad(seconds)}`;
    }
  }

  get statusColor(): string {
    switch (this.node.status) {
      case 'free': return 'var(--status-free)';
      case 'running': return 'var(--status-running)';
      case 'booked': return 'var(--status-booked)';
      default: return 'var(--status-free)';
    }
  }

  private getInitials(name: string): string {
    if (!name) return '';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1]).toUpperCase();
  }
}
