---
id: android-compose-core
topic: android/compose
kind: core
readMinutes: 6
---
## TL;DR
Composable là hàm Kotlin mô tả UI từ state, giống function component của React. Khi state mà một composable đọc thay đổi, Compose gọi lại composable đó (recomposition) và bỏ qua những composable con có tham số không đổi. Nắm được `remember`, state hoisting, side effect API và điều kiện để skip là trả lời được phần lớn câu hỏi về Compose.

## Cơ chế bên trong
### State và remember
```kotlin
@Composable
fun Counter() {
    var count by remember { mutableStateOf(0) }
    Button(onClick = { count++ }) { Text("Clicked $count times") }
}
```
- `mutableStateOf` tạo state mà Compose theo dõi được.
- `remember` giữ giá trị qua các lần recomposition, giống `useState`. Thiếu nó thì state bị tạo lại mỗi lần hàm chạy.
- `rememberSaveable` giữ thêm qua việc tạo lại Activity và process death, bằng cách lưu vào Bundle. Hợp với nội dung ô nhập hay tab đang chọn.
- State của màn hình (dữ liệu, loading, lỗi) nên nằm trong ViewModel dưới dạng `StateFlow`, collect bằng `collectAsStateWithLifecycle()`.

### State hoisting

```flow
Cha giữ `value` -> Truyền `value` và `onValueChange` xuống -> Con gọi `onValueChange` -> Cha cập nhật state -> Con recompose với `value` mới
```

Composable tái sử dụng nên stateless: nhận `value` và `onValueChange`, để người gọi giữ state. Giống controlled component trong React. Cách này giúp có một nguồn sự thật duy nhất và dễ test, dễ preview.

### Recomposition và skipping

```flow
State đổi -> Compose tìm các scope đã đọc nó -> Các composable đó chạy lại -> Composable con có tham số stable và không đổi được skip
Composition (hiện gì) -> Layout (kích thước, vị trí) -> Draw (vẽ pixel)
```

Compose ghi lại state nào được đọc ở đâu. Khi state đổi, chỉ những scope đã đọc nó mới chạy lại. Một composable được skip khi mọi tham số đều stable và bằng giá trị lần trước. Kiểu stable gồm kiểu nguyên thuỷ, `String`, lambda, và data class có các property `val` kiểu stable. `List` có thể bị coi là unstable vì nó là interface có thể trỏ tới list mutable; dùng `@Immutable` hoặc `kotlinx.collections.immutable` khi cần. Strong skipping mode (mặc định từ Kotlin 2.0.20) nới lỏng quy tắc này, nhưng dữ liệu bất biến vẫn là thói quen tốt.

Compose có ba pha: composition, layout, draw. Đọc state trong lambda như `Modifier.offset { }` hay `Modifier.graphicsLayer { }` chỉ kích hoạt layout hoặc draw, rẻ hơn recomposition. `derivedStateOf` giúp chỉ recompose khi kết quả suy ra đổi, ví dụ boolean "đã cuộn khỏi đầu danh sách".

### Side effect
Thân composable phải không có side effect, vì nó có thể chạy bất cứ lúc nào và nhiều lần.
- `LaunchedEffect(key)` chạy coroutine khi vào composition, huỷ và chạy lại khi key đổi. Giống `useEffect` với mảng dependency.
- `DisposableEffect(key)` có `onDispose` để dọn dẹp, ví dụ gỡ listener.
- `rememberCoroutineScope()` để launch coroutine từ sự kiện như click.
- `rememberUpdatedState` để effect chạy dài đọc được giá trị mới nhất mà không phải khởi động lại.

### Danh sách
`LazyColumn` chỉ compose những dòng đang hiện, giống `FlatList`. Luôn truyền `key = { it.id }` để state và vị trí cuộn đi theo item thay vì theo index, và `contentType` khi có nhiều loại dòng.

## Góc phỏng vấn
- "Recomposition xảy ra khi nào?" Khi state mà composable đọc thay đổi; composable con được skip nếu tham số stable và không đổi.
- "`remember` hay `rememberSaveable` hay ViewModel?" Theo thời gian sống: recomposition, tạo lại Activity, hay dữ liệu của cả màn hình.
- "So với React?" `remember` là `useState`, `LaunchedEffect` là `useEffect`, state hoisting là controlled component; Compose skip tự động thay vì cần `memo`.

## Lỗi thường gặp
- Quên `remember`, nên state reset ở mỗi lần recomposition
- Gọi `viewModel.load()` thẳng trong thân composable
- `LaunchedEffect(Unit)` đọc tham số có thể đổi
- `LazyColumn` không có `key`
- Sửa trực tiếp list bên trong state thay vì tạo list mới
- Đo hiệu năng trên build debug

## Liên quan
`android-kotlin-core`, `android-coroutines-core`, `ios-swiftui-core`, `render/memo`, `performance/lists`
