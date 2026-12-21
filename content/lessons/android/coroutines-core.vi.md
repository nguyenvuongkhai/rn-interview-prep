---
id: android-coroutines-core
topic: android/coroutines
kind: core
readMinutes: 6
---
## TL;DR
Coroutine là cách viết code bất đồng bộ tuần tự trong Kotlin, giống `async/await`. Mỗi coroutine chạy trong một scope, và scope quyết định khi nào nó bị huỷ (structured concurrency). Trên Android, bộ ba hay gặp nhất là `viewModelScope` để chạy việc, `Dispatchers` để chọn thread, và `StateFlow` để đưa state lên UI.

## Cơ chế bên trong
### suspend và dispatcher

```flow
`viewModelScope.launch` trên Main -> `withContext(Dispatchers.IO)` -> Việc mạng hoặc ổ đĩa -> Quay về Main -> Cập nhật `StateFlow`
```

Hàm `suspend` có thể tạm dừng mà không chặn thread. Coroutine không tự đổi thread; nó chạy trên dispatcher của scope cho tới khi bạn chuyển bằng `withContext`.
- `Dispatchers.Main`: UI. `viewModelScope` và `lifecycleScope` mặc định dùng `Dispatchers.Main.immediate`.
- `Dispatchers.IO`: việc chờ blocking như disk, database, API blocking.
- `Dispatchers.Default`: việc tốn CPU như parse hay sort lớn.
```kotlin
class OrdersRepository(private val dao: OrderDao) {
    suspend fun export(): String = withContext(Dispatchers.IO) {
        dao.allOrdersBlocking().joinToString("\n") { it.toCsv() }
    }
}
```
Repository tự chuyển dispatcher thì hàm của nó an toàn khi gọi từ main (main-safe), nên ViewModel không cần nhớ.

### Structured concurrency

```flow
Một coroutine con lỗi -> Exception đi lên coroutine cha -> Cha huỷ các coroutine con còn lại -> Exception tiếp tục lan lên (trừ khi dùng `SupervisorJob`)
```

- `viewModelScope` bị huỷ trong `onCleared()`, tức là khi màn hình đóng hẳn. Nó sống qua việc xoay máy.
- `lifecycleScope` bị huỷ ở `onDestroy`. Nó không tự dừng khi app vào background.
- Trong `coroutineScope { }`, một child lỗi sẽ huỷ các child khác rồi ném lỗi lên. `supervisorScope { }` để các child độc lập.
- `launch` cho việc không trả kết quả; `async`/`await` để chạy song song và lấy kết quả.
- Tránh `GlobalScope`: không ai huỷ nó.

### Cancellation
Cancellation là hợp tác và đi bằng `CancellationException`. Các hàm như `delay` và phần lớn API suspend tự kiểm tra. Vòng lặp tự viết dùng `while (isActive)` hoặc `ensureActive()`. Đừng bắt `Exception` chung chung quanh lời gọi suspend mà không ném lại `CancellationException`, nếu không coroutine sẽ không dừng. Lý do tương tự khiến `runCatching` quanh hàm suspend dễ gây lỗi.

### Flow
- `Flow` là cold: mỗi collector chạy lại producer từ đầu.
- `StateFlow` là hot, luôn có giá trị hiện tại, phát lại giá trị đó cho collector mới, và chỉ phát khi giá trị mới khác giá trị cũ theo `equals`. Hợp làm UI state.
- `SharedFlow` là hot, mặc định không replay. Hợp với sự kiện.
- `stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)` biến Flow từ repository thành StateFlow, và giữ upstream sống 5 giây để không khởi động lại khi xoay máy.
```kotlin
private val _items = MutableStateFlow<List<CartItem>>(emptyList())
val items: StateFlow<List<CartItem>> = _items.asStateFlow()

fun add(item: CartItem) = _items.update { it + item }
```
Luôn thay bằng list mới. Sửa list tại chỗ thì StateFlow không phát gì.

### Collect theo lifecycle

```flow
`Flow` từ repository -> `stateIn(viewModelScope, WhileSubscribed(5_000), initial)` -> `collectAsStateWithLifecycle()` -> UI
```

Trong Compose dùng `collectAsStateWithLifecycle()`. Với View, dùng `lifecycleScope.launch { repeatOnLifecycle(Lifecycle.State.STARTED) { flow.collect { ... } } }`, để việc collect dừng khi app ở background và chạy lại khi quay về.

### Sự kiện một lần
StateFlow phát lại giá trị cuối, nên sự kiện như snackbar lưu trong đó có thể hiện lại sau khi xoay máy. Dùng `Channel` (`receiveAsFlow`), hoặc làm theo hướng dẫn của Google: đưa sự kiện vào UI state rồi xoá khi UI báo đã xử lý.

## Góc phỏng vấn
- "viewModelScope bị huỷ khi nào?" Ở `onCleared`, không phải khi xoay máy.
- "StateFlow, SharedFlow, LiveData khác nhau?" StateFlow cho state có giá trị hiện tại; SharedFlow cho sự kiện; LiveData là API cũ chỉ có trên Android, tự biết lifecycle.
- "So với Swift?" `suspend` giống `async`, `viewModelScope` giống `.task` gắn vòng đời, `Dispatchers.Main` giống `@MainActor`; cancellation ở cả hai đều là hợp tác.

## Lỗi thường gặp
- Gọi hàm blocking trong `viewModelScope.launch` mà không `withContext(Dispatchers.IO)`
- `catch (e: Exception)` nuốt mất `CancellationException`
- Collect trong `lifecycleScope` mà không có `repeatOnLifecycle`
- Lưu sự kiện một lần trong StateFlow
- Sửa list tại chỗ trong `MutableStateFlow`

## Liên quan
`android-compose-core`, `android-kotlin-core`, `ios-concurrency-core`, `state/async`
