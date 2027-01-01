---
title: "Fluent queries"
description: "Filter, order and page repositories with QueryBuilder and the immutable Query value."
---
<!-- Generated from docs/database.md -->

The query DSL is in the core API and works with the JSON store and every database backend. Two
APIs produce the same immutable `Query` value:

| API | Start with | Shape | Use it when |
| --- | --- | --- | --- |
| `QueryBuilder` + `QueryColumn` | `repository.query()` | staged, fluent | Default for new code. A condition cannot be left half-written. |
| `Query` | `Query.all()` / `Query.where(...)` | immutable value | You pass a filter as a value, store it, or maintain pre-`0.10.0` code. |

Both are AND-only over scalar columns and share ordering, window, `count`, `exists`, `page` and
`delete` semantics. `NULL` checks exist in both: `isNull()` / `isNotNull()` on the fluent builder
and `Query.Op.IS_NULL` / `Query.Op.IS_NOT_NULL` on `Query`.

Examples on this page use the `Home` entity and `homes` table from
[Explicit migrations](/docs/zero-database/guides/migrations): `id`, `player_id`, `name`, `level`,
`world` and `note`. Substitute your own entity and columns.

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

## Operators

| Condition | `QueryColumn` | `Query.Op` | Matches when |
| --- | --- | --- | --- |
| Equals | `eq(value)` | `EQUAL` | Stored value equals the value. |
| Not equal | `ne(value)` | `NOT_EQUAL` | Stored value differs from the value. Also matches stored `NULL`. |
| Greater than | `gt(value)` | `GREATER` | Stored value is greater. |
| Greater or equal | `gte(value)` | `GREATER_OR_EQUAL` | Stored value is greater or equal. |
| Less than | `lt(value)` | `LESS` | Stored value is less. |
| Less or equal | `lte(value)` | `LESS_OR_EQUAL` | Stored value is less or equal. |
| In | `in(Collection<?>)` | `IN` | Stored value equals one element. The collection must be non-empty and contain no `null`. |
| Pattern | `like(String)` | `LIKE` | Case-insensitive string match; `%` matches any sequence and `_` one character. |
| Is null | `isNull()` | `IS_NULL` | Stored value is `null`. |
| Is not null | `isNotNull()` | `IS_NOT_NULL` | Stored value is not `null`. |

Examples:

```java
List<Home> unassigned = homes.query().where("world").isNull().list();
List<Home> assigned = homes.query().where("world").isNotNull().list();
List<Home> midLevel =
        homes.query().where("level").in(List.of(10, 20, 30)).orderBy("level").list();
List<Home> bases =
        homes.query().where("player_id").eq(playerId).and("name").like("base%").list();
```

Null operands:

- `QueryColumn` comparison methods (`eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `like`) reject
  `null` with `IllegalArgumentException`; use `isNull()` or `isNotNull()`. On a raw `Query`, `IN`
  and `LIKE` reject a `null` value with `IllegalArgumentException`, while the ordering operators
  reject it with `NullPointerException`; `EQUAL` with `null` follows the JSON-only rule below.
- `Query.where("column", null)` is equality against `null`. Only the JSON store treats it as a
  nullable-column match; it is not a supported way to query a primitive column, and SQL/MongoDB
  reject the operand. Always write
  `Query.where("column", Query.Op.IS_NULL, null)` or use the fluent `isNull()`.
- The `Query` form of the null checks requires a `null` value:
  `Query.where("world", Query.Op.IS_NULL, null)` and
  `Query.where("world", Query.Op.IS_NOT_NULL, null)`. Passing anything else throws
  `IllegalArgumentException`.
- `NOT_EQUAL` matches stored `NULL` values on every backend: JSON negates equality, SQL adds
  `IS NULL OR`, MongoDB uses `$ne`. To keep only non-null rows, add `isNotNull()`:
  `homes.query().where("world").isNotNull().and("world").ne("world")`.

`LIKE` rules:

- `%` matches any sequence, including the empty sequence; `_` matches exactly one character.
- Every other character is literal, including `\`, `!` and regex metacharacters. There is no escape
  syntax and an empty pattern is rejected; a literal `%` or `_` cannot be matched.
- Matching is case-insensitive. SQLite's `LOWER` folds ASCII only; MySQL and PostgreSQL follow the
  column collation; the JSON store folds Java characters; MongoDB compiles a case-insensitive
  regex. Do not rely on non-ASCII case folding.
- `LIKE` requires a string column. SQL and MongoDB reject other column types with
  `IllegalArgumentException`; the JSON store simply matches nothing.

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

## Null values

- `IS_NULL` and `IS_NOT_NULL` work on every backend, including `"id"` (an identifier is never
  `null`, so `IS_NULL` on `id` matches nothing).
- Ordering comparisons (`gt`, `gte`, `lt`, `lte`) never match a stored `null`.
- `COUNT` and `EXISTS` are not affected by null matching rules beyond the conditions you supply.
- For `NE`, see the null rule above: it includes null rows on every backend.
- Equality against a `null` id returns no rows on JSON; SQL and MongoDB reject a `null` operand.
  Use `isNull()`/`isNotNull()` instead of passing `null` to `eq`.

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
  [Query and type limits](/docs/zero-database/guides/limits).

## Windows and paging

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
  itself does not require a condition, so `homes.deleteAll(homes.query().limit(5))` is valid.
- On SQL and MongoDB, `delete()` and `deleteAll(Query)` first read the matching rows and then delete
  them by identifier; they are not a single `DELETE ... WHERE` statement. Wrap the operation in a
  transaction if it must be atomic, and avoid using it for very large sets.
- `QueryBuilder.page`, `first` and `list` return copies of the entity list; the entities themselves
  are the store's instances (for JSON, live objects). See the [data guide](/docs/zero-core/guides/data).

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
limit list, see [Transactions and limits](/docs/zero-database/guides/limits).

## Threading and I/O

- Building a `Query`, a `QueryBuilder` or a `QueryColumn` performs no I/O and may run on any thread.
- Executing a terminal operation runs on the repository's backend:
  - JSON store: the server global thread; the query is evaluated in memory.
  - Zero Database: blocking database I/O; the server main thread is rejected with `ZERO-3107`.
    Run it through `zero.executors().async()` (or your own worker pool) and hand the result back
    with `Execution.thenOn(...)`.
- Inside a database transaction, terminal operations must run on the thread that opened the
  transaction. See [Transactions and limits](/docs/zero-database/guides/limits).
- The builder caches nothing. Calling `list()` twice runs the query twice, so re-fetch instead of
  assuming a snapshot.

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

## Common mistakes

| Symptom | Cause | Fix |
| --- | --- | --- |
| `IllegalStateException`: `and(...) requires a previous condition` | `and(...)` was called before any comparison. | Start with `where(...)` and complete the condition. |
| `IllegalArgumentException`: `unknown column` | The column name is misspelled or not mapped by `@Column`. | Use the mapped column name, or `"id"`. |
| A query with a fractional number returns nothing | JSON matches nothing for a fractional value on an integral column; database backends throw. | Pass the column's Java type. |
| `ne(value)` returns rows you expected to exclude | `NOT_EQUAL` also matches stored `NULL` values. | Add `and(column).isNotNull()`. |
| `delete()` throws `IllegalStateException` | No condition was added. | Add a condition, or use `Repository.deleteAll()`. |
| `count()` is larger than `list().size()` | `count()` ignores `offset`/`limit`. | Use `page(...).total()` or `list().size()` for the window. |
| `Page.total()` is smaller than expected | `total` counts the `offset`/`limit` window, not all matches. | Use `count()` without a window. |
| Equal ordering values move between pages | A raw `Query` has no identifier tie-breaker on every backend. | Use `QueryBuilder`, or add `.orderBy("id")`. |
| UUID or `List` filter/order fails on a database backend | SQL and MongoDB reject these queries. | Store a `String` column for ordering; keep collections in separate rows. |
| `ZERO-3107` on a terminal operation | A database query ran on the server main thread. | Run it via `zero.executors().async()`. |
