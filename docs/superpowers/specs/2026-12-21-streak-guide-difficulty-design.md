# Streak bài học, trang Hướng dẫn và độ khó của bài test

Ngày: 2026-12-21. Bổ sung cho spec gốc `2026-09-30-rn-interview-prep-design.md`. Ba tính năng nhỏ, độc lập, làm chung trong P11.

## 1. Mục tiêu

- **Streak bài học:** ghi nhận việc học lesson. Streak đếm số ngày liên tiếp có học ít nhất một lesson, và app cho thấy số lesson đã học trong ngày, để học nhiều bài một ngày cũng được ghi nhận.
- **Trang Hướng dẫn:** một trang giải thích cách dùng app hiệu quả nhất, luôn mở được từ top bar.
- **Độ khó của bài test:** setting tuỳ chọn để nhắm bài test vào một cấp độ (Mid, Senior, Staff). Mặc định là Tự động, giữ nguyên hành vi hiện tại.

### Ngoài phạm vi
- Mục tiêu số lesson mỗi ngày (daily goal)
- Đánh dấu đã học từ màn Library
- Thông báo, nhắc nhở
- Lọc cứng theo độ khó (chỉ hiện đúng cấp đã chọn)

## 2. Streak bài học

### Thế nào là "đã học"
Chỉ khi người dùng bấm nút **"Đánh dấu đã học"** ở cuối lesson. Mở lesson hay cuộn tới cuối không tính.

### Lưu trữ
Một setting mới `lessons-learned`, giá trị là mảng `{ lessonId: string; date: string }`, với `date` là ngày theo giờ máy dạng `YYYY-MM-DD` (cùng hàm `localDate` với session). Cách này giống cách lưu tick của Roadmap và Map:
- Không cần thêm bảng Dexie hay version mới.
- Backup export/import đi kèm settings sẵn có. `KNOWN_SETTINGS` trong `src/app/backup.ts` thêm validator cho key này, để file backup hỏng không làm app lỗi lúc khởi động.

Quy tắc ghi:
- Đánh dấu một lesson hai lần trong cùng một ngày chỉ lưu một bản ghi.
- Đánh dấu lại vào ngày khác tạo bản ghi mới (tính là ôn lại).
- "Bỏ đánh dấu" chỉ xoá bản ghi của hôm nay cho lesson đó.

### Hàm thuần (`src/app/lessons.ts`)
- `markLearned(records, lessonId, date)` và `unmarkLearned(records, lessonId, date)`: trả về mảng mới, không trùng lặp.
- `isLearnedOn(records, lessonId, date)`: lesson đã được đánh dấu trong ngày đó chưa.
- `lessonStreak(records, today)`: số ngày liên tiếp có ít nhất một bản ghi, kết thúc hôm nay, hoặc kết thúc hôm qua nếu hôm nay chưa học. Cùng quy tắc với `streak()` của Daily.
- `learnedOn(records, date)`: số lesson khác nhau đã học trong ngày.
- `learnedTotal(records, lessonIds)`: số lesson khác nhau đã từng học, chỉ đếm id còn tồn tại trong content.
- `readLearned(value)`: đọc setting thô, trả `[]` nếu sai dạng.

### Màn hình
- **Lesson:** nút "Đánh dấu đã học" cạnh "Luyện topic này". Khi đã đánh dấu hôm nay, nút đổi thành "Đã học hôm nay ✓" và bấm lại để bỏ đánh dấu. Bên dưới có dòng "Hôm nay đã học N bài".
- **Progress:** giữ nguyên stat "ngày liên tiếp" (chỉ tính Daily), thêm ba stat: chuỗi ngày học lesson, số lesson hôm nay, và số lesson đã học trên tổng số (ví dụ `12/42`).

### Lưu và lỗi
Giống tick của Roadmap: `App.tsx` giữ mảng trong state lúc boot, cập nhật màn hình ngay, ghi setting, và nếu ghi thất bại thì trả lại trạng thái cũ, hiện thông báo `saveFailed` có sẵn.

## 3. Trang Hướng dẫn

- Route mới `#/guide` trong `src/app/router.ts`, màn `GuideScreen`, và mục "Hướng dẫn" trong `NAV` của top bar, đặt sau Progress và trước Settings.
- Nội dung là hai file markdown `content/guide/guide.vi.md` và `content/guide/guide.en.md`, hiển thị bằng component `Markdown` có sẵn, nên chỉ dùng heading, đoạn văn, bullet một dòng và code fence.
- Loader nạp hai file này. Thiếu một trong hai bản ngôn ngữ thì `loadContent` báo lỗi, nên `npm run check` fail.

### Nội dung (viết theo cách app thực sự hoạt động)
1. Bắt đầu: xem Roadmap và Bản đồ để nắm phạm vi; chọn độ khó trong Settings nếu muốn.
2. Mỗi ngày: một bài Daily, nên chọn 30 phút; chọn mức tự tin trung thực vì `guess` chỉ được nửa điểm mastery.
3. Sau bài test: làm theo 3 lỗ hổng lớn nhất ở màn Result (đọc lesson, luyện, challenge).
4. Lesson: đọc xong thì bấm "Đánh dấu đã học" để giữ streak bài học.
5. Thực hành: Labs và Challenge cho phần cần làm tay.
6. Mỗi tuần: xem Progress; một topic cần ít nhất 3 lần trả lời mới hiện mastery.
7. Kế hoạch theo thời gian: ngày có 15, 30, 45 phút nên làm gì; tuần trước buổi phỏng vấn nên làm gì.
8. Dữ liệu chỉ nằm trong trình duyệt: export backup định kỳ ở Settings.

## 4. Độ khó của bài test

### Setting
- Mục "Độ khó bài test" trong Settings với bốn lựa chọn: **Tự động** (mặc định), **Mid**, **Senior**, **Staff**, mỗi lựa chọn có một dòng giải thích.
- Lưu ở setting `difficulty` với giá trị `'auto' | 1 | 2 | 3`; thêm validator trong `KNOWN_SETTINGS`. Giá trị không hợp lệ được coi là `'auto'`.
- Today hiện cấp độ đang dùng ("Cấp độ: Senior") cạnh chỗ chọn thời lượng.
- Đổi setting chỉ ảnh hưởng bài test được tạo sau đó. Bài Daily đã bắt đầu trong ngày giữ nguyên.

### Builder (`src/core/sessionBuilder.ts`)
`BuildInput` có thêm trường tuỳ chọn `level?: Difficulty`. Không có `level` (Tự động) thì code chạy y như hiện tại.

Khi có `level = L`:
- **Due:** không lọc, câu đến hạn ôn luôn được đưa vào để spaced repetition không bị ngắt.
- **Weak và unexplored:** chỉ lấy câu có độ khó `L` hoặc `L − 1`; trong mỗi pool, câu độ khó `L` xếp trước, giữ thứ tự seed trong cùng nhóm.
- **Stretch (10%):** câu có độ khó `min(L + 1, 3)`, không còn điều kiện mastery ≥ 0.5.
- **Thiếu câu:** phần còn thiếu lấy từ toàn bộ câu quick, xếp theo khoảng cách `|difficulty − L|` tăng dần, nên bài test không bao giờ ngắn hơn khi để Tự động.
- **Open và challenge:** giữ ràng buộc thời gian và độ khó của từng slot như hiện tại; trong các ứng viên hợp lệ, ưu tiên câu có độ khó gần `L` nhất trước khi áp dụng thứ tự weak → unexplored → bất kỳ.

### Luyện topic
`startTopicPractice` sắp xếp câu của topic theo khoảng cách tới `L` (ổn định, giữ thứ tự gốc khi bằng nhau) trước khi lấy 8 câu. Khi Tự động thì giữ nguyên thứ tự hiện tại.

### Nối dây
`SessionService` đọc setting `difficulty` mỗi lần dựng plan (`overview`, `start`, `startTopicPractice`) và truyền `level` vào builder. Settings ghi setting qua repo như theme và ngôn ngữ.

### Lưu ý về nội dung
Ngân hàng câu hiện có 85 câu quick độ khó 1, 182 câu độ khó 2 và 34 câu độ khó 3. Với Staff, phần lớn bài test sẽ được lấp bằng câu độ khó 2 cho tới khi có thêm câu độ khó 3.

## 5. Test

- `src/app/lessons.test.ts`: đánh dấu và bỏ đánh dấu không trùng lặp; streak liên tiếp, đứt quãng, hôm nay chưa học; đếm theo ngày; tổng bỏ qua id không còn tồn tại; `readLearned` với dữ liệu sai dạng.
- `src/core/sessionBuilder.test.ts`: không có `level` thì kết quả giống hệt trước; mỗi level ưu tiên đúng độ khó; stretch đúng cấp; câu due vẫn có mặt; khi thiếu câu ở cấp đã chọn thì vẫn đủ thời lượng.
- `src/app/router.test.ts`: `#/guide` parse và `href` hai chiều.
- `src/app/backup.test.ts`: chấp nhận `lessons-learned` và `difficulty` hợp lệ, từ chối giá trị sai.
- Content: thiếu một bản ngôn ngữ của guide thì loader báo lỗi.

## 6. Chia việc

1. Độ khó: builder và test, sau đó setting, service, Settings và Today.
2. Streak bài học: hàm thuần và test, sau đó setting, LessonScreen và Progress.
3. Hướng dẫn: route, loader, màn hình, nội dung song ngữ.

Ba phần không phụ thuộc nhau, chỉ cùng sửa `strings.ts`, `backup.ts` và `App.tsx`.

## Bổ sung: chọn track cho bài test

Yêu cầu thêm sau khi duyệt spec: bài 30 phút đang trộn mọi nhóm, cần chọn riêng một track, kết hợp với độ khó đã có (ví dụ iOS + Mid).

- **Setting** `track` = `'all' | 'rn' | 'ios' | 'android'`, mặc định `all` (giữ nguyên hành vi hiện tại). Giá trị lạ đọc thành `all`. Có validator trong `KNOWN_SETTINGS`.
- **Track của một câu** = nhóm (`group`) của topic đầu tiên: `ios` → iOS, `android` → Android, mọi nhóm khác → React Native.
- **Lọc ở service:** `overview` và `start` lọc `content.items` theo track trước khi gọi `buildSession`. Builder không đổi. Câu đến hạn ôn thuộc track khác sẽ chờ tới bài dùng track của nó (hoặc `all`).
- **Không bù từ track khác:** nếu track ít câu, bài có thể ngắn hơn thời lượng đã chọn; iOS và Android chưa có challenge nên không có challenge. Today vẫn hiện thời gian ước tính thật như hiện nay.
- **Không đổi:** luyện topic (đã theo topic), lỗ hổng và hiểu sai trên Today (vẫn tính toàn bộ), streak Daily.
- **Settings:** mục "Phạm vi bài test" (Tất cả, React Native, iOS, Android) đặt trước mục độ khó, cùng kiểu radiogroup, có câu giải thích về bài ngắn hơn.
- **Today:** dòng cấp độ thành "Phạm vi: iOS · Cấp độ: Mid", bấm vào mở Cài đặt.
- **Không làm:** cấp độ Fresher (chưa có câu dưới Mid), chọn nhiều nhóm.
- **Test:** `track.test.ts` (validate, đọc, lọc theo nhóm), service (lưu track, bài chỉ chứa câu của track), backup (giữ track hợp lệ, từ chối giá trị lạ).
