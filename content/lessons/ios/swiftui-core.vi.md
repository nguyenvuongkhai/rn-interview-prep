---
id: ios-swiftui-core
topic: ios/swiftui
kind: core
readMinutes: 6
---
## TL;DR
SwiftUI giống React ở chỗ UI là hàm của state và dữ liệu chảy một chiều. Khác biệt là view là struct nhẹ, bị dựng lại liên tục, còn state được SwiftUI giữ bên ngoài struct theo identity của view. Hiểu được "ai sở hữu state" và "identity của view là gì" thì trả lời được gần hết câu hỏi phỏng vấn về SwiftUI.

## Cơ chế bên trong
### View là struct, state nằm ngoài

```flow
State đổi -> SwiftUI gọi lại `body` của các view đọc state đó -> So sánh view mới với view cũ -> Chỉ vẽ lại phần thay đổi
```

Mỗi lần view cha chạy `body`, các struct view con được tạo mới. Property thường trong struct vì vậy không giữ được gì qua các lần dựng lại. Property wrapper như `@State` lưu giá trị trong storage mà SwiftUI gắn với identity của view, nên giá trị sống qua các lần dựng lại.

### Chọn property wrapper
- `@State`: state cục bộ, view này sở hữu, giống `useState`. Nên để `private`.
- `@Binding`: tham chiếu hai chiều tới state của người khác, cha truyền `$value`. Giống truyền `value` và `setValue` làm props.
- `@Observable` (iOS 17): macro cho class model. Giữ bằng `@State` ở nơi tạo ra nó, truyền xuống như tham số thường hoặc qua `.environment(model)`.
- `ObservableObject` (trước iOS 17): `@Published` cho từng property; nơi tạo dùng `@StateObject`, nơi nhận dùng `@ObservedObject`.
- `@Environment`: giá trị truyền xuống nhiều tầng, giống React Context.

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
`total` là computed property. Đừng lưu giá trị suy ra thành state riêng, vì hai nguồn sự thật sẽ lệch nhau.

### Observation theo dõi từng property
Khi `body` chạy, Observation ghi lại các property của model `@Observable` mà nó đọc. Chỉ thay đổi ở đúng những property đó mới làm view cập nhật. Với `ObservableObject`, bất kỳ `@Published` nào đổi cũng làm mọi view quan sát object chạy lại `body`.

### Identity

```flow
Cùng identity (cùng `id`, cùng vị trí) -> Giữ `@State` -> Cập nhật view tại chỗ
Identity mới (`id` mới hoặc nhánh `if` khác) -> View cũ bị huỷ -> `@State` bắt đầu lại
```

SwiftUI nhận diện view bằng vị trí trong cấu trúc (structural identity) hoặc bằng id tường minh (`ForEach(items)` với `Identifiable`, hoặc `.id(x)`). State đi theo identity. Dùng index làm id thì sau khi xoá hay chèn, state nhảy sang dòng khác, giống dùng index làm `key` trong React. Đổi `.id(x)` là cách cố ý reset state của một view.

Giá trị khởi tạo của `@State` chỉ được dùng lần đầu view có identity đó. Cha truyền giá trị mới vào `init` thì giá trị đó bị bỏ qua.

### Side effect
- `.task { }` chạy khi view xuất hiện và tự huỷ khi view biến mất, giống `useEffect` có cleanup.
- `.task(id: query) { }` huỷ rồi chạy lại khi `query` đổi, giống mảng dependency.
- `.onChange(of:)` phản ứng khi một giá trị đổi.
- `.onAppear` có thể chạy nhiều lần, ví dụ khi quay lại từ màn hình khác.

### Điều hướng
`NavigationStack(path:)` với `navigationDestination(for:)` cho phép điều hướng dựa trên dữ liệu: đẩy một giá trị vào `path` là mở màn hình tương ứng, gần giống stack navigator của React Navigation.

## Góc phỏng vấn
- "`@StateObject` khác `@ObservedObject`?" `@StateObject` sở hữu và tạo một lần; `@ObservedObject` chỉ quan sát object được truyền vào.
- "Vì sao view là struct?" Rẻ để tạo, không có identity riêng, SwiftUI so sánh và quyết định phần nào cần vẽ lại.
- "So với React?" `@State` là `useState`, `@Binding` là props có setter, `@Environment` là Context, `.task` là `useEffect`. Observation cập nhật chính xác hơn nên ít cần memo.

## Lỗi thường gặp
- `@ObservedObject var model = Model()` làm state bị reset mỗi khi view cha dựng lại
- `@State` cho một `ObservableObject`, nên view không bao giờ cập nhật
- Dùng index làm id trong `ForEach`
- Khởi tạo `@State` từ tham số rồi mong nó cập nhật theo cha
- Tự tạo `Task {}` trong `onAppear` mà không huỷ

## Liên quan
`ios-swift-core`, `ios-concurrency-core`, `android-compose-core`, `render/effects`
