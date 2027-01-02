---
title: Functional dependencies and decomposition
summary: What it means that one column decides another, how to find keys with closure, Armstrong's rules, and how to split a table without losing data or rules.
---

## What is a functional dependency? {basic}

**In one line:** `X → Y` means that X decides Y. If two rows have the same X, they must have the same Y.

**Example:** `customer_id → phone`. If two rows have customer 1, both must have the same phone. The other direction is not true for a family phone: `phone → customer_id` fails when two customers share one number.

| Type | Meaning | Example |
|---|---|---|
| **Trivial** | The right side is already in the left side | `(order_id, dish_id) → dish_id` |
| **Partial** | A part of the key decides a non-key column | `dish_id → price`, when the key is `(order_id, dish_id)` |
| **Transitive** | A non-key column decides another non-key column | `order_id → customer_id → phone` |
| **Full** | The complete key is needed | `(order_id, dish_id) → qty` |

**Say this:**

"A functional dependency, or FD, is a rule of the business written in the form of columns. I cannot prove it only by looking at the data. Maybe today every city has one restaurant, but that does not mean city decides restaurant. I have to ask what is always true.

It is important because normalization depends completely on it. When a column depends on something that is not the key, the same fact is repeated in many rows, and that is how data becomes inconsistent."

**Cross question: "How is it different from a foreign key?"** "An FD is inside one table: one column decides another. A foreign key is between two tables. But they are connected. When I use an FD to split a table, the left side of the FD becomes the primary key of the new table, and a foreign key in the old one."

## How do you find the candidate keys of a table? {intermediate}

Also asked: What is attribute closure?

**In one line:** the closure of X, written `X⁺`, is every column that X can decide, directly or in steps. If the closure has all the columns, X is a super key. If you also cannot remove anything from X, it is a candidate key.

```widget
db-closure
```

**Do it by hand in the interview:**

Take `R(order_id, dish_id, qty, dish, price, customer_id, phone)` and the rules from the widget.

1. **Find the columns that are never on the right side** of any rule. Here they are `order_id` and `dish_id`. Nothing decides them, so every key must have both.
2. **Calculate their closure.** `{order_id, dish_id}` → add `qty` → add `dish`, `price` → add `customer_id` → add `phone`. All seven columns are there, so it is a super key.
3. **Try to remove one.** `{order_id}⁺` gives only `customer_id` and `phone`. `{dish_id}⁺` gives only `dish` and `price`. Neither is enough, so `(order_id, dish_id)` is the candidate key.

**Why step 1 is useful:** it saves you from testing every combination. If the closure of these columns is already complete, then it is the only candidate key and you can stop.

**A follow-up trap:** `R(A, B, C)` with `A → B`, `B → C`, `C → A`. Every column is on some right side, so step 1 gives nothing. Test each one: A, B and C are all candidate keys.

## What are Armstrong's axioms? {intermediate}

**In one line:** they are three rules for getting new dependencies from the ones you know. They give only correct results, and they can give every correct result.

| Rule | Form | Example |
|---|---|---|
| **Reflexivity** | If Y is a part of X, then `X → Y` | `(order_id, dish_id) → order_id` |
| **Augmentation** | If `X → Y`, then `XZ → YZ` | `dish_id → price`, so `(dish_id, qty) → (price, qty)` |
| **Transitivity** | If `X → Y` and `Y → Z`, then `X → Z` | `order_id → customer_id → phone`, so `order_id → phone` |

**From these you also get:**
- **Union:** `X → Y` and `X → Z`, so `X → YZ`.
- **Decomposition:** `X → YZ`, so `X → Y` and `X → Z`.

**The common mistake:** you can split the right side, but not the left side. `(order_id, dish_id) → qty` does not mean `order_id → qty`.

**How much to say:** in a job interview, the names are rarely enough and rarely needed. If they ask, give the three rules and then say, "In practice I use closure, which applies the same rules step by step."

## What is a lossless decomposition? {intermediate}

Also asked: How do you check that splitting a table is safe?

**In one line:** a decomposition is lossless when joining the small tables gives back exactly the original table. The test for two tables: the common column must be a key in at least one of them.

**A bad split, so you can see the problem:**

```
orders                      split into            joined again on city
id   customer  city         (id, city)            id   customer  city
101  Asha      Pune         (customer, city)      101  Asha      Pune
105  Meera     Pune                               101  Meera     Pune   ← never happened
                                                  105  Asha      Pune   ← never happened
                                                  105  Meera     Pune
```

There are two rows at the start and four rows after the join. This is the strange part: it is called "lossy", but you get **more** rows. What is lost is the information about who placed which order.

**Why it failed:** the common column is `city`, and city is not a key in any of the two tables.

**The good split:** `(id, customer_id)` and `(customer_id, name, city)`. The common column `customer_id` is the key of the second table. So each order matches only one customer, and no extra rows can come.

**Say this:** "When I split a table, I check the common column. It must be the primary key on one side. If it is, the join is safe."

## What is a dependency preserving decomposition? {advanced}

**In one line:** after the split, each original rule can still be checked inside one table, without a join.

**Why it matters:** the database can check a UNIQUE or a primary key only inside one table. If a rule is divided over two tables, no simple constraint can protect it.

**Example:** each delivery zone belongs to one city, and a customer has one zone in each city.

```
R(customer, city, zone)
(customer, city) → zone
zone → city
```

If you split it into `(zone, city)` and `(customer, zone)`, then the split is lossless, because zone is the key of the first table. But the rule `(customer, city) → zone` needs both tables. So a customer can now get two zones in the same city, and the database will not stop it.

| | Lossless | Dependency preserving |
|---|---|---|
| Protects | The data | The rules |
| If you break it | Wrong rows after a join | Wrong data can enter later |
| Needed? | Always | Wanted, but sometimes not possible |

**The line that connects it to the next topic:** "3NF (Third Normal Form) can always be reached with both properties. BCNF (Boyce-Codd Normal Form) is always possible in a lossless way, but sometimes you lose a dependency. That is the real reason why many designs stop at 3NF."

## What is a minimal cover, and where is it used? {advanced}

Also asked: What is a canonical cover?

**In one line:** it is the smallest set of dependencies that means the same as the original set. It has no repeated rule and no extra column. The method that creates 3NF (Third Normal Form) tables starts from it.

**Steps, with** `A → BC`, `B → C`, `AB → C`:

1. **One column on the right side.** `A → B`, `A → C`, `B → C`, `AB → C`.
2. **Remove extra columns on the left side.** In `AB → C`, the column A is extra, because `B → C` is already there. It becomes `B → C`, which is a repeat, so remove it.
3. **Remove the rules you can get from others.** `A → C` comes from `A → B → C`, so remove it.

**Result:** `A → B`, `B → C`.

**From here to tables:** make one table for each rule: `(A, B)` and `(B, C)`. If no table has a candidate key of the original table, add one more table with the key. This is called **3NF synthesis**, and it gives tables that are lossless and also dependency preserving.

**In real work:** nobody calculates this for each schema. But the thinking is the same as in a schema review: "Can I get this column from another one? Then why is it stored here?"
