# DBMS and SQL: map of this track
<!-- mins: 4 | tags: dbms, overview -->

Almost every backend interview touches databases. Sometimes it is a direct question ("what is an index?"), sometimes a SQL query on a whiteboard, and sometimes it hides inside system design ("how would you store this, and how does it scale?").

This track builds the subject from the ground up so each idea rests on the previous one. You do not need any prior database knowledge.

## The four layers

Think of a database like a restaurant. The menu is the **data model** (what you can ask for). The order language is **SQL**. The kitchen is the **engine** (indexes, storage, transactions). The chain of branches is the **distributed** layer (replication, sharding).

```text
+-------------------------------------------------------------+
| 4. Distributed: CAP, replication, sharding, NoSQL families   |
+-------------------------------------------------------------+
| 3. Engine: indexes, query plans, transactions, locks, MVCC, |
|    WAL and recovery, storage engines (B-tree vs LSM)        |
+-------------------------------------------------------------+
| 2. SQL: SELECT, joins, GROUP BY, subqueries, window funcs   |
+-------------------------------------------------------------+
| 1. Modelling: relational model, keys, ER diagrams,          |
|    normalization                                            |
+-------------------------------------------------------------+
```

## Lesson order

1. **Modelling**: why databases exist, relational model, keys and constraints, ER modelling.
2. **SQL**: fundamentals and execution order, joins, aggregation and subqueries, window functions and CTEs, then two lessons of classic interview queries.
3. **Design quality**: normalization (1NF to BCNF) and when to denormalize.
4. **Engine internals**: indexing, query processing and join algorithms, transactions and ACID, isolation levels, concurrency control, recovery with WAL, storage engines.
5. **Beyond one machine**: NoSQL families, SQL vs NoSQL decisions, CAP and consistency models, replication, sharding.
6. **Practical**: connection pools, the N+1 problem, pagination, soft deletes, migrations.
7. **Rapid-fire** review.

## What interviewers actually test at SDE-1/SDE-2

- **SQL fluency**: can you write a correct join plus GROUP BY plus window function under time pressure, and handle NULLs?
- **Mechanism, not vocabulary**: not "what is an index" but "why does this composite index not help this query?"
- **Trade-offs**: normalized vs denormalized, SQL vs NoSQL, sync vs async replication, optimistic vs pessimistic locking.
- **Concurrency correctness**: what can go wrong when two requests update the same row at once, and how you prevent it.

## How to study this track

Read one lesson per sitting. Before reading the recall section, try to explain the core mechanism aloud in two sentences. Then answer "Check yourself" from memory. The flashcards feed spaced repetition, so you will see them again.

For SQL lessons, mentally run each query on the tiny tables shown. Being able to predict output row by row is the skill that transfers to interviews.

### Check yourself
- Name the four layers this track is organized into :: Data modelling, SQL, engine internals (indexes, transactions, storage), and distributed concerns (replication, sharding, NoSQL)
- What kind of question tests "mechanism, not vocabulary"? :: A question like "why doesn't this composite index help this query?" that needs you to reason about how the structure works
- Which skill transfers best from SQL practice to interviews? :: Predicting the output of a query row by row on small example tables

### Flashcards
- The four layers of DBMS knowledge :: Modelling, SQL, engine internals, distributed systems
- Engine-internals topics :: Indexes, query plans, transactions/ACID, isolation, locking/MVCC, WAL/recovery, storage engines
- Distributed-database topics :: CAP/consistency models, replication, sharding, NoSQL families
- Common SDE-1/2 database trade-off questions :: Normalize vs denormalize, SQL vs NoSQL, sync vs async replication, optimistic vs pessimistic locking

# Why databases, DBMS architecture and the relational model
<!-- mins: 8 | tags: dbms, relational-model -->

## The problem with plain files

Suppose you store users in `users.csv`. It works until reality arrives:

- **Two writers at once**: two processes append simultaneously and interleave half-lines. The file is now corrupt.
- **Crash mid-write**: power fails while updating a balance. The file holds half-old, half-new data.
- **Finding things**: "find user with email x" means scanning the whole file every time.
- **Consistency rules**: nothing stops an order row from pointing to a user that does not exist.
- **Access control**: the file is all-or-nothing; you cannot let the analytics team read only some columns.

A **database management system (DBMS)** is software that solves exactly these problems: concurrent access, crash safety, fast lookup, integrity rules, and security, behind a declarative query language.

## Analogy

A file is a notebook on a shared desk. A DBMS is a librarian: you ask for "all books by Knuth published after 1990" and the librarian decides how to find them, makes sure two people do not scribble on the same page at once, and keeps a journal so nothing is lost if the lights go out.

## DBMS architecture overview

```text
 Client (app, psql)
      |  SQL text
      v
+----------------------------+
| Query processor            |
|  parser -> rewriter ->     |
|  optimizer -> executor     |
+----------------------------+
| Transaction manager        |  locks / MVCC, isolation
| Recovery manager           |  write-ahead log (WAL)
+----------------------------+
| Buffer pool (page cache)   |  hot pages kept in RAM
+----------------------------+
| Storage manager            |  data files, index files
+----------------------------+
      |
     Disk / SSD
```

- **Parser** checks syntax and resolves table/column names.
- **Optimizer** picks a plan: which index, which join order, which join algorithm.
- **Executor** runs the plan, pulling rows through operators.
- **Buffer pool** caches fixed-size pages (typically 8 KB in Postgres, 16 KB in InnoDB) so most reads avoid disk.
- **Transaction and recovery managers** give you ACID (covered later).

The key idea is **data independence**. You change indexes or storage layout and your SQL does not change. That separation is called physical data independence; changing the logical schema without breaking applications (for example via views) is logical data independence.

## The relational model

Proposed by E. F. Codd in 1970. Data lives in **relations**, which we call tables.

| Formal term | Everyday term |
|---|---|
| Relation | Table |
| Tuple | Row |
| Attribute | Column |
| Domain | Allowed type/values of a column |
| Degree | Number of columns |
| Cardinality | Number of rows |
| Schema | Table name + columns + types + constraints |
| Instance | The actual rows at a moment |

Example schema and instance:

```sql
CREATE TABLE employee (
  emp_id   INT PRIMARY KEY,
  name     VARCHAR(100) NOT NULL,
  dept_id  INT,
  salary   NUMERIC(10,2)
);
```

```text
emp_id | name  | dept_id | salary
-------+-------+---------+-------
1      | Asha  | 10      | 90000
2      | Ravi  | 20      | 75000
3      | Meera | 10      | 82000
```

Degree is 4, cardinality is 3.

## Properties of a relation (in theory)

- Rows are **unordered**. There is no "first row" unless you `ORDER BY`.
- Columns are **unordered** in theory (SQL does keep a declared order for `SELECT *`).
- Each cell holds an **atomic** value (this is 1NF, later).
- No duplicate tuples in a pure relation. **SQL tables are bags (multisets)**: they allow duplicates unless a key prevents it. This is why `DISTINCT` exists.

## Three schema levels

1. **External (view) level**: what a particular user or app sees, for example a view hiding salaries.
2. **Conceptual (logical) level**: all tables, columns, constraints.
3. **Internal (physical) level**: files, pages, indexes, compression.

## Common pitfalls

- Assuming rows come back in insertion order. Without `ORDER BY`, the order is whatever the plan produces and can change between runs.
- Confusing "cardinality of a table" (row count) with "cardinality of a relationship" (1:1, 1:N, M:N) or "cardinality of a column" (number of distinct values). Same word, three meanings.

### Interview angle

"Why not just use files?" Answer with the five problems: concurrency, crash recovery, efficient querying, integrity, security. Then mention that a DBMS gives these through transactions, WAL, indexes, constraints, and permissions. Follow-up might be "what is data independence?" Give the physical vs logical distinction.

### Check yourself
- List five problems a DBMS solves that plain files do not :: Concurrent access, crash safety, efficient lookup, integrity constraints, access control
- What does the optimizer do? :: Chooses an execution plan: access paths (index vs scan), join order, and join algorithms, based on cost estimates
- Are SQL tables sets or bags? :: Bags (multisets): duplicates are allowed unless a key or unique constraint prevents them
- What is physical data independence? :: Changing storage details (indexes, file layout) without changing queries or the logical schema
- Is row order guaranteed without ORDER BY? :: No; order depends on the chosen plan and may change between executions

### Flashcards
- Tuple / attribute / relation :: Row / column / table
- Degree vs cardinality of a table :: Degree = number of columns; cardinality = number of rows
- Schema vs instance :: Schema is the structure (columns, types, constraints); instance is the data at a point in time
- Buffer pool :: In-memory cache of fixed-size disk pages managed by the DBMS
- Three schema levels :: External (views), conceptual (logical tables), internal (physical storage)
- Logical data independence :: Changing the logical schema without breaking applications, e.g. via views
- Who proposed the relational model? :: E. F. Codd, 1970

# Keys and constraints
<!-- mins: 9 | tags: dbms, keys, constraints -->

## Why keys exist

A table is useless if you cannot point at exactly one row. "Update Ravi's salary" fails if there are two Ravis. A **key** is a set of columns whose values uniquely identify a row. Keys are also how tables reference each other.

Analogy: in a country, a name is not unique, but a passport number is. Name plus date of birth plus city is probably unique too, but clumsy.

## The key family, precisely

Use this table:

```text
student(roll_no, email, aadhaar, name, phone)
```

Assume `roll_no`, `email`, and `aadhaar` are each unique.

- **Super key**: any set of columns that uniquely identifies rows. `{roll_no}`, `{roll_no, name}`, `{email, phone}`, and the set of all columns are all super keys. Adding columns to a super key keeps it a super key.
- **Candidate key**: a **minimal** super key: remove any column and it stops being unique. Here: `{roll_no}`, `{email}`, `{aadhaar}`.
- **Primary key (PK)**: the one candidate key you choose as the main identifier. It must be unique and NOT NULL. One per table.
- **Alternate key**: candidate keys you did not choose as PK (`email`, `aadhaar`). Usually enforced with `UNIQUE`.
- **Composite key**: a key made of more than one column, e.g. `(order_id, line_no)` in an order-items table.
- **Foreign key (FK)**: a column (or set) in one table that refers to a candidate key (usually the PK) of another table.

```text
All column sets
  ⊇ Super keys
      ⊇ Candidate keys (minimal)
          = Primary key (one chosen) + Alternate keys (the rest)
```

## Surrogate vs natural keys

- **Natural key**: comes from the real world (email, ISBN, PAN number).
- **Surrogate key**: system-generated with no business meaning (auto-increment `id`, UUID).

Prefer surrogate PKs in most OLTP schemas because natural keys **change** (people change emails), can be **long** (every index and FK copies the PK), and sometimes turn out **not unique** after all. Keep the natural key as a `UNIQUE` alternate key so you still enforce the business rule.

Auto-increment vs UUID: auto-increment is compact and inserts in order (good for B-tree locality) but leaks row counts and needs a central generator. Random UUIDv4 is globally unique without coordination but inserts at random positions in the index, causing page splits. Time-ordered IDs (UUIDv7, Snowflake IDs) get both benefits.

## Constraints

Constraints are rules the DBMS enforces on every write.

```sql
CREATE TABLE customer (
  id     BIGINT PRIMARY KEY,
  email  VARCHAR(255) NOT NULL UNIQUE,
  age    INT CHECK (age >= 18),
  status VARCHAR(10) DEFAULT 'active'
);

CREATE TABLE orders (
  id          BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL,
  amount      NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  FOREIGN KEY (customer_id) REFERENCES customer(id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
);
```

| Constraint | Enforces |
|---|---|
| `NOT NULL` | Column must have a value |
| `UNIQUE` | No two rows share the value (NULLs usually allowed, multiple NULLs allowed in most DBs) |
| `PRIMARY KEY` | `UNIQUE` + `NOT NULL`, one per table |
| `CHECK` | Boolean condition on the row |
| `FOREIGN KEY` | Value must exist in the referenced table (or be NULL) |
| `DEFAULT` | Value used when none is supplied |

## Referential integrity

**Referential integrity** means every non-NULL FK value matches an existing referenced key. It can be broken two ways: inserting an order with a non-existent `customer_id`, or deleting a customer who still has orders. The FK action decides what happens on delete/update of the parent:

- `RESTRICT` / `NO ACTION`: reject the parent delete (NO ACTION may defer the check to end of statement or transaction).
- `CASCADE`: delete (or update) the child rows too.
- `SET NULL`: set the child FK to NULL.
- `SET DEFAULT`: set the child FK to its default.

Worked example: customer 7 has 3 orders. `DELETE FROM customer WHERE id = 7;`
- With `RESTRICT`: error, nothing deleted.
- With `CASCADE`: customer and its 3 orders deleted.
- With `SET NULL`: customer deleted; 3 orders now have `customer_id = NULL` (fails here because the column is `NOT NULL`).

## Entity integrity

The PK cannot be NULL. Otherwise you could not identify the row. That is **entity integrity**; referential integrity is about FKs.

## Pitfalls

- "A table can have multiple primary keys." No. One PK, which can be **composite** (multiple columns).
- `UNIQUE` columns in most databases allow multiple NULLs, because NULL is not equal to NULL. SQL Server is the notable exception (allows only one NULL in a unique constraint by default).
- FKs are not automatically indexed in Postgres. Deleting a parent then scans the child table to check references. Index your FK columns.
- Many large companies drop FK constraints at scale (sharded tables, bulk loads) and enforce integrity in the application. Know that this is a trade-off, not a best practice.

### Interview angle

Classic question: "difference between primary key and unique key." Answer: PK is NOT NULL and one per table, and in InnoDB it is the clustered index; UNIQUE allows NULL(s) and you can have many. Follow-up: "surrogate or natural key?" Give the change/size/uniqueness argument and mention keeping the natural key as UNIQUE.

### Check yourself
- Difference between super key and candidate key? :: A candidate key is a minimal super key: no column can be removed without losing uniqueness
- Primary key vs unique key? :: PK: one per table, NOT NULL, often the clustered index. UNIQUE: many allowed, NULLs allowed
- Why prefer a surrogate primary key? :: Natural keys can change, can be long (copied into every index/FK), and may not be truly unique
- What does ON DELETE CASCADE do? :: Deleting a parent row automatically deletes child rows that reference it
- What is referential integrity? :: Every non-NULL foreign key value must match an existing key in the referenced table

### Flashcards
- Super key :: Any set of columns that uniquely identifies each row
- Candidate key :: Minimal super key
- Alternate key :: A candidate key not chosen as the primary key
- Composite key :: A key consisting of two or more columns
- Foreign key :: Column(s) referencing a candidate key (usually PK) of another table
- Entity integrity :: Primary key columns can never be NULL
- FK actions on parent delete :: RESTRICT/NO ACTION, CASCADE, SET NULL, SET DEFAULT
- Random UUID PK downside :: Inserts land at random index positions, causing page splits and poor cache locality

# ER modelling and converting to tables
<!-- mins: 10 | tags: dbms, er-model, schema-design -->

## Why model first

Before writing `CREATE TABLE`, you need to know what things exist and how they relate. The **Entity-Relationship (ER) model** is a whiteboard notation for that. In interviews, "design the schema for X" is really an ER modelling exercise followed by conversion to tables.

## Building blocks

- **Entity**: a thing you store data about (Customer, Product). An **entity set** is all such things.
- **Attribute**: a property. Kinds:
  - Simple vs **composite** (address = street + city + pin).
  - Single-valued vs **multivalued** (a customer's several phone numbers).
  - **Derived** (age from date of birth; not stored).
  - **Key attribute** (underlined in diagrams).
- **Relationship**: an association between entities (Customer *places* Order). Relationships can have attributes too (quantity on "Order contains Product").

## Cardinality and participation

**Cardinality** is how many of B one A can relate to:

- **1:1**: a user has one profile.
- **1:N**: a customer places many orders; an order belongs to one customer.
- **M:N**: an order contains many products; a product appears in many orders.

**Participation**:
- **Total** (mandatory): every order must have a customer (double line in Chen notation).
- **Partial** (optional): a customer may have zero orders.

Crow's-foot notation (common in industry):

```text
Customer ||----o< Order       one customer, zero-or-many orders
Order    >|----|| Customer    each order exactly one customer
```

## Weak entities

A **weak entity** cannot be identified by its own attributes alone; it depends on an **owner (identifying) entity**. Example: `OrderItem` line number 1 is only meaningful within a specific order. Its key is the owner's key plus a **partial key** (discriminator): `(order_id, line_no)`. Weak entities always have total participation in the identifying relationship, and deleting the owner usually cascades.

## Conversion rules (memorize these)

1. **Strong entity** → table; simple attributes → columns; key → PK.
2. **Composite attribute** → flatten into columns (`street`, `city`, `pin`).
3. **Multivalued attribute** → separate table `(owner_id, value)` with composite PK.
4. **Derived attribute** → usually not stored (compute it), unless for performance.
5. **1:N relationship** → put FK on the **N side** (order gets `customer_id`).
6. **1:1 relationship** → FK on either side with a `UNIQUE` constraint; put it on the side with total participation to avoid NULLs. Or merge the tables.
7. **M:N relationship** → **junction (bridge) table** with both FKs; PK is the pair (or a surrogate plus a UNIQUE on the pair). Relationship attributes become columns here.
8. **Weak entity** → table whose PK = owner PK + partial key, FK to owner with `ON DELETE CASCADE`.

## Worked example: e-commerce

Requirements: customers have multiple addresses and multiple phone numbers. Customers place orders; an order ships to one address. Orders contain products with quantity and price at purchase time. Products belong to one category. Customers can review products (one review per customer per product).

ER sketch:

```text
Customer 1 ---- N Address
Customer 1 ---- N Order
Address  1 ---- N Order          (ship-to)
Order    M ---- N Product        via OrderItem (qty, unit_price)
Category 1 ---- N Product
Customer M ---- N Product        via Review (rating, text)
Customer: multivalued attribute phone
```

Tables:

```sql
CREATE TABLE customer (
  id BIGINT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE customer_phone (            -- multivalued attribute
  customer_id BIGINT REFERENCES customer(id) ON DELETE CASCADE,
  phone VARCHAR(20),
  PRIMARY KEY (customer_id, phone)
);

CREATE TABLE address (
  id BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customer(id),
  street VARCHAR(200), city VARCHAR(100), pin VARCHAR(10)
);

CREATE TABLE category (
  id INT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE product (
  id BIGINT PRIMARY KEY,
  category_id INT NOT NULL REFERENCES category(id),
  name VARCHAR(200) NOT NULL,
  price NUMERIC(10,2) NOT NULL
);

CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customer(id),
  ship_address_id BIGINT NOT NULL REFERENCES address(id),
  created_at TIMESTAMP NOT NULL
);

CREATE TABLE order_item (                -- M:N junction, also weak-entity style
  order_id BIGINT REFERENCES orders(id) ON DELETE CASCADE,
  line_no INT,
  product_id BIGINT NOT NULL REFERENCES product(id),
  qty INT NOT NULL CHECK (qty > 0),
  unit_price NUMERIC(10,2) NOT NULL,     -- price at purchase time
  PRIMARY KEY (order_id, line_no)
);

CREATE TABLE review (
  customer_id BIGINT REFERENCES customer(id),
  product_id BIGINT REFERENCES product(id),
  rating INT CHECK (rating BETWEEN 1 AND 5),
  body TEXT,
  PRIMARY KEY (customer_id, product_id)  -- one review per pair
);
```

Notice `order_item.unit_price`. It looks redundant with `product.price`, but it is not: it records a historical fact (price when bought). Product price can change later. This is a frequent interview follow-up.

## Specialization and generalization (brief)

An `is-a` hierarchy: `Payment` specializes into `CardPayment` and `UpiPayment`. Three mappings:
- **Single table** with a type column and nullable subtype columns (simple, fast, many NULLs).
- **Table per subtype** joined to a parent table by shared PK (normalized, needs joins).
- **Table per concrete class** (no parent table; querying "all payments" needs UNION).

## Pitfalls

- Putting the FK on the "1" side of a 1:N relationship. That forces a list into one cell.
- Storing M:N as comma-separated IDs in a column. It breaks 1NF, cannot be indexed or FK-checked properly.
- Forgetting the uniqueness rule in the junction table, allowing duplicate reviews.

### Interview angle

"Design the schema for an e-commerce / library / ride-hailing app." Narrate: entities, relationships with cardinality, then tables with PK/FK, then indexes for the main queries. Interviewers check that M:N becomes a junction table, that you capture historical values (price at purchase), and that constraints encode business rules (one review per customer-product).

### Check yourself
- How do you convert an M:N relationship to tables? :: Create a junction table with FKs to both sides; PK is the pair (or surrogate + UNIQUE pair); relationship attributes go there
- Where does the FK go in a 1:N relationship? :: On the N (many) side
- What is a weak entity and what is its key? :: An entity not identifiable on its own; key = owner's PK + partial key (discriminator)
- How is a multivalued attribute mapped? :: To a separate table (owner_id, value) with a composite PK
- Why store unit_price in order_item when product has price? :: It records the historical price at purchase; product price can change later

### Flashcards
- Total vs partial participation :: Total = every entity must participate (mandatory); partial = optional
- 1:1 relationship mapping :: FK with UNIQUE on one side (prefer the total-participation side), or merge tables
- Derived attribute :: Computed from other attributes (age from DOB); usually not stored
- Junction (bridge) table :: Table resolving an M:N relationship, holding FKs to both entities
- Three inheritance mappings :: Single table with type column, table per subtype, table per concrete class
- Anti-pattern for M:N :: Comma-separated IDs in one column: breaks 1NF, no FK, no index use

# SQL fundamentals and logical execution order
<!-- mins: 9 | tags: sql, basics -->

## Why SQL looks the way it does

SQL is **declarative**: you describe *what* result you want, and the optimizer decides *how* to get it. This is why the same query can be fast one day and slow the next (the plan changed), and why understanding the *logical* order of evaluation matters more than memorizing syntax.

## The four sub-languages

| Group | Purpose | Commands |
|---|---|---|
| **DDL** (Data Definition) | Define structure | `CREATE`, `ALTER`, `DROP`, `TRUNCATE`, `RENAME` |
| **DML** (Data Manipulation) | Read/change rows | `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `MERGE` |
| **DCL** (Data Control) | Permissions | `GRANT`, `REVOKE` |
| **TCL** (Transaction Control) | Transaction boundaries | `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

Some texts split out **DQL** (just `SELECT`).

## DELETE vs TRUNCATE vs DROP

A classic question.

- `DELETE FROM t WHERE ...`: DML, removes chosen rows one by one, fires row triggers, fully logged, can be rolled back, does not reset identity counters (in most DBs).
- `TRUNCATE TABLE t`: DDL, removes **all** rows by deallocating pages, minimal logging, much faster, no `WHERE`, resets identity, no row triggers. In MySQL it implicitly commits and cannot be rolled back; in Postgres and SQL Server it is transactional and can be rolled back.
- `DROP TABLE t`: removes the table itself (structure, data, indexes, constraints).

## SELECT anatomy

```sql
SELECT   d.name, COUNT(*) AS headcount        -- 5
FROM     employee e                            -- 1
JOIN     department d ON d.id = e.dept_id      -- 1
WHERE    e.salary > 50000                      -- 2
GROUP BY d.name                                -- 3
HAVING   COUNT(*) >= 2                         -- 4
ORDER BY headcount DESC                        -- 6
LIMIT    5;                                    -- 7
```

## Logical execution order

The clauses are *written* in one order but *logically evaluated* in another:

```text
1. FROM / JOIN   build the working set of rows (cartesian product filtered by ON)
2. WHERE         filter individual rows
3. GROUP BY      collapse rows into groups
4. HAVING        filter groups
5. SELECT        compute output expressions, aliases; then DISTINCT
6. ORDER BY      sort
7. LIMIT/OFFSET  take a slice
```

(Window functions are computed during step 5, after HAVING; this matters in the window functions lesson.)

The optimizer may physically reorder things (push filters down into joins, use an index to avoid sorting), but the **result must be as if** this order was followed.

## Consequences you must know

1. **You cannot use a SELECT alias in WHERE**, because WHERE runs before SELECT.

```sql
-- Error in standard SQL / Postgres:
SELECT salary * 12 AS annual FROM employee WHERE annual > 1000000;
-- Fix: repeat the expression, or wrap in a subquery/CTE.
SELECT * FROM (SELECT salary * 12 AS annual FROM employee) t
WHERE annual > 1000000;
```

2. **You can use a SELECT alias in ORDER BY**, because ORDER BY runs after SELECT.

3. **Aggregates are not allowed in WHERE.** `WHERE COUNT(*) > 2` is an error; that is what HAVING is for.

4. **WHERE vs HAVING**: WHERE filters rows before grouping (cheaper, can use indexes); HAVING filters groups after aggregation. Put non-aggregate conditions in WHERE.

5. **Every non-aggregated column in SELECT must appear in GROUP BY** (or be functionally dependent on it). MySQL with `ONLY_FULL_GROUP_BY` disabled used to allow this and return an arbitrary value; never rely on that.

## Worked example

```text
employee
id | name  | dept | salary
1  | Asha  | Eng  | 90
2  | Ravi  | Eng  | 40
3  | Meera | Eng  | 70
4  | John  | HR   | 60
5  | Lina  | HR   | 30
6  | Omar  | Ops  | 80
```

```sql
SELECT dept, COUNT(*) AS n, AVG(salary) AS avg_sal
FROM employee
WHERE salary >= 50
GROUP BY dept
HAVING COUNT(*) >= 2
ORDER BY avg_sal DESC;
```

Step by step:
- WHERE keeps Asha 90, Meera 70, John 60, Omar 80 (drops Ravi 40, Lina 30).
- GROUP BY: Eng {90, 70}, HR {60}, Ops {80}.
- HAVING count >= 2: only Eng survives.
- SELECT: `Eng | 2 | 80`.

If you moved `salary >= 50` into HAVING you would get an error (salary is not grouped). If you dropped the WHERE, HR would have 2 rows and appear too.

## Other everyday syntax

- `DISTINCT` removes duplicate output rows (applies to the whole row, not one column).
- `LIKE 'A%'` prefix match (can use an index); `LIKE '%A'` cannot use a normal B-tree index.
- `BETWEEN a AND b` is inclusive on both ends.
- `IN (list)`, `IS NULL`, `COALESCE(x, default)`, `CASE WHEN ... THEN ... ELSE ... END`.
- `UNION` removes duplicates (needs a sort/hash); `UNION ALL` keeps them and is cheaper. Use `UNION ALL` unless you need deduplication.

## Pitfalls

- `LIMIT` without `ORDER BY` returns an arbitrary set of rows.
- `WHERE col = NULL` never matches; use `IS NULL` (details in the aggregation lesson).
- `COUNT(col)` skips NULLs; `COUNT(*)` counts rows.

### Interview angle

"What is the order of execution of a SQL query?" is extremely common. Recite FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT, then immediately give a consequence (alias not usable in WHERE). That shows understanding, not memorization. Expect "DELETE vs TRUNCATE vs DROP" and "WHERE vs HAVING" as follow-ups.

### Check yourself
- State the logical execution order of a SELECT :: FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT (then DISTINCT), ORDER BY, LIMIT
- Why can't you use a SELECT alias in WHERE? :: WHERE is evaluated before SELECT, so the alias does not exist yet
- WHERE vs HAVING? :: WHERE filters rows before grouping; HAVING filters groups after aggregation and can use aggregates
- DELETE vs TRUNCATE? :: DELETE is row-by-row DML with WHERE, triggers, full logging; TRUNCATE is DDL that deallocates all rows fast, resets identity, no WHERE
- UNION vs UNION ALL? :: UNION deduplicates (extra sort/hash work); UNION ALL keeps all rows and is cheaper

### Flashcards
- DDL commands :: CREATE, ALTER, DROP, TRUNCATE, RENAME
- DML commands :: SELECT, INSERT, UPDATE, DELETE, MERGE
- DCL commands :: GRANT, REVOKE
- TCL commands :: BEGIN, COMMIT, ROLLBACK, SAVEPOINT
- Can ORDER BY use a SELECT alias? :: Yes, ORDER BY is evaluated after SELECT
- Is TRUNCATE rollback-able? :: In Postgres and SQL Server yes (transactional); in MySQL no (implicit commit)
- BETWEEN boundaries :: Inclusive on both ends
- Declarative language meaning :: You state what result you want; the optimizer decides how

# Joins
<!-- mins: 10 | tags: sql, joins -->

## Why joins exist

Normalization splits data across tables (employees in one, departments in another). A **join** stitches them back together for a query. Conceptually every join starts as a **cartesian product** (every row of A paired with every row of B) and then keeps the pairs satisfying the `ON` condition.

## The tables we will use

```text
emp                         dept
id | name  | dept_id | mgr   id | name
1  | Asha  | 10      | NULL  10 | Eng
2  | Ravi  | 10      | 1     20 | HR
3  | Meera | 20      | 1     30 | Ops
4  | John  | NULL    | 2
```

Note: John has no department; Ops has no employees.

## INNER JOIN

Only matching pairs.

```sql
SELECT e.name, d.name AS dept
FROM emp e JOIN dept d ON e.dept_id = d.id;
```

```text
Asha  | Eng
Ravi  | Eng
Meera | HR
```

John (NULL dept) and Ops (no employees) vanish.

## LEFT (OUTER) JOIN

All rows from the left table; right columns NULL where no match.

```sql
SELECT e.name, d.name AS dept
FROM emp e LEFT JOIN dept d ON e.dept_id = d.id;
```

```text
Asha  | Eng
Ravi  | Eng
Meera | HR
John  | NULL
```

## RIGHT JOIN

Mirror image: all rows from the right table. `A RIGHT JOIN B` equals `B LEFT JOIN A`. Most teams write only LEFT joins for readability.

```text
Asha  | Eng
Ravi  | Eng
Meera | HR
NULL  | Ops
```

## FULL OUTER JOIN

All rows from both sides; NULLs fill gaps. Result: the 3 matches plus `John | NULL` plus `NULL | Ops`. MySQL has no FULL JOIN; emulate with `LEFT JOIN ... UNION ... RIGHT JOIN` (or LEFT JOIN UNION ALL an anti-join).

## CROSS JOIN

Cartesian product, no condition: 4 employees times 3 departments = 12 rows. Useful for generating combinations (all sizes times all colours, all dates times all stores).

## SELF JOIN

A table joined to itself with aliases. Employee with manager name:

```sql
SELECT e.name AS emp, m.name AS manager
FROM emp e LEFT JOIN emp m ON e.mgr = m.id;
```

```text
Asha  | NULL
Ravi  | Asha
Meera | Asha
John  | Ravi
```

## Semi join: "rows of A that have a match in B"

Return each left row **at most once** if any match exists. SQL spells it with `EXISTS` or `IN`:

```sql
-- Departments that have at least one employee
SELECT d.name FROM dept d
WHERE EXISTS (SELECT 1 FROM emp e WHERE e.dept_id = d.id);
-- Eng, HR
```

Writing it as an INNER JOIN would return Eng twice (two employees), forcing a `DISTINCT`.

## Anti join: "rows of A with no match in B"

```sql
-- Departments with no employees
SELECT d.name FROM dept d
WHERE NOT EXISTS (SELECT 1 FROM emp e WHERE e.dept_id = d.id);

-- Equivalent LEFT JOIN / IS NULL pattern
SELECT d.name FROM dept d
LEFT JOIN emp e ON e.dept_id = d.id
WHERE e.id IS NULL;
-- Ops
```

Avoid `NOT IN` for anti joins when the subquery column can be NULL:

```sql
SELECT d.name FROM dept d
WHERE d.id NOT IN (SELECT dept_id FROM emp);
-- returns ZERO rows, because emp.dept_id contains NULL
```

Why: `30 NOT IN (10, 10, 20, NULL)` means `30<>10 AND 30<>10 AND 30<>20 AND 30<>NULL`. The last term is UNKNOWN, so the whole AND is UNKNOWN, never TRUE. This is the most famous SQL NULL trap.

## The ON vs WHERE trap in outer joins

```sql
-- A: filter in ON
SELECT e.name, d.name FROM emp e
LEFT JOIN dept d ON e.dept_id = d.id AND d.name = 'Eng';

-- B: filter in WHERE
SELECT e.name, d.name FROM emp e
LEFT JOIN dept d ON e.dept_id = d.id
WHERE d.name = 'Eng';
```

- A keeps **all 4 employees**; only Asha and Ravi get `Eng`, Meera and John get NULL.
- B returns only Asha and Ravi. The WHERE removes rows where `d.name` is NULL, silently turning the LEFT JOIN into an INNER JOIN.

Rule: conditions on the **right** table of a LEFT JOIN belong in ON if you want to keep unmatched left rows.

## Join with duplicates multiplies rows

If a key appears 2 times on the left and 3 times on the right, the join yields 6 rows for that key. This "fan-out" is why `SUM` after joining two child tables (orders and payments, both per customer) gives inflated totals. Fix: aggregate each child table first, then join the aggregates.

## Other forms

- `NATURAL JOIN` joins on all same-named columns. Fragile (adding a column changes the join); avoid.
- `USING (col)` is shorthand for equality on a same-named column and outputs it once.
- Non-equi joins use `<`, `BETWEEN` etc., e.g. matching a salary to a pay-grade range.

## Pitfalls summary

- WHERE on right-table columns kills a LEFT JOIN.
- `NOT IN` with NULLs returns nothing.
- Joining two one-to-many children fans out and inflates aggregates.
- NULL never equals NULL in a join condition, so NULL keys never match.

### Interview angle

Expect: "explain all join types with a small example", "find customers who never ordered" (anti join; give both NOT EXISTS and LEFT JOIN IS NULL), "why does my LEFT JOIN behave like an INNER JOIN?" (WHERE filter), and "why does NOT IN return nothing?" (NULL). Mention that NOT EXISTS is NULL-safe and usually optimized into an anti join.

### Check yourself
- What does LEFT JOIN return for unmatched left rows? :: The left row with NULLs in all right-table columns
- Two ways to find departments with no employees? :: NOT EXISTS correlated subquery, or LEFT JOIN then WHERE right.id IS NULL
- Why can NOT IN return zero rows? :: If the subquery contains a NULL, x NOT IN (...) evaluates to UNKNOWN for every x, never TRUE
- Why might a WHERE clause turn a LEFT JOIN into an INNER JOIN? :: A condition on a right-table column rejects the NULL-padded rows; put it in ON instead
- Key appears 2 times left, 3 times right: how many joined rows? :: 6 (every pairing)

### Flashcards
- Semi join :: Return each left row once if at least one match exists (EXISTS / IN)
- Anti join :: Return left rows with no match (NOT EXISTS, or LEFT JOIN ... IS NULL)
- CROSS JOIN row count :: rows(A) x rows(B)
- Self join use case :: Relating rows in the same table, e.g. employee to manager
- FULL OUTER JOIN in MySQL :: Not supported; emulate with LEFT JOIN UNION RIGHT JOIN
- Fan-out problem :: Joining multiple one-to-many tables multiplies rows and inflates SUM/COUNT; aggregate first, then join
- Do NULL keys match in joins? :: No; NULL = NULL is UNKNOWN

# Aggregation, subqueries and NULL semantics
<!-- mins: 10 | tags: sql, group-by, subqueries, null -->

## Aggregation

Aggregate functions collapse many rows into one value: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX` (plus `STRING_AGG` / `GROUP_CONCAT`, `ARRAY_AGG`).

Key behaviours:
- All aggregates **ignore NULLs** except `COUNT(*)`.
- `COUNT(*)` counts rows; `COUNT(col)` counts non-NULL values; `COUNT(DISTINCT col)` counts distinct non-NULL values.
- `AVG(col)` = sum of non-NULLs / count of non-NULLs. NULLs are not treated as zero.
- On an empty input, `COUNT` returns 0, while `SUM`, `AVG`, `MAX` return NULL.

Worked example with bonuses `{100, NULL, 200}`:
- `COUNT(*)` = 3, `COUNT(bonus)` = 2, `SUM` = 300, `AVG` = 150 (not 100).
- If you want NULL as zero: `AVG(COALESCE(bonus, 0))` = 100.

## GROUP BY mechanics

GROUP BY partitions rows by the grouping columns; each group becomes one output row. NULLs in a grouping column form **one group** together (even though NULL ≠ NULL in comparisons).

Conditional aggregation counts several things in one pass:

```sql
SELECT dept,
       COUNT(*) AS total,
       SUM(CASE WHEN gender = 'F' THEN 1 ELSE 0 END) AS women,
       AVG(CASE WHEN level = 'senior' THEN salary END) AS avg_senior
FROM employee
GROUP BY dept;
```

`CASE` without `ELSE` yields NULL, which AVG ignores. That is exactly what we want here.

## Subqueries: three shapes

1. **Scalar subquery**: returns one value. `WHERE salary > (SELECT AVG(salary) FROM employee)`.
2. **Row/table subquery**: returns a set, used with `IN`, `EXISTS`, or in `FROM` (a derived table).
3. **Correlated subquery**: references the outer row, so it is logically re-evaluated per outer row.

Non-correlated (runs once logically):

```sql
SELECT name FROM employee
WHERE salary > (SELECT AVG(salary) FROM employee);
```

Correlated (per row: "earns more than their department average"):

```sql
SELECT e.name, e.dept, e.salary
FROM employee e
WHERE e.salary > (SELECT AVG(e2.salary)
                  FROM employee e2
                  WHERE e2.dept = e.dept);
```

Modern optimizers often **decorrelate** this into a join with a grouped derived table. If not, it can be O(n^2). An explicit rewrite:

```sql
SELECT e.name, e.dept, e.salary
FROM employee e
JOIN (SELECT dept, AVG(salary) AS avg_sal
      FROM employee GROUP BY dept) a
  ON a.dept = e.dept
WHERE e.salary > a.avg_sal;
```

## EXISTS vs IN

- `IN (subquery)` checks membership of a value in the subquery result.
- `EXISTS (subquery)` checks whether the correlated subquery returns at least one row; it stops at the first match.

Practical differences:
- **NULL safety**: `NOT EXISTS` behaves intuitively; `NOT IN` breaks when the subquery yields NULL.
- **Performance**: in modern Postgres/MySQL 8, `IN` and `EXISTS` are usually both turned into semi joins, so performance is similar. The old folk rule "EXISTS for big subqueries, IN for small" came from older optimizers.
- `IN (1, 2, 3)` with a literal list is just shorthand for ORs.

## NULL: three-valued logic

NULL means "unknown" or "missing", not zero or empty string. Comparisons with NULL yield **UNKNOWN**, a third truth value.

| Expression | Result |
|---|---|
| `NULL = NULL` | UNKNOWN |
| `NULL <> 5` | UNKNOWN |
| `NULL + 5` | NULL |
| `TRUE AND UNKNOWN` | UNKNOWN |
| `FALSE AND UNKNOWN` | FALSE |
| `TRUE OR UNKNOWN` | TRUE |
| `NOT UNKNOWN` | UNKNOWN |

WHERE keeps a row only if the condition is **TRUE**. UNKNOWN rows are dropped. (CHECK constraints are the opposite: they reject only FALSE, so NULL passes a CHECK.)

Traps:
- `WHERE manager_id = NULL` matches nothing. Use `IS NULL`.
- `WHERE status <> 'done'` silently excludes rows where status is NULL. Use `WHERE status <> 'done' OR status IS NULL`, or `IS DISTINCT FROM` in Postgres.
- `NOT IN` with a NULL in the list returns nothing (see joins lesson).
- `'abc' || NULL` is NULL in standard SQL (in MySQL use CONCAT, which also returns NULL; CONCAT_WS skips NULLs).
- Sorting: Postgres puts NULLs last in ASC by default; MySQL puts them first. Use `NULLS FIRST/LAST` where supported.

Useful functions: `COALESCE(a, b, c)` returns the first non-NULL; `NULLIF(a, b)` returns NULL if a = b (classic use: `x / NULLIF(y, 0)` to avoid division by zero).

## Worked example: departments with average salary above company average

```sql
SELECT dept, AVG(salary) AS avg_sal
FROM employee
GROUP BY dept
HAVING AVG(salary) > (SELECT AVG(salary) FROM employee);
```

With the earlier table (Eng 90, 40, 70; HR 60, 30; Ops 80): company average = 370/6 ≈ 61.7. Eng avg 66.7, HR 45, Ops 80. Output: Eng, Ops.

### Interview angle

Expect "COUNT(*) vs COUNT(col)", "EXISTS vs IN", "correlated vs non-correlated subquery", and a NULL puzzle such as "why does `NOT IN` return nothing?" or "what does AVG do with NULLs?". When writing a correlated subquery, mention you could rewrite it as a join with a pre-aggregated derived table, or with a window function (`AVG(salary) OVER (PARTITION BY dept)`).

### Check yourself
- COUNT(*) vs COUNT(col) vs COUNT(DISTINCT col)? :: Rows; non-NULL values of col; distinct non-NULL values of col
- AVG of {100, NULL, 200}? :: 150, because NULLs are ignored in both sum and count
- What makes a subquery correlated? :: It references a column of the outer query, so it is logically evaluated per outer row
- Why is NOT EXISTS safer than NOT IN? :: NOT IN yields UNKNOWN for all rows if the subquery contains a NULL; NOT EXISTS is unaffected
- Does WHERE keep rows whose condition is UNKNOWN? :: No; WHERE keeps only TRUE

### Flashcards
- NULL = NULL :: UNKNOWN (use IS NULL / IS DISTINCT FROM)
- Aggregates and NULL :: All ignore NULLs except COUNT(*)
- SUM over zero rows :: NULL (COUNT over zero rows is 0)
- FALSE AND UNKNOWN :: FALSE
- TRUE OR UNKNOWN :: TRUE
- NULLIF use case :: x / NULLIF(y, 0) avoids division-by-zero errors
- CHECK constraint with NULL :: Passes, because CHECK rejects only FALSE, not UNKNOWN
- NULLs in GROUP BY :: All NULLs form a single group

# Window functions and CTEs
<!-- mins: 11 | tags: sql, window-functions, cte -->

## The problem

GROUP BY collapses rows. But often you want an aggregate **and** the individual rows: "each employee with their department average", "rank employees within each department", "change from previous month". Before window functions, that needed self joins or correlated subqueries. A **window function** computes over a set of related rows (the window) **without collapsing** them.

Analogy: GROUP BY is a class photo replaced by one summary card. A window function is the class photo with each student holding a card showing their rank in the class.

## Syntax

```sql
function(args) OVER (
  PARTITION BY ...     -- split rows into independent groups (optional)
  ORDER BY ...         -- order within each partition (optional)
  ROWS/RANGE frame     -- which rows relative to current (optional)
)
```

Window functions are evaluated **after WHERE, GROUP BY and HAVING**, during SELECT. So you **cannot use them in WHERE**. To filter on them, wrap in a subquery or CTE.

## Ranking functions

Data (one department):

```text
name  | salary
Asha  | 100
Ravi  | 90
Meera | 90
John  | 80
```

```sql
SELECT name, salary,
  ROW_NUMBER() OVER (ORDER BY salary DESC) AS rn,
  RANK()       OVER (ORDER BY salary DESC) AS rnk,
  DENSE_RANK() OVER (ORDER BY salary DESC) AS drnk
FROM employee;
```

```text
name  | salary | rn | rnk | drnk
Asha  | 100    | 1  | 1   | 1
Ravi  | 90     | 2  | 2   | 2
Meera | 90     | 3  | 2   | 2
John  | 80     | 4  | 4   | 3
```

- `ROW_NUMBER`: unique sequential numbers; ties broken arbitrarily (add a tiebreaker column to make it deterministic).
- `RANK`: ties share a rank, then **gaps** (1, 2, 2, 4). Like Olympic medals.
- `DENSE_RANK`: ties share a rank, **no gaps** (1, 2, 2, 3). Use for "Nth highest distinct salary".
- `NTILE(n)`: splits into n roughly equal buckets (quartiles).

## PARTITION BY

Restart the computation per group:

```sql
SELECT name, dept, salary,
  DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rank_in_dept,
  AVG(salary)  OVER (PARTITION BY dept) AS dept_avg
FROM employee;
```

Every row is kept; each row sees its department's average and its rank inside the department.

## LAG and LEAD

Access a previous or next row in the window order.

```sql
SELECT month, revenue,
  LAG(revenue)  OVER (ORDER BY month) AS prev_rev,
  revenue - LAG(revenue) OVER (ORDER BY month) AS change,
  LEAD(revenue) OVER (ORDER BY month) AS next_rev
FROM monthly_sales;
```

```text
month | revenue | prev_rev | change | next_rev
Jan   | 100     | NULL     | NULL   | 120
Feb   | 120     | 100      | 20     | 90
Mar   | 90      | 120      | -30    | NULL
```

`LAG(col, k, default)` looks k rows back and returns default instead of NULL.

## Running totals and frames

With `ORDER BY` inside OVER, aggregate functions become cumulative:

```sql
SELECT day, amount,
  SUM(amount) OVER (ORDER BY day) AS running_total,
  AVG(amount) OVER (ORDER BY day
                    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7d
FROM sales;
```

Frame details that bite:
- With ORDER BY and no explicit frame, the default is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. **RANGE includes all peers (ties)**, so two rows with the same `day` get the same running total. Use `ROWS` for strict row-by-row.
- Without ORDER BY, the frame is the whole partition.
- `LAST_VALUE(x) OVER (ORDER BY ...)` often surprises: with the default frame it returns the current row. Use `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`.

## Filtering on a window result

```sql
-- Top 2 earners per department
SELECT name, dept, salary FROM (
  SELECT e.*, DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS r
  FROM employee e
) t
WHERE r <= 2;
```

## CTEs (WITH clause)

A **Common Table Expression** names a subquery so you can read the query top to bottom:

```sql
WITH dept_avg AS (
  SELECT dept, AVG(salary) AS avg_sal FROM employee GROUP BY dept
),
rich AS (
  SELECT e.* FROM employee e JOIN dept_avg d ON d.dept = e.dept
  WHERE e.salary > d.avg_sal
)
SELECT dept, COUNT(*) FROM rich GROUP BY dept;
```

CTEs improve readability; they are not automatically faster. Postgres before version 12 always materialized CTEs (an "optimization fence"); since 12 it inlines non-recursive CTEs referenced once unless you write `AS MATERIALIZED`.

## Recursive CTEs

For hierarchies (org chart, category tree) and sequences.

```sql
WITH RECURSIVE chain AS (
  -- anchor: start at the CEO
  SELECT id, name, mgr, 1 AS lvl FROM emp WHERE mgr IS NULL
  UNION ALL
  -- recursive step: employees whose manager is already in chain
  SELECT e.id, e.name, e.mgr, c.lvl + 1
  FROM emp e JOIN chain c ON e.mgr = c.id
)
SELECT * FROM chain ORDER BY lvl;
```

Mechanism: run the anchor; then repeatedly run the recursive part using only the rows produced in the **previous iteration**, appending results, until an iteration produces no rows. Always ensure termination (cycles in data cause infinite loops; guard with a depth limit or a visited path).

Generating a date series:

```sql
WITH RECURSIVE d AS (
  SELECT DATE '2026-01-01' AS dt
  UNION ALL
  SELECT dt + 1 FROM d WHERE dt < DATE '2026-01-31'
)
SELECT dt FROM d;
```

(In MySQL use `dt + INTERVAL 1 DAY`; Postgres also has `generate_series`.)

## Pitfalls

- Using a window function in WHERE: not allowed; wrap it.
- RANK vs DENSE_RANK confusion in "Nth highest" problems.
- Default RANGE frame merging ties in running totals.
- ROW_NUMBER without a unique ORDER BY is non-deterministic.

### Interview angle

Window functions are the single biggest upgrade to your SQL interview answers. "Top N per group", "running total", "month-over-month change", "remove duplicates keeping the latest" are all one window function plus an outer filter. Be ready to explain RANK vs DENSE_RANK vs ROW_NUMBER with a tie example, and to write a recursive CTE for a manager hierarchy.

### Check yourself
- How does a window function differ from GROUP BY? :: It computes over related rows but keeps every row instead of collapsing them
- RANK vs DENSE_RANK for salaries 100, 90, 90, 80? :: RANK: 1,2,2,4; DENSE_RANK: 1,2,2,3
- Why can't you filter on ROW_NUMBER() in WHERE? :: Window functions are computed after WHERE (during SELECT); wrap in a subquery/CTE
- What is the default frame when ORDER BY is given in OVER? :: RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, which includes ties (peers)
- How does a recursive CTE terminate? :: When the recursive step produces no new rows in an iteration

### Flashcards
- PARTITION BY :: Splits rows into independent windows; the function restarts per partition
- LAG(col, k, d) :: Value of col k rows before the current row in window order, d if none
- Running total syntax :: SUM(x) OVER (ORDER BY t ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)
- ROWS vs RANGE frames :: ROWS counts physical rows; RANGE groups rows with equal ORDER BY values (peers)
- Recursive CTE parts :: Anchor query UNION ALL recursive query referencing the CTE
- CTE performance :: Readability tool; not automatically faster; Postgres before 12 always materialized them
- NTILE(4) :: Splits ordered rows into 4 near-equal buckets (quartiles)

# Classic SQL interview queries, part 1
<!-- mins: 12 | tags: sql, interview-problems -->

These patterns cover most SQL rounds. For each, understand the idea, not just the text. Tables used:

```text
employee(id, name, salary, dept_id, manager_id)
department(id, name)
```

## 1. Second highest salary

Return NULL if there is none.

```sql
-- Way 1: MAX below MAX (returns NULL automatically if none)
SELECT MAX(salary) AS second_highest
FROM employee
WHERE salary < (SELECT MAX(salary) FROM employee);
```

```sql
-- Way 2: DISTINCT + ORDER + OFFSET, wrapped so empty becomes NULL
SELECT (SELECT DISTINCT salary FROM employee
        ORDER BY salary DESC LIMIT 1 OFFSET 1) AS second_highest;
```

The scalar subquery wrapper matters: a bare `LIMIT 1 OFFSET 1` returns **zero rows** when there is no second salary; the wrapper turns it into one NULL row. `DISTINCT` matters because salaries 100, 100, 90 should give 90, not 100.

## 2. Nth highest salary (multiple ways)

```sql
-- Way A: DENSE_RANK (clearest, handles ties)
SELECT DISTINCT salary FROM (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS r
  FROM employee
) t
WHERE r = 3;          -- N = 3
```

```sql
-- Way B: LIMIT/OFFSET (OFFSET is N-1)
SELECT DISTINCT salary FROM employee
ORDER BY salary DESC
LIMIT 1 OFFSET 2;
```

```sql
-- Way C: correlated count (works without window functions)
-- salary s is Nth highest if exactly N-1 distinct salaries are greater
SELECT DISTINCT e1.salary FROM employee e1
WHERE 2 = (SELECT COUNT(DISTINCT e2.salary)
           FROM employee e2
           WHERE e2.salary > e1.salary);
```

Way C is O(n^2) without help but demonstrates reasoning. Use `DENSE_RANK` (not `RANK`): with 100, 90, 90, 80, the 3rd highest distinct salary is 80, which RANK labels 4.

## 3. Find duplicate rows

```sql
SELECT email, COUNT(*) AS cnt
FROM users
GROUP BY email
HAVING COUNT(*) > 1;
```

To see the full duplicate rows, use a window count:

```sql
SELECT * FROM (
  SELECT u.*, COUNT(*) OVER (PARTITION BY email) AS c FROM users u
) t WHERE c > 1;
```

## 4. Delete duplicates, keep the lowest id

```sql
-- Postgres / standard style
DELETE FROM users
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) AS rn
    FROM users
  ) t
  WHERE rn > 1
);
```

```sql
-- Self-join style (MySQL friendly)
DELETE u1 FROM users u1
JOIN users u2
  ON u1.email = u2.email AND u1.id > u2.id;
```

The double-nesting in the first form is needed in MySQL (which forbids selecting from the table being deleted in a direct subquery) and harmless elsewhere. After cleanup, add `UNIQUE(email)` so it cannot recur.

## 5. Employees earning more than their manager

```sql
SELECT e.name AS employee
FROM employee e
JOIN employee m ON e.manager_id = m.id
WHERE e.salary > m.salary;
```

Self join; INNER join correctly excludes employees with no manager.

## 6. Highest-paid employee(s) in each department

```sql
SELECT d.name AS dept, e.name, e.salary
FROM employee e
JOIN department d ON d.id = e.dept_id
WHERE (e.dept_id, e.salary) IN (
  SELECT dept_id, MAX(salary) FROM employee GROUP BY dept_id
);
```

Returns all tied top earners. The window version: `RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) = 1`.

## 7. Top 3 distinct salaries per department

```sql
WITH ranked AS (
  SELECT e.*, DENSE_RANK() OVER (PARTITION BY dept_id
                                 ORDER BY salary DESC) AS r
  FROM employee e
)
SELECT d.name AS dept, r.name, r.salary
FROM ranked r JOIN department d ON d.id = r.dept_id
WHERE r.r <= 3
ORDER BY dept, r.salary DESC;
```

Clarify with the interviewer: "top 3 people" (ROW_NUMBER) or "people with the top 3 salary values" (DENSE_RANK)? Asking this is a positive signal.

Without window functions:

```sql
SELECT e1.* FROM employee e1
WHERE 3 > (SELECT COUNT(DISTINCT e2.salary)
           FROM employee e2
           WHERE e2.dept_id = e1.dept_id AND e2.salary > e1.salary);
```

## 8. Customers who never ordered

```sql
SELECT c.name FROM customer c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
```

Anti join. Mention why not `NOT IN` (NULLs).

### Interview angle

Interviewers watch for: handling ties (DENSE_RANK vs ROW_NUMBER), returning NULL when nothing qualifies, NULL-safe anti joins, and whether you ask clarifying questions ("distinct salaries or people?"). Write the window-function version first, then offer a portable alternative.

### Check yourself
- Why wrap LIMIT/OFFSET in a scalar subquery for "second highest"? :: So an empty result becomes a single NULL row instead of zero rows
- Why DENSE_RANK and not RANK for Nth highest salary? :: RANK leaves gaps after ties, so the Nth distinct value may not get rank N
- How do you delete duplicate emails keeping the smallest id? :: ROW_NUMBER() OVER (PARTITION BY email ORDER BY id), delete rows with rn > 1 (or self-join on email with u1.id > u2.id)
- Query pattern for employees earning more than their manager? :: Self join employee e to employee m on e.manager_id = m.id, filter e.salary > m.salary
- Nth highest without window functions? :: Pick salary where COUNT(DISTINCT greater salaries) = N-1, or ORDER BY DESC LIMIT 1 OFFSET N-1

### Flashcards
- Find duplicates pattern :: GROUP BY the columns HAVING COUNT(*) > 1
- Second highest via MAX :: SELECT MAX(salary) WHERE salary < (SELECT MAX(salary))
- Top N per group pattern :: Rank with PARTITION BY group ORDER BY metric in a CTE, then filter rank <= N
- OFFSET for Nth highest :: LIMIT 1 OFFSET N-1 with DISTINCT
- Clarifying question for top-N per group :: Top N rows (ROW_NUMBER) or top N distinct values (DENSE_RANK)?
- After deleting duplicates :: Add a UNIQUE constraint so they cannot recur

# Classic SQL interview queries, part 2
<!-- mins: 12 | tags: sql, interview-problems -->

## 9. Consecutive days (gaps and islands)

Find users who logged in on at least 3 consecutive days. Table `logins(user_id, login_date)`, possibly with duplicates per day.

The trick: for consecutive dates, `date - row_number` is **constant**. Each run of consecutive dates shares one "group key".

```text
user | date   | rn | date - rn
1    | Jan 01 | 1  | Dec 31
1    | Jan 02 | 2  | Dec 31
1    | Jan 03 | 3  | Dec 31   <- island of 3
1    | Jan 05 | 4  | Jan 01
1    | Jan 06 | 5  | Jan 01   <- island of 2
```

```sql
WITH d AS (
  SELECT DISTINCT user_id, login_date FROM logins
),
g AS (
  SELECT user_id, login_date,
         login_date - CAST(ROW_NUMBER() OVER (PARTITION BY user_id
                           ORDER BY login_date) AS INT) AS grp
  FROM d
)
SELECT user_id, MIN(login_date) AS start_dt, MAX(login_date) AS end_dt,
       COUNT(*) AS streak
FROM g
GROUP BY user_id, grp
HAVING COUNT(*) >= 3;
```

(Postgres allows `date - integer`. In MySQL use `DATE_SUB(login_date, INTERVAL rn DAY)`.) The `DISTINCT` step matters: two logins on one day would break the arithmetic.

Simpler alternative for exactly 3 rows: compare with `LAG(login_date, 1)` and `LAG(login_date, 2)`.

## 10. Consecutive numbers appearing 3 times

Table `logs(id, num)` with consecutive ids:

```sql
SELECT DISTINCT num FROM (
  SELECT num,
         LAG(num, 1) OVER (ORDER BY id) AS p1,
         LAG(num, 2) OVER (ORDER BY id) AS p2
  FROM logs
) t
WHERE num = p1 AND num = p2;
```

## 11. Pivot rows into columns

`sales(region, quarter, amount)` to one row per region with Q1..Q4 columns. Portable method: conditional aggregation.

```sql
SELECT region,
  SUM(CASE WHEN quarter = 'Q1' THEN amount ELSE 0 END) AS q1,
  SUM(CASE WHEN quarter = 'Q2' THEN amount ELSE 0 END) AS q2,
  SUM(CASE WHEN quarter = 'Q3' THEN amount ELSE 0 END) AS q3,
  SUM(CASE WHEN quarter = 'Q4' THEN amount ELSE 0 END) AS q4
FROM sales
GROUP BY region;
```

Unpivot (columns to rows) uses `UNION ALL` of one SELECT per column, or `LATERAL`/`UNPIVOT` where supported.

## 12. Running total and cumulative percentage

```sql
SELECT day, amount,
  SUM(amount) OVER (ORDER BY day ROWS UNBOUNDED PRECEDING) AS running,
  100.0 * SUM(amount) OVER (ORDER BY day ROWS UNBOUNDED PRECEDING)
        / SUM(amount) OVER () AS cum_pct
FROM sales;
```

`SUM(amount) OVER ()` is the grand total on every row. Multiply by `100.0` to avoid integer division.

## 13. Month-over-month growth

```sql
WITH m AS (
  SELECT DATE_TRUNC('month', created_at) AS month, SUM(amount) AS rev
  FROM orders GROUP BY 1
)
SELECT month, rev,
  ROUND(100.0 * (rev - LAG(rev) OVER (ORDER BY month))
        / NULLIF(LAG(rev) OVER (ORDER BY month), 0), 2) AS growth_pct
FROM m;
```

`NULLIF` prevents division by zero. `GROUP BY 1` means "group by the first select column" (supported in Postgres and MySQL).

## 14. Latest record per group

Each user's most recent order:

```sql
SELECT * FROM (
  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id
                                 ORDER BY created_at DESC, id DESC) AS rn
  FROM orders o
) t WHERE rn = 1;
```

The `id DESC` tiebreaker makes it deterministic. Postgres also has `SELECT DISTINCT ON (customer_id) ... ORDER BY customer_id, created_at DESC`.

## 15. Department with the highest headcount (ties included)

```sql
WITH c AS (
  SELECT dept_id, COUNT(*) AS n FROM employee GROUP BY dept_id
)
SELECT dept_id, n FROM c WHERE n = (SELECT MAX(n) FROM c);
```

`ORDER BY n DESC LIMIT 1` would silently drop ties.

## 16. Swap or recode values in one UPDATE

Swap `'m'` and `'f'` in a column:

```sql
UPDATE person
SET gender = CASE gender WHEN 'm' THEN 'f' WHEN 'f' THEN 'm' ELSE gender END;
```

All expressions in an UPDATE read the **old** row values, so a single statement swaps correctly.

## 17. Median

```sql
-- Postgres
SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary) FROM employee;
```

Portable approach: number rows ascending and count; average the middle one or two rows (`rn IN ((cnt+1)/2, (cnt+2)/2)` using integer division).

## 18. Friends / mutual pairs: count each pair once

For a table `follows(a, b)`, mutual follows:

```sql
SELECT f1.a, f1.b FROM follows f1
JOIN follows f2 ON f1.a = f2.b AND f1.b = f2.a
WHERE f1.a < f1.b;
```

The `a < b` condition keeps each unordered pair once.

## A method for unseen problems

1. Restate the output: one row per what? Which columns?
2. Identify the grain change: does it need GROUP BY (collapse) or a window (keep rows)?
3. Identify comparisons across rows: self join, LAG/LEAD, or correlated subquery.
4. Ask about ties, NULLs, and empty results.
5. Build with CTEs step by step, checking intermediate output on a tiny example.

### Interview angle

"Gaps and islands" (consecutive days, streaks) separates strong candidates; know the `date - ROW_NUMBER` trick. Pivots via `SUM(CASE ...)` are common in analytics-flavoured rounds. Always say how your query handles ties and empty input.

### Check yourself
- What is the trick for finding consecutive-date streaks? :: date minus ROW_NUMBER over the ordered dates is constant within a streak; group by that value
- How do you pivot rows to columns portably? :: Conditional aggregation: SUM(CASE WHEN key = 'X' THEN val ELSE 0 END) per column, GROUP BY the row key
- How do you get the latest row per group deterministically? :: ROW_NUMBER() OVER (PARTITION BY group ORDER BY ts DESC, id DESC) and keep rn = 1
- Why avoid ORDER BY ... LIMIT 1 for "department with most employees"? :: It drops ties; compare against MAX of the counts instead
- Why does a single UPDATE with CASE swap values correctly? :: Every expression in the SET reads the old row values

### Flashcards
- Gaps and islands key :: value - ROW_NUMBER() is constant within a consecutive run
- Grand total on every row :: SUM(x) OVER ()
- Avoid integer division in percentages :: Multiply by 100.0 first
- Count unordered pairs once :: Add WHERE a < b
- Postgres latest-per-group shortcut :: SELECT DISTINCT ON (group) ... ORDER BY group, ts DESC
- Median in Postgres :: PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY col)
- Unpivot portably :: UNION ALL of one SELECT per column

# Normalization: 1NF to BCNF
<!-- mins: 12 | tags: dbms, normalization -->

## The problem: anomalies

Imagine one wide table for everything:

```text
enrollment
student_id | student_name | course_id | course_name | instructor | instr_phone
1          | Asha         | C1        | DBMS        | Rao        | 111
1          | Asha         | C2        | OS          | Iyer       | 222
2          | Ravi         | C1        | DBMS        | Rao        | 111
```

Rao's phone appears in every DBMS row. This redundancy causes three **anomalies**:

- **Update anomaly**: Rao changes phone; you must update many rows. Miss one and data contradicts itself.
- **Insert anomaly**: you cannot record a new course with its instructor until some student enrolls (student_id is part of the key).
- **Delete anomaly**: if Ravi and Asha drop DBMS, you lose the fact that Rao teaches DBMS and his phone.

**Normalization** decomposes tables so each fact is stored once, eliminating these anomalies, while keeping decomposition **lossless** (you can rejoin to get the original) and ideally **dependency-preserving**.

## Functional dependencies (FDs)

`X → Y` means: if two rows agree on X, they must agree on Y. "X determines Y."

From the table: `student_id → student_name`, `course_id → course_name, instructor`, `instructor → instr_phone`, and the key `{student_id, course_id}` determines everything.

Vocabulary:
- **Prime attribute**: part of some candidate key. Non-prime: not part of any.
- **Partial dependency**: a non-prime attribute depends on **part** of a composite candidate key.
- **Transitive dependency**: `A → B` and `B → C`, where B is not a key, so A determines C only via B.
- **Closure X+**: all attributes derivable from X using the FDs. X is a super key if X+ contains all attributes.

## The normal forms

Memory hook: every non-key attribute must depend on "**the key** (1NF), **the whole key** (2NF), and **nothing but the key** (3NF)."

**1NF**: every cell atomic, no repeating groups or lists. `phones = '111,222'` violates 1NF. Fix: one row per value or a separate table.

**2NF**: 1NF **and** no partial dependencies. Only relevant when a candidate key is composite.

**3NF**: 2NF **and** no transitive dependencies of non-prime attributes on a key. Formally, for every non-trivial FD `X → A`: X is a super key, **or** A is a prime attribute.

**BCNF (Boyce-Codd)**: for every non-trivial FD `X → A`, X is a super key. No exception for prime attributes. Stricter than 3NF.

## Worked decomposition

Start: `enrollment(student_id, student_name, course_id, course_name, instructor, instr_phone)`, key `{student_id, course_id}`. Assume each course has one instructor.

**Check 1NF**: all values atomic. OK.

**Check 2NF**: `student_id → student_name` is partial (depends on half the key). `course_id → course_name, instructor, instr_phone` is partial. Violates 2NF. Split out the partial dependencies:

```text
student(student_id PK, student_name)
course(course_id PK, course_name, instructor, instr_phone)
enrollment(student_id, course_id)   PK = both
```

**Check 3NF**: in `course`, `course_id → instructor → instr_phone`. instr_phone depends on the key transitively via a non-key attribute. Violates 3NF. Split:

```text
course(course_id PK, course_name, instructor)
instructor(instructor PK, instr_phone)
```

Final schema: `student`, `course`, `instructor`, `enrollment`. Rao's phone lives in one row. All three anomalies are gone.

**Lossless check**: each split shares a column that is a key in one of the pieces (`course.instructor` references `instructor.instructor`). That is the condition for a lossless binary decomposition: the common attributes must be a super key of at least one side.

## 3NF but not BCNF

Table `tutoring(student, subject, tutor)` with rules: each tutor teaches only one subject (`tutor → subject`), and for each subject a student has one tutor (`{student, subject} → tutor`).

Candidate keys: `{student, subject}` and `{student, tutor}`. All attributes are prime.

- 3NF: `tutor → subject`. tutor is not a super key, but subject is prime, so 3NF allows it.
- BCNF: tutor is not a super key, so **violates BCNF**. Anomaly: the fact "Rao teaches DBMS" is repeated for every student Rao tutors.

Decompose into `tutor_subject(tutor PK, subject)` and `student_tutor(student, tutor)`. This is lossless but **not dependency-preserving**: the rule `{student, subject} → tutor` can no longer be checked inside a single table. That is the textbook trade-off: 3NF decomposition can always preserve dependencies; BCNF cannot always.

## 4NF (brief)

Deals with **multivalued dependencies** (MVDs). `X →→ Y` means the set of Y values for an X is independent of other attributes. Example: `emp(name, skill, language)` where skills and languages are independent; storing them together forces a cartesian product of rows. 4NF splits into `emp_skill(name, skill)` and `emp_language(name, language)`. 5NF deals with join dependencies; rarely asked.

## Denormalization

Normalized schemas need joins. At scale, joins on hot paths can be too expensive, so you intentionally add redundancy:

- Store `order_count` on `customer` instead of `COUNT(*)` every page load.
- Copy `author_name` into `post` for a feed that is read a million times per write.
- Materialized views or summary tables for dashboards.
- Data warehouses use star schemas (denormalized dimensions).

Cost: every write must update the copies (in the same transaction, via triggers, or asynchronously with eventual consistency), and you reintroduce update anomalies that your code must handle.

Rule of thumb: **normalize OLTP to 3NF by default; denormalize specific read paths when measurements show joins are the bottleneck.** Read-heavy analytics (OLAP) is typically denormalized.

## Pitfalls

- 2NF only matters with composite keys. A table with a single-column PK in 1NF is automatically in 2NF.
- BCNF is not always "better": it may lose dependency preservation.
- Normalization is about correctness of updates, not performance; often it improves write performance and hurts some reads.

### Interview angle

Expect "explain 1NF, 2NF, 3NF, BCNF with an example" and "difference between 3NF and BCNF". Have the enrollment example ready and the tutor example for BCNF. Then "when would you denormalize?" Answer with a concrete read-heavy example and the cost on writes.

### Check yourself
- Name the three anomalies normalization prevents :: Update, insert, and delete anomalies
- What is a partial dependency and which normal form removes it? :: A non-prime attribute depending on part of a composite candidate key; 2NF removes it
- What is a transitive dependency and which NF removes it? :: Key → B → C where B is not a key; 3NF removes it
- Difference between 3NF and BCNF? :: For X → A, 3NF allows X non-super-key if A is prime; BCNF requires X to be a super key always
- What does BCNF decomposition sometimes sacrifice? :: Dependency preservation (some FDs can no longer be enforced within one table)

### Flashcards
- Functional dependency X → Y :: Rows that agree on X must agree on Y
- 1NF :: Atomic values, no repeating groups or lists in a cell
- 2NF :: 1NF + no partial dependency on a composite candidate key
- 3NF :: 2NF + no transitive dependency of non-prime attributes on a key
- BCNF :: Every non-trivial FD X → A has X as a super key
- Lossless decomposition condition :: Common attributes form a super key of at least one of the two resulting tables
- 4NF :: BCNF + no non-trivial multivalued dependencies
- Denormalization trade-off :: Faster reads (fewer joins) at the cost of write complexity and possible inconsistency

# Indexing
<!-- mins: 13 | tags: dbms, indexing, b-tree -->

## The problem

Without an index, `SELECT * FROM users WHERE email = 'x'` reads **every page** of the table: a full table scan, O(n). With 100 million rows that is gigabytes of I/O per lookup. An **index** is a separate sorted data structure mapping key values to row locations, turning lookups into O(log n).

Analogy: the index at the back of a textbook. Sorted terms with page numbers. You do not read the whole book to find "B-tree".

## Why B+ trees

Disks and SSDs read in **pages** (blocks), not bytes. A binary search tree with 100 million keys has height about 27, meaning up to 27 random page reads. A **B+ tree** stores hundreds of keys per node (one node = one page), so its fanout is in the hundreds and height is 3 to 4 for billions of rows.

Quick math: 16 KB page, about 16-byte key plus pointer, so fanout about 1000. Height 3 gives 1000^3 = 1 billion keys. The root and upper levels stay cached in RAM, so a lookup typically costs 1 to 2 actual disk reads.

## B+ tree structure

```text
                      [ 30 | 60 ]                  root (internal)
                /          |          \
        [10|20]         [40|50]        [70|80]      internal
        /  |  \         /  |  \        /  |  \
      leaf leaf leaf  leaf leaf leaf  leaf leaf leaf
      [1..9]<->[10..19]<->[20..29]<->[30..39]<-> ...  leaves linked
```

- **Internal nodes** hold only separator keys and child pointers (routing).
- **Leaf nodes** hold all keys plus either row pointers or the rows themselves, and are **linked** left-to-right in sorted order.
- The tree stays **balanced**: all leaves at the same depth. Inserts that overflow a node **split** it and push a separator up; deletes may merge.

B-tree vs B+ tree: a classic B-tree stores values in internal nodes too; B+ keeps data only in leaves, which gives higher fanout in internal nodes and cheap range scans via the leaf chain. Databases use B+ trees (often just called "B-tree").

## How lookups and range scans work

**Point lookup** `WHERE id = 42`: start at root, binary search inside the node to pick a child, descend to a leaf, find 42. Cost O(log_f n) page reads.

**Range scan** `WHERE id BETWEEN 40 AND 55`: descend to the leaf containing 40, then walk the leaf linked list until passing 55. Cost: tree height plus the number of leaf pages covered. This is why B+ trees also serve `ORDER BY` and `<`, `>`, `BETWEEN`, and prefix `LIKE 'abc%'`.

## Hash index

A hash table: hash(key) → bucket → row pointers. O(1) for equality. Cannot do ranges, ordering, or prefix matching. Used by Postgres hash indexes, MySQL MEMORY engine, and in-memory key-value stores. B+ trees are the default because they handle both equality and ranges.

## Clustered vs non-clustered (secondary) index

- **Clustered index**: the table rows themselves are stored in the index leaf pages, in key order. Only one per table (rows can be physically ordered one way). In **InnoDB**, the primary key is the clustered index.
- **Non-clustered (secondary) index**: a separate tree whose leaves hold the key plus a **pointer** to the row. In InnoDB the pointer is the **primary key value**, so a secondary lookup is: search secondary tree → get PK → search clustered tree (a second traversal, sometimes called a bookmark lookup). In Postgres, all indexes are secondary: tables are unordered **heaps** and index entries point to a physical tuple id (ctid).

Consequence: in InnoDB a large PK (like a 36-char UUID string) bloats every secondary index, because each entry contains the PK.

## Composite index and leftmost prefix rule

An index on `(last_name, first_name, age)` is sorted by last_name, then first_name within equal last_name, then age. Like a phone book.

It can be used for:
- `WHERE last_name = 'Rao'`
- `WHERE last_name = 'Rao' AND first_name = 'Asha'`
- `WHERE last_name = 'Rao' AND first_name = 'Asha' AND age > 30`
- `WHERE last_name = 'Rao' ORDER BY first_name` (no sort needed)

It cannot efficiently be used for:
- `WHERE first_name = 'Asha'` (skips the leftmost column; like finding all "Asha"s in a phone book)
- `WHERE age = 30`

Range stops the prefix: for `WHERE last_name = 'Rao' AND first_name > 'A' AND age = 30`, the index narrows by last_name and the first_name range, but age cannot be used for seeking because after a range the next column is no longer sorted globally. Column order rule of thumb: **equality columns first, then the range column**, and put more selective equality columns earlier when it does not hurt other queries.

(Some engines have "skip scan" to partially work around a missing leftmost column; do not rely on it in interviews.)

## Covering index

If the index contains **every column the query needs**, the engine answers from the index alone without touching the table: an **index-only scan**.

```sql
CREATE INDEX idx_orders_cust ON orders (customer_id, created_at, amount);
SELECT created_at, amount FROM orders WHERE customer_id = 7;
```

No table lookups at all. Postgres supports `INCLUDE (col)` to add non-key payload columns to leaves.

## Selectivity and cardinality

- **Cardinality** of a column: number of distinct values.
- **Selectivity** of a predicate: fraction of rows it matches. Low fraction = highly selective = good for an index.

An index on `gender` (2 values) usually does not help: matching 50% of rows via random index lookups is slower than one sequential scan. Optimizers typically switch to a full scan once a predicate matches more than a few percent to roughly 10-20% of rows (exact threshold depends on cost settings and correlation with physical order).

## When indexes hurt

- **Writes slow down**: every INSERT/DELETE updates every index; UPDATE updates indexes on changed columns. Ten indexes means roughly ten extra tree modifications per insert.
- **Storage and memory**: indexes compete with data for buffer pool space.
- **Unused or redundant indexes**: `(a)` is redundant if `(a, b)` exists.
- **Index cannot be used** when you wrap the column in a function or cast: `WHERE LOWER(email) = 'x'`, `WHERE YEAR(created_at) = 2026`, `WHERE id + 1 = 5`, or an implicit type conversion (`varchar_col = 123` in MySQL). Fix: rewrite as a range (`created_at >= '2026-01-01' AND created_at < '2027-01-01'`) or create an expression index (`CREATE INDEX ON users (LOWER(email))`).
- Leading wildcard `LIKE '%abc'` cannot seek; use full-text or trigram indexes.

## Other index types (awareness)

- **Bitmap** indexes for low-cardinality columns in analytics warehouses.
- **GIN / inverted** indexes for full-text search, JSON, arrays.
- **GiST / R-tree** for geospatial.
- **Partial index**: `CREATE INDEX ... WHERE status = 'pending'` indexes only a subset.

### Interview angle

Expect: "how does an index work internally?" (B+ tree, fanout, height 3-4, linked leaves), "clustered vs non-clustered", "why isn't my index being used?" (leftmost prefix, function on column, low selectivity, type mismatch), "what are the costs of indexes?" (write amplification, space). Bonus: explain the double lookup through a secondary index in InnoDB and how a covering index removes it.

### Check yourself
- Why do databases use B+ trees instead of binary search trees? :: High fanout (one node per page) keeps height at 3-4, minimizing page reads; linked leaves give cheap range scans
- What is the leftmost prefix rule? :: A composite index (a, b, c) can be used for predicates on a, (a, b), or (a, b, c), not on b or c alone
- Clustered vs secondary index in InnoDB? :: Clustered = PK tree whose leaves hold full rows; secondary leaves hold key + PK, requiring a second lookup in the clustered tree
- What is a covering index? :: An index containing all columns a query needs, allowing an index-only scan without table access
- Give three reasons an index might not be used :: Function/cast on the column, query skips the leftmost column, predicate has low selectivity (optimizer prefers a full scan)

### Flashcards
- B+ tree leaves :: Hold all keys (and rows or pointers), linked in sorted order for range scans
- Typical B+ tree height for a billion rows :: 3 to 4 levels
- Hash index limitation :: Equality only; no ranges, ordering, or prefix search
- Postgres table storage :: Heap (unordered); every index is secondary and points to a tuple id
- Selectivity :: Fraction of rows a predicate matches; lower fraction is better for indexes
- Cost of indexes :: Slower writes, more storage, buffer pool pressure
- Fix WHERE YEAR(created_at) = 2026 :: Rewrite as a range on created_at, or use an expression index
- Composite index column order :: Equality columns first, then the range column

# Query processing and execution plans
<!-- mins: 11 | tags: dbms, query-optimizer, joins, explain -->

## The problem

SQL says what you want, not how. For a 3-table join there are many valid plans (join orders, index choices, algorithms) whose costs can differ by a factor of 10,000. The **query processor** turns text into the cheapest plan it can find.

## Pipeline

```text
SQL text
  -> Parser: tokens -> parse tree; syntax check
  -> Binder/analyzer: resolve tables, columns, types, permissions
  -> Rewriter: expand views, simplify, flatten subqueries
  -> Optimizer: enumerate plans, estimate cost, pick cheapest
  -> Executor: run the plan tree, produce rows
```

The **cost-based optimizer** estimates cost (mostly I/O plus CPU) for candidate plans using **statistics**: table row counts, distinct values per column, histograms of value distribution, and most-common values. It estimates **cardinality** (rows out of each operator) and picks the plan with lowest estimated cost.

If statistics are stale (after a large bulk load), estimates go wrong and plans go bad. `ANALYZE` (Postgres) or `ANALYZE TABLE` (MySQL) refreshes them.

Classic rewrites: **predicate pushdown** (filter as early as possible), **projection pushdown** (read only needed columns), subquery decorrelation into joins, and join reordering.

## Executor model

Most row stores use the **iterator (Volcano) model**: each operator exposes `next()`, pulling rows from its children. Rows stream upward, so `LIMIT 10` can stop early. Analytic engines often process **vectors** (batches of column values) instead.

## Access paths

- **Sequential (full) scan**: read every page in order. Sequential I/O is fast per page; best when reading a large fraction of the table.
- **Index scan**: traverse the index, then fetch each matching row from the table (random I/O per row). Best for few rows.
- **Index-only scan**: all needed columns are in the index.
- **Bitmap index scan** (Postgres): collect matching row locations from the index into a bitmap, sort by page, then read pages in physical order. A middle ground for medium selectivity, and it can combine two indexes with AND/OR.

## Join algorithms

**1. Nested loop join**: for each outer row, find matching inner rows.

```text
for r in R:
    for s in S where s.key = r.key:   # index lookup if S has an index
        emit (r, s)
```

- Naive: O(|R| x |S|). With an index on the inner join key: O(|R| x log |S|).
- Best when the outer side is small and the inner side has an index. Supports any join condition (including `<`, `LIKE`).

**2. Hash join**: build a hash table on the smaller input, probe with the larger.

```text
build: H = hash table of S keyed on join key     # S smaller
probe: for r in R: for s in H[r.key]: emit (r, s)
```

- O(|R| + |S|). Equality joins only. Needs memory for the build side; if it does not fit, it partitions both inputs to disk (grace hash join).
- Best for large unsorted inputs with equality conditions; the workhorse of analytics.

**3. Sort-merge join**: sort both inputs on the join key, then walk them together like merging two sorted lists.

- O(|R| log |R| + |S| log |S|) for sorting, then O(|R| + |S|) merge; the sort is free if inputs already come sorted (from an index or earlier step).
- Good for large inputs already sorted, for range-style joins, and when output must be sorted anyway.

| Algorithm | Good when | Conditions |
|---|---|---|
| Nested loop | small outer, indexed inner, or LIMIT | any |
| Hash join | large, unsorted, enough memory | equality only |
| Sort-merge | inputs pre-sorted or very large | equality / ranges |

(MySQL historically had only nested-loop variants; it added hash join in 8.0.18.)

## Reading EXPLAIN

```sql
EXPLAIN ANALYZE
SELECT c.name, SUM(o.amount)
FROM customer c JOIN orders o ON o.customer_id = c.id
WHERE c.city = 'Pune'
GROUP BY c.name;
```

Postgres-style output (simplified):

```text
HashAggregate  (rows=120) (actual rows=118)
  -> Hash Join  (cond: o.customer_id = c.id)
       -> Seq Scan on orders o          (rows=1000000)
       -> Hash
            -> Index Scan using idx_city on customer c
                 Index Cond: city = 'Pune'   (rows=120)
```

How to read it:
- It is a **tree**; read from the innermost (most indented) nodes upward. Leaves are scans.
- `EXPLAIN` shows estimates; `EXPLAIN ANALYZE` actually runs the query and shows real rows and time.
- Compare **estimated vs actual rows**. A large mismatch (estimated 10, actual 1,000,000) means bad statistics or correlated predicates, which leads to wrong join algorithms.
- Red flags: `Seq Scan` on a big table with a selective filter (missing index), `Sort` spilling to disk, nested loop with a huge outer side.

In MySQL, `EXPLAIN` shows a row per table with `type` (from best to worst roughly `const`, `eq_ref`, `ref`, `range`, `index`, `ALL`), `key` (index used), `rows` (estimate), and `Extra` (`Using index` = covering, `Using filesort`, `Using temporary`).

## Worked reasoning

Query: `SELECT * FROM orders WHERE customer_id = 7` on 10 million rows; customer 7 has 20 orders; index on `customer_id`. Index scan: about 3-4 page reads to reach the leaf plus up to 20 random page reads for rows. Full scan: about 10M rows / ~100 rows per page = 100,000 pages. Index wins by thousands of times.

Now `WHERE status = 'delivered'` matching 80% of rows: index scan would do ~8M random fetches; full scan reads 100,000 pages sequentially. Full scan wins, and the optimizer chooses it even though an index exists.

### Interview angle

Common prompts: "a query is slow, how do you debug it?" Answer: run EXPLAIN ANALYZE, look for full scans with selective filters, estimate vs actual mismatches, sorts and temp tables; check indexes and statistics; rewrite non-sargable predicates. "Explain hash join vs nested loop" is common for SDE-2. Mention the optimizer may correctly ignore an index for low-selectivity predicates.

### Check yourself
- What does a cost-based optimizer rely on? :: Statistics (row counts, distinct values, histograms) to estimate cardinalities and costs of candidate plans
- When is nested loop join the best choice? :: Small outer input and an index on the inner join key (or a non-equality condition, or LIMIT)
- Hash join complexity and limitation? :: O(|R| + |S|); equality joins only; needs memory for the build side
- When is sort-merge join attractive? :: When inputs are already sorted on the join key, or for range joins / sorted output
- EXPLAIN vs EXPLAIN ANALYZE? :: EXPLAIN shows the estimated plan; EXPLAIN ANALYZE executes it and reports actual rows and timings

### Flashcards
- Query processing stages :: Parse, bind/analyze, rewrite, optimize, execute
- Predicate pushdown :: Applying filters as early as possible, ideally at the scan
- Volcano model :: Each operator pulls rows from children via next(); rows stream upward
- Bitmap index scan :: Gather row locations from index into a bitmap, then read heap pages in physical order
- Grace hash join :: Partition both inputs to disk when the build side exceeds memory
- Stale statistics symptom :: Large gap between estimated and actual rows, leading to bad plans
- MySQL EXPLAIN type ALL :: Full table scan
- MySQL "Using index" in Extra :: Covering index (index-only access)

# Transactions and ACID
<!-- mins: 9 | tags: dbms, transactions, acid -->

## The problem

Transfer 100 from Asha to Ravi:

```sql
UPDATE account SET balance = balance - 100 WHERE id = 'asha';
UPDATE account SET balance = balance + 100 WHERE id = 'ravi';
```

Things that can go wrong:
- The server crashes between the two statements: 100 disappears.
- Asha has only 50: her balance goes negative.
- Another transfer reads Asha's balance mid-way and makes a decision on half-done state.
- The app is told "success" but the data is lost on power failure.

A **transaction** is a sequence of operations treated as one logical unit. The DBMS guarantees **ACID** for it.

```sql
BEGIN;
UPDATE account SET balance = balance - 100 WHERE id = 'asha';
UPDATE account SET balance = balance + 100 WHERE id = 'ravi';
COMMIT;      -- or ROLLBACK on any error
```

## A: Atomicity

All or nothing. If anything fails before COMMIT (error, crash, explicit ROLLBACK), every change is undone. There is no state where Asha is debited but Ravi is not credited.

**Mechanism**: the DBMS logs enough information to **undo** changes (undo log or old row versions). On abort or after a crash, incomplete transactions are rolled back.

## C: Consistency

The transaction moves the database from one **valid** state to another, where valid means all declared constraints hold (PK, FK, CHECK, UNIQUE) plus the application's invariants (total money is conserved).

```sql
ALTER TABLE account ADD CONSTRAINT non_negative CHECK (balance >= 0);
```

Now debiting Asha below zero fails the CHECK, the statement errors, and the app rolls back.

Important nuance: the C in ACID is partly the **application's** responsibility. The database enforces declared constraints; it cannot know that your business requires money to be conserved unless you code the transaction correctly. Atomicity, isolation, and durability are tools that help you keep consistency. (This "C" is unrelated to the C in CAP, which means linearizability.)

## I: Isolation

Concurrent transactions should not interfere: ideally the result equals some **serial** execution (one after another). This ideal is called **serializability**.

Example of interference without isolation: two transfers both read Asha's balance 500, both subtract 100, both write 400. One debit vanishes (a **lost update**).

**Mechanism**: locking, MVCC (multi-version concurrency control), or optimistic validation. Full serializability is expensive, so databases offer weaker **isolation levels** (next lesson).

## D: Durability

Once COMMIT returns success, the change survives crashes and power loss.

**Mechanism**: **write-ahead logging**. Before commit is acknowledged, the log records for the transaction are forced to stable storage (`fsync`). Data pages can be written lazily later; after a crash, the log is replayed (redo). Durability against disk loss additionally needs replication or backups.

## Transaction states

```text
BEGIN --> Active --(last statement)--> Partially committed --(log flushed)--> Committed
            |                                  |
            | error / abort                    | failure before commit is durable
            v                                  |
          Failed <-----------------------------+
            |
            | rollback (undo) done
            v
          Aborted
```

After abort, the application may retry the transaction (useful for deadlocks and serialization failures) or give up.

## Savepoints

Partial rollback inside a transaction:

```sql
BEGIN;
INSERT INTO orders ...;
SAVEPOINT before_coupon;
UPDATE coupon SET used = true WHERE code = 'X';   -- fails
ROLLBACK TO SAVEPOINT before_coupon;
COMMIT;      -- order is kept, coupon change undone
```

## Autocommit

Most clients run in **autocommit** mode: each statement is its own transaction. The two-UPDATE transfer above without `BEGIN` would commit after the first UPDATE, which is exactly the bug ACID was meant to prevent. ORMs and frameworks (`@Transactional` in Spring) manage BEGIN/COMMIT for you; know where your boundaries are.

## Pitfalls

- Long transactions hold locks (or old MVCC versions) and hurt concurrency. Never wait for user input or call a slow external API inside a transaction.
- Calling an external system (sending an email, charging a card) inside a transaction is not undone by ROLLBACK. Use patterns like the **transactional outbox**: write an "event to send" row in the same transaction, and a separate worker sends it.
- DDL in MySQL causes an implicit commit; in Postgres DDL is transactional.

### Interview angle

"Explain ACID with an example" is near-guaranteed. Use the bank transfer, and give the **mechanism** for each letter: atomicity via undo/rollback, consistency via constraints plus correct app logic, isolation via locks/MVCC, durability via WAL with fsync at commit. Follow-ups: "what happens if the server crashes after COMMIT but before data pages are written?" (redo from WAL) and "difference between C in ACID and C in CAP".

### Check yourself
- Define atomicity and its mechanism :: All-or-nothing execution; implemented by undo information (undo log / old versions) used to roll back incomplete transactions
- Who is responsible for consistency in ACID? :: Both: the DB enforces declared constraints; the application must write transactions that preserve business invariants
- How is durability achieved? :: WAL records are flushed (fsync) to stable storage before COMMIT is acknowledged; data pages are written later and redone from the log after a crash
- What is a lost update? :: Two transactions read the same value, both modify it, and one write overwrites the other
- Why is calling an external API inside a transaction risky? :: Rollback cannot undo external effects, and it lengthens the transaction holding locks; use an outbox pattern instead

### Flashcards
- Transaction :: A unit of work executed with ACID guarantees, bounded by BEGIN and COMMIT/ROLLBACK
- Serializability :: Concurrent execution equivalent to some serial order
- Savepoint :: Named point inside a transaction to partially roll back to
- Autocommit mode :: Each statement is its own transaction
- Transaction states :: Active, partially committed, committed, failed, aborted
- Transactional outbox :: Write the outgoing event in the same DB transaction; a separate process publishes it
- ACID C vs CAP C :: ACID C = constraints/invariants hold; CAP C = linearizability

# Isolation levels and anomalies
<!-- mins: 12 | tags: dbms, isolation, concurrency -->

## The problem

Perfect isolation (serializable) makes transactions wait for or abort each other. Many apps accept some anomalies in exchange for throughput. You must know exactly **which** anomalies each level allows, because bugs from weak isolation are silent and appear only under load.

## The anomalies

Notation: T1, T2 are concurrent transactions.

**Dirty read**: reading data written by a transaction that has **not committed**.

```text
T1: UPDATE acct SET bal = 0 WHERE id = 1      (not committed)
T2: SELECT bal FROM acct WHERE id = 1  -> 0
T1: ROLLBACK
T2 acted on a value that never existed.
```

**Non-repeatable read (fuzzy read)**: reading the same row twice in one transaction and getting different values, because another transaction committed an update in between.

```text
T1: SELECT bal WHERE id = 1  -> 500
T2: UPDATE bal = 400 WHERE id = 1; COMMIT
T1: SELECT bal WHERE id = 1  -> 400
```

**Phantom read**: re-running a **range/predicate** query returns a different **set** of rows, because another transaction inserted or deleted matching rows.

```text
T1: SELECT COUNT(*) FROM orders WHERE day = today -> 10
T2: INSERT INTO orders (day) VALUES (today); COMMIT
T1: SELECT COUNT(*) ... -> 11
```

**Lost update**: two read-modify-write cycles overlap and one overwrites the other.

```text
T1: read stock = 10          T2: read stock = 10
T1: write stock = 9          T2: write stock = 9
Two items sold, stock should be 8.
```

**Write skew**: two transactions read an **overlapping set** of data, each makes a decision based on what it read, and each writes a **different** row. Individually fine; together they violate an invariant.

```text
Rule: at least one doctor must be on call. Asha and Ravi are both on call.
T1 (Asha): SELECT COUNT(*) on call -> 2; so Asha may leave: UPDATE asha SET on_call = false
T2 (Ravi): SELECT COUNT(*) on call -> 2; so Ravi may leave: UPDATE ravi SET on_call = false
Both commit. Zero doctors on call.
```

No row was written twice, so row locks on written rows do not catch it. Write skew is the anomaly that separates **snapshot isolation** from true serializability.

## The standard levels

| Level | Dirty read | Non-repeatable read | Phantom |
|---|---|---|---|
| Read Uncommitted | possible | possible | possible |
| Read Committed | prevented | possible | possible |
| Repeatable Read | prevented | prevented | possible (per SQL standard) |
| Serializable | prevented | prevented | prevented |

The standard defines levels by these three anomalies only, which turned out to be incomplete: lost update and write skew are not in the table, and real implementations differ.

## What real databases do

**PostgreSQL** (default: **Read Committed**)
- Read Uncommitted behaves as Read Committed (never shows dirty data).
- Read Committed: each **statement** sees a fresh snapshot of committed data.
- Repeatable Read is implemented as **snapshot isolation**: the whole **transaction** sees one snapshot taken at its first query. Prevents phantoms too (stronger than the standard). If you try to update a row that another transaction changed and committed after your snapshot, you get a serialization error and must retry, which prevents lost updates. **Write skew is still possible.**
- Serializable is **SSI** (Serializable Snapshot Isolation): snapshot isolation plus tracking of read/write dependencies; aborts one transaction when a dangerous pattern appears. Prevents write skew. Apps must retry on serialization failures.

**MySQL InnoDB** (default: **Repeatable Read**)
- Plain `SELECT` is a consistent snapshot read (MVCC) for the whole transaction.
- Locking reads (`SELECT ... FOR UPDATE`) and UPDATE/DELETE read the **latest committed** data and take **next-key locks** (row lock + gap lock before it), which block inserts into scanned ranges and so prevent phantoms for locking reads.
- Lost updates are **not** automatically detected in InnoDB Repeatable Read: two transactions doing `SELECT` then `UPDATE stock = 9` from app-side values both succeed. Use `FOR UPDATE`, atomic `UPDATE stock = stock - 1`, or optimistic version checks.
- Serializable converts plain SELECTs into shared-locking reads.

**Oracle** and **SQL Server** default to Read Committed. Oracle's "Serializable" is actually snapshot isolation.

## How each level is typically implemented

- **Read Committed** with MVCC: each statement reads the newest committed version as of statement start. With locking: short-lived shared locks on reads, long write locks.
- **Repeatable Read / Snapshot**: one snapshot per transaction (MVCC), or hold read locks until commit.
- **Serializable**: strict two-phase locking with predicate/range locks, or SSI.

## Fixing lost updates and write skew

- **Atomic update**: `UPDATE item SET stock = stock - 1 WHERE id = 5 AND stock > 0;` The database does the read-modify-write under a row lock. Best when possible.
- **Pessimistic lock**: `SELECT ... FOR UPDATE` then update.
- **Optimistic check**: `UPDATE ... SET stock = 9, version = version + 1 WHERE id = 5 AND version = 3;` If 0 rows are affected, someone else won; retry.
- **Write skew**: use Serializable, or lock the rows you read with `FOR UPDATE` (the on-call doctors), or materialize the conflict (a row that both transactions must update), or a constraint.

## Pitfalls

- Assuming "Repeatable Read" means the same thing in Postgres and MySQL. It does not.
- Assuming Serializable never fails. It aborts transactions; your code must retry.
- Thinking snapshot isolation is serializable. Write skew breaks it.

### Interview angle

Classic: "explain isolation levels and the anomalies each prevents" (draw the table). SDE-2 follow-ups: "what is the default in Postgres/MySQL?" (RC / RR), "how would you prevent overselling inventory?" (atomic conditional update, FOR UPDATE, or optimistic version), "what is write skew?" (doctors on call). Mentioning snapshot isolation and SSI signals depth.

### Check yourself
- Dirty read vs non-repeatable read? :: Dirty: reading uncommitted data. Non-repeatable: re-reading a row returns a different committed value
- What is a phantom read? :: Re-running a predicate query returns a different set of rows because of concurrent inserts/deletes
- Default isolation level of Postgres and MySQL InnoDB? :: Postgres: Read Committed. MySQL InnoDB: Repeatable Read
- Explain write skew with an example :: Two doctors both see 2 on call and each removes themself, updating different rows; invariant "at least one on call" breaks
- Three ways to prevent a lost update on stock? :: Atomic UPDATE stock = stock - 1 WHERE stock > 0; SELECT ... FOR UPDATE; optimistic version column check

### Flashcards
- Read Committed prevents :: Dirty reads only
- Repeatable Read (standard) prevents :: Dirty and non-repeatable reads; phantoms allowed by the standard
- Serializable :: Result equivalent to some serial execution; prevents all anomalies
- Snapshot isolation :: Each transaction reads a consistent snapshot from its start; allows write skew
- Postgres Serializable implementation :: SSI (Serializable Snapshot Isolation): aborts transactions on dangerous dependency patterns
- InnoDB next-key lock :: Row lock plus gap lock before it; prevents inserts into a scanned range
- Must apps retry under Serializable? :: Yes, serialization failures abort transactions that must be retried

# Concurrency control: locks, 2PL, MVCC
<!-- mins: 13 | tags: dbms, locking, mvcc, concurrency -->

## The problem

Isolation levels are promises. **Concurrency control** is the machinery that keeps them. Two families: **pessimistic** (prevent conflicts by locking before access) and **optimistic/multi-version** (let transactions proceed, detect or sidestep conflicts).

## Lock modes

- **Shared (S) lock**: for reading. Many transactions can hold S on the same item.
- **Exclusive (X) lock**: for writing. Only one holder; conflicts with S and X.

Compatibility:

```text
         held S   held X
want S    yes      no
want X    no       no
```

## Granularity and intention locks

Locks can be on a row, page, or whole table. Fine (row) locks give more concurrency but more lock-management overhead; coarse (table) locks are cheap but block more. Some systems **escalate** many row locks into a table lock (SQL Server does; InnoDB does not).

Problem: T1 holds X locks on some rows; T2 wants an X lock on the whole table. Checking every row lock is slow. Solution: **intention locks** at the table level.

- **IS** (intention shared): "I hold or will take S locks on some rows inside."
- **IX** (intention exclusive): "I hold or will take X locks on some rows inside."
- **SIX**: S on the whole table plus IX.

Before locking a row in X, a transaction takes IX on the table. A request for a table-level X lock conflicts with any IX/IS, so it is detected with one check. IX is compatible with IX, so many transactions can update different rows concurrently.

## Two-phase locking (2PL)

Locking individual items is not enough; you need a **protocol** about when to release.

**2PL**: each transaction has
1. a **growing phase**: acquires locks, releases none;
2. a **shrinking phase**: releases locks, acquires none.

Once you release any lock, you can never acquire another. Theorem: 2PL guarantees **conflict-serializable** schedules.

Problem: if T1 releases an X lock before committing, T2 can read that value, and if T1 then aborts, T2 must abort too (**cascading aborts**), and T2 may have already committed (unrecoverable).

**Strict 2PL**: hold all **X locks until commit/abort**. **Rigorous 2PL**: hold **all** locks until commit/abort. This prevents dirty reads and cascading aborts. Practical lock-based databases use strict or rigorous 2PL.

Phantoms with 2PL: locking existing rows does not stop new rows from being inserted into a range. Needs **predicate locks** or **range/gap locks** (InnoDB next-key locks) on the index.

## Deadlocks

```text
T1: lock row A (X)            T2: lock row B (X)
T1: wait for row B            T2: wait for row A     -> cycle, both stuck
```

Databases handle this by:
- **Detection**: maintain a **wait-for graph** (edge T1 → T2 when T1 waits for T2's lock); periodically or on each wait, look for a cycle; abort a **victim** (often the transaction with least work done). InnoDB and Postgres do this; the victim gets a deadlock error.
- **Timeouts**: give up after waiting too long (`innodb_lock_wait_timeout`).
- **Prevention** via timestamps: **wait-die** (older waits for younger; younger requesting from older dies) and **wound-wait** (older preempts/aborts younger; younger waits for older). Both use transaction age to make cycles impossible.

Application-level prevention: **acquire locks in a consistent order** (always lock the lower account id first in a transfer), keep transactions short, and retry on deadlock errors.

## MVCC (multi-version concurrency control)

Idea: instead of making readers wait for writers, keep **multiple versions** of each row. Readers see the version that was committed as of their **snapshot**; writers create new versions. **Readers never block writers and writers never block readers.** Writers still conflict with writers.

Postgres mechanism (simplified):
- Every row version (tuple) has `xmin` (transaction id that created it) and `xmax` (transaction id that deleted or replaced it).
- An UPDATE writes a **new tuple** and sets `xmax` on the old one.
- A snapshot records which transaction ids were committed when it was taken. A tuple is visible if `xmin` committed before the snapshot and `xmax` is empty, aborted, or not yet committed as of the snapshot.
- Old versions no longer visible to anyone are garbage; **VACUUM** reclaims them. Long-running transactions prevent cleanup and cause **bloat**.

InnoDB mechanism: updates happen in place in the clustered index; the old version is kept in the **undo log**, and each row points to its previous version (a version chain). A reader with an older **read view** follows the chain back. A purge thread cleans undo records no longer needed.

Example under snapshot isolation:

```text
t1: T1 BEGIN, snapshot S1; reads balance = 500 (version v1)
t2: T2 UPDATE balance = 400 -> creates v2; COMMIT
t3: T1 reads balance again -> still 500 (v1 visible to S1)
t4: new transaction T3 reads -> 400 (v2)
```

## Optimistic vs pessimistic locking (application level)

**Pessimistic**: lock first, then work.

```sql
BEGIN;
SELECT stock FROM item WHERE id = 5 FOR UPDATE;  -- X row lock, others wait
-- app checks stock > 0
UPDATE item SET stock = stock - 1 WHERE id = 5;
COMMIT;
```

`SELECT ... FOR UPDATE` locks the selected rows until the transaction ends; other `FOR UPDATE` or writes on them block. Variants: `FOR SHARE` (shared lock), `NOWAIT` (error instead of waiting), `SKIP LOCKED` (skip rows locked by others: the standard way to build a job queue where many workers each grab different pending rows).

**Optimistic**: do not lock; detect conflicts at write time with a **version column**.

```sql
SELECT id, stock, version FROM item WHERE id = 5;    -- stock 10, version 7
-- app computes new stock 9
UPDATE item SET stock = 9, version = version + 1
WHERE id = 5 AND version = 7;
-- 1 row affected: success. 0 rows: someone else updated; reload and retry.
```

This works even across separate HTTP requests (a user edits a form for 5 minutes) where holding a DB lock is impossible. JPA/Hibernate `@Version` implements exactly this.

| | Pessimistic | Optimistic |
|---|---|---|
| Best when | Conflicts are frequent | Conflicts are rare |
| Cost | Waiting, deadlock risk | Retries on conflict |
| Across user think time | Not practical | Works well |

## Pitfalls

- `FOR UPDATE` outside an explicit transaction in autocommit mode locks and immediately releases: useless.
- Forgetting the `version` check in WHERE turns optimistic locking into a lost-update bug.
- MVCC does not eliminate write-write conflicts; two updates to the same row still serialize on the row lock.

### Interview angle

"How does MVCC work?" "What is 2PL and why strict 2PL?" "How do you handle deadlocks?" "Optimistic vs pessimistic locking, which for a ticket booking system?" For a hot seat with high contention, pessimistic (`FOR UPDATE` / `SKIP LOCKED`) or an atomic conditional UPDATE; for rarely contended edits like profile updates, optimistic with a version column.

### Check yourself
- What does the growing/shrinking rule of 2PL guarantee? :: Conflict-serializable schedules
- Why strict 2PL instead of basic 2PL? :: Holding X locks until commit prevents dirty reads and cascading aborts
- Why do intention locks exist? :: So a table-level lock request can detect conflicting row locks with one check instead of scanning all row locks
- How does MVCC let readers avoid blocking? :: Writers create new row versions; readers read the version visible to their snapshot
- How does optimistic locking with a version column detect conflicts? :: UPDATE ... WHERE id = ? AND version = old; zero rows affected means another writer won, so retry

### Flashcards
- S vs X lock compatibility :: S compatible with S only; X compatible with nothing
- Deadlock detection :: Find a cycle in the wait-for graph and abort a victim
- Wait-die :: Older transaction waits for younger; younger requesting a lock held by older aborts
- Wound-wait :: Older transaction aborts (wounds) younger holder; younger waits for older
- Postgres MVCC cleanup :: VACUUM removes dead tuples no snapshot can see
- InnoDB old versions live in :: The undo log (version chain)
- SELECT ... FOR UPDATE SKIP LOCKED use :: Job queues: each worker grabs unlocked pending rows
- Application deadlock prevention :: Acquire locks in a consistent global order and keep transactions short

# Recovery and durability: WAL, checkpoints, ARIES
<!-- mins: 10 | tags: dbms, recovery, wal -->

## The problem

The buffer pool keeps modified pages in RAM and writes them to disk later (writing every page at every commit would be far too slow, mostly random I/O). So at any moment:
- Some **committed** changes may exist only in RAM (lost on crash: violates durability).
- Some **uncommitted** changes may already be on disk (a dirty page was evicted early: violates atomicity).

Recovery must **redo** the first kind and **undo** the second.

## Buffer policies

- **Steal**: the buffer pool may write a page with uncommitted changes to disk (needed to evict pages when memory is full). Requires **undo** capability.
- **No-force**: commit does not force data pages to disk. Requires **redo** capability.

Real databases use **steal + no-force** for performance, which is why they need both undo and redo, and the log is how they get them.

## Write-ahead logging (WAL)

Analogy: a shopkeeper writes every sale in a journal before rearranging the shelves. If the shop is ransacked mid-rearrangement, the journal says exactly what the shelves should look like.

Rules:
1. **Log before data**: a log record describing a change must be on stable storage **before** the modified data page is written to disk.
2. **Log before commit**: all log records of a transaction, including its COMMIT record, must be flushed before the commit is acknowledged.

Why this is fast: the log is **append-only sequential** writes, and one fsync can cover many transactions' commits (**group commit**). Data pages are flushed lazily in the background.

A log record typically holds: **LSN** (log sequence number, monotonically increasing), transaction id, page id, the **redo** information (new value or operation) and the **undo** information (old value), and a pointer to the transaction's previous record. Each data page stores the **pageLSN**: the LSN of the latest change applied to it.

## Checkpoints

Without checkpoints, recovery would replay the log from the beginning of time. A **checkpoint** records a point from which recovery can start. A **fuzzy checkpoint** (used in practice) does not stop the world: it writes the list of active transactions and dirty pages (with the earliest LSN that dirtied each) to the log, while normal work continues. Background writers keep flushing dirty pages, so the redo starting point keeps moving forward and old log segments can be recycled.

## ARIES at a high level

ARIES (IBM, 1992) is the classic recovery algorithm that most modern engines follow in spirit. Three phases after a crash:

```text
Log:  ... [checkpoint] ... T1 update ... T2 update ... T1 COMMIT ... T2 update ... CRASH
                ^ start
1. Analysis: scan forward from checkpoint; rebuild the dirty page table and the
             transaction table; find losers (T2: no commit) and winners (T1).
2. Redo:     from the earliest LSN in the dirty page table, re-apply every logged
             change whose LSN > pageLSN. "Repeat history", including losers' changes.
3. Undo:     roll back loser transactions in reverse LSN order, writing a
             compensation log record (CLR) for each undone change.
```

Key ideas:
- **Repeating history**: redo everything (even losers), restoring the exact pre-crash state, then undo losers. This simplifies correctness.
- **pageLSN check**: a change is redone only if the page does not already reflect it, so redo is **idempotent**.
- **CLRs** make undo idempotent too: if the system crashes during recovery, it does not undo the same change twice.

## Worked example

Balance of Asha = 500, Ravi = 100.

```text
LSN 10: T1 update Asha 500 -> 400
LSN 11: T1 update Ravi 100 -> 200
LSN 12: T1 COMMIT                  (flushed; client told success)
LSN 13: T2 update Ravi 200 -> 150
         page with Ravi (pageLSN 13) evicted to disk (steal)
         page with Asha still only in RAM (no-force)
CRASH
```

Recovery:
- Analysis: T1 committed (winner), T2 active (loser).
- Redo: Asha's page on disk has pageLSN < 10, so redo LSN 10: Asha = 400. Ravi's page has pageLSN 13, so skip 11 and 13 (already applied).
- Undo: T2 is a loser; undo LSN 13: Ravi 150 → 200; write a CLR.
- Final: Asha 400, Ravi 200. T1 durable, T2 gone. Correct.

## Real-world names

- Postgres: **WAL** in `pg_wal`; also streamed to replicas for replication and archived for point-in-time recovery. Undo is not needed in the log because of MVCC: aborted tuple versions are simply invisible and cleaned by VACUUM.
- InnoDB: **redo log** (`ib_logfile` / `#innodb_redo`) plus **undo logs**; also a **doublewrite buffer** to survive torn (partially written) pages. The **binlog** is a separate logical log used for replication and point-in-time recovery.
- Shadow paging is an alternative (copy-on-write pages, swap a root pointer at commit), used in some systems such as LMDB; it avoids a log but fragments data.

## Pitfalls

- "Durable means written to the data file." No: durable means the **log** is on stable storage.
- Disabling fsync (`synchronous_commit = off`, `innodb_flush_log_at_trx_commit = 2`) increases throughput but can lose the last moments of committed transactions on crash. Know this trade-off.
- WAL protects against crashes, not against disk loss. That needs replicas or backups.

### Interview angle

"How does a database guarantee durability without writing every page on commit?" Answer: WAL, sequential log flushed at commit, group commit, lazy page writes, redo on recovery. SDE-2 follow-up: "what if an uncommitted change reached disk?" (steal policy; undo during recovery). Name ARIES's three phases.

### Check yourself
- State the two WAL rules :: Log record must reach stable storage before the data page it describes; all of a transaction's log records (incl. commit) must be flushed before commit is acknowledged
- Why do databases need both redo and undo? :: No-force means committed changes may be missing on disk (redo); steal means uncommitted changes may be on disk (undo)
- Name ARIES's three phases :: Analysis, Redo (repeat history), Undo (roll back losers with CLRs)
- What does a checkpoint achieve? :: Bounds how much log must be scanned on recovery and lets old log be recycled
- Why is WAL faster than forcing data pages at commit? :: Log writes are sequential appends and group commit amortizes fsync; data pages are random writes done lazily

### Flashcards
- WAL :: Write-ahead log: changes are logged to stable storage before data pages are written
- Steal policy :: Buffer pool may flush pages containing uncommitted changes
- No-force policy :: Commit does not require flushing data pages
- LSN :: Log sequence number; monotonically increasing ID of a log record
- pageLSN purpose :: Skip redo of changes already reflected in the page (idempotent redo)
- CLR :: Compensation log record written when undoing a change, so undo is never repeated
- Group commit :: One fsync flushes the commit records of many transactions together
- InnoDB doublewrite buffer :: Protects against torn pages from partial page writes

# Storage engines: pages, row vs column, B-tree vs LSM
<!-- mins: 12 | tags: dbms, storage, lsm, oltp, olap -->

## The problem

Everything so far assumed "rows on disk". How rows are laid out determines what is fast. A layout great for "update one order" is terrible for "sum revenue over 3 years", and a layout great for heavy writes may be slower for reads. The **storage engine** is the component that decides this.

## Pages and heap files

Disk I/O happens in **pages** (Postgres 8 KB, InnoDB 16 KB). A **slotted page** layout:

```text
+-------------------------------------------------+
| header: pageLSN, free space pointers, ...       |
| slot array: [off1][off2][off3] -->               |
|                                                 |
|                 free space                      |
|                                                 |
|        <-- [tuple3][tuple2][tuple1]             |
+-------------------------------------------------+
```

The slot array grows from the front, tuples from the back. A row is addressed by **(page number, slot number)**, which is what Postgres's ctid is. Slots let tuples move within a page without changing their address.

A **heap file** is an unordered collection of such pages: new rows go wherever there is free space. Postgres tables are heaps; InnoDB tables are B+ trees clustered by primary key (an "index-organized table").

## Row stores vs column stores

**Row store (NSM)**: all columns of a row stored together.

```text
page: [1, Asha, Eng, 90][2, Ravi, Eng, 40][3, Meera, HR, 70]
```

Great for OLTP: fetch or update one whole row with one page access.

**Column store (DSM)**: each column stored separately.

```text
id:     [1, 2, 3, ...]
name:   [Asha, Ravi, Meera, ...]
dept:   [Eng, Eng, HR, ...]
salary: [90, 40, 70, ...]
```

Great for OLAP: `SELECT dept, AVG(salary) FROM emp GROUP BY dept` reads only two columns out of maybe 100. Same-type values compress extremely well (run-length encoding for `Eng, Eng, Eng`, dictionary encoding, bit packing), and CPUs process them in vectorized batches. Cost: inserting or updating one row touches many column files, so writes are batched.

| | OLTP | OLAP |
|---|---|---|
| Workload | Many small reads/writes by key | Few huge scans and aggregations |
| Example query | Get order 123; update stock | Revenue by region per month for 3 years |
| Rows per query | Few | Millions to billions |
| Layout | Row store | Column store |
| Examples | Postgres, MySQL, Oracle | Snowflake, BigQuery, Redshift, ClickHouse, Parquet files |

Typical architecture: OLTP database for the app, data copied via ETL/CDC into a column-store warehouse for analytics.

## B-tree engines (update in place)

A B+ tree engine (InnoDB, Postgres indexes) finds the page holding a key and modifies it **in place**, with WAL for durability.

- Reads: one tree traversal, predictable.
- Writes: random I/O (the page could be anywhere); a small change rewrites a whole page; page splits fragment space. Each logical write may cause several physical writes (WAL + page + doublewrite): **write amplification**.

## LSM trees (log-structured merge trees)

Designed for **write-heavy** workloads. Idea: never update in place; buffer writes in memory, then flush them as sorted immutable files, merging files in the background.

```text
write --> WAL (append) + memtable (in-memory sorted tree, e.g. skiplist)
                   |
            memtable full -> flush as immutable SSTable
                   v
 L0:  [SST][SST][SST]          (may overlap in key ranges)
 L1:  [SST | SST | SST]         (non-overlapping, sorted)
 L2:  [SST | SST | SST | SST | ...]   (~10x larger each level)
          background compaction merges levels, drops old versions
```

- **Memtable**: sorted in-memory structure receiving all writes. Backed by a WAL for crash safety.
- **SSTable** (sorted string table): immutable on-disk file of sorted key-value pairs, with a sparse index and usually a **Bloom filter**.
- **Write path**: append to WAL, insert in memtable. Done. All disk writes are sequential.
- **Read path**: check memtable, then SSTables from newest to oldest, stopping at the first hit. Bloom filters let you skip files that definitely do not contain the key ("maybe present" or "definitely absent").
- **Deletes**: write a **tombstone** marker; the data is removed during compaction.
- **Compaction**: merge-sort SSTables, keep the newest version of each key, drop tombstoned data. Strategies: **size-tiered** (merge similar-sized files; better write throughput, more space) and **leveled** (non-overlapping levels; better reads and space, more write amplification).

## B-tree vs LSM trade-offs

| | B+ tree | LSM tree |
|---|---|---|
| Write pattern | Random in-place | Sequential appends |
| Write throughput | Lower | Higher |
| Point read | One traversal | Possibly several files (Bloom filters help) |
| Range scan | Excellent (linked leaves) | Merge across levels; good but more work |
| Space | Fragmentation from splits | Old versions until compaction; compresses well |
| Background work | Little | Compaction consumes I/O and can cause latency spikes |
| Amplification | Write amplification from page rewrites | Read amplification; write amplification from compaction |

## Examples

- **InnoDB** (MySQL default): B+ tree clustered by PK, secondary indexes store PK, MVCC via undo logs, redo log, row locks. General OLTP.
- **RocksDB**: embeddable LSM key-value engine (from Facebook, derived from Google's LevelDB). Used inside MyRocks (MySQL on RocksDB), CockroachDB (historically; now Pebble, an LSM in Go), Kafka Streams state stores, and TiKV.
- **Cassandra, ScyllaDB, HBase, Bigtable**: LSM-based, write-optimized wide-column stores.
- **Postgres**: heap + B-tree indexes, MVCC with tuple versions in the heap.

## Pitfalls

- "LSM is always faster." Faster for writes; reads and range scans can be slower, and compaction can cause latency spikes.
- "Column stores are for big data only." They win whenever queries scan few columns over many rows, even at moderate size.

### Interview angle

"Why is Cassandra fast for writes?" (LSM: memtable + WAL, sequential SSTable flushes, no read-before-write). "Row store vs column store, OLTP vs OLAP?" "What is a Bloom filter doing in an LSM tree?" In system design, choosing an LSM-based store for high-ingest data (logs, metrics, events) and a B-tree OLTP store for transactional data is a strong signal.

### Check yourself
- Why are column stores good for analytics? :: Queries read only needed columns, same-type values compress well, and vectorized processing is efficient
- Describe the LSM write path :: Append to WAL, insert into in-memory memtable; when full, flush as an immutable sorted SSTable
- How does an LSM tree handle deletes? :: Writes a tombstone; data is physically removed during compaction
- Role of Bloom filters in LSM reads? :: Quickly tell that an SSTable definitely does not contain a key, avoiding disk reads
- When prefer B-tree over LSM? :: Read-heavy workloads with many point reads and range scans and moderate writes, wanting predictable latency

### Flashcards
- Slotted page :: Page with a slot array pointing to tuples, so tuples can move within the page without changing their (page, slot) address
- Heap file :: Unordered collection of pages holding table rows
- OLTP vs OLAP :: OLTP: many small transactional reads/writes; OLAP: large analytic scans and aggregations
- Memtable :: In-memory sorted buffer of recent writes in an LSM tree
- SSTable :: Immutable sorted on-disk file of key-value pairs
- Compaction :: Background merge of SSTables keeping newest versions and dropping tombstones
- Size-tiered vs leveled compaction :: Size-tiered favors write throughput; leveled favors reads and space
- RocksDB :: Embeddable LSM key-value engine derived from LevelDB

# NoSQL families
<!-- mins: 12 | tags: nosql, redis, mongodb, cassandra -->

## Why NoSQL appeared

Around 2005-2010, web companies hit limits of single-node relational databases: write volumes beyond one machine, schemas changing weekly, data shapes that did not fit tables (graphs, documents), and a need for availability across data centres. "NoSQL" ("not only SQL") is an umbrella for stores that relax some relational features (joins, multi-row transactions, fixed schema) to gain **horizontal scale, flexible schemas, or specialized access patterns**.

The key mental shift: in relational design you model the **data** then write any query; in most NoSQL design you model the **queries** (access patterns) first and shape the data for them.

## 1. Key-value stores

Model: a giant distributed hash map, `get(key)`, `put(key, value)`, `delete(key)`. The value is opaque (or a simple structure).

- Examples: **Redis**, Memcached, Amazon DynamoDB (also document-ish), etcd, RocksDB (embedded).
- Redis specifics: in-memory, single-threaded command execution (so each command is atomic), rich data structures (strings, hashes, lists, sets, sorted sets, streams, HyperLogLog), optional persistence (RDB snapshots, AOF log), TTL on keys.
- Use for: caching, sessions, rate limiters (`INCR` + `EXPIRE`), leaderboards (sorted sets), distributed locks (with care), pub/sub, counters.
- Not for: queries by anything other than the key, complex relationships, datasets far larger than RAM (for Redis).

## 2. Document stores

Model: collections of self-describing documents (JSON/BSON) with nested objects and arrays. Queries can filter on any field, with secondary indexes.

```json
{
  "_id": "order_123",
  "customer": {"id": 7, "name": "Asha"},
  "items": [
    {"sku": "P1", "qty": 2, "price": 250},
    {"sku": "P9", "qty": 1, "price": 999}
  ],
  "status": "shipped"
}
```

- Examples: **MongoDB**, Couchbase, Firestore, Amazon DocumentDB.
- Strength: an aggregate that is read together is stored together (no joins to load an order). Flexible schema per document.
- Modelling rule: **embed** when data is owned by and read with the parent (order items); **reference** when data is shared, large, or unbounded (a product referenced by many orders, or comments that grow forever; MongoDB documents are capped at 16 MB).
- MongoDB supports multi-document ACID transactions since 4.0 (replica sets) and 4.2 (sharded), but they cost more than single-document operations, which are always atomic.
- Use for: product catalogs, content management, user profiles, event payloads with varying shape.

## 3. Wide-column stores

Model: rows identified by a **partition key**, each partition holding many rows sorted by a **clustering key**. Think "a distributed sorted map of maps". Data is placed on nodes by hashing the partition key.

```sql
-- Cassandra CQL
CREATE TABLE messages_by_chat (
  chat_id    uuid,
  sent_at    timeuuid,
  sender_id  uuid,
  body       text,
  PRIMARY KEY ((chat_id), sent_at)
) WITH CLUSTERING ORDER BY (sent_at DESC);
```

Query "latest 50 messages in chat X" hits one partition on one replica set and reads a contiguous sorted range. Very fast.

- Examples: **Apache Cassandra**, ScyllaDB, HBase, Google Bigtable.
- Strength: massive write throughput (LSM storage), linear horizontal scaling, multi-datacenter replication, tunable consistency (Cassandra).
- Constraints: you design one table **per query**; no joins; filtering on non-key columns is discouraged; a partition must not grow unbounded (bucket by time, e.g. `(chat_id, month)`).
- Use for: messaging, time-ordered events, IoT ingest, activity feeds, write-heavy workloads at large scale.

## 4. Graph databases

Model: **nodes** and **edges** (relationships), both with properties. Traversing an edge is a pointer hop (index-free adjacency), not a join.

```text
(Asha)-[:FOLLOWS]->(Ravi)-[:FOLLOWS]->(Meera)
(Asha)-[:PURCHASED]->(Laptop)<-[:PURCHASED]-(Ravi)
```

```text
// Cypher (Neo4j): friends of friends of Asha who are not already friends
MATCH (a:Person {name:'Asha'})-[:FOLLOWS]->()-[:FOLLOWS]->(fof)
WHERE NOT (a)-[:FOLLOWS]->(fof) AND fof <> a
RETURN DISTINCT fof.name
```

- Examples: **Neo4j**, Amazon Neptune, JanusGraph.
- Use for: social graphs, recommendations, fraud rings, knowledge graphs, network topology: queries with many hops of variable depth, where SQL would need many self-joins or recursive CTEs.
- Not for: bulk aggregations over all records, simple CRUD.

## 5. Time-series databases

Model: measurements `(series/tags, timestamp, value)`, append-mostly, queried by time range with downsampling.

- Examples: **InfluxDB**, TimescaleDB (Postgres extension), Prometheus, QuestDB.
- Features: time-partitioned storage, compression of sequential timestamps and values (delta, delta-of-delta encoding), retention policies, continuous aggregates/rollups.
- Use for: metrics, monitoring, IoT sensor data, financial ticks.

## 6. Search engines

Model: documents indexed into an **inverted index**: term → list of documents (postings) containing it, with positions and frequencies. Supports full-text relevance ranking (BM25), fuzzy matching, faceting, and aggregations.

```text
"fast"   -> [doc1, doc4, doc9]
"laptop" -> [doc1, doc2, doc9]
query "fast laptop" -> intersect/union postings, score by relevance
```

- Examples: **Elasticsearch**, OpenSearch, Apache Solr (all built on Lucene).
- Use for: product search, log search (ELK stack), autocomplete.
- Usually **not** the system of record: data is synced from the primary database (often via CDC), and indexing is near-real-time (refresh interval, about 1 second by default), not immediately consistent.

## Summary table

| Family | Data model | Strength | Example |
|---|---|---|---|
| Key-value | key → blob | Fastest lookups, caching | Redis, DynamoDB |
| Document | JSON documents | Flexible schema, aggregates together | MongoDB |
| Wide-column | partition → sorted rows | Huge write scale, multi-DC | Cassandra, HBase |
| Graph | nodes + edges | Multi-hop traversals | Neo4j |
| Time-series | (tags, time, value) | Time-range ingest/query, compression | InfluxDB, TimescaleDB |
| Search | inverted index | Full-text relevance | Elasticsearch |

## Pitfalls

- "NoSQL has no schema." The schema moves into application code (schema-on-read); you still need to manage it.
- "NoSQL doesn't support transactions." Many now do in limited forms (single-document or single-partition atomicity; some multi-document).
- Using Elasticsearch or Redis as the only copy of critical data without understanding their durability settings.

### Interview angle

In system design, name the family and the reason: "chat messages in Cassandra partitioned by chat_id, clustered by time, because it is write-heavy and read by recent range"; "sessions and rate limits in Redis"; "product search in Elasticsearch fed by CDC from Postgres". Interviewers look for access-pattern-driven choices, not buzzwords.

### Check yourself
- What is the core modelling difference between relational and most NoSQL design? :: Relational models data then queries flexibly; NoSQL models the access patterns first and shapes data to fit them
- When embed vs reference in a document store? :: Embed data owned by and read with the parent; reference shared, large, or unboundedly growing data
- Why is a wide-column store good for chat messages? :: Partition by chat_id keeps a chat on one replica set; clustering by time gives fast sorted range reads; LSM gives high write throughput
- What is an inverted index? :: A map from each term to the list of documents containing it, used for full-text search
- Give three Redis use cases :: Caching, rate limiting with INCR/EXPIRE, leaderboards with sorted sets (also sessions, locks, pub/sub)

### Flashcards
- Key-value examples :: Redis, Memcached, DynamoDB, etcd
- Document store example and format :: MongoDB, BSON/JSON documents
- Wide-column examples :: Cassandra, ScyllaDB, HBase, Bigtable
- Graph database example and query language :: Neo4j with Cypher
- Time-series database examples :: InfluxDB, TimescaleDB, Prometheus
- Search engine examples :: Elasticsearch, OpenSearch, Solr (Lucene-based)
- Cassandra primary key parts :: Partition key (placement) + clustering key (sort order within partition)
- Index-free adjacency :: Graph DB nodes point directly to neighbours, so traversals are pointer hops, not joins

# SQL vs NoSQL: a decision framework
<!-- mins: 8 | tags: nosql, sql, system-design -->

## The problem

"Should we use SQL or NoSQL?" is a trap if answered with slogans ("NoSQL scales, SQL doesn't"). Modern Postgres handles tens of thousands of transactions per second on one box and scales reads with replicas; modern NoSQL stores offer transactions. The right answer comes from **data shape, access patterns, consistency needs, and scale**.

## Ask these questions, in order

**1. What are the consistency and transaction requirements?**
Money, inventory, bookings, anything with invariants across multiple rows or entities: strongly prefer a relational database with ACID transactions. Re-implementing multi-entity transactions on top of an eventually consistent store is a common source of bugs.

**2. How relational is the data, and how ad hoc are the queries?**
Many entities with many relationships, queried in ways you cannot predict (admin panels, reporting, new features next quarter): SQL. Joins and a flexible query language let you answer new questions without remodelling.
Few, well-known access patterns ("get user by id", "latest messages of chat X"): NoSQL can be modelled precisely for them.

**3. What is the data shape?**
- Uniform, tabular: SQL.
- Self-contained aggregates with variable fields (catalog items with different attributes per category): document store, or Postgres `JSONB`.
- Highly connected, multi-hop queries: graph database.
- Append-only time-stamped measurements: time-series store.
- Free text with relevance ranking: search engine (as a secondary index).

**4. What is the scale and workload?**
- Writes beyond what one leader node can handle (hundreds of thousands of writes per second, sustained), or data in many terabytes to petabytes with simple access patterns: wide-column (Cassandra) or DynamoDB-style key-value.
- Mostly reads: a relational primary with read replicas and a cache usually suffices.
- Global multi-region writes with high availability: leaderless/multi-leader NoSQL, or distributed SQL (Spanner, CockroachDB, YugabyteDB) if you also need transactions.

**5. Operational and team factors.**
Team expertise, managed offerings available, tooling, cost. A boring, well-understood database operated well beats an exotic one operated poorly.

## Comparison

| Aspect | Relational (SQL) | NoSQL (typical) |
|---|---|---|
| Schema | Fixed, enforced by DB (schema-on-write) | Flexible, enforced by app (schema-on-read) |
| Query | Rich SQL, joins, ad hoc | Access-pattern specific; limited joins |
| Transactions | Multi-row, multi-table ACID | Often single-key/document; some offer more |
| Consistency | Strong on a single node | Often tunable or eventual |
| Scaling | Vertical + read replicas; sharding is manual or via distributed SQL | Built-in horizontal partitioning |
| Integrity | FKs, constraints | Mostly application-enforced |

## Worked decisions

- **Payments ledger**: Postgres/MySQL. Multi-row transactions, constraints, auditability.
- **Product catalog with category-specific attributes**: MongoDB, or Postgres with a `JSONB` attributes column and GIN index. Mention both; choosing Postgres + JSONB keeps transactions and joins with orders.
- **Chat messages for 100M users**: Cassandra/ScyllaDB partitioned by `(chat_id, time bucket)`; write-heavy, read latest range.
- **Session store and rate limiting**: Redis with TTLs.
- **Friend recommendations**: graph database, or precomputed results stored in a key-value store.
- **Search bar**: Elasticsearch fed from the primary DB via CDC.
- **Analytics dashboard over years of events**: column-store warehouse (BigQuery, Snowflake, ClickHouse).

## Polyglot persistence

Large systems commonly use several stores, each for what it does best: Postgres as the system of record, Redis as a cache, Elasticsearch for search, a warehouse for analytics, Kafka moving changes between them. The cost is keeping them in sync (CDC, outbox pattern) and operational complexity.

## Pitfalls

- Choosing NoSQL "for scale" when the dataset fits comfortably on one machine.
- Choosing a document store and then needing many cross-document joins and transactions.
- Forgetting that NoSQL schema flexibility means old and new document shapes coexist; the code must handle both.

### Interview angle

State requirements first, then pick: "Because orders need multi-row transactions and ad hoc reporting, I'd use Postgres; for the activity feed, which is write-heavy and read by user and time, I'd use Cassandra." Mentioning distributed SQL (Spanner, CockroachDB) when both scale and transactions are needed shows breadth. Avoid "NoSQL is faster".

### Check yourself
- First question to ask when choosing SQL vs NoSQL? :: What transactional and consistency guarantees the data needs (multi-entity invariants favour SQL)
- When do ad hoc queries favour SQL? :: When future query patterns are unknown or varied; joins and SQL answer new questions without remodelling
- Option when you need both horizontal scale and ACID transactions? :: Distributed SQL such as Spanner, CockroachDB, YugabyteDB
- How can Postgres handle variable product attributes? :: A JSONB column with a GIN index, keeping relational joins and transactions
- What is polyglot persistence? :: Using several specialized datastores in one system, each for the workload it fits best

### Flashcards
- Schema-on-write vs schema-on-read :: DB enforces structure at write time vs application interprets structure at read time
- Best store for a payments ledger :: Relational ACID database (Postgres/MySQL)
- Best store for write-heavy time-ordered data at huge scale :: Wide-column store such as Cassandra
- Search bar backing store :: Elasticsearch/OpenSearch synced from primary DB via CDC
- Analytics over years of events :: Column-store warehouse (BigQuery, Snowflake, ClickHouse)
- Common bad reason to pick NoSQL :: "For scale" when data fits easily on one machine

# CAP, PACELC and consistency models
<!-- mins: 12 | tags: distributed, cap, consistency -->

## The problem

Once data is copied across machines (for availability or scale), copies can disagree. Networks drop or delay messages. You need precise language for **what a client is guaranteed to see**, and a way to reason about what is impossible.

## CAP theorem, precisely

For a replicated data store, when a **network partition** occurs (some nodes cannot talk to others), you must choose between:

- **Consistency (C)**: here meaning **linearizability**: every read sees the most recent completed write, as if there were a single copy.
- **Availability (A)**: every request to a **non-failing** node receives a (non-error) response.

You cannot have both during a partition. **Partition tolerance (P)** is not optional in a real network; partitions happen. So CAP is really: **during a partition, choose C or A.**

Why, in one example: nodes N1 and N2 replicate key x = 1. The link between them breaks. A client writes x = 2 to N1. Another client reads x from N2. N2 can either:
- answer `1` (available, but not linearizable: stale), or
- refuse/timeout until it hears from N1 (consistent, but not available).

There is no third option. That is the whole theorem.

- **CP systems** refuse some requests during partitions: e.g. ZooKeeper, etcd, HBase, a single-leader RDBMS whose minority side cannot accept writes, MongoDB with majority write/read concerns.
- **AP systems** keep answering and reconcile later: e.g. Cassandra and DynamoDB-style stores at low consistency levels, CouchDB, DNS.

Common misconceptions:
- "Pick 2 of 3" is misleading: you do not give up P; you choose C or A **only when partitioned**. Without a partition you can have both.
- CAP's C is not ACID's C.
- CAP's A is a strong formal property (every non-failing node answers); many "CP" systems are still highly available in practice.
- Many systems are tunable per request, so labelling an entire product CP or AP is a simplification.

## PACELC

CAP says nothing about normal operation. **PACELC**: if **P**artition, choose **A** or **C**; **E**lse (normal operation), choose **L**atency or **C**onsistency.

Even without partitions, strong consistency requires coordination (waiting for replicas or a leader), which costs latency.

- **PA/EL**: Cassandra, DynamoDB (default settings): available under partition, low latency otherwise.
- **PC/EC**: Spanner, HBase, VoltDB: consistent always, pay latency.
- **PA/EC**: MongoDB has sometimes been classified this way, depending on settings.

## Consistency models (strongest to weakest)

**Linearizability (strong consistency)**: operations appear to take effect atomically at a single point between their start and end, in real-time order. Once a write completes, every subsequent read (by anyone) sees it or something newer. Needed for leader election, locks, unique usernames, account balances.

**Sequential consistency**: all clients see operations in the **same total order**, consistent with each client's own program order, but that order need not match real time. A write may become visible to others "later" as long as everyone agrees on the order.

**Causal consistency**: operations that are **causally related** (a reply after the post it answers; a write after reading a value) are seen by everyone in that order. Concurrent, unrelated operations may be seen in different orders by different clients. The strongest model that remains available under partitions.

**Eventual consistency**: if writes stop, all replicas eventually converge to the same value. No guarantee about what you read in the meantime: you may read stale data or see values go "backwards" across reads.

**Session guarantees** (client-centric, layered on weaker models):
- **Read-your-writes**: after you write, your subsequent reads see that write. (Posting a comment then refreshing should show it.)
- **Monotonic reads**: once you have seen a value, you never see an older one later (no going back in time between replicas).
- **Monotonic writes**: your writes are applied in the order you issued them.
- **Writes-follow-reads**: a write made after reading a value is ordered after that value's write.

## Worked example: social post

Asha posts, then Ravi comments on it.

- Eventual: Meera might see Ravi's comment **before** the post exists (on a lagging replica).
- Causal: Meera sees the post before the comment, always, because the comment causally depends on it.
- Read-your-writes: Asha refreshes after posting and sees her post even if other users do not yet.
- Linearizable: once Asha's post call returns, anyone anywhere sees it on their next read.

## Choosing

- Use linearizability where correctness depends on a single up-to-date value (uniqueness, locks, balances, inventory decrement).
- Use weaker models where staleness is tolerable (like counts, feeds, product views) for lower latency and higher availability.
- Session guarantees often fix the user-visible problems cheaply (route a user's reads to the leader for a short time after they write).

### Interview angle

"Explain CAP" is common; most candidates say "pick two of three". Say instead: partitions are inevitable, so during a partition you choose linearizability or availability; give the two-node example; add PACELC for the normal-case latency trade-off. Then classify: "for a bank balance I'd want CP; for a like counter AP is fine." Know read-your-writes, since replication lag questions lead straight to it.

### Check yourself
- State CAP precisely :: During a network partition, a replicated store must choose between linearizability (C) and every non-failing node responding (A)
- Why is "pick 2 of 3" misleading? :: Partitions cannot be avoided, so P is not a choice; the C-vs-A trade-off only arises during a partition
- What does PACELC add? :: Even without partitions, there is a trade-off between latency and consistency
- Linearizability vs sequential consistency? :: Both give a single total order; linearizability must also respect real-time order of non-overlapping operations
- What is read-your-writes? :: A client always sees its own previous writes in later reads

### Flashcards
- C in CAP :: Linearizability: reads see the latest completed write as if one copy existed
- A in CAP :: Every request to a non-failing node gets a non-error response
- CP system examples :: ZooKeeper, etcd, HBase, Spanner
- AP system examples :: Cassandra, DynamoDB at low consistency levels, CouchDB
- Causal consistency :: Causally related operations are seen in the same order by everyone; concurrent ones may differ
- Eventual consistency :: Replicas converge if writes stop; reads may be stale meanwhile
- Monotonic reads :: A client never sees older data after having seen newer data
- PACELC for Cassandra :: PA/EL

# Replication
<!-- mins: 13 | tags: distributed, replication -->

## Why replicate

Keeping copies of the same data on multiple machines gives:
- **High availability**: if one node dies, another serves.
- **Read scaling**: spread reads across copies.
- **Lower latency**: copies near users in different regions.
- **Durability**: data survives a machine or disk loss.

The hard part is not copying data once; it is handling **changes** to replicated data.

## 1. Leader-follower (single-leader, primary-replica)

One node, the **leader**, accepts all writes. It sends a stream of changes (its WAL, a logical log like MySQL's binlog, or row-change events) to **followers**, which apply them in the same order. Clients may read from the leader or followers.

```text
          writes
client ---------> [Leader] ---- change stream ----> [Follower 1]
                      \------------------------------> [Follower 2]
reads  ---------> any node (followers may be stale)
```

Used by Postgres streaming replication, MySQL replication, MongoDB replica sets, Redis replication.

### Synchronous vs asynchronous

- **Synchronous**: leader waits for the follower to confirm before acknowledging the commit. Follower is guaranteed up to date; but if that follower is slow or down, **writes block**.
- **Asynchronous**: leader acknowledges immediately; followers catch up later. Fast and writes never wait on followers; but if the leader dies, **recent acknowledged writes can be lost**.
- **Semi-synchronous**: one follower synchronous, others async (MySQL semi-sync; Postgres `synchronous_standby_names` with a quorum). Guarantees at least two up-to-date copies without blocking on every follower.

### Replication lag problems

With async followers, reads from a follower can be stale (seconds, sometimes minutes under load). Three classic symptoms and fixes:

1. **Read-your-writes violation**: user updates profile, page reloads from a lagging follower, update "disappears".
   Fix: read the user's own data from the leader; or read from the leader for N seconds after the user writes; or track the write's log position and read only from a replica that has applied it.
2. **Monotonic reads violation**: two refreshes hit different followers; a comment appears then vanishes.
   Fix: pin each user to one replica (hash user id to replica).
3. **Consistent prefix violation**: in a partitioned system, an answer appears before the question.
   Fix: write causally related data to the same partition, or track causal dependencies.

### Failover

When the leader fails:
1. **Detect** failure, usually via heartbeat timeout. Too short a timeout causes unnecessary failovers under load; too long means longer downtime.
2. **Choose** a new leader, ideally the most up-to-date follower (via consensus or an orchestrator such as Patroni or Orchestrator).
3. **Reconfigure**: clients and other followers switch to the new leader.

Dangers:
- **Lost writes**: with async replication, the new leader may lack the old leader's last writes. If the old leader returns, its extra writes conflict and are usually discarded. Worse if those IDs were already used elsewhere (e.g. in a cache or another system).
- **Split brain**: two nodes both believe they are leader and accept writes, diverging data. Prevent with **fencing** (STONITH: shut the other node down, or fencing tokens with monotonically increasing epoch numbers that storage checks), and with majority-based election.

## 2. Multi-leader

Several nodes accept writes, typically one leader per datacenter, replicating to each other asynchronously.

- Pros: local write latency in each region; survives a whole datacenter outage; offline clients (a calendar app on a phone) are effectively a leader.
- Cons: **write conflicts**. Two users edit the same record in different regions concurrently.

Conflict resolution approaches:
- **Avoid conflicts**: route all writes for a given record to the same "home" leader.
- **Last write wins (LWW)**: keep the write with the highest timestamp. Simple but **silently drops** writes, and clock skew decides the winner.
- **Merge**: application-specific merge, or **CRDTs** (conflict-free replicated data types such as counters and sets designed to merge deterministically).
- **Record and surface** conflicts for the user or application to resolve.

## 3. Leaderless (Dynamo-style)

Any replica accepts reads and writes. The client (or a coordinator node) sends each write to all N replicas and waits for **W** acknowledgements; each read goes to replicas and waits for **R** responses, taking the newest version.

Used by Amazon's original Dynamo, Cassandra, ScyllaDB, Riak.

### Quorums: R + W > N

If `R + W > N`, every read set overlaps every write set in at least one node, so a read sees at least one copy of the latest acknowledged write.

```text
N = 3 replicas: A, B, C
W = 2: write v2 reaches A, B (C is down, still has v1)
R = 2: read from B, C -> gets v2 (B) and v1 (C) -> return v2 (newer version)
Any 2 of 3 overlaps any other 2 of 3.
```

Typical: N = 3, W = 2, R = 2. Tuning:
- `W = N, R = 1`: fast reads, writes fail if any replica is down.
- `W = 1, R = N`: fast writes, slow reads.
- `R + W ≤ N`: lower latency, but reads may be stale (eventual consistency).

Cassandra exposes this as consistency levels per query: `ONE`, `QUORUM`, `ALL`, `LOCAL_QUORUM` (quorum within the local datacenter).

Quorums are **not** full linearizability: concurrent writes, sloppy quorums, and failed writes that partially succeeded can still produce anomalies.

### Keeping replicas in sync

- **Read repair**: when a read sees a stale replica, it writes the newer value back.
- **Anti-entropy**: background process compares replicas (using **Merkle trees** to find differing ranges efficiently) and fixes differences.
- **Hinted handoff**: if a target replica is down, another node stores the write with a "hint" and delivers it when the target returns. A **sloppy quorum** counts such stand-in nodes toward W, improving availability at the cost of the overlap guarantee.
- **Versioning**: to detect concurrent writes, Dynamo-style systems used **vector clocks** (version vectors); Cassandra uses per-cell timestamps with last-write-wins.

## Comparison

| | Single-leader | Multi-leader | Leaderless |
|---|---|---|---|
| Write path | One leader | Any leader | Any replica (quorum) |
| Conflicts | None (one order) | Yes, must resolve | Yes, versions/LWW |
| Consistency | Strong possible from leader | Eventual across leaders | Tunable (R, W) |
| Failover | Needed; risky | Other leaders continue | No failover needed |
| Example | Postgres, MySQL | Multi-DC MySQL setups, CouchDB | Cassandra, Riak |

## Pitfalls

- Reading from replicas for data the user just wrote.
- Assuming async replication with failover never loses writes.
- Believing `R + W > N` gives strong consistency in all cases.
- Using wall-clock timestamps for conflict resolution across machines with clock skew.

### Interview angle

"How do you make the database highly available?" Leader-follower with automatic failover; discuss sync vs async (data loss vs write availability), split brain and fencing. "Users don't see their updates after saving": replication lag, fix with read-your-writes routing. For Cassandra-flavoured questions, explain `R + W > N` with N = 3, R = W = 2.

### Check yourself
- Trade-off between synchronous and asynchronous replication? :: Sync: no loss of acknowledged writes but writes block if a follower is slow/down. Async: fast, but recent writes can be lost on leader failure
- How do you fix read-your-writes problems with lagging replicas? :: Read the user's own recent data from the leader, or only from replicas that have applied the user's write position
- What is split brain and how is it prevented? :: Two nodes both acting as leader; prevented by majority-based election and fencing (STONITH, epoch/fencing tokens)
- Why does R + W > N give overlapping reads and writes? :: Any R-node read set and W-node write set must share at least one node, which has the latest acknowledged write
- Name three anti-entropy mechanisms in leaderless systems :: Read repair, background Merkle-tree comparison, hinted handoff

### Flashcards
- Semi-synchronous replication :: One (or a quorum of) follower synchronous, the rest async
- Replication lag fix for monotonic reads :: Pin each user's reads to the same replica
- Failover steps :: Detect (heartbeat timeout), elect most up-to-date follower, reconfigure clients
- Last write wins drawback :: Silently drops concurrent writes; depends on clocks
- CRDT :: Data type designed so concurrent replicas merge deterministically without conflicts
- Typical quorum config :: N = 3, W = 2, R = 2
- Hinted handoff :: A stand-in node stores writes for a down replica and forwards them later
- Merkle tree in replication :: Hash tree used to find which key ranges differ between replicas efficiently

# Partitioning and sharding
<!-- mins: 13 | tags: distributed, sharding, partitioning -->

## The problem

Replication copies the **same** data. When the data or write load is too big for one machine, you must **split** it: each node holds a subset. This is **partitioning**; when partitions live on different servers it is usually called **sharding**. Each record belongs to exactly one partition (which is itself usually replicated).

Goals: spread data and load evenly, and route each query to as few partitions as possible.

## Strategies

### Range partitioning

Assign contiguous key ranges to partitions: users A-F on shard 1, G-M on shard 2, and so on, or by date.

- Pros: range scans are efficient (`orders between Jan and Mar` hits few shards); keys stay sorted.
- Cons: **hotspots**. If the key is a timestamp, all of today's writes go to one shard. Ranges must be split as they grow.
- Used by: HBase, Bigtable, MongoDB range sharding, CockroachDB/Spanner (auto-split ranges).

### Hash partitioning

Partition = `hash(key) mod number_of_partitions`, or by ranges of the hash value.

- Pros: spreads keys uniformly, avoiding sequential-key hotspots.
- Cons: **range queries scatter** to all shards; adjacent keys are no longer together.
- Pitfall with plain `mod N`: change N from 4 to 5 and almost every key moves (`hash mod 4` and `hash mod 5` agree for only about 1 in 5 keys). That makes adding a node extremely expensive.

### Directory (lookup) based

A lookup service maps each key (or tenant) to a shard: `tenant 42 → shard 7`.

- Pros: total flexibility; move a big tenant to its own shard.
- Cons: the directory is an extra hop, must be highly available and cached, and is a potential bottleneck.

## Consistent hashing

Place both nodes and keys on a hash ring (0 to 2^32 - 1). A key belongs to the first node **clockwise** from its hash.

```text
              0
         N1 .   . K1 -> N2
       .           .
  K3  .             N2
       .           .
         N3 .   . K2 -> N3
          (K3 -> N1)
```

- Adding a node takes over only the keys between it and its counter-clockwise neighbour: about `K/N` keys move instead of nearly all.
- Removing a node hands its keys to its clockwise successor only.
- **Virtual nodes (vnodes)**: each physical node appears at many points on the ring (e.g. 100-256). This evens out load, lets a new node take small slices from many nodes, and lets stronger machines take more vnodes.
- Used by Dynamo, Cassandra, Riak, many distributed caches.

An alternative used in practice: a **fixed number of partitions** much larger than the node count (e.g. 1024 slots; Redis Cluster uses 16384 hash slots). Keys map to slots by hash; slots are assigned to nodes; rebalancing moves whole slots, never re-hashing keys.

## Hotspots

Even with hashing, a single key can be hot: a celebrity's profile, a viral post, a flash-sale product.

Mitigations:
- **Key salting**: split a hot key into `key#0 .. key#9` across shards; writes pick one at random, reads gather all ten (good for counters).
- **Caching** hot reads in front of the database.
- **Isolating** a hot tenant onto a dedicated shard (directory approach).
- Choosing a better shard key: high cardinality, even distribution, aligned with access patterns. Bad keys: country, status, boolean, monotonically increasing ids with range partitioning.

## Resharding (rebalancing)

Adding capacity requires moving data while serving traffic:
1. Copy data for the moving partitions to the new node (snapshot + stream of ongoing changes).
2. Briefly pause or dual-write; switch routing to the new owner.
3. Clean up the old copy.

Prefer **many small partitions** or consistent hashing so rebalancing moves small pieces. Automatic rebalancing is convenient but dangerous during failures (it can amplify load); many operators keep a human in the loop.

## Request routing

How does a client find the right shard?
- Client-side: client knows the partition map (Cassandra drivers are token-aware).
- Routing tier: a proxy (`mongos` in MongoDB, Vitess's VTGate for MySQL) forwards requests.
- Any node: contact any node, which forwards (gossip-based Cassandra coordinators).
The partition map itself is often kept in a coordination service such as ZooKeeper or etcd.

## Secondary indexes in sharded databases

Data is sharded by primary key (say `user_id`), but you query by `city`.

**Local (document-partitioned) index**: each shard indexes only its own rows.
- Writes are simple (one shard).
- Query by city must **scatter-gather** to all shards and merge: read latency is set by the slowest shard (tail latency).
- Used by MongoDB, Cassandra secondary indexes, Elasticsearch.

**Global (term-partitioned) index**: the index itself is partitioned by the indexed value (`city = Pune` entries live on index shard 3).
- Reads hit one index shard.
- Writes must update index shards on other nodes, usually **asynchronously**, so the index can lag; synchronous updates need distributed transactions.
- Used by DynamoDB global secondary indexes.

## Cross-shard queries and transactions

- **Joins across shards** are expensive. Design so that data queried together shares a shard key (co-location: shard `orders` and `order_items` both by `customer_id`). Replicate small reference tables (countries, currencies) to every shard.
- **Aggregations** across shards use scatter-gather: each shard computes a partial result (partial sum and count), a coordinator merges.
- **Cross-shard transactions** need **two-phase commit (2PC)**: a coordinator asks all participants to *prepare* (durably promise they can commit), then tells them all to *commit*. It is atomic but slow, holds locks across the network round trips, and blocks if the coordinator fails after prepare. Alternatives: avoid them by design, or use **sagas** (sequence of local transactions with compensating actions).
- Globally unique IDs: auto-increment per shard collides; use UUIDs, Snowflake-style IDs (timestamp + machine + sequence), or ranges allocated per shard.

## Before sharding

Sharding adds major complexity. Exhaust simpler options first: better indexes and queries, caching, read replicas, vertical scaling, partitioning tables within one server (Postgres declarative partitioning, which also makes dropping old data cheap), and archiving cold data.

### Interview angle

In system design: pick a shard key and justify it (cardinality, even distribution, matches main query); mention hotspots and how you would handle a celebrity key; explain consistent hashing with virtual nodes; describe how a query by a non-shard-key attribute works (scatter-gather vs global index). Mention 2PC's blocking problem and prefer designs that keep transactions single-shard.

### Check yourself
- Range vs hash partitioning trade-off? :: Range keeps scans efficient but risks hotspots on sequential keys; hash spreads load but scatters range queries
- Why is hash mod N bad for adding nodes? :: Changing N remaps almost every key, forcing massive data movement
- How does consistent hashing reduce data movement? :: Keys map to the next node clockwise on a ring; adding/removing a node moves only about K/N keys from neighbours
- Local vs global secondary index in a sharded DB? :: Local: per-shard index, cheap writes, scatter-gather reads. Global: partitioned by indexed value, single-shard reads, cross-shard (often async) writes
- Main problem with two-phase commit? :: It blocks: participants that prepared hold locks and cannot decide if the coordinator fails; also adds latency

### Flashcards
- Partitioning vs replication :: Partitioning splits data into subsets; replication copies the same data
- Virtual nodes :: Each physical node owns many ring positions for even load and smooth rebalancing
- Redis Cluster hash slots :: 16384 fixed slots assigned to nodes; rebalancing moves slots
- Key salting :: Splitting a hot key into several sub-keys across shards
- Good shard key properties :: High cardinality, even distribution, matches dominant access pattern
- Scatter-gather :: Send a query to all shards and merge results; latency bound by slowest shard
- Saga :: Sequence of local transactions with compensating actions instead of distributed 2PC
- Co-location :: Sharding related tables by the same key so joins stay on one shard

# Practical database engineering
<!-- mins: 12 | tags: dbms, orm, pagination, migrations -->

These topics come up in SDE-1/SDE-2 interviews because they cause real production incidents.

## Connection pooling

**Problem**: opening a database connection is expensive: TCP handshake, TLS, authentication, and in Postgres a whole **new OS process** per connection (several MB of memory). A web app opening a connection per request wastes milliseconds and can exhaust the database's `max_connections`.

**Solution**: a **pool** keeps a set of open connections; a request borrows one and returns it.

- In-app pools: HikariCP (Java), SQLAlchemy pool (Python), `pg-pool` (Node).
- External poolers: **PgBouncer**, RDS Proxy. Needed when many app instances (or serverless functions) would together open too many connections. PgBouncer's **transaction mode** assigns a server connection only for the duration of a transaction, multiplexing thousands of clients onto a few dozen connections (session-level features such as session variables and some prepared-statement usage are restricted in this mode).

**Sizing**: more connections is not better. The DB has limited CPU cores and disks; beyond a point, connections contend for locks and CPU, and throughput drops. A commonly cited starting point is roughly `cores x 2 + effective spindles` per database, then measure. With 20 app instances each holding a pool of 10, the DB sees 200 connections; plan pools globally.

Pitfalls: connection leaks (not returning connections, so the pool starves and requests time out); long transactions holding pooled connections; setting pool size to hundreds "to be safe".

## The ORM N+1 problem

```python
# Django-style ORM
posts = Post.objects.all()[:50]        # 1 query
for p in posts:
    print(p.author.name)               # +1 query per post => 50 queries
```

The ORM lazily loads `author` per post: **1 + N queries**. Each is fast, but 51 network round trips add up (50 x 2 ms = 100 ms), and under load it hammers the database.

Fixes:
- **Eager loading with a join**: `select_related('author')` (Django), `JOIN FETCH` (JPA), `includes`/`eager_load` (Rails). One query.
- **Batch loading**: `prefetch_related` (Django), `@BatchSize` (Hibernate): two queries, the second with `WHERE id IN (...)`.
- In GraphQL APIs, use **DataLoader** to batch per-request lookups.

Detect it via query logs, APM traces showing many identical queries, or tools like Bullet (Rails) and Hibernate statistics.

## Pagination: offset vs keyset

**Offset pagination**:

```sql
SELECT * FROM posts ORDER BY created_at DESC LIMIT 20 OFFSET 100000;
```

Problems:
- The database must produce and **discard** 100,000 rows before returning 20: page N costs O(N). Deep pages get slow.
- **Unstable** under concurrent writes: if a new post is inserted while the user pages, items shift; the user sees a duplicate or misses one.

Advantages: simple, can jump to page 37, easy total-page counts.

**Keyset (cursor / seek) pagination**: remember the last row's sort key and ask for rows after it.

```sql
-- first page
SELECT id, created_at, title FROM posts
ORDER BY created_at DESC, id DESC
LIMIT 20;

-- next page: last row had created_at = '2026-12-01 10:00', id = 5123
SELECT id, created_at, title FROM posts
WHERE (created_at, id) < ('2026-12-01 10:00', 5123)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

- With an index on `(created_at, id)`, each page is an index seek plus 20 rows: O(log n + page size) regardless of depth.
- Stable under inserts: no duplicates or skips.
- The `id` tiebreaker is essential when `created_at` is not unique.
- Row-value comparison `(a, b) < (x, y)` works in Postgres and MySQL; otherwise expand to `a < x OR (a = x AND b < y)`.
- Cost: no "jump to page 37"; the API returns an opaque **cursor** (often base64 of the last keys). This is what infinite-scroll feeds and most public APIs use.

## Soft deletes

Instead of `DELETE`, mark rows: `deleted_at TIMESTAMP NULL`.

Benefits: undo/restore, audit trail, avoids breaking references, simpler sync to other systems.

Costs and pitfalls:
- **Every query** must add `WHERE deleted_at IS NULL`; forgetting it leaks deleted data. Use views, ORM default scopes, or Postgres row-level security.
- **Unique constraints break**: a deleted user's email blocks re-registration. Fix with a **partial unique index**: `CREATE UNIQUE INDEX ON users (email) WHERE deleted_at IS NULL;` (MySQL lacks partial indexes; use a generated column trick or include a deletion marker in the unique key.)
- Tables grow forever; indexes include dead rows. Use partial indexes and archive or purge periodically.
- Privacy laws (right to erasure, GDPR) may require real deletion.
- FK cascades do not fire; children of soft-deleted parents need handling.

## Schema migrations

Schema changes are code: versioned, reviewed, applied in order by a tool (**Flyway**, **Liquibase**, Alembic, Rails/Django migrations). Each migration has an id; the tool records applied migrations in a table.

Zero-downtime principle: during a deploy, **old and new application versions run simultaneously**, so every schema state must work with both. Use **expand and contract** (parallel change):

Renaming column `name` to `full_name`:
1. **Expand**: add `full_name` (nullable). Deploy code that writes both columns, reads `name`.
2. **Backfill**: copy `name` to `full_name` in small batches (avoid one giant UPDATE that locks and bloats).
3. Switch reads to `full_name`; keep dual writes.
4. Stop writing `name`.
5. **Contract**: drop `name` in a later release.

Operational hazards:
- Some DDL takes heavy locks. In Postgres, `ALTER TABLE` needs an ACCESS EXCLUSIVE lock; while it waits behind a long transaction, all later queries queue behind it. Set `lock_timeout` and retry.
- Adding a column with a volatile default or changing a column type may **rewrite the whole table** (Postgres 11+ adds columns with a constant default instantly).
- Create indexes without blocking writes: `CREATE INDEX CONCURRENTLY` (Postgres), `ALGORITHM=INPLACE, LOCK=NONE` (MySQL online DDL), or tools like gh-ost / pt-online-schema-change for big MySQL tables.
- Adding `NOT NULL` or a FK on a big table: add it as `NOT VALID` first, then `VALIDATE CONSTRAINT` separately (Postgres), which avoids a long blocking scan.
- Make migrations backward compatible and avoid destructive changes in the same release as the code change.

### Interview angle

"Your API's page 5000 is slow" (keyset pagination). "An endpoint makes 300 queries" (N+1; eager or batch loading). "Database ran out of connections after scaling app pods" (pool sizing, PgBouncer). "How do you rename a column with zero downtime?" (expand and contract). These are high-signal practical questions for SDE-2.

### Check yourself
- Why is a connection pool needed? :: Opening connections is expensive (handshake, auth, Postgres process per connection) and DBs have connection limits; pools reuse open connections
- What is the N+1 problem and two fixes? :: One query for a list then one query per item for a relation; fix with eager join loading or batch loading with IN (...)
- Why is OFFSET pagination slow for deep pages? :: The DB must generate and discard all skipped rows, so cost grows linearly with the offset
- How do soft deletes break unique constraints and how do you fix it? :: Deleted rows still occupy the unique value; use a partial unique index WHERE deleted_at IS NULL
- Describe expand-and-contract for renaming a column :: Add new column, dual-write, backfill in batches, switch reads, stop writing old, drop old column later

### Flashcards
- PgBouncer transaction mode :: Server connection assigned only for a transaction's duration, multiplexing many clients
- Too many DB connections effect :: Contention on CPU and locks lowers throughput
- Eager loading examples :: Django select_related, JPA JOIN FETCH, Rails includes
- Keyset pagination predicate :: WHERE (created_at, id) < (last_created_at, last_id) ORDER BY created_at DESC, id DESC
- Why add id to keyset sort? :: Tiebreaker so pagination is deterministic when the timestamp is not unique
- Build a Postgres index without blocking writes :: CREATE INDEX CONCURRENTLY
- Migration tools :: Flyway, Liquibase, Alembic, Rails/Django migrations
- Backfill best practice :: Update in small batches to avoid long locks and bloat

# DBMS interview rapid-fire
<!-- mins: 10 | tags: dbms, revision, interview -->

Short answers to the questions that come up most. Read them aloud; each should take under 30 seconds to say.

## Modelling and SQL

- **Primary vs unique key**: PK is one per table, NOT NULL, usually clustered; UNIQUE allows NULLs, many per table.
- **Candidate vs super key**: candidate is a minimal super key.
- **Foreign key purpose**: enforces referential integrity between tables.
- **M:N mapping**: junction table with two FKs.
- **Execution order**: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.
- **WHERE vs HAVING**: rows before grouping vs groups after aggregation.
- **DELETE vs TRUNCATE vs DROP**: rows with WHERE and logging / all rows fast, resets identity / table removed.
- **INNER vs LEFT JOIN**: matches only vs all left rows with NULL padding.
- **NOT IN trap**: a NULL in the subquery makes it return nothing; use NOT EXISTS.
- **RANK vs DENSE_RANK vs ROW_NUMBER**: gaps after ties / no gaps / unique numbers.
- **UNION vs UNION ALL**: dedup vs keep all (cheaper).
- **View vs materialized view**: a view is a stored query run each time; a materialized view stores the result and must be refreshed.
- **Stored procedure vs function**: procedure performs actions and may manage transactions, called with CALL; function returns a value and is usable inside queries.
- **Trigger**: code run automatically on INSERT/UPDATE/DELETE; useful for audit, risky for hidden logic.

## Design

- **Normalization goal**: remove redundancy and update/insert/delete anomalies.
- **2NF / 3NF / BCNF in one line each**: no partial dependency / no transitive dependency / every determinant is a super key.
- **When denormalize**: read-heavy hot paths where joins dominate, analytics, accepting write complexity.

## Indexes and queries

- **Index structure**: B+ tree, fanout in hundreds, height 3-4, linked leaves.
- **Clustered vs non-clustered**: rows stored in index order (one per table) vs separate structure pointing to rows.
- **Leftmost prefix**: composite (a, b, c) serves a, (a, b), (a, b, c).
- **Covering index**: contains all queried columns; index-only scan.
- **Why index not used**: function on column, type mismatch, low selectivity, leading wildcard, skipped leftmost column, stale stats.
- **Index downside**: slower writes, storage.
- **Debug slow query**: EXPLAIN ANALYZE, check scans, estimates vs actuals, indexes, statistics.
- **Join algorithms**: nested loop (small outer, indexed inner), hash (large, equality), sort-merge (sorted inputs).

## Transactions and concurrency

- **ACID mechanisms**: undo log (A), constraints + app logic (C), locks/MVCC (I), WAL + fsync (D).
- **Isolation levels**: RU, RC, RR, Serializable; anomalies: dirty, non-repeatable, phantom; plus lost update and write skew.
- **Defaults**: Postgres RC, MySQL InnoDB RR.
- **MVCC**: multiple row versions; readers see their snapshot; readers and writers do not block each other.
- **2PL**: growing then shrinking phase; strict 2PL holds X locks until commit.
- **Deadlock handling**: wait-for graph cycle detection and victim abort; prevent with consistent lock ordering.
- **Optimistic vs pessimistic**: version column check vs SELECT FOR UPDATE.
- **Prevent overselling**: `UPDATE stock = stock - 1 WHERE id = ? AND stock > 0`, check affected rows.

## Storage and recovery

- **WAL rule**: log before data page; log flushed before commit acknowledged.
- **ARIES phases**: analysis, redo, undo.
- **Checkpoint**: limits recovery work.
- **Row vs column store**: OLTP vs OLAP.
- **LSM tree**: memtable + WAL, flush to SSTables, compaction; great for writes.
- **Bloom filter role**: skip SSTables that definitely lack a key.

## Distributed

- **CAP**: during a partition choose linearizability or availability.
- **PACELC**: else, latency vs consistency.
- **Eventual consistency**: replicas converge eventually; reads may be stale.
- **Read-your-writes fix**: read own data from leader.
- **Sync vs async replication**: no data loss but blocking vs fast but possible loss on failover.
- **Quorum**: R + W > N for overlapping reads and writes.
- **Split brain**: two leaders; fencing and majority election.
- **Sharding strategies**: range, hash, directory; consistent hashing with vnodes.
- **Hot key mitigation**: salting, caching, dedicated shard.
- **2PC problem**: blocking on coordinator failure; prefer single-shard design or sagas.

## Practical

- **N+1**: lazy loading per item; eager or batch load.
- **Deep pagination**: keyset with an index on the sort key plus id.
- **Connection pool sizing**: small and measured; use PgBouncer for many clients.
- **Zero-downtime migration**: expand, backfill, switch, contract.
- **Soft delete unique emails**: partial unique index on active rows.

## Traps interviewers like

- "Is NULL = NULL true?" No, UNKNOWN.
- "Does COUNT(col) count NULLs?" No.
- "Can a table have two primary keys?" No; one PK, possibly composite.
- "Does an index always speed up a query?" No; low selectivity, write cost.
- "Is snapshot isolation serializable?" No; write skew.
- "Does Repeatable Read prevent phantoms?" Not by the standard; Postgres's snapshot does, InnoDB does for locking reads via next-key locks.
- "Is CAP pick-any-two?" No; P is mandatory.
- "Does R + W > N guarantee linearizability?" No.

### Check yourself
- Name the four ACID properties and one mechanism each :: Atomicity: undo log; Consistency: constraints + correct app logic; Isolation: locks/MVCC; Durability: WAL flushed at commit
- Give five reasons an index might not be used :: Function on column, type mismatch, low selectivity, leading wildcard LIKE, missing leftmost column (also stale stats)
- View vs materialized view? :: View re-runs its query each time; materialized view stores results and must be refreshed
- How do you prevent overselling stock in SQL? :: Atomic conditional UPDATE stock = stock - 1 WHERE id = ? AND stock > 0 and check rows affected (or FOR UPDATE / version column)
- Does Repeatable Read prevent phantoms? :: Not per the SQL standard; Postgres (snapshot) does; InnoDB uses next-key locks for locking reads

### Flashcards
- Stored procedure vs function :: Procedure performs actions (CALL, may control transactions); function returns a value usable in queries
- Trigger :: Code executed automatically on INSERT/UPDATE/DELETE events
- Materialized view :: Stored query result that must be refreshed
- One-line BCNF :: Every determinant is a super key
- Overselling prevention :: UPDATE ... SET stock = stock - 1 WHERE id = ? AND stock > 0; check affected rows
- Can a table have two primary keys? :: No; one primary key, which may be composite
- Does snapshot isolation prevent write skew? :: No; Serializable (e.g. SSI) does
- Three sharding strategies :: Range, hash, directory-based
