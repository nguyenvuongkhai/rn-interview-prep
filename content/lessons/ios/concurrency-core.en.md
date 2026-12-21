---
id: ios-concurrency-core
topic: ios/concurrency
kind: core
readMinutes: 6
---
## TL;DR
Swift concurrency is `async/await` for writing asynchronous code that reads sequentially, `Task` for running async work, actors for protecting state from data races, and `@MainActor` for keeping UI code on the main thread. Two senior points come up often: cancellation is cooperative, and actors are reentrant, so state may have changed after every `await`.

## Under the hood
### async/await
`await` suspends the current function until the result arrives and frees the thread for other work. Two `await`s in a row run one after the other. To run in parallel, use `async let`, the equivalent of `Promise.all`:
```swift
async let user = api.user()
async let orders = api.orders()
let (u, o) = try await (user, orders)
```
When the amount of work is not fixed, use `withThrowingTaskGroup`.

### Structured and unstructured tasks
`async let` and task groups create child tasks: they cannot outlive their parent function, their errors propagate to the parent, and cancelling the parent cancels them. `Task { }` creates an unstructured task: nobody cancels it for you, so you must keep a reference and call `cancel()` when needed. In SwiftUI, `.task` ties a task to the view's lifetime. `Task.detached` inherits no actor or priority and is rarely needed in app code.

### Cancellation is cooperative

```flow
Parent task cancelled -> Child tasks (`async let`, task group) marked cancelled -> Code checks `Task.isCancelled` or calls `try Task.checkCancellation()` -> Work stops with `CancellationError`
```

`cancel()` only sets a flag. Built-in APIs like `URLSession` and `Task.sleep` check it and throw `CancellationError`. Long-running code you write must check it with `try Task.checkCancellation()` or `Task.isCancelled`. When handling errors, do not show `CancellationError` to the user.

### Actors

```flow
Call 1 enters the actor -> Reaches an `await` -> Actor is free, call 2 runs -> Call 1 resumes: state may have changed
```

An actor is a reference type that lets only one piece of code run inside it at a time, so its state has no data races. Calls into an actor from outside must `await`. But at every `await` inside a method, the actor is released to other calls (reentrancy). So "check, then await, then write" is not atomic:
```swift
actor ImageLoader {
    private var inFlight: [URL: Task<UIImage, Error>] = [:]

    func image(for url: URL) async throws -> UIImage {
        if let task = inFlight[url] { return try await task.value }
        let task = Task { try await download(url) }
        inFlight[url] = task
        defer { inFlight[url] = nil }
        return try await task.value
    }
}
```
Storing the in-flight task before the `await` lets duplicate calls share one request. This example clears `inFlight` when done; for a lasting cache, also store the downloaded images.

### MainActor
`@MainActor` is the global actor bound to the main thread. On a view model, every state assignment after an `await` is on the main thread, and the compiler rejects synchronous calls in from background code. While awaiting the network, the main thread is free, so the UI is not blocked. CPU-heavy work such as parsing large JSON goes into a `nonisolated` function or another actor.

### Sendable and Swift 6
`Sendable` marks types that are safe to pass between concurrency domains: value types whose members are all Sendable, actors, or immutable `final` classes. Swift 6 turns on strict concurrency checking, which makes many data races compile errors.

## Interview angle
- "How is async/await better than completion handlers?" Code reads sequentially, errors flow through `throws`, cancellation reaches child tasks, and you cannot forget to call a callback.
- "Do actors solve every race?" They remove data races, but logic races through reentrancy remain.
- "How do you update UI from background work?" Mark the type `@MainActor` instead of scattering `DispatchQueue.main.async`.

## Common pitfalls
- Thinking two consecutive `await`s run in parallel
- Creating a `Task {}` per keystroke without cancelling the previous one, so an old response overwrites a newer one
- Thinking an actor locks for the whole method
- Long loops that never check for cancellation
- Showing an error when a task was cancelled because the user left the screen

## Related
`ios-swiftui-core`, `android-coroutines-core`, `state/async`
