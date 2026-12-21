---
id: ios-swiftui-core
topic: ios/swiftui
kind: core
readMinutes: 6
---
## TL;DR
SwiftUI is like React in that UI is a function of state and data flows one way. The difference is that views are lightweight structs rebuilt all the time, while SwiftUI keeps state outside the struct, attached to the view's identity. Once you understand who owns each piece of state and what a view's identity is, you can answer most SwiftUI interview questions.

## Under the hood
### Views are structs; state lives outside

```flow
State changes -> SwiftUI calls `body` of the views that read it -> New view values compared with the old ones -> Only what changed is redrawn
```

Every time a parent runs `body`, its child view structs are created again. Plain properties in a struct therefore keep nothing across rebuilds. Property wrappers like `@State` store their value in storage SwiftUI ties to the view's identity, so the value survives rebuilds.

### Choosing a property wrapper
- `@State`: local state the view owns, like `useState`. Keep it `private`.
- `@Binding`: a two-way reference to someone else's state; the parent passes `$value`. Like passing `value` and `setValue` as props.
- `@Observable` (iOS 17): a macro for model classes. Hold it with `@State` where it is created, and pass it down as a plain parameter or with `.environment(model)`.
- `ObservableObject` (before iOS 17): `@Published` on each property; the creator uses `@StateObject`, receivers use `@ObservedObject`.
- `@Environment`: values passed down many levels, like React Context.

```swift
@Observable final class Cart {
    var items: [CartItem] = []
    var total: Decimal { items.reduce(0) { $0 + $1.price * Decimal($1.quantity) } }
}

struct CartScreen: View {
    @State private var cart = Cart()
    var body: some View {
        CartList(cart: cart)
            .environment(cart)
    }
}
```
`total` is a computed property. Do not store derived values as separate state, because two sources of truth drift apart.

### Observation tracks individual properties
While `body` runs, Observation records which properties of an `@Observable` model it reads. Only changes to those properties update the view. With `ObservableObject`, any `@Published` change re-runs `body` for every view observing the object.

### Identity

```flow
Same identity (same `id`, same position) -> `@State` kept -> View updated in place
New identity (new `id` or another `if` branch) -> Old view destroyed -> `@State` starts over
```

SwiftUI identifies views by their position in the structure (structural identity) or by an explicit id (`ForEach(items)` with `Identifiable`, or `.id(x)`). State follows identity. With the index as id, state jumps to another row after a delete or insert, just like using the index as a React `key`. Changing `.id(x)` is the deliberate way to reset a view's state.

A `@State` initial value is used only the first time a view gets its identity. A new value passed into `init` by the parent later is ignored.

### Side effects
- `.task { }` runs when the view appears and is cancelled when it disappears, like `useEffect` with cleanup.
- `.task(id: query) { }` cancels and restarts when `query` changes, like a dependency array.
- `.onChange(of:)` reacts when a value changes.
- `.onAppear` can run many times, for example when coming back from another screen.

### Navigation
`NavigationStack(path:)` with `navigationDestination(for:)` gives data-driven navigation: pushing a value onto `path` opens the matching screen, close to React Navigation's stack navigator.

## Interview angle
- "`@StateObject` vs `@ObservedObject`?" `@StateObject` owns the object and creates it once; `@ObservedObject` only observes an object passed in.
- "Why are views structs?" They are cheap to create and have no identity of their own; SwiftUI compares them and decides what to redraw.
- "Compared with React?" `@State` is `useState`, `@Binding` is props with a setter, `@Environment` is Context, `.task` is `useEffect`. Observation updates more precisely, so memoisation is rarely needed.

## Common pitfalls
- `@ObservedObject var model = Model()`, which resets state whenever the parent rebuilds
- `@State` holding an `ObservableObject`, so the view never updates
- Using the index as the id in `ForEach`
- Initialising `@State` from a parameter and expecting it to follow the parent
- Creating a `Task {}` in `onAppear` and never cancelling it

## Related
`ios-swift-core`, `ios-concurrency-core`, `android-compose-core`, `render/effects`
