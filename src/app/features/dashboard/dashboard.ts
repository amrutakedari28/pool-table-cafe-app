import { Component, ViewChild, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatIconModule } from '@angular/material/icon';
import { TableNodeComponent, TableNode } from '../../shared/components/table-node/table-node';
import { TableDetailsComponent } from '../table-details/table-details';
import { TableService } from '../../core/services/table';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatSidenavModule,
    MatIconModule,
    TableNodeComponent,
    TableDetailsComponent
  ],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class DashboardComponent implements OnInit {
  @ViewChild('sidenav') sidenav!: MatSidenav;

  selectedTable: TableNode | null = null;

  // Column-based Layout (Matching Screenshot)
  snookerColumn: TableNode[] = [];     // Col 1: S1, S2
  poolLeftColumn: TableNode[] = [];    // Col 2: P1, P2
  poolRightColumn: TableNode[] = [];   // Col 3: P3, P4
  ps5Column: TableNode[] = [];         // Col 4: PS5 1, PS5 2
  cafeColumn: TableNode[] = [];        // Col 4 (Bottom): Cafe 1-4

  constructor(
    private tableService: TableService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    console.log('Dashboard: Subscribing to tables...');
    this.tableService.getTables().subscribe(tables => {
      console.log('Dashboard: Received tables from Firestore:', tables);

      if (!tables || tables.length === 0) {
        console.warn('Dashboard: Tables array is empty!');
        return;
      }

      // Filter and Sort for Specific 4-Column Layout
      this.snookerColumn = [];
      this.poolLeftColumn = [];
      this.poolRightColumn = [];
      this.ps5Column = [];
      this.cafeColumn = [];

      // Helper to find table by ID
      const find = (id: string) => tables.find(t => t.id === id);

      // Col 1: Snooker 1 (s1), Snooker 2 (s2)
      ['s1', 's2'].forEach(id => {
        const t = find(id);
        if (t) this.snookerColumn.push(t);
      });

      // Col 2: Pool 1 (p1), Pool 2 (p2) - (Assuming vertical flow per col)
      ['p1', 'p2'].forEach(id => {
        const t = find(id);
        if (t) this.poolLeftColumn.push(t);
      });

      // Col 3: Pool 3 (p3), Pool 4 (p4)
      ['p3', 'p4'].forEach(id => {
        const t = find(id);
        if (t) this.poolRightColumn.push(t);
      });



      console.log('Dashboard: Layout Updated (4 Cols)');

      // Col 4 Top: PS5 1 (ps1), PS5 2 (ps2)
      ['ps1', 'ps2'].forEach(id => {
        const t = find(id);
        if (t) this.ps5Column.push(t);
      });

      // Col 4 Bottom: Cafe 1-4
      ['c1', 'c2', 'c3', 'c4'].forEach(id => {
        const t = find(id);
        if (t) this.cafeColumn.push(t);
      });

      // Update selected table reference if it exists (for live updates while panel is open)
      if (this.selectedTable) {
        const updated = tables.find(t => t.id === this.selectedTable!.id);
        if (updated) {
          console.log(`Dashboard: Updating selectedTable (${updated.id}) to status: ${updated.status}`);
          this.selectedTable = updated;
        } else {
          console.warn(`Dashboard: selectedTable (${this.selectedTable.id}) not found in update!`);
        }
      }

      // Force change detection manually to ensure UI renders
      this.cdr.detectChanges();

    }, error => {
      console.error('Dashboard: Error subscription failed:', error);
    });
  }

  onTableClick(table: TableNode) {
    this.selectedTable = table;
    this.sidenav.open();
  }



  // Temporary Helper to Initialize DB
  seedDatabase() {
    const initialData: TableNode[] = [
      { id: 's1', name: 'Snooker 1', type: 'snooker', status: 'free' },
      { id: 's2', name: 'Snooker 2', type: 'snooker', status: 'free' },
      { id: 'p1', name: 'Pool 1', type: 'pool', status: 'free' },
      { id: 'p2', name: 'Pool 2', type: 'pool', status: 'free' },
      { id: 'p3', name: 'Pool 3', type: 'pool', status: 'free' },
      { id: 'p4', name: 'Pool 4', type: 'pool', status: 'free' },
      { id: 'ps1', name: 'PS5 Zone 1', type: 'ps5', status: 'free' },
      { id: 'ps2', name: 'PS5 Zone 2', type: 'ps5', status: 'free' },
      { id: 'c1', name: 'Cafe 1', type: 'cafe', status: 'free' },
      { id: 'c2', name: 'Cafe 2', type: 'cafe', status: 'free' },
      { id: 'c3', name: 'Cafe 3', type: 'cafe', status: 'free' },
      { id: 'c4', name: 'Cafe 4', type: 'cafe', status: 'free' }
    ];

    // Add visual feedback
    if (!confirm('This will write 12 table records to your Firestore database. Continue?')) return;

    this.tableService.seedTables(initialData)
      .then(() => {
        alert('Database Seeded Successfully! The page should update automatically.');
      })
      .catch(err => {
        console.error('Seed Error:', err);
        alert('Failed to seed database. Check Console for details.\n\nPossible Reason: Invalid Firebase Config or Permissions.');
      });
  }

  // Temporary function to fulfill user request quickly
  async renameSnookerTables() {
    try {
      // Access the injected protected firestore instance from the table service safely 
      // by casting it to any to bypass privacy modifiers temporarily for this script
      const firestore = (this.tableService as any).firestore;
      const { doc, updateDoc } = await import('@angular/fire/firestore');

      const s1Ref = doc(firestore, 'tables/s1');
      const s2Ref = doc(firestore, 'tables/s2');

      await updateDoc(s1Ref, { name: 'Snooker Table 2' });
      await updateDoc(s2Ref, { name: 'Snooker Table 1' });

      alert('Snooker tables have been successfully renamed!');
    } catch (err) {
      console.error(err);
      alert('Failed to rename tables: ' + err);
    }
  }
}
