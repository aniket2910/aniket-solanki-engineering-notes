// The small food delivery database that every DBMS note and widget uses.

export type Cell = string | number | null;
export type Mark = 'good' | 'bad' | 'hot' | 'dim';

export interface TableData {
  name: string;
  columns: string[];
  rows: Cell[][];
  /** Marks by row number. */
  marks?: Record<number, Mark>;
  /** Marks for single cells, as `row:column`. */
  cells?: Record<string, Mark>;
}

export interface Step {
  title: string;
  text: string;
  tables: TableData[];
  code?: string;
  tone?: 'good' | 'bad';
}

export const customers: Cell[][] = [
  [1, 'Asha', 'Pune'],
  [2, 'Ravi', 'Mumbai'],
  [3, 'Meera', 'Pune'],
  [4, 'Kabir', 'Delhi'],
];

/** Order 106 is a guest order, so it has no customer. */
export const orders: Cell[][] = [
  [101, 1, 'delivered', 250],
  [102, 1, 'delivered', 400],
  [103, 2, 'cancelled', 150],
  [104, 2, 'delivered', 600],
  [105, 3, 'delivered', 400],
  [106, null, 'delivered', 90],
];

export const CUSTOMER_COLUMNS = ['id', 'name', 'city'];
export const ORDER_COLUMNS = ['id', 'customer_id', 'status', 'amount'];
