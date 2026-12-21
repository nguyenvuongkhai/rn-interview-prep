---
id: ios-swift-core
topic: ios/swift
kind: core
readMinutes: 6
---
## TL;DR
The three Swift topics asked about most are optionals, value types and ARC. Optionals make you handle the missing value at compile time. Structs are copied on assignment, while classes are shared by reference. A class is freed when no strong references remain, so two objects that hold each other strongly are never freed. Coming from React Native, change two habits: do not use `!` the way you would use `as any`, and watch who holds `self` inside closures.

## Under the hood
### Optionals
`String?` is shorthand for `Optional<String>`, an enum with two cases, `.none` and `.some(String)`. Because it is a different type from `String`, the compiler will not let you use it as a string until you unwrap it.
```swift
func greeting(for user: User?) -> String {
    guard let name = user?.name else { return "Hello, guest" }
    return "Hello, \(name)"
}
```
- `?.` calls safely, and the whole chain returns a single level of optional.
- `??` supplies a default, like `??` in TypeScript.
- `if let` unwraps inside one branch; `guard let` unwraps for the rest of the function and requires its `else` to exit.
- Since Swift 5.7 you can write `if let name` instead of `if let name = name`.
- `!` force-unwraps and crashes on `nil`. Use it only when `nil` is a programming error.

### Value types and reference types

```flow
`var b = a` (array) -> Both share one buffer -> `b.append(x)` -> Buffer copied, only `b` changes
`let b = a` (class) -> Both point to one object -> `b.name = x` -> `a.name` changes too
```

Structs, enums, `String`, `Array` and `Dictionary` are value types: assigning or passing one gives an independent copy. Classes and actors are reference types: several variables point at one instance. Collections use copy-on-write, so the copy only really happens when one side changes the data. To change a struct's property, the variable holding it must be a `var`, and methods that change a struct must be marked `mutating`.

Rule of thumb: default to structs for models, `Codable` responses and SwiftUI views. Use a class when you need one shared instance, such as a view model, a service or a cache, or when subclassing UIKit.

### ARC

```flow
Object created: count 1 -> Second strong reference: count 2 -> One released: count 1 -> Last released: count 0 -> `deinit` runs
A holds B strongly -> B holds A strongly -> Counts never reach 0 -> Leak (fix with `weak` or `unowned`)
```

Every class instance has a strong reference count. When it reaches zero, `deinit` runs and the memory is freed at once; there is no periodic garbage collector as in JavaScript. A retain cycle happens when strong references form a closed loop. The most common case is an object holding a closure that captures `self`.
```swift
service.onUpdate = { [weak self] profile in
    guard let self else { return }
    self.name = profile.name
}
```
- `weak` does not increase the count, is always an optional `var`, and becomes `nil` when the object goes away.
- `unowned` does not increase the count either, but is not optional; reading it after the object is gone crashes.
- Non-escaping closures (like the one passed to `map`) finish immediately, so they cannot form a cycle.
- `DispatchQueue.main.async { self... }` holds `self` only until the closure runs, so it does not form a cycle either.

### Protocols and extensions
Protocols declare behaviour, and extensions add default implementations. In apps, their main use is dependency injection: a view model takes an `OrdersService` protocol so tests can pass a mock.

## Interview angle
- "Struct or class?" Struct by default; class when you need shared identity. Mention copy-on-write and retain cycles.
- "How do `weak` and `unowned` differ?" Neither retains; `weak` safely becomes `nil`, `unowned` crashes if the object is gone.
- "How do you find a leak?" Check whether `deinit` prints, and use Xcode's Memory Graph Debugger and the Instruments Leaks template.

## Common pitfalls
- Force-unwrapping backend data where `nil` is a valid case
- Thinking structs are shared like JavaScript objects
- Forgetting `[weak self]` when a long-lived object stores the closure
- Making a property `weak` on the wrong side of the cycle, so the object is freed at once
- Writing a `guard` `else` branch without a `return`

## Related
`ios-swiftui-core`, `ios-concurrency-core`, `android-kotlin-core`
