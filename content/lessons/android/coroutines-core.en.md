---
id: android-coroutines-core
topic: android/coroutines
kind: core
readMinutes: 6
---
## TL;DR
Coroutines are Kotlin's way to write asynchronous code sequentially, like `async/await`. Every coroutine runs in a scope, and the scope decides when it is cancelled (structured concurrency). On Android, the trio you meet most is `viewModelScope` to run work, `Dispatchers` to pick a thread, and `StateFlow` to deliver state to the UI.

## Under the hood
### suspend and dispatchers

```flow
`viewModelScope.launch` on Main -> `withContext(Dispatchers.IO)` -> Network or disk work -> Back on Main -> Update the `StateFlow`
```

A `suspend` function can pause without blocking its thread. Coroutines do not switch threads on their own; they run on the scope's dispatcher until you switch with `withContext`.
- `Dispatchers.Main`: UI. `viewModelScope` and `lifecycleScope` default to `Dispatchers.Main.immediate`.
- `Dispatchers.IO`: blocking waits such as disk, databases and blocking APIs.
- `Dispatchers.Default`: CPU-heavy work such as large parses or sorts.
```kotlin
class OrdersRepository(private val dao: OrderDao) {
    suspend fun export(): String = withContext(Dispatchers.IO) {
        dao.allOrdersBlocking().joinToString("\n") { it.toCsv() }
    }
}
```
When the repository switches dispatchers itself, its functions are safe to call from main (main-safe), so the ViewModel does not have to remember.

### Structured concurrency

```flow
A child coroutine fails -> The exception goes to the parent -> The parent cancels its other children -> The exception keeps propagating (unless a `SupervisorJob` is used)
```

- `viewModelScope` is cancelled in `onCleared()`, when the screen is gone for good. It survives rotation.
- `lifecycleScope` is cancelled at `onDestroy`. It does not stop on its own in the background.
- Inside `coroutineScope { }`, one failing child cancels the others and rethrows. `supervisorScope { }` keeps children independent.
- `launch` for work with no result; `async`/`await` to run in parallel and get results.
- Avoid `GlobalScope`: nobody cancels it.

### Cancellation
Cancellation is cooperative and travels as a `CancellationException`. Functions like `delay` and most suspend APIs check it for you. Loops you write use `while (isActive)` or `ensureActive()`. Do not catch a generic `Exception` around suspend calls without rethrowing `CancellationException`, or the coroutine will not stop. For the same reason, `runCatching` around suspend calls is risky.

### Flow
- `Flow` is cold: each collector runs the producer from the start.
- `StateFlow` is hot, always has a current value, replays it to new collectors, and only emits when the new value differs from the old one by `equals`. It suits UI state.
- `SharedFlow` is hot and does not replay by default. It suits events.
- `stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)` turns a repository Flow into a StateFlow and keeps upstream alive for 5 seconds so rotation does not restart it.
```kotlin
private val _items = MutableStateFlow<List<CartItem>>(emptyList())
val items: StateFlow<List<CartItem>> = _items.asStateFlow()

fun add(item: CartItem) = _items.update { it + item }
```
Always replace with a new list. Mutating the list in place makes StateFlow emit nothing.

### Lifecycle-aware collection

```flow
Repository `Flow` -> `stateIn(viewModelScope, WhileSubscribed(5_000), initial)` -> `collectAsStateWithLifecycle()` -> UI
```

In Compose, use `collectAsStateWithLifecycle()`. With Views, use `lifecycleScope.launch { repeatOnLifecycle(Lifecycle.State.STARTED) { flow.collect { ... } } }`, so collection stops in the background and restarts on return.

### One-off events
StateFlow replays its last value, so an event like a snackbar stored there can show again after rotation. Use a `Channel` (`receiveAsFlow`), or follow Google's guidance: put the event into UI state and clear it when the UI reports it handled.

## Interview angle
- "When is viewModelScope cancelled?" In `onCleared`, not on rotation.
- "StateFlow vs SharedFlow vs LiveData?" StateFlow for state with a current value; SharedFlow for events; LiveData is the older Android-only API with built-in lifecycle awareness.
- "Compared with Swift?" `suspend` is like `async`, `viewModelScope` is like a lifetime-bound `.task`, `Dispatchers.Main` is like `@MainActor`; cancellation is cooperative in both.

## Common pitfalls
- Calling blocking functions in `viewModelScope.launch` without `withContext(Dispatchers.IO)`
- `catch (e: Exception)` swallowing `CancellationException`
- Collecting in `lifecycleScope` without `repeatOnLifecycle`
- Keeping one-off events in a StateFlow
- Mutating a list in place inside a `MutableStateFlow`

## Related
`android-compose-core`, `android-kotlin-core`, `ios-concurrency-core`, `state/async`
