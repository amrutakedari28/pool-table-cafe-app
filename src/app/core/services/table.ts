import { Injectable, inject, NgZone } from '@angular/core';
import { Firestore, collection, collectionData, doc, updateDoc, docData, runTransaction, deleteField, setDoc, onSnapshot, Timestamp } from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';
import { TableNode, NodeStatus } from '../../shared/components/table-node/table-node';

@Injectable({
  providedIn: 'root'
})
export class TableService {
  private firestore: Firestore = inject(Firestore);
  private zone: NgZone = inject(NgZone);

  constructor() { }

  // Fetch all tables in real-time using Native SDK onSnapshot
  // This bypasses AngularFire's collectionData which is currently causing type issues
  getTables(): Observable<TableNode[]> {
    return new Observable<TableNode[]>(observer => {
      const tablesCollection = collection(this.firestore, 'tables');

      const unsubscribe = onSnapshot(tablesCollection, (snapshot) => {
        const tables = snapshot.docs.map(doc => {
          const data = doc.data();

          // Robust Date Parsing: Handle Timestamp, String, or Number
          let startTime: Date | undefined;
          if (data['startTime']) {
            if (typeof data['startTime'].toDate === 'function') {
              startTime = (data['startTime'] as Timestamp).toDate();
            } else {
              startTime = new Date(data['startTime']); // Handle string/number
            }
          }

          let lastPauseTime: Date | undefined;
          if (data['lastPauseTime']) {
            if (typeof data['lastPauseTime'].toDate === 'function') {
              lastPauseTime = (data['lastPauseTime'] as Timestamp).toDate();
            } else {
              lastPauseTime = new Date(data['lastPauseTime']);
            }
          }

          return {
            id: doc.id,
            ...data,
            startTime,
            lastPauseTime,
            accumulatedPausedTime: data['accumulatedPausedTime'] || 0,
            orders: data['orders'] || [], // Ensure orders array exists
            customerId: data['customerId'],
            customerName: data['customerName'],
            currentRate: data['currentRate']
          };
        }) as TableNode[];

        // Wrap in zone.run to force Angular change detection
        this.zone.run(() => {
          observer.next(tables);
        });
      }, (error) => {
        this.zone.run(() => {
          observer.error(error);
        });
      });

      // Cleanup listener on unsubscribe
      return () => unsubscribe();
    });
  }

  // Update table status and start time, optionally setting customer info
  updateTableStatus(
    tableId: string,
    status: NodeStatus,
    startTime?: Date | null,
    customerId?: string | null,
    customerName?: string | null,
    accumulatedPausedTime?: number,
    lastPauseTime?: Date | null,
    currentRate?: number,
    playerCount?: number
  ): Observable<void> {
    const tableRef = doc(this.firestore, `tables/${tableId}`);
    const data: any = { status };

    // Handle updates carefully. If value is undefined, it's not updated.
    // If value is null, it acts as deleting/resetting field.
    if (startTime !== undefined) data.startTime = startTime ? Timestamp.fromDate(startTime) : null;
    if (customerId !== undefined) data.customerId = customerId;
    if (customerName !== undefined) data.customerName = customerName;
    if (accumulatedPausedTime !== undefined) data.accumulatedPausedTime = accumulatedPausedTime;
    if (lastPauseTime !== undefined) data.lastPauseTime = lastPauseTime ? Timestamp.fromDate(lastPauseTime) : null;
    if (currentRate !== undefined) data.currentRate = currentRate;
    if (playerCount !== undefined) data.playerCount = playerCount;

    return from(updateDoc(tableRef, data));
  }

  // Update table orders
  updateTableOrders(tableId: string, orders: any[]): Observable<void> {
    const tableDoc = doc(this.firestore, `tables/${tableId}`);
    return from(updateDoc(tableDoc, { orders }));
  }

  // Seed default data if empty (Helper)
  async seedTables(tables: TableNode[]) {
    for (const table of tables) {
      const tableDoc = doc(this.firestore, `tables/${table.id}`);
      const { id, ...data } = table as any;
      await setDoc(tableDoc, data);
    }
  }
  // Move Table Session
  moveTable(sourceId: string, targetId: string): Observable<void> {
    const sourceDoc = doc(this.firestore, 'tables', sourceId);
    const targetDoc = doc(this.firestore, 'tables', targetId);

    return from(runTransaction(this.firestore, async (transaction) => {
      // 1. Read source again to ensure it's still running (optimistic check)
      const sDoc = await transaction.get(sourceDoc);
      if (!sDoc.exists()) throw "Source table does not exist!";
      const sData = sDoc.data();

      // 2. Read target to ensure it's still free
      const tDoc = await transaction.get(targetDoc);
      if (!tDoc.exists()) throw "Target table does not exist!";
      const tData = tDoc.data();
      if (tData['status'] !== 'free') throw "Target table is not free!";

      // 3. Update Target with Source Data directly from Server
      transaction.update(targetDoc, {
        status: sData['status'],
        startTime: sData['startTime'],
        customerId: sData['customerId'] || null, // Handle undefined
        customerName: sData['customerName'] || null,
        orders: sData['orders'] || [],
        accumulatedPausedTime: sData['accumulatedPausedTime'] || 0,
        lastPauseTime: sData['lastPauseTime'] || null,
        currentRate: sData['currentRate'] || null
      });

      // 4. Reset Source Table
      transaction.update(sourceDoc, {
        status: 'free',
        startTime: deleteField(),
        customerId: deleteField(),
        customerName: deleteField(),
        orders: deleteField(),
        accumulatedPausedTime: deleteField(),
        lastPauseTime: deleteField(),
        currentRate: deleteField()
      });
    }));
  }
}
