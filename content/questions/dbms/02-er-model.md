---
title: Entity Relationship model
summary: Entities, attributes and relationships, cardinality, turning a diagram into tables, weak entities, hierarchies, and a full design question from start to end.
---

## What is the ER model, and why do you need it? {basic}

**In one line:** the ER (Entity Relationship) model describes data as things (entities), their details (attributes) and the connections between them (relationships). It is the plan you agree on before you create any table.

| Part | Meaning | Example | In the diagram |
|---|---|---|---|
| **Entity** | A thing you want to store | Customer, Order | Rectangle |
| **Attribute** | A detail of that thing | name, city | Oval |
| **Relationship** | How two things are connected | Customer *places* Order | Diamond |
| **Key attribute** | It identifies one entity | order id | Underlined oval |

**Types of attributes that get asked:**

- **Simple or composite:** `amount` is one value. `address` can be divided into street, city and PIN code.
- **Single-valued or multi-valued:** one date of birth, but many phone numbers. A multi-valued attribute becomes its own table.
- **Stored or derived:** date of birth is stored. Age is derived from it, so you do not store age, because it becomes wrong next year.

**Say this:**

"Before creating tables, I find the main things in the requirement and how they are connected. For 'a customer places orders from a restaurant', the nouns, customer, order and restaurant, are my entities. The verb, places, is a relationship. It is a cheap step, because changing a diagram takes a minute, but changing a table with a million rows is real work."

## What are cardinality and participation? {basic}

Also asked: Explain one-to-one, one-to-many and many-to-many with examples.

**In one line:** cardinality says the maximum: how many entities can be connected on each side. Participation says the minimum: is the connection required or optional.

```widget
db-cardinality
```

**Participation decides whether the foreign key can be NULL:**

- **Total (required):** every order must have a restaurant, so `restaurant_id NOT NULL`.
- **Partial (optional):** an order can be from a guest, so `customer_id` can be NULL.

**How to find the cardinality:** ask the question from both sides. "Can one customer have many orders? Yes. Can one order have many customers? No." So it is one-to-many. If both answers are yes, it is many-to-many.

**Cross question: "Why not store a list of dish ids inside the order?"** "The database cannot put a foreign key on each value in a list, so wrong ids can come in. I also have no place for the quantity. And 'which orders have this dish?' becomes a slow query. A separate table solves all three."

## How do you convert an ER diagram into tables? {intermediate}

**In one line:** each entity becomes a table, each one-to-many relationship becomes a foreign key on the "many" side, and each many-to-many relationship becomes its own table.

| In the diagram | In the tables |
|---|---|
| Entity | Table with a primary key |
| Composite attribute | Separate columns: `street`, `city`, `pin_code` |
| Multi-valued attribute | New table: `customer_phones(customer_id, phone)` |
| Derived attribute | Do not store it, calculate it |
| 1 to 1 | Foreign key with `UNIQUE` on one side |
| 1 to N | Foreign key on the N side |
| M to N | New table with both foreign keys |
| Attribute of a relationship | Column in that new table, like `qty` |
| Weak entity | Table whose key includes the key of its owner |

```sql
CREATE TABLE orders (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id   bigint REFERENCES customers (id),               -- optional: guest order
  restaurant_id bigint NOT NULL REFERENCES restaurants (id),    -- required
  status        text   NOT NULL DEFAULT 'placed'
);

CREATE TABLE order_items (                                      -- M to N: order and dish
  order_id bigint REFERENCES orders (id) ON DELETE CASCADE,
  dish_id  bigint REFERENCES dishes (id),
  qty      int NOT NULL CHECK (qty > 0),
  PRIMARY KEY (order_id, dish_id)
);
```

**Cross question: "In a one-to-one relation, on which side do you put the foreign key?"** "On the optional side. Every wallet has a customer, but not every customer has a wallet. So `customer_id` goes in `wallets`, and there are no NULL values. If both sides are always required and always read together, I would think about keeping them in one table."

## What is a weak entity? {intermediate}

**In one line:** a weak entity cannot be identified by its own attributes. It needs the key of its owner entity, and it cannot exist without that owner.

**Example:** the lines on a bill have numbers 1, 2, 3. "Line 2" means nothing alone, because every bill has a line 2. "Line 2 of order 101" is clear. So the key is `(order_id, line_no)`. Here `line_no` is called a **partial key**.

```sql
CREATE TABLE bill_lines (
  order_id bigint REFERENCES orders (id) ON DELETE CASCADE,
  line_no  int,
  note     text,
  PRIMARY KEY (order_id, line_no)
);
```

**Two things follow from this:** the owner's key is a part of the primary key, and `ON DELETE CASCADE` is natural, because a bill line has no meaning when the order is gone.

**Cross question: "If I add an `id` column to it, is it still weak?"** This one checks if you really understand. "In the table it now has its own key. But in the meaning of the business it still depends on the order. So I would still keep `order_id NOT NULL`, a UNIQUE constraint on `(order_id, line_no)`, and the cascade."

## How do you store a hierarchy, like different types of users? {advanced}

Also asked: What are generalization and specialization? / How do you map inheritance to tables?

**In one line:** generalization takes the common part of several entities into one parent. Specialization divides one entity into subtypes. In tables there are three ways to store it, and the choice depends on how different the subtypes are and how you query them.

**Example:** customers and riders are both users. Both have a name and a phone. Only a rider has a vehicle number.

| Way | Tables | Good | Bad |
|---|---|---|---|
| **One table** | `users(id, type, name, phone, vehicle_no)` | Simple, no joins | Many NULLs. The rule "a rider must have a vehicle" needs a CHECK |
| **Parent and child tables** | `users(id, name, phone)`, `riders(user_id, vehicle_no NOT NULL)` | Clean, strong rules | One join to get a full rider |
| **A table for each type** | `customers(...)`, `riders(...)` | Fast for one type | "Find any user by phone" must search in all tables, and one phone can be in two tables |

**Say this:**

"I start by asking how different the types are. If there are only one or two extra columns, I use one table with a type column and a CHECK constraint. If each type has many own columns or own relations, I use a parent table and a child table with the same primary key. I avoid separate tables when other tables need to point to 'any user', because a foreign key can point to only one table."

```sql
ALTER TABLE users ADD CONSTRAINT rider_has_vehicle
  CHECK (type <> 'rider' OR vehicle_no IS NOT NULL);
```

## Design the database for a food delivery app {advanced}

Also asked: Design the schema for an e-commerce site. / Design the schema for a booking system.

**In one line:** ask for the main actions first, find entities and relationships from them, write the tables with keys and constraints, and then check your tables with real queries.

**Follow the same steps every time:**

1. **Requirements.** "A customer orders many dishes from one restaurant. A rider delivers it. The price of a dish can change later."
2. **Entities.** Customer, restaurant, dish, order, rider.
3. **Relationships.** Restaurant 1 to N dishes. Customer 1 to N orders. Order M to N dishes, with a quantity. Rider 1 to N orders.
4. **Tables.**

```
customers ──1:N── orders ──1:N── order_items ──N:1── dishes ──N:1── restaurants
                    │                                                  │
riders ─────1:N─────┘                    orders ──N:1──────────────────┘
```

5. **Decisions that show depth.** Say these without waiting for the question:
   - **Copy the price into `order_items.unit_price`.** If the restaurant changes the price tomorrow, the old bill must not change. This is not duplicate data. "Price of the dish today" and "price the customer paid" are two different facts.
   - **Store money as `numeric` or as integer paise, never as float,** because float cannot store 0.1 exactly.
   - **A UNIQUE rule instead of an application check,** for example one active order for each rider: `CREATE UNIQUE INDEX ON orders (rider_id) WHERE status = 'on_the_way'`.
6. **Check with queries.** "Last 20 orders of a customer" needs an index on `(customer_id, created_at DESC)`. "Sales of today for a restaurant" needs one on `(restaurant_id, created_at)`.

**What the interviewer is looking for:** not the number of tables. They want to see that you ask before drawing, that you put the rules in the database, and that you think about the queries.

Go deeper: [ER model and relational schema](/fundamentals/er-model-and-relational-schema).
