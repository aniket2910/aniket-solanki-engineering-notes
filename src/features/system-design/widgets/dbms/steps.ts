// The step-by-step stories: normalization, a query as algebra, and the order SQL runs in.

import { CUSTOMER_COLUMNS, customers, ORDER_COLUMNS, orders, type Cell, type Mark, type Step } from './data.ts';

/** Marks every row that fails the test as `dim`. */
const dimUnless = (rows: Cell[][], keep: (r: Cell[]) => boolean): Record<number, Mark> => Object.fromEntries(rows.flatMap((r, i) => (keep(r) ? [] : [[i, 'dim' as const]])));
/** Marks whole columns with one tone. */
const columns = (cols: number[], rowCount: number, mark: Mark): Record<string, Mark> => Object.fromEntries(cols.flatMap((c) => Array.from({ length: rowCount }, (_, r) => [`${r}:${c}`, mark])));

const orderItems: Cell[][] = [[101, 1, 2], [101, 2, 1], [102, 3, 1], [103, 2, 3]];
const dishes: Cell[][] = [[1, 'Dosa', 80], [2, 'Tea', 20], [3, 'Pizza', 300]];
const itemsTable = { name: 'order_items', columns: ['order_id', 'dish_id', 'qty'], rows: orderItems };
const dishTable = { name: 'dishes', columns: ['dish_id', 'dish', 'price'], rows: dishes };

export const normalForms: Step[] = [
  {
    title: 'Start: one wide table', tone: 'bad',
    text: 'The dishes cell has a list inside it. You cannot easily ask "how many teas did we sell?", and you cannot put a foreign key on a part of a text.',
    tables: [{ name: 'bills', columns: ['order_id', 'customer', 'phone', 'dishes'], rows: [[101, 'Asha', '98-111', 'Dosa x2, Tea x1'], [102, 'Asha', '98-111', 'Pizza x1'], [103, 'Ravi', '97-222', 'Tea x3']], cells: columns([3], 3, 'bad') }],
  },
  {
    title: '1NF: one value in each cell',
    text: 'Now each dish has its own row, and the key is (order_id, dish_id). But dish and price depend only on dish_id, and the customer depends only on order_id. These are partial dependencies.',
    tables: [{
      name: 'bills', columns: ['order_id', 'dish_id', 'dish', 'price', 'qty', 'customer_id', 'customer', 'phone'],
      rows: [[101, 1, 'Dosa', 80, 2, 1, 'Asha', '98-111'], [101, 2, 'Tea', 20, 1, 1, 'Asha', '98-111'], [102, 3, 'Pizza', 300, 1, 1, 'Asha', '98-111'], [103, 2, 'Tea', 20, 3, 2, 'Ravi', '97-222']],
      cells: columns([2, 3, 5, 6, 7], 4, 'bad'),
    }],
  },
  {
    title: '2NF: depend on the whole key',
    text: 'The partial dependencies moved to their own tables. One problem is left in orders: the phone depends on customer_id, and customer_id depends on order_id. This is a transitive dependency.',
    tables: [itemsTable, dishTable, { name: 'orders', columns: ['order_id', 'customer_id', 'customer', 'phone'], rows: [[101, 1, 'Asha', '98-111'], [102, 1, 'Asha', '98-111'], [103, 2, 'Ravi', '97-222']], cells: columns([2, 3], 3, 'bad') }],
  },
  {
    title: '3NF: depend only on the key', tone: 'good',
    text: 'Each fact is now in one place. If Asha changes her phone, you update one row. You can add a customer who has no order, and deleting an order does not delete the customer.',
    tables: [itemsTable, dishTable, { name: 'orders', columns: ['order_id', 'customer_id'], rows: [[101, 1], [102, 1], [103, 2]] }, { name: 'customers', columns: ['customer_id', 'customer', 'phone'], rows: [[1, 'Asha', '98-111'], [2, 'Ravi', '97-222']], cells: columns([1, 2], 2, 'good') }],
  },
];

const inPune = customers.filter((c) => c[2] === 'Pune');
const big = orders.filter((o) => Number(o[3]) > 300);
const punePairs = inPune.flatMap((c) => big.filter((o) => o[1] === c[0]).map((o) => [...c, o[0], o[3]]));

export const algebra: Step[] = [
  { title: 'The question', text: 'Names of the customers from Pune who have an order above 300. Start from the two full tables.', tables: [{ name: 'customers', columns: CUSTOMER_COLUMNS, rows: customers }, { name: 'orders', columns: ORDER_COLUMNS, rows: orders }] },
  { title: 'σ Selection: choose rows', code: "σ city='Pune' (customers)      σ amount>300 (orders)", text: 'Selection keeps only the rows that match. Doing it first makes both tables small before the join.', tables: [{ name: 'customers', columns: CUSTOMER_COLUMNS, rows: customers, marks: dimUnless(customers, (c) => c[2] === 'Pune') }, { name: 'orders', columns: ORDER_COLUMNS, rows: orders, marks: dimUnless(orders, (o) => Number(o[3]) > 300) }] },
  { title: '⋈ Join: connect them', code: 'customers ⋈ id = customer_id orders', text: 'The join puts matching rows side by side. Order 104 is above 300, but Ravi is not from Pune, so it is not here.', tables: [{ name: 'joined', columns: ['id', 'name', 'city', 'order_id', 'amount'], rows: punePairs }] },
  { title: 'π Projection: choose columns', code: "π name ( σ city='Pune' (customers) ⋈ σ amount>300 (orders) )", tone: 'good', text: 'Projection keeps only the columns we need. In relational algebra it also removes duplicate rows, because a relation is a set.', tables: [{ name: 'result', columns: ['name'], rows: [...new Set(punePairs.map((r) => r[1]))].map((n) => [n]) }] },
];

const joined: Cell[][] = orders.flatMap((o) => customers.filter((c) => c[0] === o[1]).map((c) => [o[0], c[1], o[2], o[3]]));
const delivered = joined.filter((r) => r[2] === 'delivered');
const totals: Cell[][] = [...new Set(delivered.map((r) => r[1]))].map((n) => [n, delivered.filter((r) => r[1] === n).reduce((sum, r) => sum + Number(r[3]), 0)]);
const having = totals.filter((t) => Number(t[1]) > 500);
const joinedColumns = ['order_id', 'name', 'status', 'amount'];

export const sqlOrder: Step[] = [
  { title: '1. FROM and JOIN', code: 'FROM orders o JOIN customers c ON c.id = o.customer_id', text: 'First the database builds the working table. Order 106 has no customer, so the inner join removes it.', tables: [{ name: 'working table', columns: joinedColumns, rows: joined }] },
  { title: '2. WHERE', code: "WHERE o.status = 'delivered'", text: 'WHERE removes single rows. There are no groups yet, so you cannot use SUM or COUNT here.', tables: [{ name: 'working table', columns: joinedColumns, rows: joined, marks: dimUnless(joined, (r) => r[2] === 'delivered') }] },
  { title: '3. GROUP BY', code: 'GROUP BY c.id, c.name', text: 'Rows with the same customer become one row, and SUM is calculated for each group.', tables: [{ name: 'groups', columns: ['name', 'SUM(amount)'], rows: totals }] },
  { title: '4. HAVING', code: 'HAVING SUM(o.amount) > 500', text: 'HAVING removes complete groups. It runs after GROUP BY, so it can use SUM.', tables: [{ name: 'groups', columns: ['name', 'SUM(amount)'], rows: totals, marks: dimUnless(totals, (t) => Number(t[1]) > 500) }] },
  { title: '5. SELECT', code: 'SELECT c.name, SUM(o.amount) AS total', text: 'Only now the columns are chosen and the alias "total" is created. That is why WHERE cannot use the alias, but ORDER BY can.', tables: [{ name: 'result', columns: ['name', 'total'], rows: having }] },
  { title: '6. ORDER BY and LIMIT', code: 'ORDER BY total DESC LIMIT 1', tone: 'good', text: 'At the end the rows are sorted, and LIMIT keeps the first one.', tables: [{ name: 'result', columns: ['name', 'total'], rows: [...having].sort((a, b) => Number(b[1]) - Number(a[1])).slice(0, 1) }] },
];
