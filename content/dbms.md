# DBMS and SQL: map of this track
<!-- mins: 4 | tags: dbms, overview -->

> [!TLDR]
> Database knowledge comes in four layers: **modelling** (what the data is), **SQL** (how you ask for it), the **engine** (indexes, transactions, storage) and **distribution** (replication, sharding). Interviews probe mechanism and trade-offs at every layer, so this track builds them bottom-up, each on the previous one.

> [!DEF] Database
> An organised, long-lived collection of related data stored so that many programs and users can query and update it, typically managed by dedicated software rather than read and written as raw files.

> [!DEF] SQL (Structured Query Language)
> The standard declarative language for relational databases: you describe what data you want or how it should change (`SELECT`, `INSERT`, `UPDATE`, `CREATE TABLE`), and the database decides how to carry it out.
> *Example:* `SELECT name FROM employee WHERE salary > 80000;`

Almost every backend interview touches databases. Sometimes it is a direct question ("what is an index?"), sometimes a SQL query on a whiteboard, and sometimes it hides inside system design ("how would you store this, and how does it scale?").

This track builds the subject from the ground up so each idea rests on the previous one. You do not need any prior database knowledge.

## The four layers

> [!ANALOGY] The restaurant
> The menu is the **data model** (what you can ask for). The order language is **SQL**. The kitchen is the **engine** (indexes, storage, transactions). The chain of branches is the **distributed** layer (replication, sharding).

```diagram
{"type":"stack","title":"The four layers of database knowledge","layers":[
 {"label":"Distributed: CAP, replication, sharding","sub":"NoSQL families","tag":"4"},
 {"label":"Engine: indexes, plans, transactions","sub":"locks, MVCC, WAL, B-tree vs LSM","tag":"3","hl":true},
 {"label":"SQL: SELECT, joins, GROUP BY","sub":"subqueries, window functions","tag":"2"},
 {"label":"Modelling: relational model, keys","sub":"ER diagrams, normalization","tag":"1"}],
 "caption":"Each layer rests on the one below; most 'why is this slow / wrong?' answers live in layer 3."}
```

```diagram
{"type":"mindmap","center":"DBMS","width":520,"branches":[
 {"label":"Modelling","items":["Relational model","Keys","ER diagrams","Normalization"]},
 {"label":"SQL","items":["Joins","GROUP BY","Subqueries","Window functions","Classic queries"]},
 {"label":"Engine","items":["Indexes","Query plans","ACID & isolation","Locks / MVCC","WAL & storage"],"hl":true},
 {"label":"Distributed","items":["CAP / PACELC","Replication","Sharding","NoSQL families"]},
 {"label":"Practice","items":["Pools","N+1","Pagination","Migrations","ORM"]}]}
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

> [!INTERVIEW] The four things being graded
> Fluency, mechanism, trade-offs and concurrency correctness. Vocabulary alone scores nothing; always follow a definition with "and that is because the engine does X".

- **SQL fluency**: can you write a correct join plus GROUP BY plus window function under time pressure, and handle NULLs?
- **Mechanism, not vocabulary**: not "what is an index" but "why does this composite index not help this query?"
- **Trade-offs**: normalized vs denormalized, SQL vs NoSQL, sync vs async replication, optimistic vs pessimistic locking.
- **Concurrency correctness**: what can go wrong when two requests update the same row at once, and how you prevent it.

## How to study this track

Read one lesson per sitting. Before reading the recall section, try to explain the core mechanism aloud in two sentences. Then answer "Check yourself" from memory. The flashcards feed spaced repetition, so you will see them again.

> [!KEY]
> For SQL lessons, mentally run each query on the tiny tables shown. Being able to predict output row by row is the skill that transfers to interviews.

> [!DEEP] The canon experts have actually read
> - **Codd (1970)**, "A Relational Model of Data for Large Shared Data Banks": the origin of tables, keys and data independence.
> - **System R (IBM, 1970s)** and **Selinger et al. (1979)**: cost-based optimization with dynamic programming over join orders; still the skeleton of every optimizer.
> - **Mohan et al., ARIES (1992)**: the recovery algorithm (WAL, redo-then-undo, CLRs) behind DB2, SQL Server and, in spirit, InnoDB.
> - **Hellerstein, Stonebraker, Hamilton, "Architecture of a Database System" (2007)**: the best single map of engine internals.
> - **Dynamo (Amazon, 2007)**, **Bigtable (Google, 2006)** and **Spanner (Google, 2012)**: the three papers behind leaderless KV stores, LSM wide-column stores and globally consistent SQL.
> - **Kleppmann, *Designing Data-Intensive Applications* (2017)**: the modern synthesis; most senior-level interview questions trace back to it.

> [!REMEMBER]
> - Four layers: modelling, SQL, engine, distributed. Each builds on the one below.
> - Interviews test mechanism and trade-offs, not definitions.
> - Practise predicting query output row by row on tiny tables.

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

> [!TLDR]
> Plain files break under concurrent writers, crashes, lookups, integrity rules and access control. A **DBMS** solves all five behind a declarative language, using a layered engine (parser, optimizer, executor, transactions, WAL, buffer pool, storage). The **relational model** (Codd, 1970) stores data as tables of rows, and lets you change storage without changing queries.

> [!DEF] Database management system (DBMS)
> The software that stores a database and mediates every access to it, providing a query language, safe concurrent access, crash recovery, integrity rules and access control.
> *Example:* PostgreSQL, MySQL, SQLite, Oracle.

> [!DEF] Relational model
> A way of organising data, proposed by E. F. Codd in 1970, in which all data is stored as relations (tables) of rows with named, typed columns, and queries are expressed over those tables without reference to how they are stored.

> [!DEF] Data independence
> The property that applications and queries keep working when the way data is stored (physical independence) or parts of the logical schema (logical independence) change underneath them.

> [!DEF] Buffer pool
> The region of memory a database engine manages itself to cache fixed-size pages of its data and index files, so that most reads and writes touch RAM instead of disk.

## The problem with plain files

Suppose you store users in `users.csv`. It works until reality arrives:

- **Two writers at once**: two processes append simultaneously and interleave half-lines. The file is now corrupt.
- **Crash mid-write**: power fails while updating a balance. The file holds half-old, half-new data.
- **Finding things**: "find user with email x" means scanning the whole file every time.
- **Consistency rules**: nothing stops an order row from pointing to a user that does not exist.
- **Access control**: the file is all-or-nothing; you cannot let the analytics team read only some columns.

A **database management system (DBMS)** is software that solves exactly these problems: concurrent access, crash safety, fast lookup, integrity rules, and security, behind a declarative query language.

```diagram
{"type":"compare","title":"Plain file vs DBMS","cols":[
 {"title":"users.csv","points":["Concurrent appends interleave","Crash leaves half-written data","Every lookup is a full scan","No referential integrity","All-or-nothing access"],"verdict":"Fine for one writer, tiny data"},
 {"title":"DBMS","points":["Locks / MVCC isolate writers","WAL makes commits atomic and durable","Indexes give O(log n) lookups","Constraints reject bad data","GRANT per table / column"],"verdict":"Built for shared, long-lived data","hl":true}]}
```

## Analogy

> [!ANALOGY] The librarian
> A file is a notebook on a shared desk. A DBMS is a librarian: you ask for "all books by Knuth published after 1990" and the librarian decides how to find them, makes sure two people do not scribble on the same page at once, and keeps a journal so nothing is lost if the lights go out.

## DBMS architecture overview

```diagram
{"type":"stack","title":"Inside a DBMS","layers":[
 {"label":"Client (app, psql)","sub":"sends SQL text","tag":"in"},
 {"label":"Parser → rewriter","sub":"syntax, names, views"},
 {"label":"Optimizer","sub":"chooses a plan","hl":true},
 {"label":"Executor","sub":"pulls rows through operators"},
 {"label":"Transaction manager","sub":"locks / MVCC, isolation"},
 {"label":"Recovery manager","sub":"write-ahead log (WAL)"},
 {"label":"Buffer pool","sub":"hot pages kept in RAM"},
 {"label":"Storage manager","sub":"data files, index files"},
 {"label":"Disk / SSD","tag":"out"}],
 "side":[{"label":"Query processor","from":1,"to":3},{"label":"ACID","from":4,"to":5}],
 "caption":"SQL text flows down; pages flow up. The optimizer decides HOW, you only said WHAT."}
```

> [!DEF] Query optimizer
> The component of a database that, for each query, considers many possible execution plans (which indexes, which join order, which join algorithm) and picks the one its cost model estimates to be cheapest.

- **Parser** checks syntax and resolves table/column names.
- **Optimizer** picks a plan: which index, which join order, which join algorithm.
- **Executor** runs the plan, pulling rows through operators.
- **Buffer pool** caches fixed-size pages (typically 8 KB in Postgres, 16 KB in InnoDB) so most reads avoid disk.
- **Transaction and recovery managers** give you ACID (covered later).

> [!KEY] Data independence
> You change indexes or storage layout and your SQL does not change. That separation is called **physical** data independence; changing the logical schema without breaking applications (for example via views) is **logical** data independence.

## The relational model

Proposed by E. F. Codd in 1970. Data lives in **relations**, which we call tables.

> [!DEF] Schema
> The declared structure of a database or table: table names, column names and types, and constraints. It changes rarely, unlike the instance, which is the set of rows present at a given moment.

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

```diagram
{"type":"matrix","title":"Relation employee: degree 4, cardinality 3","cols":["emp_id","name","dept_id","salary"],"rows":["t1","t2","t3"],
 "values":[[1,"Asha",10,90000],[2,"Ravi",20,75000],[3,"Meera",10,82000]],"hl":[[1,0],[1,1],[1,2],[1,3]],
 "caption":"Each row is a tuple, each column an attribute; the highlighted tuple is one fact: Ravi works in dept 20."}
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

> [!PITFALL] Insertion order is not a guarantee
> Assuming rows come back in insertion order. Without `ORDER BY`, the order is whatever the plan produces and can change between runs (a parallel scan, a new index or Postgres's synchronized sequential scans all reorder output).

> [!PITFALL] "Cardinality" has three meanings
> Cardinality of a table (row count), of a relationship (1:1, 1:N, M:N), or of a column (number of distinct values). Same word, three meanings; say which one you mean.

> [!INTERVIEW] "Why not just use files?"
> Answer with the five problems: concurrency, crash recovery, efficient querying, integrity, security. Then mention that a DBMS gives these through transactions, WAL, indexes, constraints, and permissions. Follow-up might be "what is data independence?" Give the physical vs logical distinction.

> [!DEEP] Why databases manage their own memory
> - The buffer pool uses replacement policies tuned for database access: Postgres uses a **clock-sweep** with usage counts; InnoDB uses a **midpoint-insertion LRU** (new pages enter at the 3/8 "old" sublist so one big scan cannot flush the hot set). Plain LRU fails on sequential flooding.
> - InnoDB is normally configured to open data files with `O_DIRECT` (`innodb_flush_method`; the Linux default only from MySQL 8.4, earlier versions defaulted to `fsync`) to skip the OS page cache and avoid double buffering; Postgres deliberately relies on the OS cache too, which is why `shared_buffers` is typically only ~25% of RAM.
> - Using `mmap` instead of a buffer pool looks attractive but loses control over eviction order and flush timing (bad for WAL ordering), and page-fault stalls cannot be scheduled. See Crotty, Leis and Pavlo, "Are You Sure You Want to Use MMAP in Your DBMS?" (CIDR 2022).
> - The executor classically uses the **Volcano/iterator model** (Graefe, 1994): each operator exposes `next()`. Analytic engines use vectorized batches (MonetDB/X100, DuckDB) or compile queries to machine code (HyPer, Umbra) to cut per-row overhead.

> [!REMEMBER]
> - Files fail on concurrency, crashes, lookup, integrity, security; a DBMS fixes all five.
> - Query path: parser → optimizer → executor, over transactions, WAL, buffer pool, storage.
> - SQL tables are unordered bags; only ORDER BY guarantees order.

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

> [!TLDR]
> A **key** is a set of columns that pins down exactly one row; candidate keys are the minimal ones, and you pick one as the **primary key**. **Constraints** (NOT NULL, UNIQUE, CHECK, FOREIGN KEY) are rules the database enforces on every write, so bad data is rejected at the door instead of cleaned up later.

> [!DEF] Super key
> Any set of one or more columns whose values are different in every row of a table, so knowing them identifies exactly one row.
> *Example:* in a student table, `{roll_no}` and `{roll_no, name}` are both super keys.

> [!DEF] Candidate key
> A minimal super key: a set of columns that uniquely identifies each row, from which no column can be removed without losing that uniqueness.

> [!DEF] Primary key (PK)
> The one candidate key chosen as a table's main row identifier; its columns must be unique and never NULL, and other tables use it to refer to rows.

> [!DEF] Foreign key (FK)
> A column, or set of columns, in one table whose values must match a key (usually the primary key) of rows in another table, recording a reference between them.
> *Example:* `orders.customer_id` referring to `customer.id`.

## Why keys exist

A table is useless if you cannot point at exactly one row. "Update Ravi's salary" fails if there are two Ravis. A **key** is a set of columns whose values uniquely identify a row. Keys are also how tables reference each other.

> [!ANALOGY]
> In a country, a name is not unique, but a passport number is. Name plus date of birth plus city is probably unique too, but clumsy.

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

```diagram
{"type":"stack","title":"The key family (student table)","layers":[
 {"label":"All column sets","sub":"2^5 subsets"},
 {"label":"Super keys","sub":"{roll_no, name}, {email, phone}, ..."},
 {"label":"Candidate keys (minimal)","sub":"{roll_no}, {email}, {aadhaar}","hl":true},
 {"label":"Primary key (one chosen)","sub":"{roll_no}"},
 {"label":"Alternate keys (the rest)","sub":"{email}, {aadhaar}"}],
 "side":[{"label":"each ⊇ the next","from":0,"to":2},{"label":"split","from":3,"to":4}],
 "caption":"Minimality is the whole difference between a super key and a candidate key."}
```

## Surrogate vs natural keys

> [!DEF] Surrogate key
> A primary key generated by the system with no business meaning, such as an auto-incrementing integer or a UUID, used instead of a real-world identifier (a natural key) like an email address.

- **Natural key**: comes from the real world (email, ISBN, PAN number).
- **Surrogate key**: system-generated with no business meaning (auto-increment `id`, UUID).

> [!KEY] Default to a surrogate PK, keep the natural key UNIQUE
> Prefer surrogate PKs in most OLTP schemas because natural keys **change** (people change emails), can be **long** (every index and FK copies the PK), and sometimes turn out **not unique** after all. Keep the natural key as a `UNIQUE` alternate key so you still enforce the business rule.

Auto-increment vs UUID: auto-increment is compact and inserts in order (good for B-tree locality) but leaks row counts and needs a central generator. Random UUIDv4 is globally unique without coordination but inserts at random positions in the index, causing page splits. Time-ordered IDs (UUIDv7, Snowflake IDs) get both benefits.

```diagram
{"type":"compare","title":"Choosing an ID","cols":[
 {"title":"Auto-increment","points":["8 bytes, ordered inserts","Leaks counts, guessable","Needs one generator"],"verdict":"Single-node OLTP"},
 {"title":"UUIDv4","points":["16 bytes, no coordination","Random index positions","Page splits, cold cache"],"verdict":"Avoid as clustered PK"},
 {"title":"UUIDv7 / Snowflake","points":["Time-ordered prefix","No central generator","Right-edge inserts"],"verdict":"Distributed default","hl":true}]}
```

## Constraints

> [!DEF] Integrity constraint
> A rule declared in the schema that the database checks on every insert, update and delete, rejecting any change that would violate it.
> *Example:* `NOT NULL`, `UNIQUE`, `CHECK (age >= 18)`, `FOREIGN KEY`.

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

> [!DEF] Referential integrity
> The guarantee that every non-NULL foreign key value points to a row that actually exists in the referenced table, so no reference dangles.

**Referential integrity** means every non-NULL FK value matches an existing referenced key. It can be broken two ways: inserting an order with a non-existent `customer_id`, or deleting a customer who still has orders. The FK action decides what happens on delete/update of the parent:

- `RESTRICT` / `NO ACTION`: reject the parent delete (NO ACTION may defer the check to end of statement or transaction).
- `CASCADE`: delete (or update) the child rows too.
- `SET NULL`: set the child FK to NULL.
- `SET DEFAULT`: set the child FK to its default.

Worked example: customer 7 has 3 orders. `DELETE FROM customer WHERE id = 7;`
- With `RESTRICT`: error, nothing deleted.
- With `CASCADE`: customer and its 3 orders deleted.
- With `SET NULL`: customer deleted; 3 orders now have `customer_id = NULL` (fails here because the column is `NOT NULL`).

```diagram
{"type":"matrix","title":"DELETE FROM customer WHERE id = 7","items":[
 {"label":"customer","cols":["id","email"],"values":[[5,"a@x"],[7,"b@x"]],"hl":[[1,0]]},
 {"label":"orders","cols":["id","cust"],"values":[[101,7],[102,5],[103,7],[104,7]],"hl":[[0,1],[2,1],[3,1]]}],
 "steps":[
  {"note":"Customer 7 is referenced by orders 101, 103 and 104."},
  {"items":[{"label":"customer","cols":["id","email"],"values":[[5,"a@x"],[7,"b@x"]],"hl":[[1,0]]},{"label":"orders","cols":["id","cust"],"values":[[101,7],[102,5],[103,7],[104,7]],"hl":[[0,1],[2,1],[3,1]]}],"note":"RESTRICT / NO ACTION: the delete is rejected; both tables unchanged."},
  {"items":[{"label":"customer","cols":["id","email"],"values":[[5,"a@x"]]},{"label":"orders","cols":["id","cust"],"values":[[102,5]]}],"note":"CASCADE: the customer and its three orders are all deleted in the same statement."},
  {"items":[{"label":"customer","cols":["id","email"],"values":[[5,"a@x"]]},{"label":"orders","cols":["id","cust"],"values":[[101,null],[102,5],[103,null],[104,null]],"hl":[[0,1],[2,1],[3,1]]}],"note":"SET NULL: orders survive as orphans with NULL (rejected here, since customer_id is NOT NULL)."}]}
```

## Entity integrity

> [!KEY]
> The PK cannot be NULL. Otherwise you could not identify the row. That is **entity integrity**; referential integrity is about FKs.

## Pitfalls

> [!PITFALL] "A table can have multiple primary keys."
> No. One PK, which can be **composite** (multiple columns).

> [!PITFALL] UNIQUE and NULL
> `UNIQUE` columns in most databases allow multiple NULLs, because NULL is not equal to NULL. SQL Server is the notable exception (allows only one NULL in a unique constraint by default). Postgres 15+ lets you opt in to one-NULL behaviour with `UNIQUE NULLS NOT DISTINCT`.

> [!PITFALL] Unindexed foreign keys
> FKs are not automatically indexed in Postgres. Deleting a parent then scans the child table to check references. Index your FK columns. (InnoDB creates the index for you if none exists.)

- Many large companies drop FK constraints at scale (sharded tables, bulk loads) and enforce integrity in the application. Know that this is a trade-off, not a best practice.

> [!INTERVIEW] Primary key vs unique key
> Classic question: "difference between primary key and unique key." Answer: PK is NOT NULL and one per table, and in InnoDB it is the clustered index; UNIQUE allows NULL(s) and you can have many. Follow-up: "surrogate or natural key?" Give the change/size/uniqueness argument and mention keeping the natural key as UNIQUE.

> [!DEEP] What constraint enforcement really costs
> - **FK checks take locks.** Inserting a child in Postgres takes a `FOR KEY SHARE` row lock on the parent so nobody deletes it mid-transaction; InnoDB takes a shared record lock on the parent index entry. Under heavy child inserts on one hot parent, this is a real contention point (and a classic deadlock source when combined with parent updates).
> - **Deferrable constraints.** `DEFERRABLE INITIALLY DEFERRED` moves the check to COMMIT, which allows cyclic references or swapping two unique values inside one transaction. Postgres supports this for UNIQUE, PK, FK and EXCLUDE; NOT NULL and CHECK are always immediate.
> - **Uniqueness is enforced by an index.** A UNIQUE constraint is a unique B-tree; concurrent inserts of the same key wait on each other's in-progress tuple rather than both succeeding. This is why `INSERT ... ON CONFLICT` / `MERGE` is the race-free upsert, while "SELECT then INSERT" is not.
> - **UUIDv7 (RFC 9562, 2024)** puts a 48-bit Unix-millisecond timestamp first, so new keys land at the right edge of the B-tree like a sequence. History footnote: MySQL silently parsed and ignored CHECK constraints until 8.0.16 (2019).

> [!REMEMBER]
> - Super key ⊇ candidate key (minimal) → one PK, the rest are alternate keys.
> - PK = UNIQUE + NOT NULL, one per table; FKs need an index on the child column.
> - Surrogate, time-ordered PKs; keep natural keys as UNIQUE.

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

> [!TLDR]
> The **ER model** names the things (entities), their properties (attributes) and how they relate (1:1, 1:N, M:N). A small set of mechanical rules turns it into tables: FK on the many side, a **junction table** for M:N, a separate table for multivalued attributes. "Design the schema for X" interview questions are exactly this exercise.

> [!DEF] Entity-relationship model (ER model)
> A diagram-based way of describing data before building tables: it names the kinds of things to be stored (entities), their properties (attributes) and how they are associated (relationships), with how many of each can be linked.

> [!DEF] Entity
> A distinct real-world thing or concept the database stores facts about, such as one customer or one product; all entities of the same kind form an entity set, which usually becomes a table.

> [!DEF] Relationship (ER)
> An association between entities that the data must record, possibly with its own attributes.
> *Example:* a customer *places* an order; an order *contains* a product with a quantity.

> [!DEF] Junction table (bridge table)
> A table that represents a many-to-many relationship by storing one row per linked pair, with a foreign key to each side, plus any attributes of the relationship itself.
> *Example:* `order_item(order_id, product_id, qty)`.

## Why model first

Before writing `CREATE TABLE`, you need to know what things exist and how they relate. The **Entity-Relationship (ER) model** is a whiteboard notation for that.

> [!INTERVIEW]
> In interviews, "design the schema for X" is really an ER modelling exercise followed by conversion to tables.

## Building blocks

- **Entity**: a thing you store data about (Customer, Product). An **entity set** is all such things.
- **Attribute**: a property. Kinds:
  - Simple vs **composite** (address = street + city + pin).
  - Single-valued vs **multivalued** (a customer's several phone numbers).
  - **Derived** (age from date of birth; not stored).
  - **Key attribute** (underlined in diagrams).
- **Relationship**: an association between entities (Customer *places* Order). Relationships can have attributes too (quantity on "Order contains Product").

## Cardinality and participation

> [!DEF] Cardinality (relationship)
> The maximum number of entities on one side of a relationship that a single entity on the other side can be linked to: one-to-one (1:1), one-to-many (1:N) or many-to-many (M:N).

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

> [!DEF] Weak entity
> An entity that cannot be uniquely identified by its own attributes, only in combination with the key of the owner entity it depends on.
> *Example:* order line number 1 is meaningful only within a specific order, so its key is `(order_id, line_no)`.

A **weak entity** cannot be identified by its own attributes alone; it depends on an **owner (identifying) entity**. Example: `OrderItem` line number 1 is only meaningful within a specific order. Its key is the owner's key plus a **partial key** (discriminator): `(order_id, line_no)`. Weak entities always have total participation in the identifying relationship, and deleting the owner usually cascades.

## Conversion rules (memorize these)

> [!KEY] The two rules that matter most
> A 1:N relationship becomes an FK on the **N side**. An M:N relationship becomes a **junction table** holding both FKs. Everything else is a variation.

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

```diagram
{"type":"flow","title":"E-commerce ER, already in table shape","gap":[170,90],"nodes":[
 {"id":"ph","label":"customer_phone","sub":"multivalued","col":0,"row":0},
 {"id":"cu","label":"Customer","col":1,"row":0},
 {"id":"ad","label":"Address","col":2,"row":0},
 {"id":"rv","label":"Review","sub":"rating, body","col":0,"row":1},
 {"id":"or","label":"Order","col":1,"row":1},
 {"id":"pr","label":"Product","col":0,"row":2},
 {"id":"oi","label":"OrderItem","sub":"qty, unit_price","col":1,"row":2,"hl":true},
 {"id":"ca","label":"Category","col":0,"row":3}],
 "edges":[{"from":"cu","to":"ph","label":"1:N"},{"from":"cu","to":"ad","label":"1:N"},{"from":"cu","to":"or","label":"1:N"},
 {"from":"ad","to":"or","label":"ship-to"},{"from":"cu","to":"rv","label":"1:N"},{"from":"rv","to":"pr","label":"N:1"},
 {"from":"or","to":"oi","label":"1:N","hl":true},{"from":"oi","to":"pr","label":"N:1","hl":true},{"from":"ca","to":"pr","label":"1:N"}],
 "caption":"Arrows point from the 1 side to the N side. The two M:N relationships (Order-Product, Customer-Product) became junction tables OrderItem and Review."}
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

> [!KEY] Snapshot historical facts
> Notice `order_item.unit_price`. It looks redundant with `product.price`, but it is not: it records a historical fact (price when bought). Product price can change later. This is a frequent interview follow-up.

## Specialization and generalization (brief)

> [!DEF] Specialization (is-a hierarchy)
> Modelling an entity type as a general parent with more specific subtypes that inherit its attributes and add their own; generalization is the same hierarchy discovered bottom-up.

An `is-a` hierarchy: `Payment` specializes into `CardPayment` and `UpiPayment`. Three mappings:
- **Single table** with a type column and nullable subtype columns (simple, fast, many NULLs).
- **Table per subtype** joined to a parent table by shared PK (normalized, needs joins).
- **Table per concrete class** (no parent table; querying "all payments" needs UNION).

```diagram
{"type":"compare","title":"Mapping Payment → CardPayment / UpiPayment","cols":[
 {"title":"Single table","points":["payment(type, card_no, upi_id, ...)","No joins, fast","Many NULLs, weak CHECKs"],"verdict":"Few, similar subtypes","hl":true},
 {"title":"Table per subtype","points":["payment + card_payment + upi_payment","Shared PK, normalized","Join to read a full row"],"verdict":"Many subtype columns"},
 {"title":"Table per concrete class","points":["card_payment, upi_payment only","No parent table","All payments = UNION"],"verdict":"Rarely queried together"}]}
```

## Pitfalls

> [!PITFALL] FK on the wrong side
> Putting the FK on the "1" side of a 1:N relationship. That forces a list into one cell.

> [!PITFALL] Comma-separated IDs
> Storing M:N as comma-separated IDs in a column. It breaks 1NF, cannot be indexed or FK-checked properly.

- Forgetting the uniqueness rule in the junction table, allowing duplicate reviews.

> [!INTERVIEW] Narrate the design in this order
> "Design the schema for an e-commerce / library / ride-hailing app." Narrate: entities, relationships with cardinality, then tables with PK/FK, then indexes for the main queries. Interviewers check that M:N becomes a junction table, that you capture historical values (price at purchase), and that constraints encode business rules (one review per customer-product).

> [!DEEP] Modelling patterns seniors argue about
> - **EAV (entity-attribute-value)** tables `(entity_id, attr, value)` look flexible but lose types, constraints and efficient queries (every attribute is a self-join). Modern alternative: typed columns for the core plus a `JSONB` column (with GIN index) for the long tail.
> - **Polymorphic associations** (`comment.target_type, target_id` pointing to posts OR photos) cannot have a real FK. Fixes: one nullable FK per target with a CHECK that exactly one is set, or an intermediate "commentable" supertype table.
> - **History**: `unit_price` is a point snapshot. For full history use **SCD Type 2** rows `(valid_from, valid_to)` or SQL:2011 system-versioned temporal tables (SQL Server, MariaDB); Postgres needs triggers or an extension.
> - **Junction PK choice**: `(order_id, product_id)` vs `(product_id, order_id)` matters, because the composite PK index only serves lookups on its leading column. Add the reverse index if you query both directions.

> [!REMEMBER]
> - 1:N → FK on the N side; M:N → junction table; multivalued → its own table.
> - Weak entity key = owner PK + partial key, with ON DELETE CASCADE.
> - Snapshot values that must not change with the source (price at purchase).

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

> [!TLDR]
> SQL is declarative: you state the result, the optimizer picks the method. A SELECT is **written** SELECT-FROM-WHERE but **evaluated** FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. That one fact explains most "why is this an error?" moments: no aliases in WHERE, no aggregates in WHERE, aliases fine in ORDER BY.

> [!DEF] Declarative language
> A programming language in which you state what result you want rather than the step-by-step procedure to compute it, leaving the system to choose the method.
> *Example:* SQL's `SELECT ... WHERE salary > 50` never says whether to scan the table or use an index.

> [!DEF] Data definition language (DDL)
> The part of SQL that creates, changes and removes database structure (tables, indexes, constraints) rather than the rows inside it: `CREATE`, `ALTER`, `DROP`, `TRUNCATE`.

> [!DEF] Data manipulation language (DML)
> The part of SQL that reads and changes the rows stored in tables: `SELECT`, `INSERT`, `UPDATE`, `DELETE`, `MERGE`.

> [!DEF] Logical execution order (SQL)
> The order in which the clauses of a `SELECT` are defined to take effect, regardless of the order they are written: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT. The engine may physically work differently but must return the same result.

## Why SQL looks the way it does

> [!KEY]
> SQL is **declarative**: you describe *what* result you want, and the optimizer decides *how* to get it. This is why the same query can be fast one day and slow the next (the plan changed), and why understanding the *logical* order of evaluation matters more than memorizing syntax.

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
- `TRUNCATE TABLE t`: DDL, removes **all** rows by deallocating pages, minimal logging, much faster, no `WHERE`, resets identity counters (Postgres only with `RESTART IDENTITY`), no row triggers. In MySQL it implicitly commits and cannot be rolled back; in Postgres and SQL Server it is transactional and can be rolled back.
- `DROP TABLE t`: removes the table itself (structure, data, indexes, constraints).

```diagram
{"type":"compare","title":"DELETE vs TRUNCATE vs DROP","cols":[
 {"title":"DELETE","points":["DML, WHERE allowed","Row by row, row triggers fire","Fully logged, rollback OK","Identity not reset"],"verdict":"Remove some rows"},
 {"title":"TRUNCATE","points":["DDL, all rows, no WHERE","Deallocates pages: fast","Resets identity (Postgres: RESTART IDENTITY)","MySQL: implicit commit"],"verdict":"Empty a table fast","hl":true},
 {"title":"DROP","points":["DDL","Removes the table itself","Data, indexes, constraints gone"],"verdict":"Remove the object"}]}
```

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

```diagram
{"type":"stack","title":"Logical execution order of a SELECT","layers":[
 {"label":"FROM / JOIN","sub":"build working set","tag":"1"},
 {"label":"WHERE","sub":"filter rows","tag":"2"},
 {"label":"GROUP BY","sub":"make groups","tag":"3"},
 {"label":"HAVING","sub":"filter groups","tag":"4"},
 {"label":"SELECT, then DISTINCT","sub":"aliases, windows","tag":"5","hl":true},
 {"label":"ORDER BY","sub":"sort","tag":"6"},
 {"label":"LIMIT / OFFSET","sub":"slice","tag":"7"}],
 "side":[{"label":"aliases unknown","from":0,"to":3},{"label":"aliases known","from":5,"to":6}],
 "caption":"Aliases are born at step 5, so only ORDER BY (and later) can see them."}
```

(Window functions are computed during step 5, after HAVING; this matters in the window functions lesson.)

> [!KEY] "As if"
> The optimizer may physically reorder things (push filters down into joins, use an index to avoid sorting), but the **result must be as if** this order was followed.

## Consequences you must know

> [!DEF] Aggregate function
> A function that combines the values from many rows into one result, such as `COUNT`, `SUM`, `AVG`, `MIN` or `MAX`; with GROUP BY it produces one value per group.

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

```diagram
{"type":"matrix","title":"Tracing the query clause by clause","cols":["name","dept","salary"],
 "values":[["Asha","Eng",90],["Ravi","Eng",40],["Meera","Eng",70],["John","HR",60],["Lina","HR",30],["Omar","Ops",80]],
 "steps":[
  {"note":"FROM: all six employee rows enter the pipeline."},
  {"values":[["Asha","Eng",90],["Ravi","Eng",40],["Meera","Eng",70],["John","HR",60],["Lina","HR",30],["Omar","Ops",80]],"hl":[[0,2],[2,2],[3,2],[5,2]],"note":"WHERE salary >= 50 keeps the highlighted rows; Ravi (40) and Lina (30) are dropped."},
  {"cols":["dept","rows","salaries"],"values":[["Eng",2,"90, 70"],["HR",1,"60"],["Ops",1,"80"]],"note":"GROUP BY dept: three groups. Note HR has only John now that Lina is gone."},
  {"cols":["dept","rows","salaries"],"values":[["Eng",2,"90, 70"],["HR",1,"60"],["Ops",1,"80"]],"hl":[[0,0],[0,1],[0,2]],"note":"HAVING COUNT(*) >= 2: only Eng survives."},
  {"cols":["dept","n","avg"],"values":[["Eng",2,80]],"hl":[[0,0],[0,1],[0,2]],"note":"SELECT computes n and avg_sal; ORDER BY has one row to sort. Result: Eng | 2 | 80."}]}
```

If you moved `salary >= 50` into HAVING you would get an error (salary is not grouped). If you dropped the WHERE, HR would have 2 rows and appear too.

## Other everyday syntax

- `DISTINCT` removes duplicate output rows (applies to the whole row, not one column).
- `LIKE 'A%'` prefix match (can use an index); `LIKE '%A'` cannot use a normal B-tree index.
- `BETWEEN a AND b` is inclusive on both ends.
- `IN (list)`, `IS NULL`, `COALESCE(x, default)`, `CASE WHEN ... THEN ... ELSE ... END`.
- `UNION` removes duplicates (needs a sort/hash); `UNION ALL` keeps them and is cheaper. Use `UNION ALL` unless you need deduplication.

## Pitfalls

> [!PITFALL] LIMIT without ORDER BY
> `LIMIT` without `ORDER BY` returns an arbitrary set of rows, and pagination built on it can skip or repeat rows.

- `WHERE col = NULL` never matches; use `IS NULL` (details in the aggregation lesson).
- `COUNT(col)` skips NULLs; `COUNT(*)` counts rows.

> [!INTERVIEW] "What is the order of execution of a SQL query?"
> This is extremely common. Recite FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT, then immediately give a consequence (alias not usable in WHERE). That shows understanding, not memorization. Expect "DELETE vs TRUNCATE vs DROP" and "WHERE vs HAVING" as follow-ups.

> [!DEEP] Where engines bend the logical order
> - **Dialect relaxations**: Postgres and MySQL accept output aliases and ordinal positions in `GROUP BY` (`GROUP BY 1`); MySQL also accepts aliases in `HAVING`. Standard SQL and SQL Server do not. Portable code repeats the expression or uses a CTE.
> - **No short-circuit guarantee**: in `WHERE x <> 0 AND y / x > 1` the optimizer may evaluate either side first, so division by zero is possible. Guard with `CASE WHEN x <> 0 THEN y / x END > 1`, because CASE does fix evaluation order (mostly; constant folding can still bite).
> - **ORDER BY with DISTINCT** may only reference selected columns, because DISTINCT has already collapsed rows whose hidden columns differ.
> - **Functional dependence**: SQL:1999 and Postgres 9.1+ allow `SELECT d.name ... GROUP BY d.id` when `d.id` is the PK, since name is functionally determined by it.
> - **LATERAL** (`FROM a, LATERAL (SELECT ... WHERE b.x = a.x LIMIT 3)`) lets a FROM item reference earlier FROM items, the cleanest way to express "top-N per row".

> [!REMEMBER]
> - FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
> - WHERE filters rows (no aggregates, no aliases); HAVING filters groups.
> - TRUNCATE is DDL and deallocates; DELETE is logged row by row.

### Check yourself
- State the logical execution order of a SELECT :: FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT (then DISTINCT), ORDER BY, LIMIT
- Why can't you use a SELECT alias in WHERE? :: WHERE is evaluated before SELECT, so the alias does not exist yet
- WHERE vs HAVING? :: WHERE filters rows before grouping; HAVING filters groups after aggregation and can use aggregates
- DELETE vs TRUNCATE? :: DELETE is row-by-row DML with WHERE, triggers, full logging; TRUNCATE is DDL that deallocates all rows fast, resets identity (Postgres only with RESTART IDENTITY), no WHERE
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

> [!TLDR]
> A join is a filtered cartesian product: pair every row of A with every row of B, keep pairs that satisfy ON. **Inner** keeps matches only; **outer** joins also keep unmatched rows padded with NULLs. Semi/anti joins (EXISTS / NOT EXISTS) answer "has a match / has none". Most join bugs are NULL bugs: NOT IN with a NULL, or a WHERE that silently cancels a LEFT JOIN.

> [!DEF] Join
> An SQL operation that combines rows from two tables into wider rows, pairing each row of one with the rows of the other that satisfy a stated condition (usually equal key values).

> [!DEF] Cartesian product (cross join)
> The set of all possible pairs formed by combining every row of one table with every row of another, so its row count is the product of the two tables' row counts.
> *Example:* 4 employees and 3 departments give 12 pairs.

> [!DEF] Inner join
> A join that returns only the pairs of rows that satisfy the join condition; rows with no match on the other side are dropped.

> [!DEF] Outer join
> A join that returns all matching pairs plus the unmatched rows from one side (LEFT or RIGHT) or both sides (FULL), filling the other side's columns with NULL.

## Why joins exist

> [!KEY]
> Normalization splits data across tables (employees in one, departments in another). A **join** stitches them back together for a query. Conceptually every join starts as a **cartesian product** (every row of A paired with every row of B) and then keeps the pairs satisfying the `ON` condition.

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

```diagram
{"type":"matrix","title":"emp ⋈ dept on emp.dept = dept.id","items":[
 {"label":"emp","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]],"hl":[[0,1],[1,1],[2,1]]},
 {"label":"dept","cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]],"hl":[[0,0],[1,0]]},
 {"label":"result","cols":["emp","dept"],"values":[["Asha","Eng"],["Ravi","Eng"],["Meera","HR"]],"hl":[[0,0],[1,0],[2,0]]}],
 "steps":[
  {"note":"INNER JOIN: only matching pairs. John (NULL dept) and Ops (no employees) vanish."},
  {"items":[{"label":"emp","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]],"hl":[[3,0],[3,1]]},{"label":"dept","cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]]},{"label":"result","cols":["emp","dept"],"values":[["Asha","Eng"],["Ravi","Eng"],["Meera","HR"],["John","NULL"]],"hl":[[3,0],[3,1]]}],"note":"LEFT JOIN: every emp row survives; John is padded with NULL."},
  {"items":[{"label":"emp","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]]},{"label":"dept","cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]],"hl":[[2,0],[2,1]]},{"label":"result","cols":["emp","dept"],"values":[["Asha","Eng"],["Ravi","Eng"],["Meera","HR"],["NULL","Ops"]],"hl":[[3,0],[3,1]]}],"note":"RIGHT JOIN: every dept row survives; Ops gets a NULL employee."},
  {"items":[{"label":"emp","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]],"hl":[[3,0]]},{"label":"dept","cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]],"hl":[[2,1]]},{"label":"result","cols":["emp","dept"],"values":[["Asha","Eng"],["Ravi","Eng"],["Meera","HR"],["John","NULL"],["NULL","Ops"]],"hl":[[3,0],[4,1]]}],"note":"FULL OUTER JOIN: 3 matches + John + Ops = 5 rows."},
  {"items":[{"label":"emp","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]]},{"label":"dept","cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]],"hl":[[2,1]]},{"label":"result","cols":["dept"],"values":[["Ops"]],"hl":[[0,0]]}],"note":"ANTI JOIN (NOT EXISTS): departments with no employee. Only Ops."}]}
```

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

> [!DEF] Self join
> A join of a table with itself, using two different aliases, to relate rows of the same table to each other.
> *Example:* matching each employee row to the row of their manager.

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

> [!DEF] Semi join
> An operation that returns each row of the first table at most once if at least one matching row exists in the second table, without adding any of the second table's columns; written in SQL with `EXISTS` or `IN`.

Return each left row **at most once** if any match exists. SQL spells it with `EXISTS` or `IN`:

```sql
-- Departments that have at least one employee
SELECT d.name FROM dept d
WHERE EXISTS (SELECT 1 FROM emp e WHERE e.dept_id = d.id);
-- Eng, HR
```

Writing it as an INNER JOIN would return Eng twice (two employees), forcing a `DISTINCT`.

## Anti join: "rows of A with no match in B"

> [!DEF] Anti join
> An operation that returns the rows of the first table that have no matching row at all in the second table; written in SQL with `NOT EXISTS` or a LEFT JOIN followed by `IS NULL`.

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

```diagram
{"type":"array","title":"30 NOT IN (SELECT dept_id FROM emp)","rows":[{"label":"dept_id","cells":[10,10,20,"NULL"],"ok":[0,1,2],"bad":[3],"marks":{"0":"TRUE","1":"TRUE","2":"TRUE","3":"UNKNOWN"},"indices":false}],
 "caption":"TRUE AND TRUE AND TRUE AND UNKNOWN = UNKNOWN, so WHERE rejects the row. One NULL poisons every candidate."}
```

> [!PITFALL] NOT IN + NULL = zero rows
> Use `NOT EXISTS` for anti joins. It is NULL-safe, and optimizers turn it into a real anti join.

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

```diagram
{"type":"matrix","title":"Same filter, two places","items":[
 {"label":"A: in ON","cols":["emp","dept"],"values":[["Asha","Eng"],["Ravi","Eng"],["Meera","NULL"],["John","NULL"]],"hl":[[2,0],[3,0]]},
 {"label":"B: in WHERE","cols":["emp","dept"],"values":[["Asha","Eng"],["Ravi","Eng"]]}],
 "caption":"In ON the filter only decides what matches; in WHERE it also deletes the NULL-padded rows the LEFT JOIN created."}
```

> [!KEY] The outer-join rule
> Conditions on the **right** table of a LEFT JOIN belong in ON if you want to keep unmatched left rows.

## Join with duplicates multiplies rows

> [!PITFALL] Fan-out
> If a key appears 2 times on the left and 3 times on the right, the join yields 6 rows for that key. This "fan-out" is why `SUM` after joining two child tables (orders and payments, both per customer) gives inflated totals. Fix: aggregate each child table first, then join the aggregates.

## Other forms

- `NATURAL JOIN` joins on all same-named columns. Fragile (adding a column changes the join); avoid.
- `USING (col)` is shorthand for equality on a same-named column and outputs it once.
- Non-equi joins use `<`, `BETWEEN` etc., e.g. matching a salary to a pay-grade range.

## Pitfalls summary

- WHERE on right-table columns kills a LEFT JOIN.
- `NOT IN` with NULLs returns nothing.
- Joining two one-to-many children fans out and inflates aggregates.
- NULL never equals NULL in a join condition, so NULL keys never match.

> [!INTERVIEW] The four join questions
> Expect: "explain all join types with a small example", "find customers who never ordered" (anti join; give both NOT EXISTS and LEFT JOIN IS NULL), "why does my LEFT JOIN behave like an INNER JOIN?" (WHERE filter), and "why does NOT IN return nothing?" (NULL). Mention that NOT EXISTS is NULL-safe and usually optimized into an anti join.

> [!DEEP] What the optimizer does with your joins
> - **Outer-join simplification**: when a WHERE predicate is null-rejecting on the inner side (like `d.name = 'Eng'`), Postgres and MySQL literally rewrite the LEFT JOIN into an INNER JOIN, which then frees them to reorder it. That rewrite is the formal version of the trap above.
> - **Join reordering**: inner joins are associative and commutative, so the planner searches orders (Postgres exhaustively up to `join_collapse_limit` = 8 relations, then switches to the genetic optimizer GEQO at `geqo_threshold` = 12). Outer joins are only partially reorderable.
> - **Join elimination**: a LEFT JOIN to a table on its unique key whose columns are never used is removed entirely (Postgres, SQL Server, Oracle). Views with many lookups stay cheap this way.
> - **NOT IN** cannot become a plain anti join because of NULL semantics. Postgres runs it as a (hashed) SubPlan, which degrades badly when the subquery result does not fit in `work_mem`; Oracle has a special "null-aware anti join". Another reason to prefer NOT EXISTS.
> - **IS NOT DISTINCT FROM** (or MySQL's `<=>`) is the NULL-safe equality to use when you genuinely want NULL keys to match.

> [!REMEMBER]
> - Join = cartesian product filtered by ON; outer joins pad unmatched rows with NULL.
> - Use NOT EXISTS for anti joins; NOT IN breaks on a single NULL.
> - Right-table filters of a LEFT JOIN go in ON; aggregate children before joining them.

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

> [!TLDR]
> Aggregates collapse groups to one value and **ignore NULLs** (except `COUNT(*)`). Subqueries come as scalar, set, or **correlated** (re-evaluated per outer row, usually decorrelated into a join). NULL means "unknown", so comparisons with it are **UNKNOWN** and WHERE drops them: this three-valued logic is behind most wrong-answer SQL.

> [!DEF] NULL (SQL)
> A special marker meaning a value is missing or unknown; it is not zero or an empty string, and any ordinary comparison with it yields UNKNOWN rather than true or false.

> [!DEF] Three-valued logic
> The logic SQL uses for conditions, with three truth values: TRUE, FALSE and UNKNOWN (produced by comparisons involving NULL). WHERE keeps a row only if its condition is TRUE.

> [!DEF] Subquery
> A complete `SELECT` nested inside another SQL statement, used as a single value, a list of values or a temporary table.
> *Example:* `WHERE salary > (SELECT AVG(salary) FROM employee)`.

> [!DEF] Correlated subquery
> A subquery that refers to columns of the outer query's current row, so it is logically re-evaluated once for every outer row.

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

```diagram
{"type":"array","title":"Aggregates over bonus = {100, NULL, 200}","rows":[{"label":"bonus","cells":[100,"NULL",200],"ok":[0,2],"dim":[1]}],
 "steps":[
  {"note":"COUNT(*) counts rows: 3."},
  {"rows":[{"label":"bonus","cells":[100,"NULL",200],"ok":[0,2],"dim":[1]}],"note":"COUNT(bonus), SUM, AVG see only the two non-NULL cells: COUNT = 2, SUM = 300."},
  {"rows":[{"label":"bonus","cells":[100,"NULL",200],"ok":[0,2],"dim":[1]}],"note":"AVG = 300 / 2 = 150, not 300 / 3 = 100."},
  {"rows":[{"label":"COALESCE","cells":[100,0,200],"ok":[0,1,2]}],"note":"AVG(COALESCE(bonus, 0)) = 300 / 3 = 100, if missing really means zero."}]}
```

## GROUP BY mechanics

> [!DEF] GROUP BY
> The SQL clause that partitions the rows remaining after WHERE into groups sharing the same values in the listed columns, so that aggregate functions produce one output row per group.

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

> [!DEF] Derived table
> A subquery written in the FROM clause and given an alias, which the outer query then treats like an ordinary table.

Modern optimizers often **decorrelate** this into a join with a grouped derived table. If not, it can be O(n^2). An explicit rewrite:

```sql
SELECT e.name, e.dept, e.salary
FROM employee e
JOIN (SELECT dept, AVG(salary) AS avg_sal
      FROM employee GROUP BY dept) a
  ON a.dept = e.dept
WHERE e.salary > a.avg_sal;
```

```diagram
{"type":"matrix","title":"Earns more than own department average","cols":["name","dept","salary","avg"],
 "values":[["Asha","Eng",90,66.7],["Ravi","Eng",40,66.7],["Meera","Eng",70,66.7],["John","HR",60,45],["Lina","HR",30,45],["Omar","Ops",80,80]],
 "steps":[
  {"hl":[[0,3],[1,3],[2,3]],"note":"Correlated view: for each outer row, the subquery averages its department. Eng = (90+40+70)/3 = 66.7."},
  {"hl":[[0,2],[2,2],[3,2]],"note":"Keep salary > dept avg: Asha, Meera, John. Omar equals his average (80), so he fails the strict >."},
  {"hl":[[0,3],[3,3],[5,3]],"note":"Decorrelated plan: compute the three averages once (GROUP BY dept), then join. Same answer, O(n) instead of O(n^2)."}]}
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

```diagram
{"type":"matrix","title":"Three-valued logic (T, U = UNKNOWN, F)","items":[
 {"label":"AND","rows":["T","U","F"],"cols":["T","U","F"],"values":[["T","U","F"],["U","U","F"],["F","F","F"]],"hl":[[1,2],[2,1]]},
 {"label":"OR","rows":["T","U","F"],"cols":["T","U","F"],"values":[["T","T","T"],["T","U","U"],["T","U","F"]],"hl":[[0,1],[1,0]]}],
 "caption":"U behaves like 'could be either': FALSE AND U is FALSE and TRUE OR U is TRUE, because the answer is decided regardless."}
```

> [!KEY] WHERE wants TRUE, CHECK fears FALSE
> WHERE keeps a row only if the condition is **TRUE**. UNKNOWN rows are dropped. (CHECK constraints are the opposite: they reject only FALSE, so NULL passes a CHECK.)

Traps:
- `WHERE manager_id = NULL` matches nothing. Use `IS NULL`.

> [!PITFALL] `<>` silently drops NULLs
> `WHERE status <> 'done'` silently excludes rows where status is NULL. Use `WHERE status <> 'done' OR status IS NULL`, or `IS DISTINCT FROM` in Postgres.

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

> [!INTERVIEW]
> Expect "COUNT(*) vs COUNT(col)", "EXISTS vs IN", "correlated vs non-correlated subquery", and a NULL puzzle such as "why does `NOT IN` return nothing?" or "what does AVG do with NULLs?". When writing a correlated subquery, mention you could rewrite it as a join with a pre-aggregated derived table, or with a window function (`AVG(salary) OVER (PARTITION BY dept)`).

> [!DEEP] Aggregation details that separate experts
> - `COUNT(*)` and `COUNT(1)` are identical in every major engine; the folklore that one is faster is false. `COUNT(*)` on a big Postgres table is slow because MVCC means there is no cached row count; every visible tuple must be checked (an index-only scan helps only if the visibility map is fresh).
> - **FILTER**: standard SQL (Postgres 9.4+) writes conditional aggregates as `COUNT(*) FILTER (WHERE gender = 'F')`, clearer than `SUM(CASE ...)`.
> - **GROUPING SETS / ROLLUP / CUBE** compute several groupings in one pass (subtotals and grand totals); `GROUPING(col)` tells a "subtotal NULL" apart from a real NULL.
> - **Execution**: engines aggregate by **hashing** (HashAggregate: one pass, memory proportional to number of groups, spills to disk past `work_mem`) or by **sorting** (GroupAggregate: cheap if input is already ordered by an index).
> - **Decorrelation** of arbitrary nested queries is a solved problem in research (Neumann and Kemper, "Unnesting Arbitrary Queries", BTW 2015, used in HyPer/Umbra/DuckDB), but Postgres still decorrelates only simple shapes (IN/EXISTS into semi joins), so scalar correlated subqueries in SELECT lists may really run per row.
> - `DISTINCT`, `GROUP BY`, `UNION` and `INTERSECT` treat NULLs as equal to each other ("not distinct"), while `=` does not. SQL is consistent here only if you remember two different notions of equality.

> [!REMEMBER]
> - Aggregates skip NULLs except COUNT(*); AVG divides by the non-NULL count.
> - Comparisons with NULL are UNKNOWN; WHERE keeps only TRUE.
> - Correlated subquery = per-row logic; rewrite as pre-aggregated join or window function.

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

> [!TLDR]
> A **window function** computes an aggregate, rank or neighbour value over related rows **without collapsing them**: `f() OVER (PARTITION BY ... ORDER BY ... frame)`. It runs during SELECT, so filter on it from an outer query. **CTEs** name subqueries for readability, and **recursive CTEs** walk hierarchies by iterating until no new rows appear.

> [!DEF] Window function
> An SQL function evaluated for each row over a set of related rows (its window), written `f(...) OVER (...)`, that returns a value per row without collapsing the rows the way GROUP BY does.
> *Example:* `AVG(salary) OVER (PARTITION BY dept)` shows each employee's department average next to their own salary.

> [!DEF] PARTITION BY (window)
> The part of a window specification that splits rows into independent groups; the window function restarts its computation for each group.

> [!DEF] Common table expression (CTE)
> A named temporary result defined with `WITH name AS (SELECT ...)` at the start of a statement, which the rest of the statement can refer to like a table; mainly a readability tool.

> [!DEF] Recursive CTE
> A CTE that refers to itself: an anchor query produces starting rows, then a recursive query is applied repeatedly to the previous iteration's new rows until none are produced. Used for hierarchies and sequences.

## The problem

GROUP BY collapses rows. But often you want an aggregate **and** the individual rows: "each employee with their department average", "rank employees within each department", "change from previous month". Before window functions, that needed self joins or correlated subqueries. A **window function** computes over a set of related rows (the window) **without collapsing** them.

> [!ANALOGY]
> GROUP BY is a class photo replaced by one summary card. A window function is the class photo with each student holding a card showing their rank in the class.

## Syntax

```sql
function(args) OVER (
  PARTITION BY ...     -- split rows into independent groups (optional)
  ORDER BY ...         -- order within each partition (optional)
  ROWS/RANGE frame     -- which rows relative to current (optional)
)
```

> [!KEY]
> Window functions are evaluated **after WHERE, GROUP BY and HAVING**, during SELECT. So you **cannot use them in WHERE**. To filter on them, wrap in a subquery or CTE.

## Ranking functions

> [!DEF] DENSE_RANK
> A ranking window function that gives tied rows the same rank and continues with the next consecutive number (1, 2, 2, 3), whereas RANK leaves a gap after ties (1, 2, 2, 4) and ROW_NUMBER never ties.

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

```diagram
{"type":"matrix","title":"Three ranking functions on a tie","rows":["Asha","Ravi","Meera","John"],"cols":["salary","rn","rnk","drnk"],
 "values":[[100,1,1,1],[90,2,2,2],[90,3,2,2],[80,4,4,3]],"hl":[[3,2],[3,3]],
 "caption":"After the 90-90 tie, RANK jumps to 4 (gap) while DENSE_RANK continues at 3; ROW_NUMBER never ties."}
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

```diagram
{"type":"matrix","title":"PARTITION BY dept: each window restarts","cols":["name","dept","sal","rank","avg"],
 "values":[["Asha","Eng",90,1,66.7],["Meera","Eng",70,2,66.7],["Ravi","Eng",40,3,66.7],["John","HR",60,1,45],["Lina","HR",30,2,45],["Omar","Ops",80,1,80]],
 "steps":[
  {"hl":[[0,1],[1,1],[2,1]],"note":"Rows are sorted by (dept, salary DESC). The Eng partition is one window of 3 rows."},
  {"hl":[[0,3],[1,3],[2,3],[0,4],[1,4],[2,4]],"note":"Within Eng: ranks 1, 2, 3 and every row sees the same avg 66.7. Nothing collapsed."},
  {"hl":[[3,3],[4,3],[3,4],[4,4]],"note":"New partition (HR): the rank restarts at 1 and the average is recomputed (45)."},
  {"hl":[[5,3],[5,4]],"note":"Ops has one row, so rank 1 and avg = its own salary."}]}
```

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

> [!DEF] Window frame
> The subset of a partition, defined relative to the current row (for example the 6 preceding rows plus the current one), over which an aggregate window function is computed for that row.

With `ORDER BY` inside OVER, aggregate functions become cumulative:

```sql
SELECT day, amount,
  SUM(amount) OVER (ORDER BY day) AS running_total,
  AVG(amount) OVER (ORDER BY day
                    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7d
FROM sales;
```

```diagram
{"type":"array","title":"Frame: ROWS BETWEEN 2 PRECEDING AND CURRENT ROW","rows":[{"label":"amount","cells":[10,20,30,40,50]}],
 "steps":[
  {"window":{"row":0,"from":0,"to":0,"label":"avg 10"},"pointers":[{"at":0,"label":"cur"}],"note":"Row 1: only itself is in the frame."},
  {"window":{"row":0,"from":0,"to":1,"label":"avg 15"},"pointers":[{"at":1,"label":"cur"}],"note":"Row 2: frame grows to two rows."},
  {"window":{"row":0,"from":0,"to":2,"label":"avg 20"},"pointers":[{"at":2,"label":"cur"}],"note":"Row 3: full 3-row frame."},
  {"window":{"row":0,"from":1,"to":3,"label":"avg 30"},"pointers":[{"at":3,"label":"cur"}],"note":"Row 4: the frame slides; 10 drops out."},
  {"window":{"row":0,"from":2,"to":4,"label":"avg 40"},"pointers":[{"at":4,"label":"cur"}],"note":"Row 5: a 3-day moving average, computed per row, no rows collapsed."}]}
```

Frame details that bite:

> [!PITFALL] The default frame is RANGE, not ROWS
> With ORDER BY and no explicit frame, the default is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. **RANGE includes all peers (ties)**, so two rows with the same `day` get the same running total. Use `ROWS` for strict row-by-row.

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

> [!KEY] CTEs are for humans
> CTEs improve readability; they are not automatically faster. Postgres before version 12 always materialized CTEs (an "optimization fence"); since 12 it inlines non-recursive, side-effect-free CTEs referenced once unless you write `AS MATERIALIZED`.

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

```diagram
{"type":"tree","title":"WITH RECURSIVE chain over the emp table","root":{"id":"a","label":"Asha","sub":"lvl 1","children":[
  {"id":"r","label":"Ravi","sub":"lvl 2","children":[{"id":"j","label":"John","sub":"lvl 3"}]},
  {"id":"m","label":"Meera","sub":"lvl 2"}]},
 "steps":[
  {"hl":["a"],"dim":["r","m","j"],"note":"Anchor: mgr IS NULL gives Asha (lvl 1)."},
  {"ok":["a"],"hl":["r","m"],"dim":["j"],"note":"Iteration 1 joins emp to the previous rows only: Ravi and Meera report to Asha (lvl 2)."},
  {"ok":["a","r","m"],"hl":["j"],"note":"Iteration 2: John reports to Ravi (lvl 3)."},
  {"ok":["a","r","m","j"],"note":"Iteration 3 finds nobody whose manager is John: zero new rows, recursion stops."}]}
```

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

> [!INTERVIEW] The biggest single upgrade
> Window functions are the single biggest upgrade to your SQL interview answers. "Top N per group", "running total", "month-over-month change", "remove duplicates keeping the latest" are all one window function plus an outer filter. Be ready to explain RANK vs DENSE_RANK vs ROW_NUMBER with a tie example, and to write a recursive CTE for a manager hierarchy.

> [!DEEP] How engines execute windows
> - **Execution**: the WindowAgg operator needs input sorted by (PARTITION BY, ORDER BY). Each distinct window spec may need its own sort; name shared specs with a `WINDOW w AS (...)` clause and order them so one sort serves several. An index on `(dept, salary DESC)` can remove the sort entirely.
> - **Top-N per group**: Postgres 15+ stops evaluating a partition early when the outer query filters `row_number() <= N` (a "run condition"), and pushes plain WHERE predicates down below the window only when they are on PARTITION BY columns. For tiny N with an index, `LATERAL (... ORDER BY ... LIMIT N)` per group often beats any window.
> - **Frame modes**: `ROWS` (physical rows), `RANGE` (value distance, e.g. `RANGE BETWEEN INTERVAL '7 days' PRECEDING AND CURRENT ROW` for a calendar-correct 7-day window even with missing days) and `GROUPS` (count peer groups), plus `EXCLUDE CURRENT ROW / TIES` (SQL:2011, Postgres 11+).
> - **Recursive CTE semantics**: `UNION` (not ALL) discards duplicate rows each iteration, which terminates many cyclic graphs; Postgres 14 adds `SEARCH DEPTH/BREADTH FIRST` and `CYCLE ... SET is_cycle USING path` clauses so you no longer hand-roll path arrays.

> [!REMEMBER]
> - Window = aggregate without collapsing; PARTITION BY restarts it, ORDER BY makes it cumulative.
> - Windows run in SELECT: filter them from an outer query or CTE.
> - RANK leaves gaps, DENSE_RANK does not; default frame RANGE merges ties.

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

> [!TLDR]
> Most SQL rounds reuse a handful of patterns: Nth highest (DENSE_RANK or OFFSET in a scalar subquery), find/delete duplicates (GROUP BY HAVING, ROW_NUMBER), self join (employee vs manager), top-N per group (rank in a CTE, filter outside) and anti join (NOT EXISTS). The grading is on ties, NULLs and empty results, so say how you handle each.

> [!DEF] Scalar subquery
> A subquery that returns exactly one column and at most one row, so it can be used anywhere a single value is allowed; if it finds no row, its value is NULL.
> *Example:* `SELECT (SELECT MAX(salary) FROM employee) AS top_salary;`

> [!DEF] ROW_NUMBER
> A window function that numbers the rows of each partition 1, 2, 3, ... in the window's ORDER BY order, giving every row a distinct number even when values tie.

> [!DEF] Top-N-per-group query
> A query that returns, for each group (such as each department), only the N best rows by some measure; typically written by ranking rows within each group with a window function and filtering on the rank in an outer query.

> [!DEF] LIMIT and OFFSET
> SQL clauses that, after sorting, skip the first OFFSET rows of the result and then return at most LIMIT rows.
> *Example:* `ORDER BY salary DESC LIMIT 1 OFFSET 2` returns the third row.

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

> [!PITFALL] Zero rows is not NULL
> The scalar subquery wrapper matters: a bare `LIMIT 1 OFFSET 1` returns **zero rows** when there is no second salary; the wrapper turns it into one NULL row. `DISTINCT` matters because salaries 100, 100, 90 should give 90, not 100.

```diagram
{"type":"array","title":"Second highest of {100, 100, 90, 80}","rows":[{"label":"ORDER BY DESC","cells":[100,100,90,80]}],
 "steps":[
  {"pointers":[{"at":1,"label":"OFFSET 1"}],"rows":[{"label":"ORDER BY DESC","cells":[100,100,90,80],"bad":[1]}],"note":"Without DISTINCT, OFFSET 1 lands on the duplicate 100: wrong."},
  {"rows":[{"label":"DISTINCT","cells":[100,90,80],"ok":[1]}],"pointers":[{"at":1,"label":"OFFSET 1"}],"note":"With DISTINCT, OFFSET 1 lands on 90: correct."},
  {"rows":[{"label":"DISTINCT","cells":[100]}],"pointers":[{"at":0,"label":"only"}],"note":"If every salary is 100, OFFSET 1 finds nothing; the scalar-subquery wrapper turns that into NULL."}]}
```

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

```diagram
{"type":"matrix","title":"ROW_NUMBER() OVER (PARTITION BY email ORDER BY id)","cols":["id","email","rn"],
 "values":[[1,"a@x",1],[4,"a@x",2],[7,"a@x",3],[2,"b@x",1],[5,"c@x",1],[6,"c@x",2]],"hl":[[1,2],[2,2],[5,2]],
 "caption":"Highlighted rows have rn > 1: they are the duplicates to delete. The lowest id per email keeps rn = 1."}
```

## 5. Employees earning more than their manager

```sql
SELECT e.name AS employee
FROM employee e
JOIN employee m ON e.manager_id = m.id
WHERE e.salary > m.salary;
```

Self join; INNER join correctly excludes employees with no manager.

```diagram
{"type":"graph","title":"employee → manager edges (salary in the note)","nodes":[
 {"id":"A","label":"Asha","x":1.5,"y":0},{"id":"R","label":"Ravi","x":0.5,"y":1.4},{"id":"M","label":"Meera","x":2.5,"y":1.4},{"id":"J","label":"John","x":0.5,"y":2.8}],
 "edges":[{"from":"R","to":"A","directed":true},{"from":"M","to":"A","directed":true},{"from":"J","to":"R","directed":true,"hl":true}],
 "notes":{"A":"100","R":"60","M":"90","J":"70"},"hl":["J"],
 "caption":"The self join pairs each row e with row m = e's manager. Only John (70) out-earns his manager Ravi (60)."}
```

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

> [!INTERVIEW] Ask the tie question
> Clarify with the interviewer: "top 3 people" (ROW_NUMBER) or "people with the top 3 salary values" (DENSE_RANK)? Asking this is a positive signal.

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

> [!KEY] What interviewers watch for
> Handling ties (DENSE_RANK vs ROW_NUMBER), returning NULL when nothing qualifies, NULL-safe anti joins, and whether you ask clarifying questions ("distinct salaries or people?"). Write the window-function version first, then offer a portable alternative.

> [!DEEP] Production-grade versions of these patterns
> - **Ties built in**: standard `FETCH FIRST 1 ROWS WITH TIES` (Postgres 13+, Oracle, SQL Server `TOP 1 WITH TIES`) returns all rows tied with the last one, so "highest-paid employee(s)" needs no subquery.
> - **OFFSET is O(offset)**: the engine still produces and discards the skipped rows; `OFFSET 1` is fine, deep pagination is not (see keyset pagination in the practical lesson).
> - **Dedup on huge tables**: one giant `DELETE ... WHERE id IN (...)` holds locks and bloats WAL. Delete in batches (`LIMIT 10000` per loop in MySQL; ctid or id ranges in Postgres), then add the UNIQUE constraint with `CREATE UNIQUE INDEX CONCURRENTLY` so writes are not blocked.
> - **Top-N per group with an index on (dept_id, salary DESC)**: `SELECT ... FROM department d CROSS JOIN LATERAL (SELECT ... WHERE e.dept_id = d.id ORDER BY salary DESC LIMIT 3) e` does N index probes per department instead of sorting the whole table; for few groups and big tables this is dramatically faster than a window.
> - MySQL error 1093 ("can't specify target table for update in FROM clause") is the reason for the double nesting; the inner derived table gets materialized first.

> [!REMEMBER]
> - Nth highest: DENSE_RANK = N, or DISTINCT ... OFFSET N-1 wrapped in a scalar subquery.
> - Duplicates: GROUP BY HAVING COUNT(*) > 1 to find; ROW_NUMBER rn > 1 to delete.
> - Always state how ties, NULLs and empty input are handled.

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

> [!TLDR]
> The advanced patterns: **gaps and islands** (`date - ROW_NUMBER` is constant inside a streak), **pivot** with `SUM(CASE ...)`, running totals and percentages with window sums, growth with `LAG`, latest-per-group with `ROW_NUMBER`, and unordered pairs with `a < b`. Plus a five-step method for problems you have never seen.

> [!DEF] Gaps and islands problem
> A family of SQL problems about finding runs of consecutive values (islands) and the breaks between them (gaps) in ordered data, such as login streaks or uninterrupted date ranges.

> [!DEF] Pivot (SQL)
> Turning values stored down the rows of one column into separate columns of a single row, for example one row per region with a column for each quarter; unpivot is the reverse.

> [!DEF] Conditional aggregation
> Applying an aggregate only to the rows that meet a condition, by feeding it a `CASE` expression (or using `FILTER (WHERE ...)`), so that one pass can compute several differently filtered totals.
> *Example:* `SUM(CASE WHEN quarter = 'Q1' THEN amount ELSE 0 END)`.

> [!DEF] LAG and LEAD
> Window functions that return a column's value from a row a given number of positions before (LAG) or after (LEAD) the current row in the window's order, or NULL if there is no such row.

## 9. Consecutive days (gaps and islands)

Find users who logged in on at least 3 consecutive days. Table `logins(user_id, login_date)`, possibly with duplicates per day.

> [!KEY] The islands trick
> For consecutive dates, `date - row_number` is **constant**. Each run of consecutive dates shares one "group key".

```text
user | date   | rn | date - rn
1    | Jan 01 | 1  | Dec 31
1    | Jan 02 | 2  | Dec 31
1    | Jan 03 | 3  | Dec 31   <- island of 3
1    | Jan 05 | 4  | Jan 01
1    | Jan 06 | 5  | Jan 01   <- island of 2
```

```diagram
{"type":"matrix","title":"Gaps and islands for user 1","cols":["date","rn","date - rn"],
 "values":[["Jan 01",1,"Dec 31"],["Jan 02",2,"Dec 31"],["Jan 03",3,"Dec 31"],["Jan 05",4,"Jan 01"],["Jan 06",5,"Jan 01"]],
 "steps":[
  {"hl":[[0,1],[1,1],[2,1],[3,1],[4,1]],"note":"Number the distinct dates 1..n in order."},
  {"hl":[[0,2],[1,2],[2,2]],"note":"While dates advance one day per row, date - rn stays at Dec 31: island 1 (3 days)."},
  {"hl":[[3,2],[4,2]],"note":"The gap (Jan 04 missing) shifts the key to Jan 01: island 2 (2 days)."},
  {"hl":[[0,0],[1,0],[2,0]],"note":"GROUP BY (user, date - rn) HAVING COUNT(*) >= 3 keeps island 1: Jan 01 to Jan 03."}]}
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

```diagram
{"type":"matrix","title":"Pivot with SUM(CASE ...)","items":[
 {"label":"sales (long)","cols":["region","qtr","amt"],"values":[["N","Q1",10],["N","Q2",20],["N","Q2",5],["S","Q1",30],["S","Q4",40]],"hl":[[1,2],[2,2]]},
 {"label":"result (wide)","cols":["region","q1","q2","q3","q4"],"values":[["N",10,25,0,0],["S",30,0,0,40]],"hl":[[0,2]]}],"ops":["→"],
 "caption":"Each CASE routes an amount into one column; SUM adds the two N/Q2 rows into 25; GROUP BY region gives one row per region."}
```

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

> [!PITFALL] LIMIT 1 drops ties
> `ORDER BY n DESC LIMIT 1` would silently drop ties.

## 16. Swap or recode values in one UPDATE

Swap `'m'` and `'f'` in a column:

```sql
UPDATE person
SET gender = CASE gender WHEN 'm' THEN 'f' WHEN 'f' THEN 'm' ELSE gender END;
```

All expressions in an UPDATE read the **old** row values, so a single statement swaps correctly.

## 17. Median

> [!DEF] Median
> The middle value of a sorted list of numbers, or the average of the two middle values when the count is even; unlike the mean, it is unaffected by a few extreme values.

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

```diagram
{"type":"graph","title":"follows(a, b): which pairs are mutual?","nodes":[{"id":"1","x":0,"y":0},{"id":"2","x":2,"y":0},{"id":"3","x":0,"y":1.6},{"id":"4","x":2,"y":1.6}],
 "edges":[{"from":"1","to":"2","directed":true,"bend":14,"hl":true},{"from":"2","to":"1","directed":true,"bend":14,"hl":true},{"from":"1","to":"3","directed":true},{"from":"3","to":"4","directed":true,"bend":14,"hl":true},{"from":"4","to":"3","directed":true,"bend":14,"hl":true},{"from":"2","to":"4","directed":true}],
 "caption":"Mutual pairs (1,2) and (3,4) each appear twice in the self join, as (1,2) and (2,1); WHERE a < b keeps one copy."}
```

## A method for unseen problems

1. Restate the output: one row per what? Which columns?
2. Identify the grain change: does it need GROUP BY (collapse) or a window (keep rows)?
3. Identify comparisons across rows: self join, LAG/LEAD, or correlated subquery.
4. Ask about ties, NULLs, and empty results.
5. Build with CTEs step by step, checking intermediate output on a tiny example.

```diagram
{"type":"flow","title":"Attacking an unseen SQL problem","gap":[170,80],"nodes":[
 {"id":"g","label":"1. Output grain","sub":"one row per what?","col":0,"row":0},
 {"id":"c","label":"2. Collapse or keep?","sub":"GROUP BY vs window","col":1,"row":0,"hl":true},
 {"id":"x","label":"3. Cross-row compare","sub":"self join, LAG, subquery","col":2,"row":0},
 {"id":"e","label":"4. Edge cases","sub":"ties, NULLs, empty","col":2,"row":1},
 {"id":"b","label":"5. Build in CTEs","sub":"check each on tiny data","col":1,"row":1}],
 "edges":[{"from":"g","to":"c"},{"from":"c","to":"x"},{"from":"x","to":"e"},{"from":"e","to":"b"}]}
```

> [!INTERVIEW] What separates strong candidates
> "Gaps and islands" (consecutive days, streaks) separates strong candidates; know the `date - ROW_NUMBER` trick. Pivots via `SUM(CASE ...)` are common in analytics-flavoured rounds. Always say how your query handles ties and empty input.

> [!DEEP] Sessionization and other analytics staples
> - **Sessionization** generalizes islands to "gap > threshold": `flag = CASE WHEN ts - LAG(ts) OVER w > INTERVAL '30 min' THEN 1 ELSE 0 END`, then `session_id = SUM(flag) OVER (w ROWS UNBOUNDED PRECEDING)`. A running sum of "new group starts here" flags is the most reusable trick in analytical SQL.
> - **Median**: `PERCENTILE_CONT(0.5)` interpolates between the two middle values; `PERCENTILE_DISC(0.5)` returns an actual value from the data. Both need a sort, so exact medians on billions of rows are expensive; warehouses offer approximate versions (`APPROX_PERCENTILE`, t-digest, KLL sketches).
> - **Native pivots**: SQL Server/Oracle/Snowflake/DuckDB have `PIVOT`; Postgres has `crosstab()` in the tablefunc extension; `FILTER (WHERE ...)` is the cleanest portable-ish form: `SUM(amount) FILTER (WHERE quarter = 'Q1')`.
> - **Integer division**: in Postgres and SQL Server `5 / 2 = 2`; MySQL's `/` returns a decimal (2.5000), with `DIV` for integer division. A real source of silent percentage bugs when porting queries.

> [!REMEMBER]
> - Streaks: date - ROW_NUMBER is constant per island; group by it.
> - Pivot: SUM(CASE WHEN key = X THEN val END) per column, GROUP BY the row key.
> - Latest per group: ROW_NUMBER with a unique tiebreaker, keep rn = 1.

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

> [!TLDR]
> Redundancy causes **update, insert and delete anomalies**. Normalization removes it by splitting tables along **functional dependencies** so each fact lives in one place: 1NF (atomic cells), 2NF (no partial dependency), 3NF (no transitive dependency), BCNF (every determinant is a super key). Splits must be **lossless**; you **denormalize** deliberately, later, for measured read hot paths.

> [!DEF] Normalization
> The process of restructuring a relational schema, usually by splitting tables, so that each fact is stored in exactly one place, removing redundancy and the update problems it causes.

> [!DEF] Data anomaly (update, insert, delete)
> An inconsistency or loss of information caused by redundant storage: an update must change several copies (update anomaly), a fact cannot be stored without an unrelated one (insert anomaly), or deleting one fact destroys another (delete anomaly).

> [!DEF] Functional dependency (FD)
> A rule X → Y between sets of columns saying that any two rows with the same values in X must have the same values in Y; in words, X determines Y.
> *Example:* `course_id → course_name`.

> [!DEF] Lossless decomposition
> Splitting a table into smaller tables in such a way that joining them back produces exactly the original rows, with none lost and no spurious extra rows.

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

```diagram
{"type":"matrix","title":"One wide table, one fact stored many times","cols":["sid","name","cid","course","instr","phone"],
 "values":[[1,"Asha","C1","DBMS","Rao",111],[1,"Asha","C2","OS","Iyer",222],[2,"Ravi","C1","DBMS","Rao",111]],
 "hl":[[0,4],[0,5],[2,4],[2,5]],
 "caption":"'Rao teaches DBMS, phone 111' is written twice. Change one copy and the table contradicts itself."}
```

- **Update anomaly**: Rao changes phone; you must update many rows. Miss one and data contradicts itself.
- **Insert anomaly**: you cannot record a new course with its instructor until some student enrolls (student_id is part of the key).
- **Delete anomaly**: if Ravi and Asha drop DBMS, you lose the fact that Rao teaches DBMS and his phone.

> [!KEY]
> **Normalization** decomposes tables so each fact is stored once, eliminating these anomalies, while keeping decomposition **lossless** (you can rejoin to get the original) and ideally **dependency-preserving**.

## Functional dependencies (FDs)

`X → Y` means: if two rows agree on X, they must agree on Y. "X determines Y."

From the table: `student_id → student_name`, `course_id → course_name, instructor`, `instructor → instr_phone`, and the key `{student_id, course_id}` determines everything.

```diagram
{"type":"graph","title":"Functional dependencies in enrollment","nodes":[
 {"id":"sid","label":"student_id","x":0,"y":0},{"id":"sn","label":"student_name","x":0,"y":1.5},
 {"id":"cid","label":"course_id","x":2.2,"y":0},{"id":"cn","label":"course_name","x":1.4,"y":1.5},
 {"id":"in","label":"instructor","x":3,"y":1.5},{"id":"ph","label":"instr_phone","x":3,"y":3}],
 "edges":[{"from":"sid","to":"sn","directed":true,"hl":true},{"from":"cid","to":"cn","directed":true,"hl":true},{"from":"cid","to":"in","directed":true,"hl":true},{"from":"in","to":"ph","directed":true,"style":"dashed"}],
 "caption":"Solid arrows start from HALF of the key {student_id, course_id}: partial dependencies (2NF). The dashed arrow hangs off a non-key: transitive (3NF)."}
```

Vocabulary:
- **Prime attribute**: part of some candidate key. Non-prime: not part of any.
- **Partial dependency**: a non-prime attribute depends on **part** of a composite candidate key.
- **Transitive dependency**: `A → B` and `B → C`, where B is not a key, so A determines C only via B.
- **Closure X+**: all attributes derivable from X using the FDs. X is a super key if X+ contains all attributes.

## The normal forms

> [!DEF] Normal form
> A named standard (1NF, 2NF, 3NF, BCNF, 4NF, 5NF) that a table's design meets if it avoids a specific kind of redundancy; each higher form adds a stricter rule on top of the previous ones.

> [!KEY] Memory hook
> Every non-key attribute must depend on "**the key** (1NF), **the whole key** (2NF), and **nothing but the key** (3NF)."

```diagram
{"type":"stack","title":"Each normal form is a stricter subset","layers":[
 {"label":"1NF","sub":"atomic cells, no lists"},
 {"label":"2NF","sub":"+ no partial dependency"},
 {"label":"3NF","sub":"+ no transitive dependency","hl":true},
 {"label":"BCNF","sub":"every determinant a super key"},
 {"label":"4NF","sub":"+ no multivalued dependency"},
 {"label":"5NF","sub":"+ no join dependency"}],
 "caption":"Going down, each form adds a rule; OLTP schemas usually target 3NF/BCNF."}
```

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

```diagram
{"type":"flow","title":"Decomposing enrollment","gap":[175,92],"nodes":[
 {"id":"w","label":"enrollment","sub":"sid, name, cid, course, instr, phone","col":1,"row":0,"hl":true}],
 "edges":[],
 "steps":[
  {"note":"Start: one wide table, key {student_id, course_id}. It is 1NF (atomic cells)."},
  {"nodes":[{"id":"w","label":"enrollment","sub":"sid, name, cid, ...","col":1,"row":0,"dim":true},
   {"id":"s","label":"student","sub":"sid PK, name","col":0,"row":1,"hl":true},
   {"id":"e","label":"enrollment","sub":"(sid, cid) PK","col":1,"row":1},
   {"id":"c","label":"course","sub":"cid PK, course, instr, phone","col":2,"row":1,"hl":true}],
   "edges":[{"from":"w","to":"s","label":"sid →"},{"from":"w","to":"e"},{"from":"w","to":"c","label":"cid →"}],
   "note":"2NF: move each partial dependency into a table keyed by the part of the key it depends on."},
  {"nodes":[{"id":"s","label":"student","sub":"sid PK, name","col":0,"row":1},
   {"id":"e","label":"enrollment","sub":"(sid, cid) PK","col":1,"row":1},
   {"id":"c","label":"course","sub":"cid PK, course, instr","col":2,"row":1},
   {"id":"i","label":"instructor","sub":"instr PK, phone","col":2,"row":2,"hl":true}],
   "edges":[{"from":"e","to":"s","label":"FK"},{"from":"e","to":"c","label":"FK"},{"from":"c","to":"i","label":"FK","hl":true}],
   "note":"3NF: course_id → instructor → phone is transitive, so phone moves to its own instructor table."}]}
```

> [!KEY] Lossless check
> Each split shares a column that is a key in one of the pieces (`course.instructor` references `instructor.instructor`). That is the condition for a lossless binary decomposition: the common attributes must be a super key of at least one side.

## 3NF but not BCNF

Table `tutoring(student, subject, tutor)` with rules: each tutor teaches only one subject (`tutor → subject`), and for each subject a student has one tutor (`{student, subject} → tutor`).

Candidate keys: `{student, subject}` and `{student, tutor}`. All attributes are prime.

- 3NF: `tutor → subject`. tutor is not a super key, but subject is prime, so 3NF allows it.
- BCNF: tutor is not a super key, so **violates BCNF**. Anomaly: the fact "Rao teaches DBMS" is repeated for every student Rao tutors.

Decompose into `tutor_subject(tutor PK, subject)` and `student_tutor(student, tutor)`. This is lossless but **not dependency-preserving**: the rule `{student, subject} → tutor` can no longer be checked inside a single table. That is the textbook trade-off: 3NF decomposition can always preserve dependencies; BCNF cannot always.

## 4NF (brief)

> [!DEF] Multivalued dependency (MVD)
> A rule X →→ Y saying that the set of Y values associated with an X value is independent of the table's other columns, so storing them together forces every combination to be repeated.

Deals with **multivalued dependencies** (MVDs). `X →→ Y` means the set of Y values for an X is independent of other attributes. Example: `emp(name, skill, language)` where skills and languages are independent; storing them together forces a cartesian product of rows. 4NF splits into `emp_skill(name, skill)` and `emp_language(name, language)`. 5NF deals with join dependencies; rarely asked.

## Denormalization

> [!DEF] Denormalization
> Deliberately adding redundant copies of data to a normalized schema, such as a stored count or a copied name, to make frequent reads cheaper at the cost of extra work and consistency risk on writes.

Normalized schemas need joins. At scale, joins on hot paths can be too expensive, so you intentionally add redundancy:

- Store `order_count` on `customer` instead of `COUNT(*)` every page load.
- Copy `author_name` into `post` for a feed that is read a million times per write.
- Materialized views or summary tables for dashboards.
- Data warehouses use star schemas (denormalized dimensions).

Cost: every write must update the copies (in the same transaction, via triggers, or asynchronously with eventual consistency), and you reintroduce update anomalies that your code must handle.

Rule of thumb: **normalize OLTP to 3NF by default; denormalize specific read paths when measurements show joins are the bottleneck.** Read-heavy analytics (OLAP) is typically denormalized.

```diagram
{"type":"compare","title":"Normalized vs denormalized","cols":[
 {"title":"Normalized (3NF/BCNF)","points":["Each fact stored once","Cheap, safe writes","Reads need joins"],"verdict":"OLTP default","hl":true},
 {"title":"Denormalized","points":["Copies of facts","Fast reads, fewer joins","Writes must update every copy"],"verdict":"Measured hot read paths, OLAP"}]}
```

## Pitfalls

> [!PITFALL] 2NF needs a composite key
> 2NF only matters with composite keys. A table with a single-column PK in 1NF is automatically in 2NF.

- BCNF is not always "better": it may lose dependency preservation.
- Normalization is about correctness of updates, not performance; often it improves write performance and hurts some reads.

> [!INTERVIEW]
> Expect "explain 1NF, 2NF, 3NF, BCNF with an example" and "difference between 3NF and BCNF". Have the enrollment example ready and the tutor example for BCNF. Then "when would you denormalize?" Answer with a concrete read-heavy example and the cost on writes.

> [!DEEP] The theory underneath
> - **Armstrong's axioms** generate every implied FD: reflexivity (if \( Y \subseteq X \) then \( X \to Y \)), augmentation (\( X \to Y \Rightarrow XZ \to YZ \)) and transitivity (\( X \to Y, Y \to Z \Rightarrow X \to Z \)). They are sound and complete.
> - **Closure algorithm**: start with \( X^+ = X \); repeatedly, for any FD \( A \to B \) with \( A \subseteq X^+ \), add \( B \). In the example, \( \{\text{course\_id}\}^+ = \{\text{course\_id}, \text{course\_name}, \text{instructor}, \text{instr\_phone}\} \), which lacks student columns, so course_id alone is not a key.
> - **3NF synthesis** (Bernstein, 1976): compute a minimal cover, make one table per left-hand side, add a table containing a candidate key if none has one. The result is always lossless **and** dependency-preserving, which is why 3NF, not BCNF, is the guaranteed-achievable target.
> - **Lossless join, formally**: decomposing R into R1 and R2 is lossless iff \( (R_1 \cap R_2) \to R_1 \) or \( (R_1 \cap R_2) \to R_2 \).
> - **Warehouses**: star schemas keep dimensions denormalized (one join from fact to each dimension); snowflake schemas normalize dimensions. Columnar compression makes the redundancy cheap, which is why OLAP tolerates what OLTP avoids.

> [!REMEMBER]
> - The key, the whole key, nothing but the key: 1NF, 2NF, 3NF.
> - BCNF: every determinant is a super key; it may lose dependency preservation.
> - Decompositions must be lossless: shared columns are a key of one side.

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

> [!TLDR]
> An index is a separate sorted structure that turns an O(n) table scan into an O(log n) lookup. Databases use **B+ trees**: hundreds of keys per page-sized node keep the height at 3–4 for billions of rows, and linked leaves make range scans cheap. Know clustered vs secondary, the **leftmost-prefix** rule, covering indexes, and why an index gets ignored.

> [!DEF] Index (database)
> A separate data structure, kept in sync with a table, that maps the values of one or more columns to the locations of the rows holding them, so the database can find matching rows without scanning the whole table.

> [!DEF] B+ tree
> A balanced search tree designed for disk pages: each node is one page holding hundreds of sorted keys, internal nodes only route searches, all entries sit in leaves at the same depth, and the leaves are linked in key order for fast range scans.

> [!DEF] Clustered index
> An index whose leaf pages contain the table's rows themselves, stored in index-key order, so a table can have only one; in MySQL's InnoDB engine the primary key is the clustered index.

> [!DEF] Composite index
> An index on several columns, sorted by the first column, then by the second within equal first values, and so on; it can only be searched efficiently on a leading prefix of those columns (the leftmost-prefix rule).
> *Example:* an index on `(last_name, first_name)` helps `WHERE last_name = 'Rao'` but not `WHERE first_name = 'Asha'`.

## The problem

Without an index, `SELECT * FROM users WHERE email = 'x'` reads **every page** of the table: a full table scan, O(n). With 100 million rows that is gigabytes of I/O per lookup. An **index** is a separate sorted data structure mapping key values to row locations, turning lookups into O(log n).

> [!ANALOGY]
> The index at the back of a textbook. Sorted terms with page numbers. You do not read the whole book to find "B-tree".

## Why B+ trees

Disks and SSDs read in **pages** (blocks), not bytes. A binary search tree with 100 million keys has height about 27, meaning up to 27 random page reads. A **B+ tree** stores hundreds of keys per node (one node = one page), so its fanout is in the hundreds and height is 3 to 4 for billions of rows.

$$
h \approx \lceil \log_f N \rceil
$$

Here \( h \) is the number of levels (page reads per lookup), \( f \) is the fanout (children per node) and \( N \) is the number of keys. Raising \( f \) from 2 to 1000 divides the height by about \( \log_2 1000 \approx 10 \).

Quick math: 16 KB page, about 16-byte key plus pointer, so fanout about 1000. Height 3 gives 1000^3 = 1 billion keys. The root and upper levels stay cached in RAM, so a lookup typically costs 1 to 2 actual disk reads.

```diagram
{"type":"bars","title":"Page reads to find 1 key among 10^9","width":220,"items":[
 {"label":"Full scan","value":10000000},{"label":"Binary tree","value":30},{"label":"B+ tree","value":3,"note":"f = 1000","hl":true}],"log":true}
```

## B+ tree structure

```diagram
{"type":"tree","title":"B+ tree: search for 45, then range 45..62","root":{"id":"r","label":"30 | 60","children":[
  {"id":"i1","label":"15","children":[{"id":"l1","label":"5 10"},{"id":"l2","label":"15 20"}]},
  {"id":"i2","label":"45","children":[{"id":"l3","label":"30 40"},{"id":"l4","label":"45 50"}]},
  {"id":"i3","label":"75","children":[{"id":"l5","label":"60 62"},{"id":"l6","label":"75 80"}]}]},
 "steps":[
  {"hl":["r"],"note":"Root: 30 ≤ 45 < 60, so follow the middle pointer. (The root is almost always cached in RAM.)"},
  {"hl":["r","i2"],"note":"Internal node: 45 ≥ separator 45, so follow the right pointer."},
  {"hl":["r","i2","l4"],"ok":["l4"],"note":"Leaf found in 3 page reads = the tree height. 45 is here, with its row or row pointer."},
  {"ok":["l4","l5"],"dim":["l6"],"note":"Range 45..62: no more descending. Walk the linked leaves right (45, 50 → 60, 62) and stop at 75 > 62."}]}
```


- **Internal nodes** hold only separator keys and child pointers (routing).
- **Leaf nodes** hold all keys plus either row pointers or the rows themselves, and are **linked** left-to-right in sorted order.
- The tree stays **balanced**: all leaves at the same depth. Inserts that overflow a node **split** it and push a separator up; deletes may merge.

```diagram
{"type":"tree","title":"Insert 47 into a full leaf (max 2 keys per leaf)","root":{"id":"p","label":"40 | 50","children":[{"id":"a","label":"30 35"},{"id":"b","label":"40 45"},{"id":"c","label":"50 55"}]},
 "steps":[
  {"hl":["b"],"note":"47 belongs in leaf [40 45], but the leaf is full."},
  {"root":{"id":"p","label":"40 | 45 | 50","children":[{"id":"a","label":"30 35"},{"id":"b","label":"40"},{"id":"b2","label":"45 47"},{"id":"c","label":"50 55"}]},"hl":["b","b2","p"],"note":"Split: half the keys move to a new leaf, and its first key (45) is copied up into the parent as a separator."},
  {"root":{"id":"p","label":"40 | 45 | 50","children":[{"id":"a","label":"30 35"},{"id":"b","label":"40"},{"id":"b2","label":"45 47"},{"id":"c","label":"50 55"}]},"ok":["b2"],"note":"If the parent overflows too, it splits the same way; a root split adds a level. Height grows only at the top, so all leaves stay at equal depth."}]}
```

B-tree vs B+ tree: a classic B-tree stores values in internal nodes too; B+ keeps data only in leaves, which gives higher fanout in internal nodes and cheap range scans via the leaf chain. Databases use B+ trees (often just called "B-tree").

## How lookups and range scans work

**Point lookup** `WHERE id = 42`: start at root, binary search inside the node to pick a child, descend to a leaf, find 42. Cost O(log_f n) page reads.

**Range scan** `WHERE id BETWEEN 40 AND 55`: descend to the leaf containing 40, then walk the leaf linked list until passing 55. Cost: tree height plus the number of leaf pages covered. This is why B+ trees also serve `ORDER BY` and `<`, `>`, `BETWEEN`, and prefix `LIKE 'abc%'`.

## Hash index

A hash table: hash(key) → bucket → row pointers. O(1) for equality. Cannot do ranges, ordering, or prefix matching. Used by Postgres hash indexes, MySQL MEMORY engine, and in-memory key-value stores. B+ trees are the default because they handle both equality and ranges.

## Clustered vs non-clustered (secondary) index

> [!DEF] Secondary index (non-clustered index)
> An index stored separately from the table rows whose entries hold the indexed key plus a reference to the row (a physical address, or in InnoDB the primary key), so fetching other columns needs a second lookup.

- **Clustered index**: the table rows themselves are stored in the index leaf pages, in key order. Only one per table (rows can be physically ordered one way). In **InnoDB**, the primary key is the clustered index.
- **Non-clustered (secondary) index**: a separate tree whose leaves hold the key plus a **pointer** to the row. In InnoDB the pointer is the **primary key value**, so a secondary lookup is: search secondary tree → get PK → search clustered tree (a second traversal, sometimes called a bookmark lookup). In Postgres, all indexes are secondary: tables are unordered **heaps** and index entries point to a physical tuple id (ctid).

```diagram
{"type":"flow","title":"WHERE email = 'x' via a secondary index","gap":[175,92],"nodes":[
 {"id":"q","label":"Query","kind":"actor","col":0,"row":0},
 {"id":"s","label":"Secondary B+ tree","sub":"email → PK","col":1,"row":0},
 {"id":"c","label":"Clustered B+ tree","sub":"PK → full row","col":2,"row":0,"hl":true},
 {"id":"ps","label":"Postgres index","sub":"email → ctid","col":1,"row":1},
 {"id":"h","label":"Heap page","sub":"unordered rows","kind":"store","col":2,"row":1}],
 "edges":[{"from":"q","to":"s","label":"InnoDB"},{"from":"s","to":"c","label":"PK 42","hl":true},{"from":"q","to":"ps","label":"Postgres"},{"from":"ps","to":"h","label":"(page 7, slot 3)"}],
 "caption":"InnoDB pays a second tree traversal per match (top); Postgres jumps straight to a physical address but must check tuple visibility in the heap (bottom)."}
```

> [!PITFALL] Fat primary keys
> In InnoDB a large PK (like a 36-char UUID string) bloats every secondary index, because each entry contains the PK.

## Composite index and leftmost prefix rule

An index on `(last_name, first_name, age)` is sorted by last_name, then first_name within equal last_name, then age. Like a phone book.

```diagram
{"type":"matrix","title":"Index (last, first, age) in sorted order","cols":["last","first","age"],
 "values":[["Iyer","Ravi",41],["Rao","Asha",25],["Rao","Asha",34],["Rao","Meera",29],["Rao","Zoya",31],["Shah","Asha",30]],
 "steps":[
  {"hl":[[1,0],[2,0],[3,0],[4,0]],"note":"last = 'Rao': one contiguous slice. Seekable."},
  {"hl":[[1,1],[2,1]],"note":"last = 'Rao' AND first = 'Asha': a smaller contiguous slice. Still seekable."},
  {"hl":[[2,2]],"note":"... AND age > 30: within that slice, age is sorted too, so the seek narrows to one row."},
  {"hl":[[0,1],[1,1],[2,1],[5,1]],"note":"first = 'Asha' alone: matches are scattered across the index, not contiguous. No seek; full index scan at best."},
  {"hl":[[3,1],[4,1],[3,2],[4,2]],"note":"last = 'Rao' AND first > 'B' AND age = 30: after the range on first, ages (29, 31) are not sorted globally; age is only a filter, not a seek."}]}
```

It can be used for:
- `WHERE last_name = 'Rao'`
- `WHERE last_name = 'Rao' AND first_name = 'Asha'`
- `WHERE last_name = 'Rao' AND first_name = 'Asha' AND age > 30`
- `WHERE last_name = 'Rao' ORDER BY first_name` (no sort needed)

It cannot efficiently be used for:
- `WHERE first_name = 'Asha'` (skips the leftmost column; like finding all "Asha"s in a phone book)
- `WHERE age = 30`

Range stops the prefix: for `WHERE last_name = 'Rao' AND first_name > 'A' AND age = 30`, the index narrows by last_name and the first_name range, but age cannot be used for seeking because after a range the next column is no longer sorted globally.

> [!KEY] Column order rule of thumb
> **Equality columns first, then the range column**, and put more selective equality columns earlier when it does not hurt other queries.

(Some engines have "skip scan" to partially work around a missing leftmost column; do not rely on it in interviews.)

## Covering index

> [!DEF] Covering index
> An index that contains every column a particular query needs, so the query can be answered from the index alone (an index-only scan) without reading the table rows.

If the index contains **every column the query needs**, the engine answers from the index alone without touching the table: an **index-only scan**.

```sql
CREATE INDEX idx_orders_cust ON orders (customer_id, created_at, amount);
SELECT created_at, amount FROM orders WHERE customer_id = 7;
```

No table lookups at all. Postgres supports `INCLUDE (col)` to add non-key payload columns to leaves.

## Selectivity and cardinality

> [!DEF] Selectivity
> The fraction of a table's rows that a condition matches; a highly selective condition matches few rows, which makes using an index worthwhile.
> *Example:* `email = 'x'` matches one row in a million (very selective); `gender = 'F'` matches about half (not selective).

- **Cardinality** of a column: number of distinct values.
- **Selectivity** of a predicate: fraction of rows it matches. Low fraction = highly selective = good for an index.

An index on `gender` (2 values) usually does not help: matching 50% of rows via random index lookups is slower than one sequential scan. Optimizers typically switch to a full scan once a predicate matches more than a few percent to roughly 10-20% of rows (exact threshold depends on cost settings and correlation with physical order).

## When indexes hurt

- **Writes slow down**: every INSERT/DELETE updates every index; UPDATE updates indexes on changed columns. Ten indexes means roughly ten extra tree modifications per insert.
- **Storage and memory**: indexes compete with data for buffer pool space.
- **Unused or redundant indexes**: `(a)` is redundant if `(a, b)` exists.

> [!PITFALL] Functions on the column disable the index
> **Index cannot be used** when you wrap the column in a function or cast: `WHERE LOWER(email) = 'x'`, `WHERE YEAR(created_at) = 2026`, `WHERE id + 1 = 5`, or an implicit type conversion (`varchar_col = 123` in MySQL). Fix: rewrite as a range (`created_at >= '2026-01-01' AND created_at < '2027-01-01'`) or create an expression index (`CREATE INDEX ON users (LOWER(email))`).

- Leading wildcard `LIKE '%abc'` cannot seek; use full-text or trigram indexes.

## Other index types (awareness)

- **Bitmap** indexes for low-cardinality columns in analytics warehouses.
- **GIN / inverted** indexes for full-text search, JSON, arrays.
- **GiST / R-tree** for geospatial.
- **Partial index**: `CREATE INDEX ... WHERE status = 'pending'` indexes only a subset.

> [!INTERVIEW] The four index questions
> Expect: "how does an index work internally?" (B+ tree, fanout, height 3-4, linked leaves), "clustered vs non-clustered", "why isn't my index being used?" (leftmost prefix, function on column, low selectivity, type mismatch), "what are the costs of indexes?" (write amplification, space). Bonus: explain the double lookup through a secondary index in InnoDB and how a covering index removes it.

> [!DEEP] B-tree internals practitioners tune
> - **Page splits and fill factor**: a random-key insert into a full leaf splits it ~50/50, leaving two half-empty pages, so random-UUID indexes settle around 60–70% full. Engines special-case the rightmost leaf: sequential inserts leave the old page full and start a fresh one (InnoDB fills to ~15/16; Postgres B-tree `fillfactor` defaults to 90 for leaves, to leave room for updates). Lower fillfactor = fewer splits on update-heavy tables, more pages to read.
> - **Concurrency**: Postgres uses Lehman-Yao **B-link trees** (1981): each page has a right-link and a "high key", so a reader that lands on a page mid-split just moves right instead of locking the path. InnoDB uses latch coupling ("crabbing") down the tree.
> - **Postgres-specific wins**: suffix truncation of separator keys (v12) and **deduplication** of equal keys in leaves (v13) shrink indexes a lot on low-cardinality columns. **HOT updates** (heap-only tuples) skip index maintenance entirely when no indexed column changes and the new version fits on the same heap page, which is a reason not to over-index frequently updated columns.
> - **Index-only scans in Postgres** still consult the **visibility map**: if a heap page is not marked all-visible (VACUUM sets the bit), the engine must visit the heap anyway. A covering index on a table that is never vacuumed is not really covering.
> - **Bloat**: deleted entries leave space that B-trees reuse only for keys in the same range; `REINDEX CONCURRENTLY` (Postgres 12+) rebuilds without blocking writes.

> [!REMEMBER]
> - B+ tree: fanout in hundreds, height 3–4, data in linked leaves.
> - Composite (a, b, c) serves a, (a, b), (a, b, c); equality first, range last.
> - Indexes are ignored for functions on columns, low selectivity, or a skipped leftmost column.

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

> [!TLDR]
> The query processor parses SQL, rewrites it, then a **cost-based optimizer** uses statistics to estimate row counts and pick the cheapest plan: access paths (seq scan, index scan, bitmap) and join algorithms (**nested loop**, **hash**, **sort-merge**). `EXPLAIN ANALYZE` shows the plan tree with estimated vs actual rows; a big mismatch is the root of most bad plans.

> [!DEF] Execution plan (query plan)
> The tree of physical operations (scans, joins, sorts, aggregations) that a database actually runs to answer a query, chosen by the optimizer from many equivalent alternatives.

> [!DEF] Cardinality estimation
> The optimizer's prediction of how many rows each step of a plan will produce, computed from stored statistics about the data; plan quality depends on it more than on anything else.

> [!DEF] Nested loop join
> A join algorithm that, for each row of the outer input, searches the inner input for matching rows, ideally through an index; cheap when the outer input is small.

> [!DEF] Hash join
> A join algorithm that builds an in-memory hash table on the join key of the smaller input, then scans the larger input once and looks up each row's key in it; linear time but equality conditions only.

## The problem

SQL says what you want, not how. For a 3-table join there are many valid plans (join orders, index choices, algorithms) whose costs can differ by a factor of 10,000. The **query processor** turns text into the cheapest plan it can find.

## Pipeline

```diagram
{"type":"stack","title":"From SQL text to rows","layers":[
 {"label":"Parser","sub":"tokens → parse tree; syntax","tag":"1"},
 {"label":"Binder / analyzer","sub":"tables, columns, types, grants","tag":"2"},
 {"label":"Rewriter","sub":"views, flatten subqueries","tag":"3"},
 {"label":"Optimizer","sub":"enumerate, cost, pick cheapest","tag":"4","hl":true},
 {"label":"Executor","sub":"run plan tree, emit rows","tag":"5"}],
 "caption":"Only step 4 needs statistics; a wrong row estimate there poisons everything after it."}
```

> [!KEY] Cardinality estimation drives everything
> The **cost-based optimizer** estimates cost (mostly I/O plus CPU) for candidate plans using **statistics**: table row counts, distinct values per column, histograms of value distribution, and most-common values. It estimates **cardinality** (rows out of each operator) and picks the plan with lowest estimated cost.

> [!PITFALL] Stale statistics
> If statistics are stale (after a large bulk load), estimates go wrong and plans go bad. `ANALYZE` (Postgres) or `ANALYZE TABLE` (MySQL) refreshes them.

Classic rewrites: **predicate pushdown** (filter as early as possible), **projection pushdown** (read only needed columns), subquery decorrelation into joins, and join reordering.

## Executor model

Most row stores use the **iterator (Volcano) model**: each operator exposes `next()`, pulling rows from its children. Rows stream upward, so `LIMIT 10` can stop early. Analytic engines often process **vectors** (batches of column values) instead.

## Access paths

> [!DEF] Sequential scan (full table scan)
> Reading every page of a table in physical order and testing each row against the query's conditions; efficient per page, but it touches the whole table.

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

```diagram
{"type":"matrix","title":"Hash join: build on dept, probe with emp","items":[
 {"label":"hash table (dept)","rows":["h(10)","h(20)","h(30)"],"cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]]},
 {"label":"probe (emp)","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]]}],
 "steps":[
  {"items":[{"label":"hash table (dept)","rows":["h(10)","h(20)","h(30)"],"cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]],"hl":[[0,0],[1,0],[2,0]]},{"label":"probe (emp)","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]]}],"note":"Build: read the smaller input once and hash each row by the join key. O(|S|), needs memory."},
  {"items":[{"label":"hash table (dept)","rows":["h(10)","h(20)","h(30)"],"cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]],"hl":[[0,0]]},{"label":"probe (emp)","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]],"hl":[[0,1]]}],"note":"Probe Asha: hash 10, O(1) bucket lookup, emit (Asha, Eng)."},
  {"items":[{"label":"hash table (dept)","rows":["h(10)","h(20)","h(30)"],"cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]],"hl":[[1,0]]},{"label":"probe (emp)","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]],"hl":[[2,1]]}],"note":"Ravi then Meera: one lookup each. Total work O(|R| + |S|)."},
  {"items":[{"label":"hash table (dept)","rows":["h(10)","h(20)","h(30)"],"cols":["id","name"],"values":[[10,"Eng"],[20,"HR"],[30,"Ops"]]},{"label":"probe (emp)","cols":["name","dept"],"values":[["Asha",10],["Ravi",10],["Meera",20],["John","NULL"]],"hl":[[3,1]]}],"note":"John's NULL key never matches anything (inner join). Equality only: a hash cannot answer '<'."}]}
```

- O(|R| + |S|). Equality joins only. Needs memory for the build side; if it does not fit, it partitions both inputs to disk (grace hash join).
- Best for large unsorted inputs with equality conditions; the workhorse of analytics.

> [!DEF] Sort-merge join
> A join algorithm that sorts both inputs on the join key (unless they already arrive sorted) and then walks them in step, like merging two sorted lists, emitting pairs whose keys match.

**3. Sort-merge join**: sort both inputs on the join key, then walk them together like merging two sorted lists.

- O(|R| log |R| + |S| log |S|) for sorting, then O(|R| + |S|) merge; the sort is free if inputs already come sorted (from an index or earlier step).
- Good for large inputs already sorted, for range-style joins, and when output must be sorted anyway.

```diagram
{"type":"array","title":"Sort-merge join: walk two sorted inputs","rows":[{"label":"R","cells":[1,3,5,8]},{"label":"S","cells":[3,4,5,9]}],
 "steps":[
  {"pointers":[{"row":0,"at":0,"label":"r"},{"row":1,"at":0,"label":"s"}],"note":"1 < 3: advance r."},
  {"rows":[{"label":"R","cells":[1,3,5,8],"ok":[1]},{"label":"S","cells":[3,4,5,9],"ok":[0]}],"pointers":[{"row":0,"at":1,"label":"r"},{"row":1,"at":0,"label":"s"}],"note":"3 = 3: emit a match, advance both."},
  {"pointers":[{"row":0,"at":2,"label":"r"},{"row":1,"at":1,"label":"s"}],"note":"5 > 4: advance s."},
  {"rows":[{"label":"R","cells":[1,3,5,8],"ok":[2]},{"label":"S","cells":[3,4,5,9],"ok":[2]}],"pointers":[{"row":0,"at":2,"label":"r"},{"row":1,"at":2,"label":"s"}],"note":"5 = 5: emit, advance both."},
  {"pointers":[{"row":0,"at":3,"label":"r"},{"row":1,"at":3,"label":"s"}],"note":"8 < 9: advance r, R is exhausted, done. One linear pass, O(|R| + |S|) after sorting."}]}
```

| Algorithm | Good when | Conditions |
|---|---|---|
| Nested loop | small outer, indexed inner, or LIMIT | any |
| Hash join | large, unsorted, enough memory | equality only |
| Sort-merge | inputs pre-sorted or very large | equality / ranges |

(MySQL historically had only nested-loop variants; it added hash join in 8.0.18.)

## Reading EXPLAIN

> [!DEF] EXPLAIN
> An SQL command that shows the execution plan the optimizer has chosen for a query, with estimated row counts and costs; `EXPLAIN ANALYZE` also runs the query and reports the actual rows and timings.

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

```diagram
{"type":"tree","title":"The same plan as a tree (rows flow up)","root":{"id":"agg","label":"HashAggregate","sub":"est 120 / actual 118","children":[
  {"id":"hj","label":"Hash Join","sub":"o.customer_id = c.id","children":[
    {"id":"seq","label":"Seq Scan orders","sub":"1,000,000 rows"},
    {"id":"h","label":"Hash","children":[{"id":"ix","label":"Index Scan customer","sub":"city = 'Pune', 120 rows"}]}]}]},
 "steps":[
  {"hl":["ix"],"note":"Start at the leaves: the index finds 120 Pune customers."},
  {"hl":["ix","h"],"note":"Hash builds an in-memory table from those 120 rows (the small side)."},
  {"hl":["seq","hj"],"note":"Hash Join streams 1M orders through the hash table; only Pune customers' orders survive."},
  {"hl":["agg"],"ok":["agg"],"note":"HashAggregate sums per customer name. Estimated 120 vs actual 118: statistics are healthy."}]}
```
- `EXPLAIN` shows estimates; `EXPLAIN ANALYZE` actually runs the query and shows real rows and time.
- Compare **estimated vs actual rows**. A large mismatch (estimated 10, actual 1,000,000) means bad statistics or correlated predicates, which leads to wrong join algorithms.
- Red flags: `Seq Scan` on a big table with a selective filter (missing index), `Sort` spilling to disk, nested loop with a huge outer side.

In MySQL, `EXPLAIN` shows a row per table with `type` (from best to worst roughly `const`, `eq_ref`, `ref`, `range`, `index`, `ALL`), `key` (index used), `rows` (estimate), and `Extra` (`Using index` = covering, `Using filesort`, `Using temporary`).

## Worked reasoning

Query: `SELECT * FROM orders WHERE customer_id = 7` on 10 million rows; customer 7 has 20 orders; index on `customer_id`. Index scan: about 3-4 page reads to reach the leaf plus up to 20 random page reads for rows. Full scan: about 10M rows / ~100 rows per page = 100,000 pages. Index wins by thousands of times.

Now `WHERE status = 'delivered'` matching 80% of rows: index scan would do ~8M random fetches; full scan reads 100,000 pages sequentially. Full scan wins, and the optimizer chooses it even though an index exists.

```diagram
{"type":"bars","title":"Pages touched on a 10M-row table (log scale)","width":220,"items":[
 {"label":"20 rows via index","value":24,"hl":true},{"label":"Full scan","value":100000},{"label":"80% rows via index","value":8000000}],"log":true,
 "caption":"Selective predicate: the index wins 4000×. Unselective: random fetches lose 80× to one sequential scan."}
```

> [!INTERVIEW] "A query is slow, how do you debug it?"
> Answer: run EXPLAIN ANALYZE, look for full scans with selective filters, estimate vs actual mismatches, sorts and temp tables; check indexes and statistics; rewrite non-sargable predicates. "Explain hash join vs nested loop" is common for SDE-2. Mention the optimizer may correctly ignore an index for low-selectivity predicates.

> [!DEEP] Why optimizers still get it wrong
> - **Search**: System R (Selinger et al., 1979) introduced dynamic programming over join subsets, keeping the best plan per subset plus "interesting orders" (a sorted output that a later merge join or ORDER BY can reuse). It is exponential in the number of tables, hence Postgres's switch to a genetic search (GEQO) at 12 tables.
> - **Estimation is the weak link**: optimizers assume predicates are **independent** and joins are uniform. `city = 'Pune' AND state = 'MH'` is estimated as the product of two selectivities, wildly too low. Leis et al., "How Good Are Query Optimizers, Really?" (VLDB 2015) showed estimates off by orders of magnitude after a few joins, and that the cost model matters far less than the cardinalities. Postgres `CREATE STATISTICS (dependencies, ndistinct, mcv)` adds multi-column stats.
> - **Cost constants**: Postgres's `random_page_cost = 4` vs `seq_page_cost = 1` dates from spinning disks; on SSDs many teams set ~1.1, which makes index scans attractive at higher selectivities.
> - **Parameter sniffing / generic plans**: a prepared statement may be planned once for a typical value and reused for a skewed one (SQL Server "parameter sniffing"; Postgres switches to a generic plan after 5 executions unless `plan_cache_mode` says otherwise).
> - **Adaptive execution**: SQL Server's adaptive joins pick hash vs nested loop at run time once the actual build-side row count is known; most engines still commit at plan time.

> [!REMEMBER]
> - Optimizer = statistics → cardinality estimates → cheapest plan.
> - Nested loop: small outer + indexed inner. Hash: big, equality. Merge: pre-sorted.
> - In EXPLAIN ANALYZE, compare estimated vs actual rows first.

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

> [!TLDR]
> A **transaction** groups statements into one unit with **ACID** guarantees: **A**tomicity (all or nothing, via undo), **C**onsistency (constraints and invariants hold, partly your job), **I**solation (concurrent transactions behave as if serial, via locks/MVCC) and **D**urability (committed means survives crashes, via WAL + fsync). Name the mechanism behind each letter, not just the word.

> [!DEF] Transaction
> A sequence of database operations that the system treats as one indivisible unit of work: either all of its changes take effect (commit) or none do (rollback), and concurrent transactions are kept from seeing each other's partial work.

> [!DEF] ACID
> The four guarantees a database gives a transaction: Atomicity (all or nothing), Consistency (it moves the data from one valid state to another), Isolation (concurrent transactions do not interfere) and Durability (once committed, changes survive crashes).

> [!DEF] Serializability
> The strongest isolation guarantee: the outcome of running transactions concurrently is the same as running them one at a time in some order.

> [!DEF] Lost update
> A concurrency bug in which two transactions read the same value, each computes a new value from it, and the later write silently overwrites the earlier one.
> *Example:* two debits of 100 from a balance of 500 leave 400 instead of 300.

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

```diagram
{"type":"mindmap","center":"ACID","width":520,"branches":[
 {"label":"Atomicity","items":["All or nothing","Undo log / old versions","Rollback on crash"]},
 {"label":"Consistency","items":["Constraints hold","App invariants","Partly your job"]},
 {"label":"Isolation","items":["As if serial","Locks / MVCC","Isolation levels"],"hl":true},
 {"label":"Durability","items":["Survives crash","WAL + fsync at commit","Replicas for disk loss"]}]}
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

> [!KEY] Consistency is a shared responsibility
> The C in ACID is partly the **application's** responsibility. The database enforces declared constraints; it cannot know that your business requires money to be conserved unless you code the transaction correctly. Atomicity, isolation, and durability are tools that help you keep consistency. (This "C" is unrelated to the C in CAP, which means linearizability.)

## I: Isolation

Concurrent transactions should not interfere: ideally the result equals some **serial** execution (one after another). This ideal is called **serializability**.

Example of interference without isolation: two transfers both read Asha's balance 500, both subtract 100, both write 400. One debit vanishes (a **lost update**).

```diagram
{"type":"sequence","title":"Lost update without isolation","actors":["T1","DB","T2"],"gap":170,"reveal":true,"messages":[
 {"from":"T1","to":"DB","label":"read balance → 500","why":"T1 reads Asha's balance."},
 {"from":"T2","to":"DB","label":"read balance → 500","why":"T2 reads the same value before T1 writes."},
 {"from":"T1","to":"DB","label":"write 400","why":"T1 subtracts 100 and writes."},
 {"from":"T2","to":"DB","label":"write 400","hl":true,"why":"T2 also writes 500 - 100 = 400, overwriting T1's write."},
 {"note":"Two debits, one recorded: 100 vanished","over":["T1","T2"],"why":"Any serial order would give 300. Isolation exists to forbid this interleaving."}]}
```

**Mechanism**: locking, MVCC (multi-version concurrency control), or optimistic validation. Full serializability is expensive, so databases offer weaker **isolation levels** (next lesson).

## D: Durability

Once COMMIT returns success, the change survives crashes and power loss.

**Mechanism**: **write-ahead logging**. Before commit is acknowledged, the log records for the transaction are forced to stable storage (`fsync`). Data pages can be written lazily later; after a crash, the log is replayed (redo). Durability against disk loss additionally needs replication or backups.

## Transaction states

```diagram
{"type":"flow","title":"Transaction state machine","gap":[175,90],"nodes":[
 {"id":"a","label":"Active","col":0,"row":0},
 {"id":"p","label":"Partially committed","sub":"last statement done","col":1,"row":0},
 {"id":"c","label":"Committed","sub":"log flushed","col":2,"row":0,"hl":true},
 {"id":"f","label":"Failed","col":0.5,"row":1},
 {"id":"x","label":"Aborted","sub":"undo done; retry?","col":1.5,"row":1}],
 "edges":[{"from":"a","to":"p"},{"from":"p","to":"c","label":"fsync","hl":true},{"from":"a","to":"f","label":"error / abort"},{"from":"p","to":"f","label":"failure"},{"from":"f","to":"x","label":"rollback"}]}
```

After abort, the application may retry the transaction (useful for deadlocks and serialization failures) or give up.

## Savepoints

> [!DEF] Savepoint
> A named marker inside a transaction that you can roll back to, undoing only the changes made after it while keeping the transaction open.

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

> [!DEF] Autocommit
> A client or session mode in which every SQL statement is automatically run as its own transaction and committed as soon as it succeeds, unless you explicitly start a transaction with `BEGIN`.

> [!PITFALL] Autocommit splits your transfer in two
> Most clients run in **autocommit** mode: each statement is its own transaction. The two-UPDATE transfer above without `BEGIN` would commit after the first UPDATE, which is exactly the bug ACID was meant to prevent. ORMs and frameworks (`@Transactional` in Spring) manage BEGIN/COMMIT for you; know where your boundaries are.

## Pitfalls

- Long transactions hold locks (or old MVCC versions) and hurt concurrency. Never wait for user input or call a slow external API inside a transaction.

> [!DEF] Transactional outbox
> A design pattern in which a service records an outgoing message or event as a row in an "outbox" table inside the same database transaction as its data change; a separate worker later reads the table and delivers the message, so the two never disagree.

> [!PITFALL] ROLLBACK cannot unsend an email
> Calling an external system (sending an email, charging a card) inside a transaction is not undone by ROLLBACK. Use patterns like the **transactional outbox**: write an "event to send" row in the same transaction, and a separate worker sends it.

- DDL in MySQL causes an implicit commit; in Postgres DDL is transactional.

> [!INTERVIEW] "Explain ACID with an example"
> Near-guaranteed. Use the bank transfer, and give the **mechanism** for each letter: atomicity via undo/rollback, consistency via constraints plus correct app logic, isolation via locks/MVCC, durability via WAL with fsync at commit. Follow-ups: "what happens if the server crashes after COMMIT but before data pages are written?" (redo from WAL) and "difference between C in ACID and C in CAP".

> [!DEEP] What "durable" and "atomic" really cost
> - **Commit latency = one fsync** of the WAL. On a laptop SSD that is ~0.1–1 ms; on cloud network disks often 1–5 ms. **Group commit** batches many transactions' log records into one fsync, so throughput scales even though each commit still waits.
> - **Relaxed durability knobs**: Postgres `synchronous_commit = off` acknowledges before the flush (a crash can lose the last ~3× `wal_writer_delay` of commits, but never corrupts); MySQL `innodb_flush_log_at_trx_commit = 2` writes to the OS cache per commit and fsyncs once a second. Both trade a small loss window for big throughput.
> - **Hardware lies**: drives with volatile write caches that ignore flush commands, and the 2018 "fsyncgate" discovery that Linux could drop dirty pages after a failed fsync and report success on retry, made Postgres switch to PANIC on fsync failure (the February 2019 minor releases, e.g. 11.2).
> - **Distributed atomicity** needs a protocol: two-phase commit (prepare, then commit) blocks if the coordinator dies after prepare; Sagas replace it with a sequence of local transactions plus compensating actions, trading isolation for availability.

> [!REMEMBER]
> - A = undo, C = constraints + your logic, I = locks/MVCC, D = WAL fsync at commit.
> - Autocommit makes each statement its own transaction: wrap multi-step changes in BEGIN/COMMIT.
> - Keep transactions short and never do external side effects inside them (use an outbox).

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

> [!TLDR]
> Isolation levels trade correctness for concurrency by allowing named **anomalies**: dirty read, non-repeatable read, phantom, lost update, write skew. Read Committed stops only dirty reads; snapshot isolation stops all but **write skew**; Serializable stops everything but aborts transactions you must retry. Defaults differ (Postgres RC, MySQL RR), and so do the meanings of the same level names.

> [!DEF] Isolation level
> A setting that chooses how strictly a database separates concurrent transactions, trading protection against specific anomalies for higher concurrency.
> *Example:* Read Uncommitted, Read Committed, Repeatable Read, Serializable.

> [!DEF] Dirty read
> Reading a value written by another transaction that has not yet committed, and so might still be rolled back.

> [!DEF] Non-repeatable read
> Reading the same row twice within one transaction and getting different values, because another transaction committed a change to it in between.

> [!DEF] Phantom read
> Re-running a query with the same condition within one transaction and getting a different set of rows, because another transaction committed an insert or delete of rows matching that condition.

## The problem

Perfect isolation (serializable) makes transactions wait for or abort each other. Many apps accept some anomalies in exchange for throughput. You must know exactly **which** anomalies each level allows, because bugs from weak isolation are silent and appear only under load.

## The anomalies

Notation: T1, T2 are concurrent transactions.

**Dirty read**: reading data written by a transaction that has **not committed**.

```diagram
{"type":"sequence","title":"Dirty read","actors":["T1","DB","T2"],"gap":170,"reveal":true,"messages":[
 {"from":"T1","to":"DB","label":"UPDATE bal = 0 (uncommitted)","why":"T1 changes the balance but has not committed."},
 {"from":"T2","to":"DB","label":"SELECT bal → 0","hl":true,"why":"Under Read Uncommitted, T2 sees T1's uncommitted write."},
 {"from":"T1","to":"DB","label":"ROLLBACK","why":"T1 aborts; the 0 is undone."},
 {"note":"T2 acted on a value that never existed","over":["T1","T2"],"why":"Read Committed and above forbid this."}]}
```

**Non-repeatable read (fuzzy read)**: reading the same row twice in one transaction and getting different values, because another transaction committed an update in between.

```diagram
{"type":"sequence","title":"Non-repeatable read","actors":["T1","DB","T2"],"gap":170,"reveal":true,"messages":[
 {"from":"T1","to":"DB","label":"SELECT bal → 500","why":"T1 reads the row."},
 {"from":"T2","to":"DB","label":"UPDATE bal = 400; COMMIT","why":"T2 commits a change to the same row."},
 {"from":"T1","to":"DB","label":"SELECT bal → 400","hl":true,"why":"Same query, same transaction, different value. Allowed under Read Committed (each statement gets a new snapshot)."}]}
```

**Phantom read**: re-running a **range/predicate** query returns a different **set** of rows, because another transaction inserted or deleted matching rows.

```diagram
{"type":"sequence","title":"Phantom read","actors":["T1","DB","T2"],"gap":170,"reveal":true,"messages":[
 {"from":"T1","to":"DB","label":"COUNT(*) today → 10","why":"T1 reads a predicate (a set of rows)."},
 {"from":"T2","to":"DB","label":"INSERT order; COMMIT","why":"T2 adds a row that matches T1's predicate. No existing row changed, so row locks do not help."},
 {"from":"T1","to":"DB","label":"COUNT(*) today → 11","hl":true,"why":"A phantom row appeared. Preventing this needs predicate/range (gap) locks or a transaction-wide snapshot."}]}
```

**Lost update**: two read-modify-write cycles overlap and one overwrites the other.

```text
T1: read stock = 10          T2: read stock = 10
T1: write stock = 9          T2: write stock = 9
Two items sold, stock should be 8.
```

> [!DEF] Write skew
> An anomaly in which two concurrent transactions read overlapping data, each decides on a change based on what it read, and each writes a different row, so together they break a rule that neither would break alone.

**Write skew**: two transactions read an **overlapping set** of data, each makes a decision based on what it read, and each writes a **different** row. Individually fine; together they violate an invariant.

```diagram
{"type":"sequence","title":"Write skew: at least one doctor on call","actors":["Asha (T1)","DB","Ravi (T2)"],"gap":170,"reveal":true,"messages":[
 {"from":"Asha (T1)","to":"DB","label":"COUNT on call → 2","why":"Both doctors are on call; Asha's snapshot says it is safe to leave."},
 {"from":"Ravi (T2)","to":"DB","label":"COUNT on call → 2","why":"Ravi's snapshot says the same thing."},
 {"from":"Asha (T1)","to":"DB","label":"UPDATE asha off; COMMIT","why":"T1 writes only Asha's row."},
 {"from":"Ravi (T2)","to":"DB","label":"UPDATE ravi off; COMMIT","hl":true,"why":"T2 writes only Ravi's row. No write-write conflict, so snapshot isolation lets both commit."},
 {"note":"Zero doctors on call: invariant broken","over":["Asha (T1)","Ravi (T2)"],"why":"No serial order could produce this. Only Serializable (or explicit locking) catches it."}]}
```

> [!KEY] Write skew is the dividing line
> No row was written twice, so row locks on written rows do not catch it. Write skew is the anomaly that separates **snapshot isolation** from true serializability.

## The standard levels

| Level | Dirty read | Non-repeatable read | Phantom |
|---|---|---|---|
| Read Uncommitted | possible | possible | possible |
| Read Committed | prevented | possible | possible |
| Repeatable Read | prevented | prevented | possible (per SQL standard) |
| Serializable | prevented | prevented | prevented |

The standard defines levels by these three anomalies only, which turned out to be incomplete: lost update and write skew are not in the table, and real implementations differ.

```diagram
{"type":"matrix","title":"What each level (as implemented with MVCC) allows","rows":["Read Uncommitted","Read Committed","Snapshot (PG RR)","Serializable"],"cols":["dirty","fuzzy","phantom","lost","skew"],
 "values":[["allowed","allowed","allowed","allowed","allowed"],["blocked","allowed","allowed","allowed","allowed"],["blocked","blocked","blocked","blocked","allowed"],["blocked","blocked","blocked","blocked","blocked"]],
 "hl":[[2,4]],"caption":"Snapshot isolation blocks everything except write skew; that one cell is why Serializable (SSI) exists."}
```

## What real databases do

> [!DEF] Snapshot isolation (SI)
> An isolation scheme in which each transaction reads from a consistent snapshot of committed data taken when it starts, and a transaction fails if it tries to overwrite a row another transaction changed since that snapshot; it prevents most anomalies but not write skew.

**PostgreSQL** (default: **Read Committed**)
- Read Uncommitted behaves as Read Committed (never shows dirty data).
- Read Committed: each **statement** sees a fresh snapshot of committed data.
- Repeatable Read is implemented as **snapshot isolation**: the whole **transaction** sees one snapshot taken at its first query. Prevents phantoms too (stronger than the standard). If you try to update a row that another transaction changed and committed after your snapshot, you get a serialization error and must retry, which prevents lost updates. **Write skew is still possible.**
- Serializable is **SSI** (Serializable Snapshot Isolation): snapshot isolation plus tracking of read/write dependencies; aborts one transaction when a dangerous pattern appears. Prevents write skew. Apps must retry on serialization failures.

**MySQL InnoDB** (default: **Repeatable Read**)

> [!DEF] Next-key lock
> In MySQL InnoDB, a lock on an index record together with the gap just before it, which stops other transactions from inserting new rows into a range that has been scanned.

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

> [!PITFALL] Same name, different level
> Assuming "Repeatable Read" means the same thing in Postgres and MySQL. It does not.

- Assuming Serializable never fails. It aborts transactions; your code must retry.
- Thinking snapshot isolation is serializable. Write skew breaks it.

> [!INTERVIEW] "Explain isolation levels and the anomalies each prevents"
> Draw the table. SDE-2 follow-ups: "what is the default in Postgres/MySQL?" (RC / RR), "how would you prevent overselling inventory?" (atomic conditional update, FOR UPDATE, or optimistic version), "what is write skew?" (doctors on call). Mentioning snapshot isolation and SSI signals depth.

> [!DEEP] The research behind the table
> - **Berenson et al., "A Critique of ANSI SQL Isolation Levels" (SIGMOD 1995)** showed the standard's three phenomena are ambiguous and incomplete, defined dirty write (P0), lost update (P4), read skew (A5A) and write skew (A5B), and introduced **snapshot isolation**. Adya's thesis (MIT, 1999) later redefined all levels via dependency graphs, independent of locking.
> - **SSI** (Cahill, Röhm, Fekete, SIGMOD 2008; in Postgres 9.1 by Ports and Grittner, VLDB 2012): track **rw-antidependencies** (T1 read something T2 later overwrote) with non-blocking SIREAD "locks". Every SI anomaly contains a "dangerous structure": a pivot transaction with both an incoming and an outgoing rw edge among concurrent transactions. Abort when one appears. It has false positives but never blocks readers.
> - **Read-only anomaly** (Fekete, O'Neil, O'Neil, 2004): under SI even a read-only transaction can observe a state no serial order produces; Postgres's `SERIALIZABLE READ ONLY DEFERRABLE` waits for a safe snapshot to avoid it without any abort risk.
> - **Hermitage** (Kleppmann, 2014) tests what each database's levels really prevent; e.g. MySQL RR permits lost update and read skew in some patterns, Oracle "serializable" permits write skew. Trust tests, not level names.

> [!REMEMBER]
> - RC stops dirty reads; snapshot stops all but write skew; Serializable stops all and needs retries.
> - Defaults: Postgres Read Committed, MySQL InnoDB Repeatable Read.
> - Lost updates: atomic UPDATE, SELECT FOR UPDATE, or a version check.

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

> [!TLDR]
> Concurrency control is the machinery behind isolation levels. **Locks** (S/X, plus intention locks for hierarchy) under **strict two-phase locking** give serializability but make readers and writers wait and can deadlock. **MVCC** keeps multiple row versions so readers read a snapshot and never block writers. In application code, choose **pessimistic** (`SELECT ... FOR UPDATE`) for hot contention and **optimistic** (version column) for rare conflicts.

> [!DEF] Concurrency control
> The part of a database engine that coordinates simultaneous transactions so the results obey the chosen isolation level, either by making transactions wait (locking) or by keeping versions and detecting conflicts.

> [!DEF] Two-phase locking (2PL)
> A locking protocol in which each transaction first only acquires locks (growing phase) and then only releases them (shrinking phase), never acquiring a lock after releasing one; this guarantees serializable results. Strict 2PL keeps write locks until commit.

> [!DEF] Multi-version concurrency control (MVCC)
> A concurrency-control technique that keeps several versions of each row, so each transaction reads the versions that were committed as of its snapshot while writers create new versions; readers and writers never block each other.

> [!DEF] Optimistic locking
> An application-level technique that takes no lock while reading, then makes the update conditional on the row being unchanged (typically by checking a version column), retrying if another writer got there first.

## The problem

Isolation levels are promises. **Concurrency control** is the machinery that keeps them. Two families: **pessimistic** (prevent conflicts by locking before access) and **optimistic/multi-version** (let transactions proceed, detect or sidestep conflicts).

## Lock modes

> [!DEF] Shared lock (S lock)
> A lock taken for reading that many transactions may hold on the same item at once; it blocks only exclusive (X) locks, which are taken for writing and can be held by just one transaction, conflicting with every other lock.

- **Shared (S) lock**: for reading. Many transactions can hold S on the same item.
- **Exclusive (X) lock**: for writing. Only one holder; conflicts with S and X.

Compatibility:

```text
         held S   held X
want S    yes      no
want X    no       no
```

```diagram
{"type":"matrix","title":"Full compatibility matrix (row = requested, col = held)","rows":["IS","IX","S","SIX","X"],"cols":["IS","IX","S","SIX","X"],
 "values":[["yes","yes","yes","yes","no"],["yes","yes","no","no","no"],["yes","no","yes","no","no"],["yes","no","no","no","no"],["no","no","no","no","no"]],
 "hl":[[1,1]],"caption":"IX is compatible with IX: many transactions can update different rows of one table at once. A table-level X conflicts with everything."}
```

## Granularity and intention locks

Locks can be on a row, page, or whole table. Fine (row) locks give more concurrency but more lock-management overhead; coarse (table) locks are cheap but block more. Some systems **escalate** many row locks into a table lock (SQL Server does; InnoDB does not).

Problem: T1 holds X locks on some rows; T2 wants an X lock on the whole table. Checking every row lock is slow. Solution: **intention locks** at the table level.

> [!DEF] Intention lock
> A table-level lock (IS, IX, SIX) that announces a transaction holds or will take row-level locks inside the table, so a request to lock the whole table can detect conflicts with one check.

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

```diagram
{"type":"plot","title":"Locks held over a transaction's life","x":[0,10],"y":[0,5],"xlabel":"time","ylabel":"locks held","series":[
 {"label":"basic 2PL","points":[[0,0],[1,1],[2,2],[3,3],[4,4],[5,4],[6,3],[7,2],[8,1],[9,0]],"kind":"line"},
 {"label":"strict / rigorous 2PL","points":[[0,0],[1,1],[2,2],[3,3],[4,4],[8.9,4],[9,0]],"kind":"line","style":"dashed"}],
 "marks":[{"x":4,"label":"lock point"},{"x":9,"label":"commit"}],
 "caption":"Basic 2PL may release early (shrinking phase), exposing uncommitted data; strict 2PL drops everything at commit."}
```

Problem: if T1 releases an X lock before committing, T2 can read that value, and if T1 then aborts, T2 must abort too (**cascading aborts**), and T2 may have already committed (unrecoverable).

> [!KEY] Strict 2PL is what real systems run
> **Strict 2PL**: hold all **X locks until commit/abort**. **Rigorous 2PL**: hold **all** locks until commit/abort. This prevents dirty reads and cascading aborts. Practical lock-based databases use strict or rigorous 2PL.

Phantoms with 2PL: locking existing rows does not stop new rows from being inserted into a range. Needs **predicate locks** or **range/gap locks** (InnoDB next-key locks) on the index.

## Deadlocks

```text
T1: lock row A (X)            T2: lock row B (X)
T1: wait for row B            T2: wait for row A     -> cycle, both stuck
```

```diagram
{"type":"graph","title":"Wait-for graph","nodes":[{"id":"T1","x":0,"y":0},{"id":"T2","x":2.5,"y":0},{"id":"T3","x":1.25,"y":1.6}],
 "edges":[{"from":"T1","to":"T2","directed":true,"bend":18,"w":"wants B"},{"from":"T2","to":"T1","directed":true,"bend":18,"w":"wants A"},{"from":"T3","to":"T2","directed":true,"w":"wants C"}],
 "steps":[
  {"note":"Edge X → Y means X waits for a lock Y holds. T3 merely waits; that alone is fine."},
  {"hlEdges":[["T1","T2"],["T2","T1"]],"hl":["T1","T2"],"note":"T1 → T2 → T1 is a cycle: neither can ever proceed. That is a deadlock."},
  {"dim":["T2"],"done":["T1","T3"],"note":"Abort a victim (T2, say the one with least work). Its locks release, T1 and then T3 proceed; T2's client gets a deadlock error and retries."}]}
```

Databases handle this by:
- **Detection**: maintain a **wait-for graph** (edge T1 → T2 when T1 waits for T2's lock); periodically or on each wait, look for a cycle; abort a **victim** (often the transaction with least work done). InnoDB and Postgres do this; the victim gets a deadlock error.
- **Timeouts**: give up after waiting too long (`innodb_lock_wait_timeout`).
- **Prevention** via timestamps: **wait-die** (older waits for younger; younger requesting from older dies) and **wound-wait** (older preempts/aborts younger; younger waits for older). Both use transaction age to make cycles impossible.

> [!KEY] Application-level prevention
> **Acquire locks in a consistent order** (always lock the lower account id first in a transfer), keep transactions short, and retry on deadlock errors.

## MVCC (multi-version concurrency control)

Idea: instead of making readers wait for writers, keep **multiple versions** of each row. Readers see the version that was committed as of their **snapshot**; writers create new versions. **Readers never block writers and writers never block readers.** Writers still conflict with writers.

> [!ANALOGY]
> A wiki page with history. Editors save new revisions; a reader who opened the page at 10:00 keeps reading the 10:00 revision even while someone saves a new one, and nobody waits.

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

```diagram
{"type":"flow","title":"Postgres version chain for one row","gap":[170,92],"nodes":[
 {"id":"v1","label":"v1: balance 500","sub":"xmin 100, xmax 105","kind":"store","col":0,"row":0},
 {"id":"v2","label":"v2: balance 400","sub":"xmin 105, xmax -","kind":"store","col":2,"row":0},
 {"id":"t1","label":"T1 snapshot S1","sub":"taken before 105 committed","kind":"actor","col":0,"row":1},
 {"id":"t3","label":"T3 snapshot","sub":"taken after 105 committed","kind":"actor","col":2,"row":1},
 {"id":"vac","label":"VACUUM","sub":"frees v1 once S1 ends","kind":"note","col":1,"row":1}],
 "edges":[{"from":"v1","to":"v2","label":"UPDATE by xid 105"},{"from":"t1","to":"v1","label":"sees","hl":true},{"from":"t3","to":"v2","label":"sees"},{"from":"vac","to":"v1","style":"dashed"}],
 "caption":"Visibility is a pure function of (xmin, xmax, snapshot). No reader ever waits; dead versions wait for VACUUM instead."}
```

## Optimistic vs pessimistic locking (application level)

**Pessimistic**: lock first, then work.

> [!DEF] Pessimistic locking
> An application-level technique that locks rows when reading them (for example with `SELECT ... FOR UPDATE`) so no other transaction can change them until this transaction ends.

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

> [!PITFALL] FOR UPDATE in autocommit
> `FOR UPDATE` outside an explicit transaction in autocommit mode locks and immediately releases: useless.

- Forgetting the `version` check in WHERE turns optimistic locking into a lost-update bug.
- MVCC does not eliminate write-write conflicts; two updates to the same row still serialize on the row lock.

> [!INTERVIEW]
> "How does MVCC work?" "What is 2PL and why strict 2PL?" "How do you handle deadlocks?" "Optimistic vs pessimistic locking, which for a ticket booking system?" For a hot seat with high contention, pessimistic (`FOR UPDATE` / `SKIP LOCKED`) or an atomic conditional UPDATE; for rarely contended edits like profile updates, optimistic with a version column.

> [!DEEP] MVCC and locking in production engines
> - **Postgres xid wraparound**: transaction ids are 32-bit and compared modulo \( 2^{32} \), so each xid sees ~2 billion "past" and ~2 billion "future" xids. VACUUM must **freeze** old tuples (mark them visible to everyone) before their xmin is 2 billion transactions old. `autovacuum_freeze_max_age` (default 200M) forces an anti-wraparound vacuum; if freezing falls too far behind, Postgres stops assigning new xids (refuses writes) until a manual VACUUM runs. Long transactions, abandoned replication slots and forgotten prepared transactions all block freezing and dead-tuple cleanup.
> - **Bloat**: an UPDATE in Postgres is delete + insert, so update-heavy tables grow dead tuples until vacuumed; HOT updates and a lower table `fillfactor` reduce index churn. InnoDB's in-place update plus undo log avoids heap bloat but grows the undo "history list" when a long read view prevents purge.
> - **InnoDB lock types**: record locks lock an index entry; **gap locks** lock the open interval between entries (they only inhibit inserts, and gap locks from different transactions do not conflict with each other); a **next-key lock** = record + the gap before it; inserts take an **insert intention** lock that waits on gap locks. Two sessions running "SELECT ... FOR UPDATE where not found, then INSERT" both get the gap lock and then deadlock on insert; that is the classic InnoDB upsert deadlock. Under READ COMMITTED, InnoDB mostly disables gap locking.
> - **Postgres row locks** live in the tuple header (`xmax` plus infomask bits, MultiXact ids for shared lockers), not in a lock table, so locking a million rows needs no memory and there is no lock escalation, but it does dirty the pages.
> - **Optimistic concurrency control** in its pure form (Kung and Robinson, 1981): read phase, validation phase, write phase. Modern in-memory engines (Silo, Hekaton) use OCC/MVCC variants to reach millions of transactions per second.

> [!REMEMBER]
> - Strict 2PL: hold X locks to commit; serializable but blocking and deadlock-prone.
> - MVCC: readers see a snapshot and never block writers; writer-writer still conflicts.
> - Hot contention → FOR UPDATE / atomic UPDATE; rare conflicts → version column.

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

> [!TLDR]
> Databases keep dirty pages in RAM and write them lazily (**steal + no-force**), so after a crash committed work may be missing and uncommitted work may be on disk. The **write-ahead log** fixes both: log before data, log flushed before commit is acknowledged. **ARIES** recovers in three passes: analysis, redo (repeat history), undo (roll back losers with CLRs).

> [!DEF] Write-ahead logging (WAL)
> A durability technique in which every change is first appended to a sequential log on stable storage, and the log is flushed before the commit is acknowledged and before the changed data pages are written, so after a crash the log can redo or undo work.

> [!DEF] Crash recovery
> The procedure a database runs on restart after an unclean shutdown, using its log to reapply committed changes missing from the data files and remove uncommitted ones, restoring a consistent state.

> [!DEF] Checkpoint (database)
> A periodic operation that flushes dirty pages and records in the log a position from which recovery can safely start, limiting how much log must be replayed after a crash and allowing older log to be recycled.

> [!DEF] ARIES
> The classic database recovery algorithm (IBM, 1992): after a crash it analyses the log, redoes all logged changes to recreate the exact pre-crash state, then undoes the changes of transactions that never committed.

## The problem

The buffer pool keeps modified pages in RAM and writes them to disk later (writing every page at every commit would be far too slow, mostly random I/O). So at any moment:
- Some **committed** changes may exist only in RAM (lost on crash: violates durability).
- Some **uncommitted** changes may already be on disk (a dirty page was evicted early: violates atomicity).

Recovery must **redo** the first kind and **undo** the second.

## Buffer policies

> [!DEF] Steal and no-force (buffer policies)
> Steal: the buffer pool may write a page holding uncommitted changes to disk before the transaction ends. No-force: a commit does not require the transaction's changed data pages to be written to disk. Together they make runtime fast but require both undo and redo at recovery.

- **Steal**: the buffer pool may write a page with uncommitted changes to disk (needed to evict pages when memory is full). Requires **undo** capability.
- **No-force**: commit does not force data pages to disk. Requires **redo** capability.

Real databases use **steal + no-force** for performance, which is why they need both undo and redo, and the log is how they get them.

```diagram
{"type":"matrix","title":"Buffer policy → what recovery must do","rows":["force","no-force"],"cols":["no-steal","steal"],
 "values":[["nothing","undo"],["redo","undo + redo"]],"hl":[[1,1]],
 "caption":"Fastest runtime (bottom-right) means the most recovery work; every serious engine picks it anyway."}
```

## Write-ahead logging (WAL)

> [!ANALOGY]
> A shopkeeper writes every sale in a journal before rearranging the shelves. If the shop is ransacked mid-rearrangement, the journal says exactly what the shelves should look like.

> [!KEY] The two WAL rules
> 1. **Log before data**: a log record describing a change must be on stable storage **before** the modified data page is written to disk.
> 2. **Log before commit**: all log records of a transaction, including its COMMIT record, must be flushed before the commit is acknowledged.

Why this is fast: the log is **append-only sequential** writes, and one fsync can cover many transactions' commits (**group commit**). Data pages are flushed lazily in the background.

```diagram
{"type":"flow","title":"Write path with WAL","gap":[170,96],"nodes":[
 {"id":"tx","label":"UPDATE ... COMMIT","kind":"actor","col":0,"row":0},
 {"id":"lb","label":"WAL buffer","sub":"RAM","kind":"queue","col":1,"row":0},
 {"id":"wal","label":"WAL on disk","sub":"sequential, fsync","kind":"store","col":2,"row":0,"hl":true},
 {"id":"bp","label":"Buffer pool","sub":"dirty page","kind":"cache","col":1,"row":1},
 {"id":"df","label":"Data files","sub":"random, lazy","kind":"store","col":2,"row":1}],
 "edges":[{"from":"tx","to":"lb","label":"1. log record"},{"from":"lb","to":"wal","label":"2. fsync at commit","hl":true},{"from":"tx","to":"bp","label":"change page"},{"from":"bp","to":"df","label":"3. later (checkpoint)","style":"dashed"}],
 "caption":"COMMIT returns after step 2. Step 3 can happen seconds or minutes later; a crash in between is repaired from the WAL."}
```

> [!DEF] Log sequence number (LSN)
> A steadily increasing number that identifies each record in a write-ahead log by its position; each data page also stores the LSN of the last change applied to it (its pageLSN).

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

> [!DEF] Compensation log record (CLR)
> A log record written while undoing a change during rollback or recovery, describing the undo itself, so that if the system crashes again mid-recovery the same change is never undone twice.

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

```diagram
{"type":"timeline","title":"Before the crash (labels are LSNs)","lanes":["T1","T2","RAM","Disk"],"max":6,"tick":1,"spans":[
 {"lane":"T1","start":0,"end":1,"label":"10 Asha"},{"lane":"T1","start":1,"end":2,"label":"11 Ravi"},{"lane":"T1","start":2,"end":3,"label":"12 commit","hl":true},
 {"lane":"T2","start":3,"end":4,"label":"13 Ravi"},{"lane":"RAM","start":0,"end":5.5,"label":"Asha page dirty, never flushed","kind":"idle"},
 {"lane":"Disk","start":4,"end":5,"label":"Ravi pg","kind":"comm"}],
 "markers":[{"at":3,"label":"fsync"},{"at":5.5,"label":"CRASH"}],
 "caption":"T1's commit is only in the WAL; T2's uncommitted change is on disk. Recovery must redo the first and undo the second."}
```

```diagram
{"type":"array","title":"ARIES over the log","rows":[{"label":"LSN","cells":[10,11,12,13],"marks":{"0":"T1 Asha","1":"T1 Ravi","2":"T1 commit","3":"T2 Ravi"}}],
 "steps":[
  {"rows":[{"label":"LSN","cells":[10,11,12,13],"marks":{"0":"T1 Asha","1":"T1 Ravi","2":"T1 commit","3":"T2 Ravi"},"ok":[0,1,2],"bad":[3]}],"note":"Analysis: T1 has a COMMIT record (winner); T2 does not (loser). Rebuild the dirty page table."},
  {"rows":[{"label":"LSN","cells":[10,11,12,13],"marks":{"0":"redo","1":"skip","2":"","3":"skip"},"hl":[0],"dim":[1,3]}],"note":"Redo: Asha's page on disk has pageLSN < 10, so apply 10 (Asha = 400). Ravi's page has pageLSN 13, so 11 and 13 are already there."},
  {"rows":[{"label":"LSN","cells":[10,11,12,13,14],"marks":{"3":"undo","4":"CLR"},"bad":[3],"ok":[4]}],"note":"Undo: roll back loser T2's LSN 13 (Ravi 150 → 200) and log CLR 14 so a crash during recovery never undoes it twice."},
  {"rows":[{"label":"LSN","cells":[10,11,12,13,14],"ok":[0,1,2,4]}],"note":"Final: Asha 400, Ravi 200. T1 is durable, T2 never happened."}]}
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

> [!PITFALL] Durable means the log, not the data file
> "Durable means written to the data file." No: durable means the **log** is on stable storage.

- Disabling fsync (`synchronous_commit = off`, `innodb_flush_log_at_trx_commit = 2`) increases throughput but can lose the last moments of committed transactions on crash. Know this trade-off.
- WAL protects against crashes, not against disk loss. That needs replicas or backups.

> [!INTERVIEW] "How does a database guarantee durability without writing every page on commit?"
> Answer: WAL, sequential log flushed at commit, group commit, lazy page writes, redo on recovery. SDE-2 follow-up: "what if an uncommitted change reached disk?" (steal policy; undo during recovery). Name ARIES's three phases.

> [!DEEP] ARIES and WAL details that matter in practice
> - **ARIES bookkeeping** (Mohan et al., ACM TODS 1992): the **dirty page table** stores each dirty page's `recLSN` (first LSN that dirtied it since it was last flushed); redo starts at the minimum recLSN. The **transaction table** stores each active transaction's `lastLSN`; undo follows per-transaction `prevLSN` chains. A CLR carries `undoNextLSN`, pointing past the record it compensated, which is why undo never repeats work. Logging is **physiological**: physical to a page, logical within it.
> - **Torn pages**: an 8–16 KB page write is not atomic on most storage (4 KB sectors). Postgres's `full_page_writes` logs a full page image the first time a page is modified after each checkpoint, so redo always starts from a whole page; InnoDB instead writes pages to the **doublewrite buffer** first. That is why WAL volume spikes right after every checkpoint.
> - **Checkpoint tuning**: frequent checkpoints mean fast recovery but more full-page images and more random writes; Postgres spreads checkpoint I/O over `checkpoint_completion_target` (0.9) of the interval and triggers on `max_wal_size` or `checkpoint_timeout`.
> - **The log is the database**: Amazon Aurora (SIGMOD 2017) ships only redo records to a storage tier that applies them per page across 6 replicas in 3 AZs (write quorum 4/6), eliminating checkpoints and page writes from the database host entirely.
> - **PITR**: base backup + archived WAL lets you replay to any timestamp, e.g. one second before an accidental `DROP TABLE`.

> [!REMEMBER]
> - Steal needs undo; no-force needs redo; WAL provides both.
> - Log before data, log flushed before commit; data pages flush lazily.
> - ARIES: analysis → redo (repeat history, pageLSN check) → undo (CLRs).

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

> [!TLDR]
> The storage engine decides physical layout, and layout decides what is fast. **Row stores** suit OLTP (fetch/update whole rows); **column stores** suit OLAP (scan a few columns, compress well). **B+ trees** update pages in place (predictable reads, random writes); **LSM trees** buffer writes in memory and flush sorted immutable files merged by **compaction** (fast sequential writes, more read and compaction work).

> [!DEF] Storage engine
> The component of a database that decides how data and indexes are physically laid out in files and pages, and how they are read, written, locked and recovered.
> *Example:* InnoDB and MyRocks are two storage engines for MySQL.

> [!DEF] Column store
> A storage layout that keeps all values of each column together, instead of all columns of each row together (a row store), so queries that scan a few columns over many rows read far less data and compress well.

> [!DEF] Log-structured merge tree (LSM tree)
> A write-optimized storage structure that collects writes in a sorted in-memory table, flushes it to disk as immutable sorted files, and merges those files in the background (compaction), so disk writes are always sequential.

> [!DEF] Write amplification
> The ratio of bytes a storage system physically writes to disk to the bytes the user logically wrote, caused by rewriting whole pages, logs, and background merges.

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

```diagram
{"type":"matrix","title":"Same table, two layouts","cols":["id","name","dept","salary"],
 "values":[[1,"Asha","Eng",90],[2,"Ravi","Eng",40],[3,"Meera","HR",70],[4,"John","HR",60]],
 "steps":[
  {"hl":[[1,0],[1,1],[1,2],[1,3]],"note":"Row store: 'get employee 2' reads one contiguous record from one page. Ideal for OLTP."},
  {"hl":[[0,2],[1,2],[2,2],[3,2],[0,3],[1,3],[2,3],[3,3]],"note":"Column store: AVG(salary) GROUP BY dept reads just two column files; id and name are never touched."},
  {"hl":[[0,2],[1,2]],"note":"Column values are similar and adjacent: Eng, Eng, HR, HR compresses to (Eng ×2, HR ×2) with run-length encoding."}]}
```

> [!DEF] Online transaction processing (OLTP)
> A workload of many short transactions that each read or change a few rows by key, such as placing an order or updating stock, where low latency per operation matters most.

> [!DEF] Online analytical processing (OLAP)
> A workload of fewer, large queries that scan and aggregate millions or billions of rows, such as revenue per region per month, where total scan throughput matters most.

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

> [!ANALOGY]
> An inbox tray instead of a filing cabinet. New papers go on the tray instantly (memtable); when it fills, you sort it into a folder (SSTable); now and then you merge folders and throw away superseded drafts (compaction).

```diagram
{"type":"flow","title":"LSM write and read paths","gap":[170,92],"nodes":[
 {"id":"w","label":"put(k, v)","kind":"actor","col":0,"row":0},
 {"id":"wal","label":"WAL","sub":"append only","kind":"store","col":1,"row":0},
 {"id":"mt","label":"Memtable","sub":"sorted, in RAM","kind":"cache","col":2,"row":0,"hl":true},
 {"id":"l0","label":"L0 SSTables","sub":"may overlap","kind":"store","col":2,"row":1},
 {"id":"l1","label":"L1..Ln","sub":"sorted runs, 10× each","kind":"store","col":1,"row":1},
 {"id":"r","label":"get(k)","kind":"actor","col":0,"row":1}],
 "edges":[{"from":"w","to":"wal","label":"1"},{"from":"wal","to":"mt","label":"2"},{"from":"mt","to":"l0","label":"flush when full"},{"from":"l0","to":"l1","label":"compaction","style":"dashed"},
 {"from":"r","to":"mt","label":"newest first","style":"dashed","bend":-30},{"from":"r","to":"l1","label":"Bloom-filtered"}],
 "caption":"Writes never seek: an append plus an in-memory insert. Reads pay instead, checking newest to oldest."}
```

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

> [!DEF] Bloom filter
> A compact probabilistic data structure that answers "is this key in the set?" with either "definitely not" or "maybe", using a bit array and several hash functions; it never misses a present key but occasionally gives a false "maybe".

- **Write path**: append to WAL, insert in memtable. Done. All disk writes are sequential.
- **Read path**: check memtable, then SSTables from newest to oldest, stopping at the first hit. Bloom filters let you skip files that definitely do not contain the key ("maybe present" or "definitely absent").
- **Deletes**: write a **tombstone** marker; the data is removed during compaction.
- **Compaction**: merge-sort SSTables, keep the newest version of each key, drop tombstoned data. Strategies: **size-tiered** (merge similar-sized files; better write throughput, more space) and **leveled** (non-overlapping levels; better reads and space, more write amplification).

```diagram
{"type":"array","title":"Flush and compaction","rows":[{"label":"memtable","cells":["c=1","a=1","d=1"]},{"label":"L0 sst","cells":["-"]},{"label":"L1","cells":["-"]}],
 "steps":[
  {"rows":[{"label":"memtable","cells":["a=1","c=1","d=1"],"hl":[0,1,2]},{"label":"L0 sst","cells":["-"]},{"label":"L1","cells":["-"]}],"note":"Writes land in the memtable, kept sorted by key."},
  {"rows":[{"label":"memtable","cells":["a=2","b=1","d=✝"],"hl":[0,1,2]},{"label":"L0 sst","cells":["a=1","c=1","d=1"],"ok":[0,1,2]},{"label":"L1","cells":["-"]}],"note":"Memtable full: flushed as an immutable sorted file. New writes: a updated to 2, b added, d deleted (✝ = tombstone)."},
  {"rows":[{"label":"memtable","cells":["-"]},{"label":"L0 sst","cells":["a=2","b=1","d=✝","a=1","c=1","d=1"],"dim":[3,5]},{"label":"L1","cells":["-"]}],"note":"Second flush. Now a and d exist in two files; reads must take the newest. Older copies are dead weight."},
  {"rows":[{"label":"memtable","cells":["-"]},{"label":"L0 sst","cells":["-"]},{"label":"L1","cells":["a=2","b=1","c=1"],"ok":[0,1,2]}],"note":"Compaction merge-sorts both files: keeps a=2, drops a=1, and removes d entirely (tombstone met the data). One clean sorted run."}]}
```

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

> [!PITFALL] "LSM is always faster."
> Faster for writes; reads and range scans can be slower, and compaction can cause latency spikes.

- "Column stores are for big data only." They win whenever queries scan few columns over many rows, even at moderate size.

```diagram
{"type":"compare","title":"B+ tree vs LSM tree","cols":[
 {"title":"B+ tree","points":["Update in place","One traversal per read","Random writes, page splits"],"verdict":"Read-heavy OLTP"},
 {"title":"LSM tree","points":["Append + memtable","Reads check several runs","Compaction I/O, spikes"],"verdict":"Write-heavy ingest","hl":true}]}
```

> [!INTERVIEW]
> "Why is Cassandra fast for writes?" (LSM: memtable + WAL, sequential SSTable flushes, no read-before-write). "Row store vs column store, OLTP vs OLAP?" "What is a Bloom filter doing in an LSM tree?" In system design, choosing an LSM-based store for high-ingest data (logs, metrics, events) and a B-tree OLTP store for transactional data is a strong signal.

> [!DEEP] Amplification, the real currency of storage engines
> - **Three amplifications**: write amp (bytes written to disk per byte written by the user), read amp (I/Os per lookup), space amp (bytes on disk per live byte). The **RUM conjecture** (Athanassoulis et al., EDBT 2016) says you can optimize two of Read, Update and Memory overhead only at the expense of the third.
> - **Leveled LSM**: each level is ~10× the previous, and pushing one file down rewrites the ~10 overlapping files below it, so worst-case write amp is about \( \text{fanout} \times \text{levels} \) (10 × 5 = 50); measured RocksDB deployments typically see 10–30, while space amp stays ~1.1×. **Size-tiered**: write amp near the number of tiers (lower) but space amp up to 2× during a big merge, and more files to check per read.
> - **Bloom filters**: with \( m \) bits, \( n \) keys and \( k \) hash functions the false-positive rate is about \( (1 - e^{-kn/m})^k \); 10 bits per key with \( k \approx 7 \) gives ~1%. They help point reads only, not range scans (prefix Bloom filters partially fix that).
> - **B-tree write amp** is also large: changing a 100-byte row dirties an 8–16 KB page (plus WAL, plus a full-page image or doublewrite), i.e. 100×+ for random small updates. LSMs win on write amp for small random writes; B-trees win on read amp.
> - **Variants**: WiscKey (FAST 2016) separates keys from values so compaction moves only small keys (used in Badger, TiKV's Titan); RocksDB's universal compaction is size-tiered. Columnar formats like Parquet use a hybrid **PAX** layout: row groups of ~128 MB, columns stored separately inside each group, with min/max stats per chunk to skip data.

> [!REMEMBER]
> - Row store for OLTP, column store for OLAP scans and compression.
> - B+ tree: in-place updates, cheap reads. LSM: memtable + SSTables + compaction, cheap writes.
> - LSM reads use Bloom filters; deletes are tombstones until compaction.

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

> [!TLDR]
> "NoSQL" is six different tools, each trading some relational features for scale, flexible schema or a specialized access pattern: **key-value** (Redis), **document** (MongoDB), **wide-column** (Cassandra), **graph** (Neo4j), **time-series** (InfluxDB) and **search** (Elasticsearch). The mindset flips: model the **queries** first, then shape the data to serve them.

> [!DEF] NoSQL
> An umbrella term ("not only SQL") for databases that do not use the relational table model, typically giving up some of joins, multi-row transactions or fixed schemas in exchange for horizontal scale, flexible data shapes or a specialized access pattern.

> [!DEF] Key-value store
> A database that stores values under unique keys and supports essentially only get, put and delete by key, like a giant distributed hash map; the value is opaque to the database.
> *Example:* Redis, Memcached, DynamoDB.

> [!DEF] Document store
> A database that stores self-describing records (documents, usually JSON) that can contain nested objects and arrays, and can query and index fields inside them.
> *Example:* MongoDB.

> [!DEF] Wide-column store
> A distributed database in which rows are grouped into partitions by a partition key, and rows inside a partition are kept sorted by a clustering key, so each query reads one contiguous range on one set of nodes.
> *Example:* Cassandra, HBase, Bigtable.

## Why NoSQL appeared

Around 2005-2010, web companies hit limits of single-node relational databases: write volumes beyond one machine, schemas changing weekly, data shapes that did not fit tables (graphs, documents), and a need for availability across data centres. "NoSQL" ("not only SQL") is an umbrella for stores that relax some relational features (joins, multi-row transactions, fixed schema) to gain **horizontal scale, flexible schemas, or specialized access patterns**.

> [!KEY] Model queries, not data
> In relational design you model the **data** then write any query; in most NoSQL design you model the **queries** (access patterns) first and shape the data for them.

```diagram
{"type":"mindmap","center":"NoSQL","width":520,"branches":[
 {"label":"Key-value","items":["Redis, DynamoDB","Cache, sessions","Rate limits"]},
 {"label":"Document","items":["MongoDB","Nested JSON","Catalogs, profiles"]},
 {"label":"Wide-column","items":["Cassandra, Bigtable","Partition + cluster key","Write-heavy, multi-DC"],"hl":true},
 {"label":"Graph","items":["Neo4j (Cypher)","Multi-hop traversals","Social, fraud"]},
 {"label":"Time-series","items":["InfluxDB, Timescale","Delta compression","Metrics, IoT"]},
 {"label":"Search","items":["Elasticsearch","Inverted index","Full text, logs"]}]}
```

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

> [!DEF] Partition key
> The column (or columns) whose value, usually hashed, decides which partition and therefore which nodes store a row in a distributed database; all rows with the same partition key live together.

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

```diagram
{"type":"matrix","title":"messages_by_chat: partitions and clustering","rows":["chat A","chat A","chat A","chat B","chat B"],"cols":["time ↓","sender","body"],
 "values":[["10:05","u2","ok!"],["10:03","u1","lunch?"],["09:58","u2","hey"],["11:20","u7","ship it"],["11:02","u9","PR up"]],
 "steps":[
  {"hl":[[0,0],[1,0],[2,0]],"note":"Partition key chat_id: all of chat A lives together on the same replicas (placement by hash)."},
  {"hl":[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]],"note":"Clustering key sent_at DESC: rows are pre-sorted, so 'latest 2 in chat A' is one contiguous read, no sort."},
  {"hl":[[1,1],[3,1]],"note":"WHERE sender = 'u1' across chats has no partition key: it would scan every node. Design another table for that query."}]}
```

- Examples: **Apache Cassandra**, ScyllaDB, HBase, Google Bigtable.
- Strength: massive write throughput (LSM storage), linear horizontal scaling, multi-datacenter replication, tunable consistency (Cassandra).
- Constraints: you design one table **per query**; no joins; filtering on non-key columns is discouraged; a partition must not grow unbounded (bucket by time, e.g. `(chat_id, month)`).
- Use for: messaging, time-ordered events, IoT ingest, activity feeds, write-heavy workloads at large scale.

## 4. Graph databases

> [!DEF] Graph database
> A database that stores data as nodes and the edges (relationships) between them, both with properties, and answers queries by following edges directly from node to node rather than by joining tables.
> *Example:* Neo4j.

Model: **nodes** and **edges** (relationships), both with properties. Traversing an edge is a pointer hop (index-free adjacency), not a join.

```text
(Asha)-[:FOLLOWS]->(Ravi)-[:FOLLOWS]->(Meera)
(Asha)-[:PURCHASED]->(Laptop)<-[:PURCHASED]-(Ravi)
```

```diagram
{"type":"graph","title":"Friends of friends of Asha","nodes":[{"id":"A","label":"Asha","x":0,"y":1},{"id":"R","label":"Ravi","x":1.6,"y":0},{"id":"J","label":"John","x":1.6,"y":2},{"id":"M","label":"Meera","x":3.2,"y":0},{"id":"L","label":"Lina","x":3.2,"y":2}],
 "edges":[{"from":"A","to":"R","directed":true},{"from":"A","to":"J","directed":true},{"from":"R","to":"M","directed":true},{"from":"J","to":"L","directed":true},{"from":"J","to":"R","directed":true}],
 "steps":[
  {"hl":["A"],"note":"Start at Asha: one index lookup to find the node."},
  {"hl":["A","R","J"],"hlEdges":[["A","R"],["A","J"]],"note":"Hop 1: follow Asha's FOLLOWS pointers (no join, no index)."},
  {"hl":["M","L"],"done":["A","R","J"],"hlEdges":[["R","M"],["J","L"]],"note":"Hop 2: Meera and Lina. Ravi is reachable via John too but is excluded because Asha already follows him."}]}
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

> [!DEF] Inverted index
> An index that maps each word (term) to the list of documents containing it, often with positions and counts, so a text search looks up a few lists instead of scanning every document.

Model: documents indexed into an **inverted index**: term → list of documents (postings) containing it, with positions and frequencies. Supports full-text relevance ranking (BM25), fuzzy matching, faceting, and aggregations.

```text
"fast"   -> [doc1, doc4, doc9]
"laptop" -> [doc1, doc2, doc9]
query "fast laptop" -> intersect/union postings, score by relevance
```

```diagram
{"type":"matrix","title":"Inverted index: term → postings","rows":["fast","laptop","cheap"],"cols":["doc1","doc2","doc4","doc9"],
 "values":[["✓",null,"✓","✓"],["✓","✓",null,"✓"],[null,"✓","✓",null]],"hl":[[0,0],[1,0],[0,3],[1,3]],
 "caption":"Query 'fast laptop' (AND) intersects two postings lists: doc1 and doc9. No document is scanned."}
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

> [!PITFALL] "NoSQL has no schema."
> The schema moves into application code (schema-on-read); you still need to manage it.

- "NoSQL doesn't support transactions." Many now do in limited forms (single-document or single-partition atomicity; some multi-document).
- Using Elasticsearch or Redis as the only copy of critical data without understanding their durability settings.

> [!INTERVIEW] Name the family and the reason
> In system design, name the family and the reason: "chat messages in Cassandra partitioned by chat_id, clustered by time, because it is write-heavy and read by recent range"; "sessions and rate limits in Redis"; "product search in Elasticsearch fed by CDC from Postgres". Interviewers look for access-pattern-driven choices, not buzzwords.

> [!DEEP] Sharp edges of popular NoSQL stores
> - **DynamoDB** partitions have hard per-partition limits (about 3,000 read units and 1,000 write units per second), so a hot key throttles even when table capacity is free; adaptive capacity and write sharding (`key#0..N` suffixes) mitigate it. "Single-table design" stores several entity types in one table with overloaded PK/SK so each access pattern is one Query.
> - **Redis locks**: replication is asynchronous, so a lock acquired on a primary that fails over before replicating can be granted twice. Kleppmann's critique of Redlock (2016) shows that any lease-based lock also needs **fencing tokens** (a monotonically increasing number the storage layer checks) to be safe against GC pauses.
> - **MongoDB** durability depends on write concern: `w:1` acknowledges after the primary only and can roll back on failover; `w:"majority"` survives it. Pair with `readConcern: "majority"` to avoid reading data that later rolls back.
> - **Cassandra lightweight transactions** (`IF NOT EXISTS`) run Paxos per partition: linearizable but ~4 round trips, so use them sparingly.
> - **Lucene** is itself LSM-like: immutable segments flushed from an in-memory buffer and merged in the background; "near-real-time" means a new segment is opened every refresh interval.

> [!REMEMBER]
> - Six families: key-value, document, wide-column, graph, time-series, search.
> - Design from access patterns; one table (or document shape) per query pattern.
> - Search engines and caches are rarely the system of record.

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

> [!TLDR]
> "SQL or NoSQL?" is answered by requirements, not slogans: **invariants and transactions**, **how ad hoc the queries are**, **data shape**, **write scale**, and **team/operations**, in that order. Default to a relational database; reach for a specialized store when a specific access pattern or scale limit demands it, and often run both (polyglot persistence).

> [!DEF] Schema-on-read
> An approach in which the database accepts data of any shape and the application interprets its structure when reading it, as opposed to schema-on-write, where the database checks every write against a declared schema.

> [!DEF] Polyglot persistence
> Using several different kinds of datastore within one system, each for the workload it handles best, for example a relational database as the system of record plus a cache and a search engine.

> [!DEF] Distributed SQL database
> A relational database that automatically splits and replicates its tables across many machines while still offering SQL and multi-row ACID transactions.
> *Example:* Google Spanner, CockroachDB, YugabyteDB.

> [!DEF] JSONB
> PostgreSQL's binary JSON column type: it stores parsed JSON documents that can be queried by field and indexed (typically with a GIN index), letting a relational table hold variable attributes.

## The problem

"Should we use SQL or NoSQL?" is a trap if answered with slogans ("NoSQL scales, SQL doesn't"). Modern Postgres handles tens of thousands of transactions per second on one box and scales reads with replicas; modern NoSQL stores offer transactions. The right answer comes from **data shape, access patterns, consistency needs, and scale**.

> [!ANALOGY] Filing cabinet vs lunchboxes
> A relational database is a well-indexed filing cabinet with cross-references: any new question can be answered by pulling and combining folders. A NoSQL store is a row of pre-packed lunchboxes: grabbing "Monday's lunch" is instant, but asking "which lunches contain cheese?" means opening every box, unless you packed a second set of boxes for that question.

> [!KEY] Requirements first, product second
> Ask the five questions below in order. The first one that gives a strong answer usually decides; later ones refine. "It scales" is never the first reason.

## Ask these questions, in order

```diagram
{"type":"flow","title":"Choosing a primary datastore","gap":[180,84],"nodes":[
 {"id":"q1","label":"Multi-entity invariants?","sub":"money, stock, bookings","col":0,"row":0},
 {"id":"q2","label":"Ad hoc / evolving queries?","sub":"reports, admin, new features","col":0,"row":1},
 {"id":"q3","label":"Special data shape?","sub":"graph, text, time, nested","col":0,"row":2},
 {"id":"q4","label":"Writes beyond one leader?","sub":"100k+/s, many TB","col":0,"row":3},
 {"id":"sql","label":"Relational ACID","sub":"Postgres, MySQL","col":1,"row":0.5,"hl":true},
 {"id":"spec","label":"Specialized store","sub":"Neo4j, ES, Influx, JSONB","col":1,"row":2},
 {"id":"wide","label":"Wide-column / KV","sub":"Cassandra, DynamoDB","col":1,"row":3},
 {"id":"dsql","label":"Distributed SQL","sub":"Spanner, CockroachDB","col":2,"row":3},
 {"id":"pg","label":"Postgres + replicas + cache","col":1,"row":4}],
 "edges":[{"from":"q1","to":"sql","label":"yes","hl":true},{"from":"q1","to":"q2","label":"no"},
 {"from":"q2","to":"sql","label":"yes"},{"from":"q2","to":"q3","label":"no"},
 {"from":"q3","to":"spec","label":"yes"},{"from":"q3","to":"q4","label":"no"},
 {"from":"q4","to":"wide","label":"yes"},{"from":"wide","to":"dsql","label":"also need ACID","style":"dashed"},
 {"from":"q4","to":"pg","label":"no"}],
 "caption":"Most paths end at a relational database; specialized stores win only on a specific shape or scale need."}
```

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

```diagram
{"type":"compare","title":"Product catalog with per-category attributes","cols":[
 {"title":"MongoDB documents","points":["Each product is one document with any fields","Secondary indexes on nested fields","Joins to orders via $lookup or app code","Multi-document transactions cost extra"],"verdict":"Shape-first, few joins"},
 {"title":"Postgres + JSONB","points":["Fixed columns for price, sku; JSONB for the rest","GIN index answers attrs @> '{\"color\":\"red\"}'","Same ACID transaction as orders and stock","Constraints and joins still available"],"verdict":"Keeps relational guarantees","hl":true}],
 "caption":"Both handle variable attributes; Postgres wins when the catalog must join and transact with orders."}
```

> [!EXAMPLE] Saying it out loud
> "Orders need multi-row transactions and ad hoc reporting, so Postgres. The catalog has category-specific attributes, so a JSONB column with a GIN index in the same database. Search goes to Elasticsearch via CDC. Sessions go to Redis with TTLs."

## Polyglot persistence

> [!DEF] Change data capture (CDC)
> A technique that reads a database's stream of committed changes (for example from its write-ahead log or binlog) and publishes each insert, update and delete as an event, so other systems can stay in sync.

Large systems commonly use several stores, each for what it does best: Postgres as the system of record, Redis as a cache, Elasticsearch for search, a warehouse for analytics, Kafka moving changes between them. The cost is keeping them in sync (CDC, outbox pattern) and operational complexity.

## Pitfalls

> [!PITFALL] "NoSQL for scale" on a dataset that fits on one machine
> A single modern Postgres node with a few TB of SSD and read replicas covers the vast majority of products. Picking a partitioned store early costs you joins, constraints and transactions for scale you do not have.

- Choosing NoSQL "for scale" when the dataset fits comfortably on one machine.
- Choosing a document store and then needing many cross-document joins and transactions.
- Forgetting that NoSQL schema flexibility means old and new document shapes coexist; the code must handle both.

> [!INTERVIEW] Requirements, then the pick
> State requirements first, then pick: "Because orders need multi-row transactions and ad hoc reporting, I'd use Postgres; for the activity feed, which is write-heavy and read by user and time, I'd use Cassandra." Mentioning distributed SQL (Spanner, CockroachDB) when both scale and transactions are needed shows breadth. Avoid "NoSQL is faster".

> [!DEEP] What experts weigh that slogans miss
> - **Single-node headroom**: one well-tuned Postgres or MySQL box (64+ cores, NVMe, hundreds of GB of RAM) sustains tens of thousands of write transactions per second; most "we outgrew SQL" stories are missing indexes, N+1 queries, or no caching. Postgres native partitioning, Citus (sharded Postgres) and Vitess (sharded MySQL, YouTube/PlanetScale) extend SQL further before a rewrite is needed.
> - **JSONB internals**: Postgres stores JSONB as a decomposed binary tree (keys sorted, fast field access). A GIN index with `jsonb_path_ops` is smaller and faster for `@>` containment. Caveat: an update rewrites the whole JSONB value, and values over ~2 KB are TOASTed (compressed, stored out of line), so large, frequently-updated documents are expensive.
> - **Distributed SQL cost**: CockroachDB and YugabyteDB replicate each key range with Raft and use 2PC-style commits across ranges, so a cross-range write pays at least one consensus round trip per involved range. Spanner adds **commit wait** (about the TrueTime uncertainty, a few ms) to make timestamps externally consistent. You buy horizontal scale with ACID, and pay in write latency and in schema design to avoid hot ranges.
> - **Keeping polyglot stores in sync**: the **transactional outbox** writes the business row and an event row in one local transaction; a relay (or CDC tool such as Debezium reading the WAL/binlog) publishes the event to Kafka. This avoids the dual-write problem where the DB commit succeeds but the message publish fails (or vice versa).
> - **DynamoDB single-table design** inverts the relational habit: list every access pattern first, then overload a generic partition key and sort key (`PK=USER#7`, `SK=ORDER#2026-12-01`) so each pattern is one `Query`. Adding an unanticipated pattern later can require a new GSI or a backfill.

> [!REMEMBER]
> - Decide by invariants, query flexibility, data shape, write scale, then team: in that order.
> - Relational is the default system of record; specialized stores serve specific access patterns.
> - Need both horizontal scale and ACID: distributed SQL. Keep polyglot stores in sync with outbox/CDC.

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

> [!TLDR]
> When replicas cannot talk (a **partition**), a store must either refuse some requests (**CP**, stay linearizable) or answer with possibly stale data (**AP**, stay available); that is all CAP says. **PACELC** adds that even without partitions, stronger consistency costs **latency**. Between "linearizable" and "eventual" sits a ladder of models (sequential, causal, session guarantees) that let you pay only for what correctness needs.

> [!DEF] Network partition
> A network failure that splits the machines of a distributed system into groups that can no longer exchange messages with each other, even though the machines themselves keep running.

> [!DEF] CAP theorem
> The result that a replicated data store cannot, while a network partition is in progress, both make every read see the latest write (linearizability) and have every working node answer every request (availability); it must give up one of them.

> [!DEF] Linearizability (strong consistency)
> A consistency guarantee that a replicated system behaves as if there were a single copy of the data: each operation takes effect at one instant between its start and finish, so once a write completes, every later read sees it.

> [!DEF] Eventual consistency
> A weak consistency guarantee that if no new writes arrive, all replicas will eventually hold the same value, with no promise about what reads return in the meantime.

## The problem

Once data is copied across machines (for availability or scale), copies can disagree. Networks drop or delay messages. You need precise language for **what a client is guaranteed to see**, and a way to reason about what is impossible.

> [!ANALOGY] Two bank branches, phone line cut
> Two branches share one account ledger by phone. The line goes dead. A customer withdraws at branch 1; another asks branch 2 for the balance. Branch 2 can quote the old balance (available, maybe wrong) or say "come back later" (correct, unavailable). No clever trick gives both.

## CAP theorem, precisely

For a replicated data store, when a **network partition** occurs (some nodes cannot talk to others), you must choose between:

- **Consistency (C)**: here meaning **linearizability**: every read sees the most recent completed write, as if there were a single copy.
- **Availability (A)**: every request to a **non-failing** node receives a (non-error) response.

You cannot have both during a partition. **Partition tolerance (P)** is not optional in a real network; partitions happen. So CAP is really: **during a partition, choose C or A.**

Why, in one example: nodes N1 and N2 replicate key x = 1. The link between them breaks. A client writes x = 2 to N1. Another client reads x from N2. N2 can either:
- answer `1` (available, but not linearizable: stale), or
- refuse/timeout until it hears from N1 (consistent, but not available).

There is no third option. That is the whole theorem.

```diagram
{"type":"sequence","title":"The CAP choice in one partition","actors":["Writer","N1","N2","Reader"],"reveal":true,"messages":[
 {"note":"Both nodes hold x = 1","over":["N1","N2"],"why":"Start fully replicated."},
 {"from":"Writer","to":"N1","label":"write x = 2","why":"N1 accepts and applies the write locally."},
 {"from":"N1","to":"N2","label":"replicate x = 2  ✗","style":"dashed","why":"The link is partitioned: N2 never hears about x = 2."},
 {"from":"Reader","to":"N2","label":"read x","why":"N2 must answer now, without contacting N1."},
 {"from":"N2","to":"Reader","label":"AP: x = 1 (stale)","why":"Available: every non-failing node answers, but the read is not linearizable."},
 {"divider":"or"},
 {"from":"N2","to":"Reader","label":"CP: error / wait","hl":true,"why":"Consistent: N2 refuses rather than risk returning stale data, so it is not available."}]}
```

> [!KEY] CAP is a statement about partitions only
> Partitions are not optional, so CAP reduces to: **during a partition, give up linearizability or give up availability.** When the network is healthy, a system can be both; the remaining trade-off is latency (PACELC).

- **CP systems** refuse some requests during partitions: e.g. ZooKeeper, etcd, HBase, a single-leader RDBMS whose minority side cannot accept writes, MongoDB with majority write/read concerns.
- **AP systems** keep answering and reconcile later: e.g. Cassandra and DynamoDB-style stores at low consistency levels, CouchDB, DNS.

Common misconceptions:
- "Pick 2 of 3" is misleading: you do not give up P; you choose C or A **only when partitioned**. Without a partition you can have both.
- CAP's C is not ACID's C.
- CAP's A is a strong formal property (every non-failing node answers); many "CP" systems are still highly available in practice.
- Many systems are tunable per request, so labelling an entire product CP or AP is a simplification.

> [!PITFALL] "CA systems"
> A "CA" system would be one that never experiences partitions. On a real network that only means "a single node", or "a cluster that behaves unpredictably when the network splits". Do not list CA as a design option in an interview.

## PACELC

> [!DEF] PACELC
> An extension of CAP: if there is a Partition, a system chooses Availability or Consistency; Else, in normal operation, it chooses lower Latency or stronger Consistency.

CAP says nothing about normal operation. **PACELC**: if **P**artition, choose **A** or **C**; **E**lse (normal operation), choose **L**atency or **C**onsistency.

Even without partitions, strong consistency requires coordination (waiting for replicas or a leader), which costs latency.

- **PA/EL**: Cassandra, DynamoDB (default settings): available under partition, low latency otherwise.
- **PC/EC**: Spanner, HBase, VoltDB: consistent always, pay latency.
- **PA/EC**: MongoDB has sometimes been classified this way, depending on settings.

```diagram
{"type":"compare","title":"PACELC: two common corners","cols":[
 {"title":"PA / EL","points":["Partition: keep answering, reconcile later","Normal: reply after 1 replica (low latency)","Stale reads possible; conflicts resolved by LWW or merge","Cassandra, DynamoDB (default settings)"],"verdict":"Fast and always up"},
 {"title":"PC / EC","points":["Partition: minority side refuses writes/reads","Normal: wait for a majority or the leader","Reads see the latest committed write","Spanner, HBase, etcd, ZooKeeper"],"verdict":"Correct and pays latency","hl":true}],
 "caption":"The E-half matters every day; the P-half only during failures."}
```

## Consistency models (strongest to weakest)

```diagram
{"type":"stack","title":"Consistency ladder (stronger at the top)","layers":[
 {"label":"Linearizable","sub":"real-time order, one copy","tag":"strong"},
 {"label":"Sequential","sub":"one agreed order, not real time"},
 {"label":"Causal","sub":"cause before effect, everywhere","hl":true},
 {"label":"Session guarantees","sub":"RYW, monotonic reads/writes"},
 {"label":"Eventual","sub":"converge when writes stop","tag":"weak"}],
 "side":[{"label":"Needs coordination","from":0,"to":1},{"label":"Sticky-available","from":2,"to":3},{"label":"Always available","from":4,"to":4}]}
```

Causal is highlighted because it is (roughly) the strongest model a system can keep while partitioned, provided each client keeps talking to the same replica ("sticky" availability; Mahajan, Alvisi and Dahlin, 2011; Bailis et al., Highly Available Transactions, 2013). Everything above it needs coordination.

**Linearizability (strong consistency)**: operations appear to take effect atomically at a single point between their start and end, in real-time order. Once a write completes, every subsequent read (by anyone) sees it or something newer. Needed for leader election, locks, unique usernames, account balances.

**Sequential consistency**: all clients see operations in the **same total order**, consistent with each client's own program order, but that order need not match real time. A write may become visible to others "later" as long as everyone agrees on the order.

> [!DEF] Causal consistency
> A consistency guarantee that operations related by cause and effect (a reply and the post it answers, a write made after reading a value) are seen by every client in that order, while unrelated concurrent operations may appear in different orders to different clients.

**Causal consistency**: operations that are **causally related** (a reply after the post it answers; a write after reading a value) are seen by everyone in that order. Concurrent, unrelated operations may be seen in different orders by different clients. Roughly the strongest model that can remain available under partitions, if each client sticks to one replica.

**Eventual consistency**: if writes stop, all replicas eventually converge to the same value. No guarantee about what you read in the meantime: you may read stale data or see values go "backwards" across reads.

**Session guarantees** (client-centric, layered on weaker models):

> [!DEF] Read-your-writes consistency
> A session guarantee that after a client writes a value, that same client's later reads always reflect the write, even if other clients may still see older data.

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

```diagram
{"type":"sequence","title":"Why causal consistency matters","actors":["Asha, Ravi","Replica 1","Replica 2","Meera"],"reveal":true,"messages":[
 {"from":"Asha, Ravi","to":"Replica 1","label":"post P, then comment C","why":"C is a reply to P, so C causally depends on P."},
 {"from":"Replica 1","to":"Replica 2","label":"C arrives first","style":"dashed","why":"Replication messages can be reordered or delayed; P is still in flight."},
 {"from":"Meera","to":"Replica 2","label":"read thread","why":"Meera happens to be routed to the replica that has C but not P."},
 {"from":"Replica 2","to":"Meera","label":"eventual: C without P","why":"Allowed under eventual consistency: an answer before its question."},
 {"divider":"with causal consistency"},
 {"from":"Replica 2","to":"Replica 2","label":"hold C until P is applied","why":"C carries its dependency (P); the replica delays making C visible."},
 {"from":"Replica 1","to":"Replica 2","label":"P arrives","style":"dashed","why":"Now the dependency is satisfied."},
 {"from":"Replica 2","to":"Meera","label":"P, then C","hl":true,"why":"Everyone sees cause before effect, without any global coordination."}]}
```

## Choosing

- Use linearizability where correctness depends on a single up-to-date value (uniqueness, locks, balances, inventory decrement).
- Use weaker models where staleness is tolerable (like counts, feeds, product views) for lower latency and higher availability.
- Session guarantees often fix the user-visible problems cheaply (route a user's reads to the leader for a short time after they write).

> [!INTERVIEW] Beat the "pick two" answer
> "Explain CAP" is common; most candidates say "pick two of three". Say instead: partitions are inevitable, so during a partition you choose linearizability or availability; give the two-node example; add PACELC for the normal-case latency trade-off. Then classify: "for a bank balance I'd want CP; for a like counter AP is fine." Know read-your-writes, since replication lag questions lead straight to it.

> [!DEEP] Precise definitions and the research behind them
> - **History**: Brewer stated CAP as a conjecture (PODC keynote, 2000); Gilbert and Lynch proved it (2002) for a single read/write register in an asynchronous network. Abadi proposed PACELC (IEEE Computer, 2012). Brewer's "CAP Twelve Years Later" (2012) stresses that the choice is made per operation and only during partitions.
> - **Linearizability vs serializability**: linearizability (Herlihy and Wing, 1990) is about single operations on single objects respecting real time, and it composes (if each object is linearizable, the whole system is). Serializability is about multi-object **transactions** being equivalent to some serial order, with no real-time requirement. Both together is **strict serializability**, which Spanner calls external consistency.
> - **Spanner TrueTime**: `TT.now()` returns an interval `[earliest, latest]` whose width \( \varepsilon \) (typically a few ms) comes from GPS and atomic clocks in each datacenter. A transaction picks commit timestamp \( s \ge \) `TT.now().latest`, then **commit-waits** until `TT.now().earliest > s` before releasing locks and acknowledging. Any transaction starting afterwards therefore gets a larger timestamp, so timestamp order matches real-time order. Spanner is CP; Brewer (2017) argues it is "effectively CA" because Google's private network makes partitions rare.
> - **Consensus is the CP engine**: Raft and Paxos commit when a majority acknowledges, so a minority partition cannot make progress (unavailable) and two majorities cannot both exist (no split brain). With \( 2f + 1 \) replicas they tolerate \( f \) failures.
> - **Linearizable reads are not free**: a Raft leader must confirm it is still leader before serving a read (a round of heartbeats, "ReadIndex"), or rely on time-bounded **leases**, which are only safe if clock drift is bounded. etcd serves linearizable reads by default and offers cheaper "serializable" (possibly stale) reads.
> - **Testing reality**: Kyle Kingsbury's Jepsen analyses have repeatedly found databases violating their advertised guarantees under partitions and clock skew; treat vendor claims as hypotheses until tested.

> [!REMEMBER]
> - CAP: during a partition, choose linearizability or availability; P is not optional.
> - PACELC: else, choose latency or consistency; this trade-off is paid on every request.
> - Ladder: linearizable > sequential > causal > session guarantees > eventual; use the weakest that keeps the invariant.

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

> [!TLDR]
> Replication keeps copies of the same data on several machines for availability, read scale, latency and durability. Three designs: **single-leader** (one write path, failover risk), **multi-leader** (local writes, conflicts), and **leaderless** quorums (`R + W > N`, tunable). The hard parts are replication **lag** (stale reads) and **failover** (lost writes, split brain).

> [!DEF] Replication
> Keeping copies of the same data on several machines (replicas) and propagating every change to all of them, for availability, read capacity, lower latency and durability.

> [!DEF] Single-leader replication (leader-follower)
> A replication design in which one node, the leader or primary, accepts all writes and streams them in order to follower nodes (replicas), which apply them and can serve reads.

> [!DEF] Replication lag
> The delay between a write being applied on the leader and the same write being applied on a follower; while it lasts, reads from that follower return stale data.

> [!DEF] Quorum (replication)
> The minimum number of replicas that must acknowledge an operation for it to count: with N replicas, W write acknowledgements and R read responses, choosing R + W > N guarantees every read contacts at least one replica holding the latest acknowledged write.

## Why replicate

Keeping copies of the same data on multiple machines gives:
- **High availability**: if one node dies, another serves.
- **Read scaling**: spread reads across copies.
- **Lower latency**: copies near users in different regions.
- **Durability**: data survives a machine or disk loss.

The hard part is not copying data once; it is handling **changes** to replicated data.

> [!ANALOGY] One editor, many printed copies
> A newspaper has one editor who approves every change (the leader). Printing presses in each city receive the edits and print copies (followers). A reader in a far city may hold yesterday's edition (lag). If the editor vanishes, someone must be promoted, and any edits they never saw are gone.

## 1. Leader-follower (single-leader, primary-replica)

One node, the **leader**, accepts all writes. It sends a stream of changes (its WAL, a logical log like MySQL's binlog, or row-change events) to **followers**, which apply them in the same order. Clients may read from the leader or followers.

```text
          writes
client ---------> [Leader] ---- change stream ----> [Follower 1]
                      \------------------------------> [Follower 2]
reads  ---------> any node (followers may be stale)
```

Used by Postgres streaming replication, MySQL replication, MongoDB replica sets, Redis replication.

```diagram
{"type":"flow","title":"Single-leader replication","nodes":[
 {"id":"w","label":"Writer","kind":"actor","col":0,"row":0},
 {"id":"r","label":"Reader","kind":"actor","col":0,"row":1.5},
 {"id":"l","label":"Leader","sub":"all writes, WAL","kind":"store","col":1,"row":0,"hl":true},
 {"id":"f1","label":"Follower 1","sub":"sync","kind":"store","col":2,"row":0},
 {"id":"f2","label":"Follower 2","sub":"async, may lag","kind":"store","col":2,"row":1.5}],
 "edges":[{"from":"w","to":"l","label":"INSERT/UPDATE"},
 {"from":"l","to":"f1","label":"WAL stream","hl":true},{"from":"l","to":"f2","label":"WAL stream","style":"dashed"},
 {"from":"r","to":"f2","label":"SELECT"}],
 "caption":"One ordered change log flows out of the leader; reads served by an async follower can be stale."}
```

> [!KEY] One order of writes
> Single-leader replication is simple because the leader defines **one total order** of writes and every follower replays the same log. No conflicts are possible; the price is that the leader is a write bottleneck and a single point to fail over.

### Synchronous vs asynchronous

- **Synchronous**: leader waits for the follower to confirm before acknowledging the commit. Follower is guaranteed up to date; but if that follower is slow or down, **writes block**.
- **Asynchronous**: leader acknowledges immediately; followers catch up later. Fast and writes never wait on followers; but if the leader dies, **recent acknowledged writes can be lost**.
- **Semi-synchronous**: one follower synchronous, others async (MySQL semi-sync; Postgres `synchronous_standby_names` with a quorum). Guarantees at least two up-to-date copies without blocking on every follower.

```diagram
{"type":"sequence","title":"Async replication loses an acknowledged write","actors":["Client","Leader","Follower"],"reveal":true,"messages":[
 {"from":"Client","to":"Leader","label":"COMMIT order #42","why":"The leader writes the change to its own WAL and flushes it."},
 {"from":"Leader","to":"Client","label":"OK","why":"Async mode: the leader acknowledges without waiting for any follower."},
 {"from":"Leader","to":"Follower","label":"WAL for #42  ✗","style":"dashed","why":"The leader crashes before shipping this part of the log."},
 {"divider":"failover"},
 {"from":"Follower","to":"Follower","label":"promoted to leader","why":"Heartbeats time out; the most up-to-date follower is promoted, but it never saw #42."},
 {"from":"Client","to":"Follower","label":"SELECT #42 → not found","hl":true,"why":"A write the client was told succeeded is gone. Sync or semi-sync replication closes this gap at the cost of commit latency."}]}
```

### Replication lag problems

With async followers, reads from a follower can be stale (seconds, sometimes minutes under load). Three classic symptoms and fixes:

1. **Read-your-writes violation**: user updates profile, page reloads from a lagging follower, update "disappears".
   Fix: read the user's own data from the leader; or read from the leader for N seconds after the user writes; or track the write's log position and read only from a replica that has applied it.
2. **Monotonic reads violation**: two refreshes hit different followers; a comment appears then vanishes.
   Fix: pin each user to one replica (hash user id to replica).
3. **Consistent prefix violation**: in a partitioned system, an answer appears before the question.
   Fix: write causally related data to the same partition, or track causal dependencies.

### Failover

> [!DEF] Failover
> The process of detecting that a leader (primary) has failed, promoting a follower to be the new leader, and redirecting clients and other replicas to it.

When the leader fails:
1. **Detect** failure, usually via heartbeat timeout. Too short a timeout causes unnecessary failovers under load; too long means longer downtime.
2. **Choose** a new leader, ideally the most up-to-date follower (via consensus or an orchestrator such as Patroni or Orchestrator).
3. **Reconfigure**: clients and other followers switch to the new leader.

Dangers:

> [!DEF] Split brain
> A failure in which two nodes both believe they are the leader and both accept writes, so the copies of the data diverge.

- **Lost writes**: with async replication, the new leader may lack the old leader's last writes. If the old leader returns, its extra writes conflict and are usually discarded. Worse if those IDs were already used elsewhere (e.g. in a cache or another system).
- **Split brain**: two nodes both believe they are leader and accept writes, diverging data. Prevent with **fencing** (STONITH: shut the other node down, or fencing tokens with monotonically increasing epoch numbers that storage checks), and with majority-based election.

## 2. Multi-leader

Several nodes accept writes, typically one leader per datacenter, replicating to each other asynchronously.

- Pros: local write latency in each region; survives a whole datacenter outage; offline clients (a calendar app on a phone) are effectively a leader.
- Cons: **write conflicts**. Two users edit the same record in different regions concurrently.

Conflict resolution approaches:

> [!DEF] Conflict-free replicated data type (CRDT)
> A data structure, such as a counter or set, designed so that replicas updated independently can always be merged automatically into the same result, whatever order the updates arrive in.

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

```diagram
{"type":"array","title":"Quorum overlap: N = 3, W = 2, R = 2","rows":[{"label":"replica","cells":["A","B","C"]},{"label":"version","cells":["v1","v1","v1"]}],
 "note":"All three replicas start at v1.",
 "steps":[
  {"rows":[{"label":"replica","cells":["A","B","C"]},{"label":"version","cells":["v1","v1","v1"]}],"note":"All three replicas start at v1."},
  {"rows":[{"label":"replica","cells":["A","B","C"],"dim":[2]},{"label":"version","cells":["v2","v2","v1"],"ok":[0,1],"bad":[2]}],"window":{"row":1,"from":0,"to":1,"label":"W = 2 acks"},"note":"Write v2 is acknowledged by A and B; C is down and keeps v1."},
  {"rows":[{"label":"replica","cells":["A","B","C"]},{"label":"version","cells":["v2","v2","v1"],"ok":[1],"bad":[2]}],"window":{"row":1,"from":1,"to":2,"label":"R = 2 reads"},"note":"A read contacts B and C. B overlaps the write set, so v2 is seen and wins (newer version)."},
  {"rows":[{"label":"replica","cells":["A","B","C"]},{"label":"version","cells":["v2","v2","v2"],"ok":[2]}],"note":"Read repair: the reader writes v2 back to stale C. Since R + W = 4 > 3, every read set meets every write set."}]}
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

> [!PITFALL] Quorums are not linearizability
> `R + W > N` guarantees overlap, not order. Two concurrent writes can land in different orders on different replicas; a write that fails after reaching one replica may still be read later; sloppy quorums break the overlap entirely. Cassandra resolves concurrent writes by timestamp, so clock skew can silently discard the "later" write.

- Reading from replicas for data the user just wrote.
- Assuming async replication with failover never loses writes.
- Believing `R + W > N` gives strong consistency in all cases.
- Using wall-clock timestamps for conflict resolution across machines with clock skew.

> [!INTERVIEW] High availability, lag and quorums
> "How do you make the database highly available?" Leader-follower with automatic failover; discuss sync vs async (data loss vs write availability), split brain and fencing. "Users don't see their updates after saving": replication lag, fix with read-your-writes routing. For Cassandra-flavoured questions, explain `R + W > N` with N = 3, R = W = 2.

> [!DEEP] How real systems replicate
> - **Postgres physical replication** streams WAL records byte-for-byte; standbys are read-only replicas of the whole cluster. `synchronous_commit` controls how long a commit waits: `local` (own WAL only), `remote_write` (standby received it), `on` (standby flushed it), `remote_apply` (standby applied it, so a read there sees the write). **Replication slots** make the primary retain WAL until a consumer has it, which prevents gaps but can fill the disk if a replica dies. `hot_standby_feedback` stops the primary vacuuming rows that standby queries still need, trading bloat for fewer query cancellations.
> - **Logical replication / CDC** decodes WAL (Postgres) or the row-based binlog (MySQL) into row-level change events, enabling cross-version upgrades, partial replication and feeding Kafka via Debezium. MySQL **GTIDs** give every transaction a global ID so a promoted replica knows exactly which transactions it has.
> - **Consensus-replicated databases** (etcd, CockroachDB, TiDB, Spanner) use Raft or Paxos: a write commits when a majority of the replica group has it in its log, so failover loses nothing and split brain is impossible by construction; the cost is a majority round trip per write.
> - **Amazon Aurora** (Verbitski et al., SIGMOD 2017) ships only redo log records to a storage layer with 6 copies across 3 availability zones, using a write quorum of 4/6 and read quorum of 3/6. It keeps accepting writes after losing a whole AZ, and loses no data even if an AZ plus one more node fail; "the log is the database": storage nodes materialize pages from the log themselves.
> - **Version vectors**: Dynamo (DeCandia et al., SOSP 2007) attached a vector of per-replica counters to each value. If neither vector dominates the other, the writes were concurrent and both "siblings" are returned for the application to merge (the shopping-cart union). Cassandra chose per-cell timestamps with LWW instead: simpler, but concurrent updates are silently dropped.
> - **Deletes in leaderless stores** are written as **tombstones** so that anti-entropy does not resurrect the old value from a replica that missed the delete; tombstones are purged only after `gc_grace_seconds` (default 10 days), so a replica down longer than that must be rebuilt.

> [!REMEMBER]
> - Single-leader: one write order, but async failover can lose acknowledged writes; fence old leaders to avoid split brain.
> - Replication lag breaks read-your-writes and monotonic reads; fix by routing (leader reads, sticky replicas, log positions).
> - Leaderless: `R + W > N` makes reads and writes overlap; read repair, Merkle-tree anti-entropy and hinted handoff heal replicas.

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

> [!TLDR]
> Sharding splits data so each node owns a subset, to scale beyond one machine's storage or write capacity. The core decisions are the **shard key** and the **strategy** (range, hash, directory); **consistent hashing** or fixed slots keep rebalancing cheap. Everything that crosses shards (secondary indexes, joins, transactions via 2PC) gets slower, so design to keep hot paths on one shard, and shard only after simpler options run out.

> [!DEF] Sharding (horizontal partitioning)
> Splitting a dataset's rows into disjoint subsets (partitions, or shards when placed on different servers), each owned by one node or replica group, so that storage and write load spread across machines.

> [!DEF] Shard key
> The column or columns whose value decides which shard a row belongs to; a good one has many distinct values, spreads load evenly and matches the main query pattern.

> [!DEF] Consistent hashing
> A way of assigning keys to nodes by placing both on a circular hash space, each key belonging to the next node clockwise, so adding or removing a node moves only the keys in the neighbouring arc (about 1/N of them).

> [!DEF] Hotspot (hot key)
> A shard, partition or single key that receives a disproportionate share of reads or writes, overloading one node while others sit idle.
> *Example:* a celebrity's profile, or all new rows going to the last range of a timestamp-keyed table.

## The problem

Replication copies the **same** data. When the data or write load is too big for one machine, you must **split** it: each node holds a subset. This is **partitioning**; when partitions live on different servers it is usually called **sharding**. Each record belongs to exactly one partition (which is itself usually replicated).

Goals: spread data and load evenly, and route each query to as few partitions as possible.

> [!ANALOGY] A library split across buildings
> Range partitioning is "authors A to F in building 1": finding all of one author's books is easy, but if everyone suddenly wants authors starting with "S", one building is mobbed. Hash partitioning is "building = a scrambled code of the title": crowds spread out, but "all books by authors A to F" means visiting every building.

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

```diagram
{"type":"array","title":"Adding a 5th node with hash mod N","rows":[{"label":"hash","cells":[3,8,14,20,27,31,46,55,66,77]},{"label":"mod 4","cells":[3,0,2,0,3,3,2,3,2,1]}],
 "note":"With 4 nodes each key lives on node hash mod 4.",
 "steps":[
  {"note":"With 4 nodes each key lives on node hash mod 4."},
  {"rows":[{"label":"hash","cells":[3,8,14,20,27,31,46,55,66,77]},{"label":"mod 4","cells":[3,0,2,0,3,3,2,3,2,1]},{"label":"mod 5","cells":[3,3,4,0,2,1,1,0,1,2],"ok":[0,3],"bad":[1,2,4,5,6,7,8,9]}],"note":"Add one node: 8 of these 10 keys change owner (about 4 in 5 in general). Consistent hashing would move only about 1 in 5."}]}
```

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

```diagram
{"type":"graph","title":"Consistent hashing: adding node N4","nodes":[
 {"id":"N1","x":2.5,"y":0.4},{"id":"K1","x":3.91,"y":0.99},{"id":"N2","x":4.5,"y":2.4},{"id":"K2","x":3.5,"y":4.13},
 {"id":"N3","x":1.82,"y":4.28},{"id":"K3","x":0.97,"y":3.69},{"id":"K4","x":1.21,"y":0.87}],
 "edges":[{"from":"N1","to":"K1","directed":true},{"from":"K1","to":"N2","directed":true},{"from":"N2","to":"K2","directed":true},{"from":"K2","to":"N3","directed":true},
 {"from":"N3","to":"K3","directed":true},{"from":"K3","to":"K4","directed":true},{"from":"K4","to":"N1","directed":true}],
 "steps":[
  {"hl":["N1","N2","N3"],"note":"Nodes N1, N2, N3 are hashed onto a ring; arrows point clockwise."},
  {"hl":["K3","K4","N1"],"hlEdges":[["K3","K4"],["K4","N1"]],"notes":{"K1":"→ N2","K2":"→ N3","K3":"→ N1","K4":"→ N1"},"note":"Each key walks clockwise to the first node it meets: K3 and K4 both belong to N1."},
  {"nodes":[{"id":"N1","x":2.5,"y":0.4},{"id":"K1","x":3.91,"y":0.99},{"id":"N2","x":4.5,"y":2.4},{"id":"K2","x":3.5,"y":4.13},{"id":"N3","x":1.82,"y":4.28},{"id":"K3","x":0.97,"y":3.69},{"id":"N4","x":0.5,"y":2.4},{"id":"K4","x":1.21,"y":0.87}],
   "edges":[{"from":"N1","to":"K1","directed":true},{"from":"K1","to":"N2","directed":true},{"from":"N2","to":"K2","directed":true},{"from":"K2","to":"N3","directed":true},{"from":"N3","to":"K3","directed":true},{"from":"K3","to":"N4","directed":true},{"from":"N4","to":"K4","directed":true},{"from":"K4","to":"N1","directed":true}],
   "hl":["N4","K3"],"hlEdges":[["K3","N4"]],"notes":{"K1":"→ N2","K2":"→ N3","K3":"→ N4","K4":"→ N1"},"note":"Insert N4: only K3 (between N3 and N4) moves, from N1 to N4. K1, K2, K4 stay put."}]}
```

> [!KEY] Why the ring works
> Ownership depends only on a key's **neighbour** on the ring, not on the total node count. Adding or removing a node therefore changes ownership only in the arc next to it: about \( K/N \) of \( K \) keys move, instead of almost all of them with `mod N`.

An alternative used in practice: a **fixed number of partitions** much larger than the node count (e.g. 1024 slots; Redis Cluster uses 16384 hash slots). Keys map to slots by hash; slots are assigned to nodes; rebalancing moves whole slots, never re-hashing keys.

## Hotspots

Even with hashing, a single key can be hot: a celebrity's profile, a viral post, a flash-sale product.

Mitigations:
- **Key salting**: split a hot key into `key#0 .. key#9` across shards; writes pick one at random, reads gather all ten (good for counters).
- **Caching** hot reads in front of the database.
- **Isolating** a hot tenant onto a dedicated shard (directory approach).
- Choosing a better shard key: high cardinality, even distribution, aligned with access patterns. Bad keys: country, status, boolean, monotonically increasing ids with range partitioning.

> [!PITFALL] Monotonic keys on range partitions
> Auto-increment ids or timestamps as a range shard key send **every new write to the last range**: one hot shard, the rest idle. Hash the key, prefix it with a hashed bucket, or use a non-monotonic id (UUIDv4, or reversed bits) when writes must spread.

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

> [!DEF] Scatter-gather
> Executing a query by sending it to every shard in parallel and merging their partial results; its latency is set by the slowest shard.

- Writes are simple (one shard).
- Query by city must **scatter-gather** to all shards and merge: read latency is set by the slowest shard (tail latency).
- Used by MongoDB, Cassandra secondary indexes, Elasticsearch.

**Global (term-partitioned) index**: the index itself is partitioned by the indexed value (`city = Pune` entries live on index shard 3).
- Reads hit one index shard.
- Writes must update index shards on other nodes, usually **asynchronously**, so the index can lag; synchronous updates need distributed transactions.
- Used by DynamoDB global secondary indexes.

```diagram
{"type":"compare","title":"Query by city when data is sharded by user_id","cols":[
 {"title":"Local index","points":["Each shard indexes its own rows","Write touches one shard","Read: ask every shard, merge (scatter-gather)","Latency = slowest shard"],"verdict":"Cheap writes, costly reads"},
 {"title":"Global index","points":["Index partitioned by city value","Write also updates a remote index shard","Read: one index shard, then fetch rows","Index usually lags (async)"],"verdict":"Cheap reads, lagging index","hl":true}],
 "caption":"You pay for the non-shard-key query either on every write (global) or on every read (local)."}
```

## Cross-shard queries and transactions

> [!DEF] Two-phase commit (2PC)
> A protocol for committing one transaction atomically across several nodes: a coordinator first asks every participant to prepare (durably promise it can commit), and only if all agree tells them all to commit; otherwise all abort.

> [!DEF] Saga
> A way to perform a multi-step business operation across services or shards as a sequence of local transactions, where each step has a compensating action that undoes it if a later step fails, instead of one distributed transaction.

- **Joins across shards** are expensive. Design so that data queried together shares a shard key (co-location: shard `orders` and `order_items` both by `customer_id`). Replicate small reference tables (countries, currencies) to every shard.
- **Aggregations** across shards use scatter-gather: each shard computes a partial result (partial sum and count), a coordinator merges.
- **Cross-shard transactions** need **two-phase commit (2PC)**: a coordinator asks all participants to *prepare* (durably promise they can commit), then tells them all to *commit*. It is atomic but slow, holds locks across the network round trips, and blocks if the coordinator fails after prepare. Alternatives: avoid them by design, or use **sagas** (sequence of local transactions with compensating actions).
- Globally unique IDs: auto-increment per shard collides; use UUIDs, Snowflake-style IDs (timestamp + machine + sequence), or ranges allocated per shard.

```diagram
{"type":"sequence","title":"Two-phase commit across two shards","actors":["Coordinator","Shard A","Shard B"],"reveal":true,"messages":[
 {"divider":"phase 1: prepare"},
 {"from":"Coordinator","to":"Shard A","label":"PREPARE T1","why":"Shard A takes its locks, writes T1's changes and a prepare record to its WAL."},
 {"from":"Shard A","to":"Coordinator","label":"YES (prepared)","why":"A has promised it can commit even after a crash; it can no longer decide on its own."},
 {"from":"Coordinator","to":"Shard B","label":"PREPARE T1","why":"Same for Shard B. Any NO vote would make the coordinator abort everywhere."},
 {"from":"Shard B","to":"Coordinator","label":"YES (prepared)","why":"Both voted yes."},
 {"divider":"phase 2: commit"},
 {"from":"Coordinator","to":"Coordinator","label":"log COMMIT T1","hl":true,"why":"The commit point: the decision is durable in the coordinator's log."},
 {"from":"Coordinator","to":"Shard A","label":"COMMIT","why":"A commits and releases locks."},
 {"from":"Coordinator","to":"Shard B","label":"COMMIT","why":"If the coordinator crashed before this, B would stay prepared, holding locks, unable to commit or abort: the blocking problem."}]}
```

## Before sharding

Sharding adds major complexity. Exhaust simpler options first: better indexes and queries, caching, read replicas, vertical scaling, partitioning tables within one server (Postgres declarative partitioning, which also makes dropping old data cheap), and archiving cold data.

> [!INTERVIEW] Shard key, hotspots, non-key queries
> In system design: pick a shard key and justify it (cardinality, even distribution, matches main query); mention hotspots and how you would handle a celebrity key; explain consistent hashing with virtual nodes; describe how a query by a non-shard-key attribute works (scatter-gather vs global index). Mention 2PC's blocking problem and prefer designs that keep transactions single-shard.

> [!DEEP] Sharding as practised at scale
> - **Hash functions in production**: Cassandra's default Murmur3Partitioner maps keys to 64-bit tokens; `num_tokens` (vnodes per node) dropped from 256 to 16 in Cassandra 4.0 with a smarter token allocator, because hundreds of vnodes made repair and availability calculations worse. Redis Cluster uses `CRC16(key) mod 16384`; a **hash tag** such as `user:{42}:cart` hashes only `42`, forcing related keys into one slot so multi-key commands work.
> - **Alternatives to the ring**: **rendezvous (highest-random-weight) hashing** gives each key to the node with the highest `hash(key, node)`, with no ring to maintain; **jump consistent hash** (Lamping and Veach, Google, 2014) maps a key to one of N buckets in a few lines of code with no memory, moving the minimum \( 1/(N+1) \) of keys when a bucket is added (buckets can only be added or removed at the end).
> - **2PC's real cost**: prepared participants hold locks across at least two network round trips plus forced log writes; if the coordinator dies after prepare, they are "in doubt" until it recovers. Three-phase commit avoids blocking only under synchronous-network assumptions, so practice instead makes the coordinator itself fault-tolerant: Spanner runs 2PC where each participant and the coordinator is a Paxos group, so no single machine failure blocks the protocol.
> - **Shard-aware middleware**: Vitess (MySQL, from YouTube) routes queries through VTGate using a "vindex" per table, and performs online resharding by copying, then streaming the binlog, then a brief cutover. Citus (Postgres) distributes tables by a column and co-locates tables with the same distribution column so joins stay local.
> - **Snowflake IDs** (Twitter, 2010): 41 bits of milliseconds since a custom epoch (~69 years), 10 bits of machine id, 12 bits of per-millisecond sequence (4096 ids per ms per machine). They are roughly time-sortable, which helps B-tree locality, but rely on clocks not going backwards.
> - **Range auto-splitting**: CockroachDB splits a range when it exceeds a size threshold (512 MiB by default in recent versions) or becomes hot by load, and rebalances replicas by load; Bigtable and HBase split tablets/regions similarly. This is how range partitioning stays balanced without manual ranges.

> [!REMEMBER]
> - Shard key: high cardinality, even spread, matches the main query; avoid monotonic keys on range partitions.
> - Consistent hashing (with vnodes) or fixed slots make adding nodes move ~K/N keys, not almost all.
> - Cross-shard work (scatter-gather, global indexes, 2PC) is slow; co-locate data and keep transactions single-shard.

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

> [!TLDR]
> Most production database incidents are not exotic: too many connections, ORM **N+1** queries, slow deep **OFFSET** pages, soft-delete leaks, and migrations that lock a hot table. The fixes are known: a small **connection pool** (plus PgBouncer), **eager/batch loading**, **keyset pagination**, **partial unique indexes**, and **expand-and-contract** migrations.

> [!DEF] Connection pool
> A set of already-open database connections kept by an application or proxy and lent to requests one at a time, so each request skips the cost of connecting and the database sees a bounded number of connections.

> [!DEF] Object-relational mapper (ORM)
> A library that maps database tables to classes in application code, so rows are loaded and saved as objects and most SQL is generated automatically.
> *Example:* Django ORM, Hibernate/JPA, SQLAlchemy, ActiveRecord.

> [!DEF] N+1 query problem
> A performance bug, usually from an ORM's lazy loading, in which code runs one query to fetch a list of N items and then one more query per item to fetch related data, making N+1 round trips instead of one or two.

> [!DEF] Keyset pagination (cursor pagination)
> Paging through sorted results by remembering the sort key of the last row returned and asking for rows that come after it, so every page is a fast index seek instead of skipping rows with OFFSET.

These topics come up in SDE-1/SDE-2 interviews because they cause real production incidents.

> [!KEY] Count round trips and locks
> Almost every item here is about one of two costs: **network round trips** (N+1, connection setup) or **work/locks the database does that you didn't need** (discarded OFFSET rows, table rewrites, ACCESS EXCLUSIVE locks). Ask "how many trips, and what does it lock?" of any data access code.

## Connection pooling

**Problem**: opening a database connection is expensive: TCP handshake, TLS, authentication, and in Postgres a whole **new OS process** per connection (several MB of memory). A web app opening a connection per request wastes milliseconds and can exhaust the database's `max_connections`.

**Solution**: a **pool** keeps a set of open connections; a request borrows one and returns it.

- In-app pools: HikariCP (Java), SQLAlchemy pool (Python), `pg-pool` (Node).
- External poolers: **PgBouncer**, RDS Proxy. Needed when many app instances (or serverless functions) would together open too many connections. PgBouncer's **transaction mode** assigns a server connection only for the duration of a transaction, multiplexing thousands of clients onto a few dozen connections (session-level features such as session variables and some prepared-statement usage are restricted in this mode).

**Sizing**: more connections is not better. The DB has limited CPU cores and disks; beyond a point, connections contend for locks and CPU, and throughput drops. A commonly cited starting point is roughly `cores x 2 + effective spindles` per database, then measure. With 20 app instances each holding a pool of 10, the DB sees 200 connections; plan pools globally.

```diagram
{"type":"flow","title":"Multiplexing clients with PgBouncer","nodes":[
 {"id":"a","label":"20 app pods","sub":"pool of 10 each","col":0,"row":0},
 {"id":"s","label":"Serverless fns","sub":"bursty, many","col":0,"row":1},
 {"id":"b","label":"PgBouncer","sub":"transaction mode","col":1,"row":0.5,"hl":true},
 {"id":"db","label":"Postgres","sub":"~40 server conns","kind":"store","col":2,"row":0.5}],
 "edges":[{"from":"a","to":"b","label":"200 client conns"},{"from":"s","to":"b","label":"hundreds"},
 {"from":"b","to":"db","label":"few, reused","hl":true}],
 "caption":"Clients hold cheap connections to the pooler; a real server connection is lent only for the length of a transaction."}
```

Pitfalls: connection leaks (not returning connections, so the pool starves and requests time out); long transactions holding pooled connections; setting pool size to hundreds "to be safe".

## The ORM N+1 problem

```python
# Django-style ORM
posts = Post.objects.all()[:50]        # 1 query
for p in posts:
    print(p.author.name)               # +1 query per post => 50 queries
```

The ORM lazily loads `author` per post: **1 + N queries**. Each is fast, but 51 network round trips add up (50 x 2 ms = 100 ms), and under load it hammers the database.

```diagram
{"type":"sequence","title":"N+1 vs select_related","actors":["App","Database"],"reveal":true,"messages":[
 {"from":"App","to":"Database","label":"SELECT * FROM post LIMIT 50","why":"One query for the list."},
 {"from":"App","to":"Database","label":"SELECT * FROM author WHERE id = 7","why":"Touching p.author triggers a lazy load for the first post."},
 {"from":"App","to":"Database","label":"SELECT * FROM author WHERE id = 3","why":"And again for the second post..."},
 {"note":"... 48 more identical-shape queries ...","over":["App","Database"],"why":"51 round trips total; latency grows linearly with page size."},
 {"divider":"with select_related('author')"},
 {"from":"App","to":"Database","label":"SELECT post.*, author.* FROM post JOIN author ... LIMIT 50","hl":true,"why":"One round trip; the JOIN fetches authors with their posts."}]}
```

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

```diagram
{"type":"array","title":"Page 4 (size 2) over an index on created_at DESC","rows":[{"label":"index","cells":["r1","r2","r3","r4","r5","r6","r7","r8","r9","r10"]}],
 "note":"Rows in index order, newest first.",
 "steps":[
  {"note":"Rows in index order, newest first."},
  {"rows":[{"label":"index","cells":["r1","r2","r3","r4","r5","r6","r7","r8","r9","r10"],"bad":[0,1,2,3,4,5],"ok":[6,7]}],"window":{"row":0,"from":0,"to":5,"label":"OFFSET 6: read and thrown away"},"note":"OFFSET walks and discards 6 rows before returning 2; page k costs O(k × size)."},
  {"rows":[{"label":"index","cells":["r1","r2","r3","r4","r5","r6","r7","r8","r9","r10"],"dim":[0,1,2,3,4,5],"ok":[6,7]}],"pointers":[{"row":0,"at":6,"label":"seek past r6"}],"note":"Keyset: descend the B+ tree straight to the cursor and read 2 rows. Cost is O(log n + size) on any page."}]}
```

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

> [!DEF] Soft delete
> Marking a row as deleted, typically by setting a `deleted_at` timestamp, instead of physically removing it, so it can be restored or audited; every query must then filter such rows out.

Instead of `DELETE`, mark rows: `deleted_at TIMESTAMP NULL`.

Benefits: undo/restore, audit trail, avoids breaking references, simpler sync to other systems.

Costs and pitfalls:

> [!DEF] Partial index
> An index built over only the rows that satisfy a stated condition, making it smaller and letting a unique constraint apply to just that subset.
> *Example:* `CREATE UNIQUE INDEX ON users (email) WHERE deleted_at IS NULL;`

- **Every query** must add `WHERE deleted_at IS NULL`; forgetting it leaks deleted data. Use views, ORM default scopes, or Postgres row-level security.
- **Unique constraints break**: a deleted user's email blocks re-registration. Fix with a **partial unique index**: `CREATE UNIQUE INDEX ON users (email) WHERE deleted_at IS NULL;` (MySQL lacks partial indexes; use a generated column trick or include a deletion marker in the unique key.)
- Tables grow forever; indexes include dead rows. Use partial indexes and archive or purge periodically.
- Privacy laws (right to erasure, GDPR) may require real deletion.
- FK cascades do not fire; children of soft-deleted parents need handling.

## Schema migrations

> [!DEF] Schema migration
> A versioned, scripted change to a database's structure (adding a column, index or table), applied in order by a migration tool so every environment ends up with the same schema.

Schema changes are code: versioned, reviewed, applied in order by a tool (**Flyway**, **Liquibase**, Alembic, Rails/Django migrations). Each migration has an id; the tool records applied migrations in a table.

Zero-downtime principle: during a deploy, **old and new application versions run simultaneously**, so every schema state must work with both. Use **expand and contract** (parallel change):

Renaming column `name` to `full_name`:
1. **Expand**: add `full_name` (nullable). Deploy code that writes both columns, reads `name`.
2. **Backfill**: copy `name` to `full_name` in small batches (avoid one giant UPDATE that locks and bloats).
3. Switch reads to `full_name`; keep dual writes.
4. Stop writing `name`.
5. **Contract**: drop `name` in a later release.

```diagram
{"type":"timeline","title":"Renaming name → full_name with zero downtime","lanes":["name col","full_name col","writes go to","reads from"],"spans":[
 {"lane":"name col","start":0,"end":5,"label":"live"},
 {"lane":"full_name col","start":1,"end":2,"label":"added","kind":"idle"},
 {"lane":"full_name col","start":2,"end":3,"label":"backfill","hl":true},
 {"lane":"full_name col","start":3,"end":6,"label":"live"},
 {"lane":"writes go to","start":0,"end":1,"label":"name"},
 {"lane":"writes go to","start":1,"end":4,"label":"both","hl":true},
 {"lane":"writes go to","start":4,"end":6,"label":"full_name"},
 {"lane":"reads from","start":0,"end":3,"label":"name"},
 {"lane":"reads from","start":3,"end":6,"label":"full_name"}],
 "max":6,"tick":1,"unit":"release","markers":[{"at":1,"label":"expand"},{"at":3,"label":"switch reads"},{"at":5,"label":"contract"}],
 "caption":"At every release boundary the old and the new app version both find the columns they need."}
```

> [!EXAMPLE] Safe Postgres DDL session
> ```sql
> SET lock_timeout = '3s';                       -- give up instead of queueing everyone behind us
> ALTER TABLE users ADD COLUMN full_name text;   -- metadata-only, instant
> CREATE INDEX CONCURRENTLY users_full_name_idx ON users (full_name);  -- no write block
> ALTER TABLE users ADD CONSTRAINT full_name_nn CHECK (full_name IS NOT NULL) NOT VALID;
> ALTER TABLE users VALIDATE CONSTRAINT full_name_nn;  -- scans without blocking writes
> ```

Operational hazards:
- Some DDL takes heavy locks. In Postgres, `ALTER TABLE` needs an ACCESS EXCLUSIVE lock; while it waits behind a long transaction, all later queries queue behind it. Set `lock_timeout` and retry.
- Adding a column with a volatile default or changing a column type may **rewrite the whole table** (Postgres 11+ adds columns with a constant default instantly).
- Create indexes without blocking writes: `CREATE INDEX CONCURRENTLY` (Postgres), `ALGORITHM=INPLACE, LOCK=NONE` (MySQL online DDL), or tools like gh-ost / pt-online-schema-change for big MySQL tables.
- Adding `NOT NULL` or a FK on a big table: add it as `NOT VALID` first, then `VALIDATE CONSTRAINT` separately (Postgres), which avoids a long blocking scan.
- Make migrations backward compatible and avoid destructive changes in the same release as the code change.

> [!PITFALL] The lock queue outage
> A harmless-looking `ALTER TABLE` waits for an ACCESS EXCLUSIVE lock behind one long-running `SELECT`. Every new query on that table now queues **behind the ALTER**, the connection pool fills, and the app goes down, even though the ALTER itself would take milliseconds. Always set `lock_timeout` for DDL and retry.

> [!INTERVIEW] High-signal practical questions
> "Your API's page 5000 is slow" (keyset pagination). "An endpoint makes 300 queries" (N+1; eager or batch loading). "Database ran out of connections after scaling app pods" (pool sizing, PgBouncer). "How do you rename a column with zero downtime?" (expand and contract). These are high-signal practical questions for SDE-2.

> [!DEEP] What experienced operators know
> - **Pool sizing with Little's law**: concurrent connections needed \( \approx \lambda \times W \), where \( \lambda \) is transactions per second and \( W \) is average time a transaction holds a connection. 2,000 tx/s at 5 ms each needs only about 10 busy connections; a pool of hundreds just adds contention. The `cores x 2 + spindles` rule comes from the PostgreSQL wiki and is popularized by HikariCP's "About Pool Sizing".
> - **Why Postgres hates many connections**: each backend is an OS process with its own memory (catalog caches, `work_mem` per sort/hash node), and snapshot creation historically scanned every backend's state, so idle connections still cost CPU (much improved in Postgres 14). PgBouncer transaction mode historically broke protocol-level prepared statements; PgBouncer 1.21 (2023) added `max_prepared_statements` to track them. Session state (`SET`, advisory locks, `LISTEN`, temp tables) still does not survive across transactions there.
> - **Exact counts are expensive**: `SELECT count(*)` for "page 1 of N" scans the table (or an index plus visibility checks) under MVCC. Use estimates (`pg_class.reltuples`, `EXPLAIN` row estimates), cap counts ("1000+"), or drop totals for infinite scroll.
> - **Keyset edge cases**: the sort columns must be `NOT NULL` (or the predicate must treat NULLs explicitly); mixed directions (`a DESC, b ASC`) cannot use a single row-value comparison and need the expanded `OR` form; the cursor should be opaque and signed if it encodes data users must not tamper with.
> - **Fast defaults**: since Postgres 11, `ADD COLUMN ... DEFAULT <constant>` stores the default in the catalog (`attmissingval`) and returns it for old rows, so no rewrite occurs; a volatile default such as `random()` or `clock_timestamp()` still rewrites the table. MySQL 8.0 offers `ALGORITHM=INSTANT` for adding columns.
> - **Backfills and MVCC**: every updated row creates a new version, so a single huge `UPDATE` doubles the table's dead tuples, bloats indexes and holds a long transaction that blocks vacuum. Batch by primary-key range (for example 5,000 rows per transaction), sleep between batches, and watch replication lag.

> [!REMEMBER]
> - Pools: small and global; PgBouncer transaction mode when many clients share one DB.
> - N+1: eager join or batch `IN (...)`; deep pages: keyset on an indexed `(sort_key, id)`.
> - Migrations: expand, backfill in batches, switch, contract; `lock_timeout` and `CONCURRENTLY` for DDL.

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

> [!TLDR]
> One-line answers to the DBMS questions interviewers ask most, grouped by topic, plus the classic traps. Say each answer aloud in under 30 seconds; if you cannot explain the **why** behind a line, revisit its lesson.

> [!DEF] View
> A named, stored query that can be selected from like a table; it holds no data of its own and its query runs each time the view is used.

> [!DEF] Materialized view
> A stored query whose result rows are saved like a table, making reads fast, but which must be refreshed to reflect later changes to the underlying tables.

> [!DEF] Stored procedure
> A named program stored inside the database and invoked with `CALL`, which can run many statements and, in some databases, control transactions; unlike a function, it is not used inside expressions in a query.

> [!DEF] Trigger
> A piece of code stored in the database that runs automatically when a specified event happens on a table, such as an INSERT, UPDATE or DELETE.
> *Example:* writing a row to an audit table whenever a salary changes.

Short answers to the questions that come up most. Read them aloud; each should take under 30 seconds to say.

> [!KEY] The four-beat answer
> For any one-liner, be ready to expand in four beats: **definition** ("MVCC keeps multiple row versions"), **mechanism** ("readers use a snapshot of committed versions"), **trade-off** ("no read locks, but vacuum and write skew"), **example** ("Postgres, InnoDB undo log"). The one-liner gets you in; the four beats show depth.

```diagram
{"type":"mindmap","center":"DBMS interview","branches":[
 {"label":"Modelling & SQL","items":["Keys, FKs, M:N","Logical order","Joins, NULLs","Window functions"]},
 {"label":"Design","items":["2NF, 3NF, BCNF","Denormalize when"]},
 {"label":"Indexes","items":["B+ tree","Leftmost prefix","Covering","EXPLAIN ANALYZE"]},
 {"label":"Transactions","items":["ACID mechanisms","Isolation anomalies","MVCC vs 2PL","Deadlocks"],"hl":true},
 {"label":"Storage","items":["WAL, ARIES","Row vs column","LSM + Bloom"]},
 {"label":"Distributed","items":["CAP, PACELC","Replication lag","Quorums","Sharding, 2PC"]}]}
```

## Modelling and SQL

- **Primary vs unique key**: PK is one per table, NOT NULL, usually clustered; UNIQUE allows NULLs, many per table.
- **Candidate vs super key**: candidate is a minimal super key.
- **Foreign key purpose**: enforces referential integrity between tables.
- **M:N mapping**: junction table with two FKs.
- **Execution order**: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.
- **WHERE vs HAVING**: rows before grouping vs groups after aggregation.
- **DELETE vs TRUNCATE vs DROP**: rows with WHERE and logging / all rows fast, usually resets identity / table removed.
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

> [!PITFALL] Answering the slogan, not the question
> The traps above all punish a memorized slogan ("indexes make queries fast", "pick two of CAP", "RR prevents phantoms"). When a question sounds too easy, name the exception: **when** does the slogan fail?

> [!DEEP] Follow-ups that separate strong candidates
> - "Why B+ tree and not a hash index?" Range scans, ordering and prefix matches; hash indexes serve only equality (Postgres has them, WAL-logged since 10, but rarely wins).
> - "How does Postgres avoid read locks yet stay consistent?" Each row version carries `xmin`/`xmax` transaction ids; a snapshot decides visibility; VACUUM reclaims dead versions and freezes old xids to prevent 32-bit **transaction id wraparound**.
> - "How does InnoDB prevent phantoms at RR?" Locking reads take **next-key locks** (record lock plus the gap before it), so inserts into the scanned range block.
> - "How is Serializable implemented without 2PL?" Postgres **SSI** (Cahill et al., 2008; Ports and Grittner, 2012) tracks read-write dependencies and aborts a transaction that would close a dangerous cycle.
> - "What happens after a crash?" **ARIES**: analysis rebuilds dirty-page and active-transaction tables from the last checkpoint, redo repeats history for all logged changes, undo rolls back losers writing compensation log records.
> - "Why are LSM writes fast but reads and space costly?" Sequential flushes; compaction rewrites data many times (write amplification, often 10x or more with leveled compaction), reads may check several levels (Bloom filters help).

> [!REMEMBER]
> - Answer in four beats: definition, mechanism, trade-off, example.
> - Know the traps: NULL logic, index misuse, snapshot isolation is not serializable, CAP is not pick-two, quorums are not linearizable.
> - If a one-liner has no "why" behind it for you, reread that lesson.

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
