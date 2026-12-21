---
id: ios-concurrency-core
topic: ios/concurrency
kind: core
readMinutes: 6
---
## TL;DR
Swift concurrency gồm `async/await` để viết code bất đồng bộ như code tuần tự, `Task` để chạy việc bất đồng bộ, actor để bảo vệ state khỏi data race, và `@MainActor` để đảm bảo code UI chạy trên main thread. Hai ý senior hay bị hỏi: cancellation là hợp tác, và actor có reentrancy, tức là state có thể đã đổi sau mỗi `await`.

## Cơ chế bên trong
### async/await
`await` tạm dừng hàm hiện tại cho tới khi có kết quả và nhả thread cho việc khác. Hai `await` liên tiếp chạy lần lượt. Muốn chạy song song thì dùng `async let`, tương đương `Promise.all`:
```swift
async let user = api.user()
async let orders = api.orders()
let (u, o) = try await (user, orders)
```
Khi số lượng việc không cố định, dùng `withThrowingTaskGroup`.

### Structured và unstructured task
`async let` và task group tạo child task: chúng không thể sống lâu hơn hàm cha, lỗi lan lên cha, và cha bị huỷ thì con cũng bị huỷ. `Task { }` tạo task unstructured: không ai tự huỷ nó, nên bạn phải giữ reference và gọi `cancel()` khi cần. Trong SwiftUI, `.task` là cách gắn task với vòng đời view. `Task.detached` không kế thừa actor hay priority, và hiếm khi cần trong code app.

### Cancellation là hợp tác

```flow
Task cha bị huỷ -> Task con (`async let`, task group) được đánh dấu huỷ -> Code kiểm tra `Task.isCancelled` hoặc gọi `try Task.checkCancellation()` -> Dừng việc với `CancellationError`
```

`cancel()` chỉ bật một cờ. Các API có sẵn như `URLSession` hay `Task.sleep` kiểm tra cờ đó và throw `CancellationError`. Code tự viết chạy lâu phải tự kiểm tra bằng `try Task.checkCancellation()` hoặc `Task.isCancelled`. Khi xử lý lỗi, đừng hiện `CancellationError` cho người dùng.

### Actor

```flow
Lời gọi 1 vào actor -> Gặp một `await` -> Actor rảnh, lời gọi 2 chạy -> Lời gọi 1 chạy tiếp: state có thể đã đổi
```

Actor là reference type chỉ cho một đoạn code chạy bên trong tại một thời điểm, nên state của nó không có data race. Gọi vào actor từ bên ngoài phải `await`. Nhưng tại mỗi `await` bên trong method, actor được nhả ra cho lời gọi khác (reentrancy). Mẫu "kiểm tra, rồi await, rồi ghi" vì vậy không nguyên tử:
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
Lưu task đang chạy trước khi `await` giúp các lời gọi trùng nhau dùng chung một request. Ví dụ này dọn `inFlight` sau khi xong; muốn cache lâu dài thì lưu thêm ảnh đã tải.

### MainActor
`@MainActor` là global actor gắn với main thread. Đặt lên view model thì mọi phép gán state sau `await` đã ở main thread, và compiler báo lỗi khi code background gọi đồng bộ vào. Lúc đang `await` mạng, main thread vẫn rảnh, nên UI không bị chặn. Việc tốn CPU như parse JSON lớn thì đưa ra hàm `nonisolated` hoặc actor khác.

### Sendable và Swift 6
`Sendable` đánh dấu kiểu an toàn khi truyền giữa các concurrency domain: value type có thành phần đều Sendable, actor, hoặc class bất biến `final`. Swift 6 bật kiểm tra strict concurrency, biến nhiều data race thành lỗi compile.

## Góc phỏng vấn
- "async/await khác completion handler thế nào?" Code đọc tuần tự, lỗi đi qua `throws`, cancellation lan xuống task con, và không quên gọi callback được.
- "Actor có giải quyết mọi race không?" Không có data race, nhưng vẫn có logic race qua reentrancy.
- "Cập nhật UI từ background thế nào?" Đánh dấu `@MainActor` thay vì rải `DispatchQueue.main.async`.

## Lỗi thường gặp
- Nghĩ hai `await` liên tiếp chạy song song
- Tạo `Task {}` cho mỗi lần gõ phím mà không huỷ task cũ, nên response cũ ghi đè response mới
- Nghĩ actor khoá suốt cả method
- Vòng lặp dài không kiểm tra cancellation
- Hiện thông báo lỗi khi task bị huỷ vì người dùng rời màn hình

## Liên quan
`ios-swiftui-core`, `android-coroutines-core`, `state/async`
