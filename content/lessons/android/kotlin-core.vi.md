---
id: android-kotlin-core
topic: android/kotlin
kind: core
readMinutes: 6
---
## TL;DR
Kotlin gần với TypeScript hơn bạn nghĩ: kiểu mặc định là non-null, có union thông qua sealed type, có lambda và extension. Những phần hay bị hỏi: null safety và lỗ hổng của nó khi gọi Java, data class, sealed class so với enum, scope function, và `lateinit` so với `by lazy`.

## Cơ chế bên trong
### Null safety

```flow
`user?.address?.city` -> Có phần nào là `null` -> Cả biểu thức là `null` -> `?:` cho giá trị mặc định
```

`String` không bao giờ là `null`; `String?` thì có thể. Compiler bắt bạn xử lý trước khi dùng.
```kotlin
val city = user?.address?.city ?: "Unknown"
user?.let { render(it) }
if (order != null) total += order.amount   // smart cast to Order
```
- `?.` gọi an toàn, `?:` (Elvis) cho giá trị mặc định hoặc `return`/`throw` sớm.
- Smart cast hoạt động với biến cục bộ `val`, không hoạt động với property `var` vì giá trị có thể đổi giữa lúc kiểm tra và lúc dùng.
- `!!` ném `NullPointerException`. Nếu thật sự cần, `requireNotNull(x) { "why" }` cho thông báo rõ hơn.

Khác với TypeScript, Kotlin không chỉ kiểm tra lúc compile: nó chèn kiểm tra null lúc chạy ở tham số của hàm public và khi gán giá trị từ Java vào kiểu non-null.

### Platform type
Code Java không có `@Nullable`/`@NonNull` trả về platform type, hiển thị là `String!`. Kotlin cho bạn coi nó là `String` hay `String?`. Chọn `String` mà Java trả `null` thì app crash ngay tại phép gán. Hãy coi giá trị từ Java SDK là nullable, đặc biệt khi viết native module cho React Native.

### Data class
`data class Order(val id: String, val total: Long)` tự sinh `equals`, `hashCode`, `toString`, `copy` và `component1..N`. `==` gọi `equals` nên so sánh nội dung; `===` so sánh reference. `copy(total = 0)` tạo bản mới, tương đương spread `{ ...order, total: 0 }`. Dùng `val` để data class bất biến, hợp làm UI state.

### Sealed type và enum

```flow
`sealed interface UiState` -> `Loading`, `Success(data)`, `Error(message)` -> `when (state)` không cần `else` -> Thêm subtype mới mà chưa xử lý thì compile lỗi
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
Sealed type là discriminated union: mỗi subtype mang dữ liệu riêng, và `when` được kiểm tra exhaustive nên không cần `else`. Enum là tập singleton cố định, mọi entry có cùng kiểu dữ liệu, hợp với lựa chọn đơn giản như `SortOrder`.

### Scope function
- `let`: gọi object là `it`, trả kết quả lambda. Dùng với `?.let` để xử lý giá trị non-null.
- `run`: gọi object là `this`, trả kết quả lambda.
- `apply`: gọi object là `this`, trả về object. Dùng để cấu hình.
- `also`: gọi object là `it`, trả về object. Dùng cho side effect như log.
- `with(obj) { }`: như `run` nhưng truyền object làm tham số.

### lateinit và by lazy
`lateinit var` là lời hứa sẽ gán trước khi đọc; đọc sớm ném `UninitializedPropertyAccessException`. Kiểm tra bằng `::x.isInitialized`. `val x by lazy { ... }` tính ở lần đọc đầu rồi cache, mặc định an toàn khi đọc từ nhiều thread.

## Góc phỏng vấn
- "Kotlin có loại bỏ NPE không?" Không hoàn toàn: còn `!!`, platform type từ Java, và đọc `lateinit` trước khi gán.
- "Sealed class hay enum?" Sealed khi mỗi trạng thái cần dữ liệu khác nhau; enum khi chỉ là danh sách giá trị cố định.
- "So với TypeScript?" Null safety và union tương tự, nhưng Kotlin giữ kiểu lúc chạy và có kiểm tra null lúc chạy.

## Lỗi thường gặp
- Dùng `!!` cho dữ liệu backend có thể vắng mặt
- Gán giá trị Java SDK vào kiểu non-null mà không kiểm tra
- Mô hình UI state bằng các cờ boolean độc lập
- Nhầm `let` với `also`, hoặc `run` với `apply`
- Đọc `lateinit` trong callback có thể đến trước khi khởi tạo

## Liên quan
`android-compose-core`, `android-coroutines-core`, `native-modules-android-core`, `ios-swift-core`
