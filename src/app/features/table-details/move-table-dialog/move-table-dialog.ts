import { Component, Inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { TableService } from '../../../core/services/table';
import { TableNode } from '../../../shared/components/table-node/table-node';

@Component({
  selector: 'app-move-table-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatListModule
  ],
  templateUrl: './move-table-dialog.html',
  styles: [`
    .table-list {
      max-height: 300px;
      overflow-y: auto;
    }
    .table-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      border-bottom: 1px solid #eee;
      cursor: pointer;
    }
    .table-item:hover {
      background-color: #f5f5f5;
    }
    .table-name {
      font-weight: bold;
    }
    .table-type {
      font-size: 0.8rem;
      color: #666;
      text-transform: capitalize;
    }
  `]
})
export class MoveTableDialogComponent implements OnInit {
  freeTables: TableNode[] = [];
  selectedTable: TableNode | null = null;

  constructor(
    public dialogRef: MatDialogRef<MoveTableDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { currentTableId: string },
    private tableService: TableService,
    private cd: ChangeDetectorRef
  ) { }

  ngOnInit() {
    console.log('MoveTableDialog initialized. Current Table ID:', this.data.currentTableId);
    this.tableService.getTables().subscribe(tables => {
      // Wrap in setTimeout to avoid NG0100 (ExpressionChangedAfterItHasBeenCheckedError)
      // and force UI update
      setTimeout(() => {
        console.log('All Tables:', tables);
        console.log('Current Table ID:', this.data.currentTableId);

        // Filter for FREE tables, excluding the current one
        this.freeTables = tables.filter(t => {
          const isFree = (t.status || '').toLowerCase() === 'free';
          const isNotCurrent = t.id !== this.data.currentTableId;

          if (!isFree) console.log(`Filtered out ${t.name} (${t.id}): Status is '${t.status}'`);
          if (!isNotCurrent) console.log(`Filtered out ${t.name} (${t.id}): Is Current Table`);

          return isFree && isNotCurrent;
        });
        console.log('Filtered Free Tables:', this.freeTables);

        // Manually trigger detection to be safe
        this.cd.detectChanges();
      });
    });
  }

  selectTable(table: TableNode) {
    this.selectedTable = table;
  }

  confirmMove() {
    if (this.selectedTable) {
      this.dialogRef.close(this.selectedTable);
    }
  }
}
