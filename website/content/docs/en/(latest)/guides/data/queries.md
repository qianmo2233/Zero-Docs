---
title: "Filter and page results"
description: "Build a reproducible leaderboard and understand which rows each operation sees."
sectionExtensions:
  database-query: zero-database
---

Two players have the same score. If their relative position changes between reads, a player can appear on two pages. Decide how to break ties before choosing a page size.

The fluent builder adds a fallback ordering. For a raw `Query`, specify a unique final column yourself. Work against a copy if you plan to turn a filter into a delete.

## Build a fluent query

Start with `Repository.query()`. `where(column)` selects the first condition's column and returns a
`QueryColumn`; finish it with exactly one comparison, then add more conditions with
`and(column)`. Ordering, the window and the terminal operation are builder methods too.

```java
Repository<Home, String> homes = zero.data(Home.class);

List<Home> matches =
        homes.query()
                .where("player_id")
                .eq(playerId)
                .and("level")
                .gte(10)
                .and("name")
                .like("base%")
                .orderBy("name")
                .offset(0)
                .limit(20)
                .list();
```

- `where` and `and` accept a column name or `"id"`. Each comparison returns a new builder, so a
  started query can be reused.
- `QueryColumn` has only comparison methods. An unfinished condition cannot be executed, and
  calling `and(...)` before any completed condition throws `IllegalStateException`.
- Conditions are combined with logical AND. There is no OR, negation, grouping, join or aggregate.
- Conditions only apply to scalar columns. `List<String>` columns can be stored but not filtered or
  ordered.
- Column names and value shapes are validated when a terminal operation executes, not when
  `where`/`eq` is called. A typo therefore fails on `list()`, `count()` or `first()` with
  `IllegalArgumentException` (`unknown column`).

## Immutability and reusing a query

Every builder method returns a new immutable value; existing builders never change.

```java
var active = homes.query().where("player_id").eq(playerId);

List<Home> alphabetical = active.orderBy("name").list();
long count = active.count();      // no ordering or window
List<Home> nextPage = active.orderBy("name").offset(10).limit(10).list();
```

The base query is unchanged by `orderBy`, `offset`, `limit` or a terminal operation. Builders and
column handles are safe to keep and reuse from any thread; only a terminal operation touches the
backend and follows its thread contract.

## Ordering and ties

`orderBy(column)` ascending and `orderByDesc(column)` descending add ordering clauses in call
order; the first clause has the highest precedence. `orderBy(column, ascending)` covers a dynamic
direction.

```java
List<Home> ranked =
        homes.query().orderBy("level").orderByDesc("name").offset(0).limit(20).list();
```

- Ordering is applied after filtering and before `offset`/`limit`.
- Numbers compare numerically, strings lexicographically and enums by constant name (not
  declaration order). Booleans compare false before true.
- `NULL` values sort last in ascending order and first in descending order on every backend.
- `QueryBuilder` appends an ascending `id` tie-breaker when the query has an ordering clause or a
  window. That keeps equal ordering values stable across pages and backends. An explicit ordering
  on `id` is kept as written, so `orderByDesc("id")` stays descending with no extra clause.
- A raw `Query` does not add the tie-breaker. SQL and MongoDB still append an ascending identifier
  order when the query orders; the JSON store keeps insertion order for equal values. Add
  `.orderBy("id")` to a raw `Query` when order must be stable across backends.
- Without any ordering or window, backend defaults differ: JSON returns insertion order, SQL
  orders by `id`, and MongoDB returns natural collection order. `Repository.page(index, size)` on
  SQL and MongoDB orders by `id`. Use an explicit `orderBy(...)` for portable output.
- UUID columns cannot be ordered on SQL or MongoDB (the stored text form does not reproduce Java
  UUID order). Ordering a `String` identifier is lexicographic and works everywhere. See
  [Query and type limits](/docs/guides/data/limits).

## Windows and paging

Suppose the five matching rows have IDs 1 through 5. The call `orders.query().orderBy("id").offset(2).limit(2).page(0, 2)` returns IDs 3 and 4 with `Page.total()` equal to 2. Replacing `page(0, 2)` with `count()` returns 5. Since 0.13.0 this works the same way on JDBC, MongoDB and JSON.

`offset(n)` skips `n` matching rows after filtering and ordering; `limit(n)` keeps at most `n`.
Call order between conditions, ordering and the window does not matter: the window always applies
after filtering and ordering. `offset` must be zero or greater and `limit` must be positive; both
throw `IllegalArgumentException` otherwise.

```java
List<Home> window = homes.query()
        .where("level").gte(10)
        .orderBy("name")
        .offset(10)
        .limit(10)
        .list();
```

- `list()` and `first()` honor the window.
- `count()` and `exists()` ignore `offset` and `limit`; they answer about the filtered set, not the
  page. This matches `Repository.count(Query)` and `Repository.exists(Query)`.
- `page(index, size)` pages inside the windowed result. `Page.total()` is the number of rows in the
  window (after `offset` and `limit`), not the total number of matches before the window. `count()`
  gives the match count before the window. The page index is zero-based; a negative index or a
  non-positive size throws `IllegalArgumentException`, and an index past the end returns an empty
  page with the same total.
- `delete()` deletes the rows selected by the conditions **and** the window. For example,
  `homes.query().where("player_id").eq(playerId).orderBy("level").limit(5).delete()` removes the
  five lowest-level rows for that player.

## Try a partial last page [#try-it]

With five matching rows and a page size of two, compare page indices 1 and 2. The second page has two rows. The last page has just one. Now add `limit(4)` before paging and repeat. The last row is outside the window and page 2 is empty.

Repeat the read without changing the dataset. If the IDs move, check the ordering before investigating the page controls.

## The immutable `Query` value

`Query` is the immutable object that `QueryBuilder` accumulates. Use it directly when a filter is a
value rather than a chain:

```java
Query query = Query.where("player_id", playerId)
        .and("level", Query.Op.GREATER_OR_EQUAL, 10)
        .and("name", Query.Op.LIKE, "base%")
        .orderBy("name")
        .limit(20);

List<Home> matches = homes.query(query);
long total = homes.count(query);          // ignores the limit
Optional<Home> first = homes.findFirst(query);
```

| Member | Meaning |
| --- | --- |
| `Query.all()` | No conditions, no ordering, no window. |
| `Query.where(column, value)` / `Query.where(column, Op, value)` | A query with one condition. |
| `and(column, value)` / `and(column, Op, value)` | A new query with one more AND condition. |
| `orderBy(column)` / `orderByDesc(column)` / `orderBy(column, ascending)` | Ordering clauses in call order. |
| `offset(n)` / `limit(n)` | Result window. |
| `conditions()`, `orders()`, `offset()`, `limit()` | Read-only accessors used by custom stores and diagnostics. |
| `Query.Op` | `EQUAL`, `NOT_EQUAL`, `GREATER`, `GREATER_OR_EQUAL`, `LESS`, `LESS_OR_EQUAL`, `IN`, `LIKE`, `IS_NULL`, `IS_NOT_NULL`. |
| `Query.Condition`, `Query.Order` | Nested records describing one condition or ordering clause. |

`Query` validates value shapes when a condition is created (`IN` non-empty and null-free, `LIKE` a
non-empty string, null checks given `null`); column names and column-type compatibility are
checked when the query runs. There is no OR and no grouping in either API.

`Query` and `QueryBuilder` compare as follows:

| Aspect | `QueryBuilder` | `Query` |
| --- | --- | --- |
| Condition completeness | A `QueryColumn` must be finished before the next condition or terminal call. | `and`/`where` take the operator and value in one call. |
| `and` before any condition | Throws `IllegalStateException`. | `and` on `Query.all()` is legal; it adds the first condition. |
| Tie-breaker | Adds ascending `id` when ordered or windowed. | Does not add one; backend defaults apply. |
| Null checks | `isNull()` / `isNotNull()`. | `Query.Op.IS_NULL` / `IS_NOT_NULL` with a `null` value. |
| Delete | `delete()` requires a condition. | `deleteAll(Query)` accepts any query, including `Query.all()`. |
| Reuse | Immutable; any base builder can be reused. | Immutable and reusable. |

Both are caller-safe to build and share. A terminal operation on either follows the repository's
thread and I/O contract.

## Terminal operations

| `QueryBuilder` | `Repository` equivalent | Returns | Notes |
| --- | --- | --- | --- |
| `list()` | `query(Query)` | `List<T>` | Ordered; honors the window. |
| `first()` | `findFirst(Query)` | `Optional<T>` | Honors ordering and the window, including `offset`. |
| `exists()` | `exists(Query)` | `boolean` | Ignores the window. |
| `count()` | `count(Query)` | `long` | Ignores the window. |
| `page(index, size)` | `page(Query, index, size)` | `Page<T>` | Pages inside the window. |
| `delete()` | `deleteAll(Query)` | `int` | Removes rows in the conditions and window. |

- `delete()` requires at least one condition and otherwise throws `IllegalStateException`; use
  `Repository.deleteAll()` (or `deleteAll(Query.all())`) to clear a table. `Repository.deleteAll(Query)`
  itself does not require a condition, so `homes.deleteAll(Query.all().limit(5))` is valid.
- On SQL and MongoDB, `delete()` and `deleteAll(Query)` first read the matching rows and then delete
  them by identifier; they are not a single `DELETE ... WHERE` statement. Wrap the operation in a
  transaction if it must be atomic, and avoid using it for very large sets.
- `QueryBuilder.page`, `first` and `list` return copies of the entity list; the entities themselves
  are the store's instances (for JSON, live objects). See the [data guide](/docs/guides/data).

## Null values

- `IS_NULL` and `IS_NOT_NULL` work on every backend, including `"id"` (an identifier is never
  `null`, so `IS_NULL` on `id` matches nothing).
- Ordering comparisons (`gt`, `gte`, `lt`, `lte`) never match a stored `null`.
- `COUNT` and `EXISTS` are not affected by null matching rules beyond the conditions you supply.
- For `NE`, see the null rule above: it includes null rows on every backend.
- Equality against a `null` id returns no rows on JSON; SQL and MongoDB reject a `null` operand.
  Use `isNull()`/`isNotNull()` instead of passing `null` to `eq`.

## Value types and backend differences

Column names and value shapes are validated when a terminal operation executes. Pass the column's
Java type: use enum constants rather than names (SQL and MongoDB match names exactly; the JSON
store accepts names case-insensitively), and `UUID` values or canonical UUID strings for UUID
columns.

| Case | JSON store | SQL and MongoDB |
| --- | --- | --- |
| Fractional number for an integral column | Matches nothing. | `IllegalArgumentException`. |
| `eq(null)` | Matches a nullable column; not supported for primitive columns. | `IllegalArgumentException`; use `isNull()`. |
| `LIKE` on a non-string column | Matches nothing. | `IllegalArgumentException`. |
| `List<String>` filter or ordering | Whole-list equality works; ordering is not meaningful. | `IllegalArgumentException`; collection columns are storage-only. |
| UUID range (`gt`, `gte`, `lt`, `lte`) and ordering | `UUID.compareTo`. | `IllegalArgumentException`; order by a `String` column or by `id`. |
| UUID `ne` | Works. | MongoDB allows it; SQL rejects it (it shares the ordered-comparison guard). |
| `NOT_EQUAL` and stored `null` | Matches null rows. | Matches null rows. |
| No ordering clause | Insertion order. | SQL orders by `id`; MongoDB returns natural order for an unwindowed query and `id` order when the query has a window or is paged. |
| Unknown column or malformed operand | `IllegalArgumentException` when the query runs. | `IllegalArgumentException` when the query is compiled. |

SQL and MongoDB push filters, ordering and windows into the database with bound parameters; the
JSON store evaluates them in memory and uses a lazy index for the first equality condition. `LIKE`
case folding is ASCII-only on SQLite, follows the column collation on MySQL and PostgreSQL, and
uses Java character folding on JSON. For null ordering, duplicate-delete behaviour and the full
limit list, see [Transactions and limits](/docs/guides/data/limits).

## Threading and I/O

- Building a `Query`, a `QueryBuilder` or a `QueryColumn` performs no I/O and may run on any thread.
- Executing a terminal operation runs on the repository's backend:
  - JSON store: the server global thread; the query is evaluated in memory.
  - Database backends (Requires Zero Database): blocking database I/O; the server main thread is rejected with `ZERO-3107`.
    Run it through `zero.executors().async()` (or your own worker pool) and hand the result back
    with `Execution.thenOn(...)`.
- Inside a database transaction, terminal operations must run on the thread that opened the
  transaction. See [Transactions and limits](/docs/guides/data/limits).
- The builder caches nothing. Calling `list()` twice runs the query twice, so re-fetch instead of
  assuming a snapshot.

### Run a database query off-thread [#database-query]

This fragment assumes `homes` is backed by a database. Keep default JSON queries on the global thread.

```java
zero.executors().async().execute(() -> {
    List<Home> top = homes.query()
            .where("level").gte(10)
            .orderByDesc("level")
            .limit(10)
            .list();
    // Do not touch live Bukkit objects here; return an immutable result.
});
```

## Check the result

Seed two tied rows. Read consecutive pages and compare the IDs. Compare `count()` with the page size separately because it ignores the window.

**Related pages** · [Transactions and durability](/docs/guides/data/limits) · [Repository and query](/docs/api/zero-core/data)
