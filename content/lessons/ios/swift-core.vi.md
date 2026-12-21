---
id: ios-swift-core
topic: ios/swift
kind: core
readMinutes: 6
---
## TL;DR
Ba thứ của Swift hay bị hỏi nhất là optional, value type và ARC. Optional buộc bạn xử lý trường hợp không có giá trị ngay lúc compile. Struct được copy khi gán, còn class được chia sẻ qua reference. Class được giải phóng khi không còn strong reference nào, nên hai object giữ mạnh lẫn nhau sẽ không bao giờ được giải phóng. Người từ React Native cần đổi hai thói quen: không dùng `!` như `as any`, và để ý ai đang giữ `self` trong closure.

## Cơ chế bên trong
### Optional
`String?` là cách viết ngắn của `Optional<String>`, một enum có hai case `.none` và `.some(String)`. Vì đó là kiểu khác với `String`, compiler không cho bạn dùng nó như chuỗi cho tới khi unwrap.
```swift
func greeting(for user: User?) -> String {
    guard let name = user?.name else { return "Hello, guest" }
    return "Hello, \(name)"
}
```
- `?.` gọi an toàn và cả chuỗi trả về một lớp optional duy nhất.
- `??` cho giá trị mặc định, giống `??` trong TypeScript.
- `if let` unwrap trong một nhánh; `guard let` unwrap cho phần còn lại của hàm và bắt nhánh `else` phải thoát.
- Từ Swift 5.7 có thể viết gọn `if let name` thay cho `if let name = name`.
- `!` unwrap cưỡng chế và crash nếu là `nil`. Chỉ dùng khi `nil` là lỗi lập trình.

### Value type và reference type

```flow
`var b = a` (array) -> Hai biến dùng chung một buffer -> `b.append(x)` -> Buffer được copy, chỉ `b` đổi
`let b = a` (class) -> Cả hai trỏ tới một object -> `b.name = x` -> `a.name` cũng đổi
```

Struct, enum, `String`, `Array` và `Dictionary` là value type: gán hay truyền đi là có bản sao độc lập. Class và actor là reference type: nhiều biến cùng trỏ vào một instance. Collection dùng copy-on-write, nên bản sao chỉ thực sự được tạo khi một bên sửa dữ liệu. Muốn sửa property của struct thì biến chứa nó phải là `var`, và method sửa struct phải đánh dấu `mutating`.

Quy tắc thực tế: mặc định dùng struct cho model, response `Codable` và SwiftUI view. Dùng class khi cần một instance chung như view model, service hay cache, hoặc khi subclass UIKit.

### ARC

```flow
Tạo object: count 1 -> Thêm một strong reference: count 2 -> Bỏ một reference: count 1 -> Bỏ reference cuối: count 0 -> `deinit` chạy
A giữ B (strong) -> B giữ A (strong) -> Count không bao giờ về 0 -> Leak (sửa bằng `weak` hoặc `unowned`)
```

Mỗi instance class có một strong reference count. Count về 0 thì `deinit` chạy và bộ nhớ được giải phóng ngay, không có garbage collector chạy định kỳ như JavaScript. Retain cycle xảy ra khi các strong reference tạo thành vòng khép kín. Trường hợp hay gặp nhất là một object giữ closure và closure đó bắt `self`.
```swift
service.onUpdate = { [weak self] profile in
    guard let self else { return }
    self.name = profile.name
}
```
- `weak` không tăng count, luôn là optional `var`, và tự thành `nil` khi object biến mất.
- `unowned` cũng không tăng count nhưng không phải optional; truy cập sau khi object đã biến mất sẽ crash.
- Closure non-escaping (như closure truyền cho `map`) chạy xong ngay nên không tạo cycle.
- `DispatchQueue.main.async { self... }` chỉ giữ `self` tới khi closure chạy, nên cũng không tạo cycle.

### Protocol và extension
Protocol khai báo hành vi, extension thêm cài đặt mặc định. Trong app, công dụng chính là dependency injection: view model nhận `OrdersService` (một protocol) để test bằng mock.

## Góc phỏng vấn
- "Struct hay class?" Mặc định struct; class khi cần identity chung. Nhắc copy-on-write và retain cycle.
- "`weak` khác `unowned` thế nào?" Cả hai không giữ object; `weak` thành `nil` an toàn, `unowned` crash nếu object đã mất.
- "Làm sao tìm leak?" Kiểm tra `deinit` có in ra không, dùng Memory Graph Debugger trong Xcode và Instruments Leaks.

## Lỗi thường gặp
- Force unwrap dữ liệu từ backend, nơi `nil` là trường hợp hợp lệ
- Nghĩ struct được chia sẻ như object trong JavaScript
- Quên `[weak self]` khi closure được lưu trong một object sống lâu
- Đổi property thành `weak` ở sai phía của cycle, làm object bị giải phóng ngay
- Viết nhánh `else` của `guard` mà không `return`

## Liên quan
`ios-swiftui-core`, `ios-concurrency-core`, `android-kotlin-core`
