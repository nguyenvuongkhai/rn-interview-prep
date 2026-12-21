---
id: android-kotlin-core
topic: android/kotlin
kind: core
readMinutes: 6
---
## TL;DR
Kotlin is closer to TypeScript than you might think: types are non-null by default, unions come through sealed types, and it has lambdas and extensions. The parts asked about most are null safety and its gap when calling Java, data classes, sealed classes versus enums, scope functions, and `lateinit` versus `by lazy`.

## Under the hood
### Null safety

```flow
`user?.address?.city` -> Any part is `null` -> Whole expression is `null` -> `?:` supplies a default
```

A `String` is never `null`; a `String?` can be. The compiler makes you handle it before use.
```kotlin
val city = user?.address?.city ?: "Unknown"
user?.let { render(it) }
if (order != null) total += order.amount   // smart cast to Order
```
- `?.` calls safely; `?:` (Elvis) gives a default or an early `return`/`throw`.
- Smart casts work on local `val`s, not on `var` properties, because the value could change between the check and the use.
- `!!` throws a `NullPointerException`. If you really need it, `requireNotNull(x) { "why" }` gives a clearer message.

Unlike TypeScript, Kotlin does not stop at compile time: it inserts runtime null checks on public function parameters and when a Java value is assigned to a non-null type.

### Platform types
Java code without `@Nullable`/`@NonNull` returns platform types, shown as `String!`. Kotlin lets you treat them as `String` or `String?`. Pick `String` and have Java return `null`, and the app crashes right at the assignment. Treat values from Java SDKs as nullable, especially when writing React Native native modules.

### Data classes
`data class Order(val id: String, val total: Long)` generates `equals`, `hashCode`, `toString`, `copy` and `component1..N`. `==` calls `equals`, so it compares content; `===` compares references. `copy(total = 0)` creates a new instance, like the spread `{ ...order, total: 0 }`. Use `val` to keep data classes immutable, which suits UI state.

### Sealed types and enums

```flow
`sealed interface UiState` -> `Loading`, `Success(data)`, `Error(message)` -> `when (state)` needs no `else` -> A new subtype that is not handled is a compile error
```

```kotlin
sealed interface UiState {
    data object Loading : UiState
    data class Success(val orders: List<Order>) : UiState
    data class Error(val message: String) : UiState
}

fun title(state: UiState) = when (state) {
    UiState.Loading -> "Loading"
    is UiState.Success -> "${state.orders.size} orders"
    is UiState.Error -> state.message
}
```
A sealed type is a discriminated union: each subtype carries its own data, and `when` is checked exhaustively, so no `else` is needed. An enum is a fixed set of singletons with the same shape, suited to simple choices like `SortOrder`.

### Scope functions
- `let`: refers to the object as `it` and returns the lambda result. Use `?.let` to work with a non-null value.
- `run`: refers to the object as `this` and returns the lambda result.
- `apply`: refers to the object as `this` and returns the object. Use it for configuration.
- `also`: refers to the object as `it` and returns the object. Use it for side effects like logging.
- `with(obj) { }`: like `run`, but takes the object as an argument.

### lateinit and by lazy
`lateinit var` promises assignment before the first read; reading early throws `UninitializedPropertyAccessException`. Check with `::x.isInitialized`. `val x by lazy { ... }` computes on first read and caches the result, thread-safe by default.

## Interview angle
- "Does Kotlin remove NPEs?" Not completely: `!!`, Java platform types, and reading `lateinit` too early remain.
- "Sealed class or enum?" Sealed when each state needs different data; enum when it is just a fixed list of values.
- "Compared with TypeScript?" Null safety and unions are similar, but Kotlin keeps types at runtime and adds runtime null checks.

## Common pitfalls
- Using `!!` on backend data that may be missing
- Assigning Java SDK values to non-null types without a check
- Modelling UI state with independent boolean flags
- Mixing up `let` with `also`, or `run` with `apply`
- Reading a `lateinit` in a callback that can arrive before initialisation

## Related
`android-compose-core`, `android-coroutines-core`, `native-modules-android-core`, `ios-swift-core`
