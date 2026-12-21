---
id: android-compose-core
topic: android/compose
kind: core
readMinutes: 6
---
## TL;DR
A composable is a Kotlin function that describes UI from state, like a React function component. When state a composable reads changes, Compose calls it again (recomposition) and skips children whose parameters have not changed. Knowing `remember`, state hoisting, the side-effect APIs and the conditions for skipping covers most Compose interview questions.

## Under the hood
### State and remember
```kotlin
@Composable
fun Counter() {
    var count by remember { mutableStateOf(0) }
    Button(onClick = { count++ }) { Text("Clicked $count times") }
}
```
- `mutableStateOf` creates state Compose can track.
- `remember` keeps the value across recompositions, like `useState`. Without it, the state is recreated every time the function runs.
- `rememberSaveable` also survives Activity recreation and process death by writing to the Bundle. It suits field text or the selected tab.
- Screen state (data, loading, errors) belongs in a ViewModel as a `StateFlow`, collected with `collectAsStateWithLifecycle()`.

### State hoisting

```flow
Parent holds `value` -> Passes `value` and `onValueChange` down -> Child calls `onValueChange` -> Parent updates its state -> Child recomposes with the new `value`
```

Reusable composables should be stateless: take `value` and `onValueChange` and let the caller hold the state. It is the controlled-component pattern from React. It keeps one source of truth and makes testing and previews easy.

### Recomposition and skipping

```flow
State changes -> Compose finds the scopes that read it -> Those composables run again -> Children with stable, unchanged parameters are skipped
Composition (what to show) -> Layout (size and position) -> Draw (pixels)
```

Compose records which state is read where. When state changes, only the scopes that read it run again. A composable is skipped when all its parameters are stable and equal to last time. Stable types include primitives, `String`, lambdas, and data classes whose `val` properties are stable. `List` may be treated as unstable because it is an interface that could point at a mutable list; use `@Immutable` or `kotlinx.collections.immutable` when needed. Strong skipping mode (the default from Kotlin 2.0.20) relaxes these rules, but immutable data is still a good habit.

Compose has three phases: composition, layout and draw. Reading state inside lambdas like `Modifier.offset { }` or `Modifier.graphicsLayer { }` triggers only layout or draw, which is cheaper than recomposition. `derivedStateOf` recomposes only when a derived result changes, such as the boolean "scrolled past the top".

### Side effects
A composable body must be free of side effects, because it can run at any time and many times.
- `LaunchedEffect(key)` runs a coroutine on entering the composition and cancels and restarts it when the key changes. Like `useEffect` with a dependency array.
- `DisposableEffect(key)` has `onDispose` for cleanup, such as removing a listener.
- `rememberCoroutineScope()` launches coroutines from events like clicks.
- `rememberUpdatedState` lets a long-running effect read the latest value without restarting.

### Lists
`LazyColumn` composes only visible rows, like `FlatList`. Always pass `key = { it.id }` so state and scroll position follow the item instead of the index, and `contentType` when there are several kinds of row.

## Interview angle
- "When does recomposition happen?" When state a composable reads changes; children are skipped if their parameters are stable and unchanged.
- "`remember`, `rememberSaveable` or a ViewModel?" By lifetime: recomposition, Activity recreation, or the whole screen's data.
- "Compared with React?" `remember` is `useState`, `LaunchedEffect` is `useEffect`, state hoisting is the controlled component; Compose skips automatically instead of needing `memo`.

## Common pitfalls
- Forgetting `remember`, so state resets on every recomposition
- Calling `viewModel.load()` directly in the composable body
- `LaunchedEffect(Unit)` reading a parameter that can change
- `LazyColumn` without a `key`
- Mutating a list inside state instead of creating a new one
- Measuring performance on a debug build

## Related
`android-kotlin-core`, `android-coroutines-core`, `ios-swiftui-core`, `render/memo`, `performance/lists`
