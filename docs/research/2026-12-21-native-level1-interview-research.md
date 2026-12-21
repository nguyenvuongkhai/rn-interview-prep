# Câu phỏng vấn iOS và Android mức cơ bản (level 1): kết luận nghiên cứu

Ngày: 2026-12-21. Mục đích: viết thêm câu level 1 cho track iOS và Android, vì mỗi track chỉ có 6 câu level 1 nên bài iOS + Mid hay Android + Mid phải lấy thêm câu level 2.

## Cách làm
- Tìm 4 nhóm từ khoá: câu phỏng vấn junior iOS (Swift, SwiftUI), junior Android (Kotlin, Compose), Swift concurrency mức cơ bản, Kotlin coroutines mức cơ bản.
- Nguồn chủ yếu là bộ câu hỏi cộng đồng và câu ứng viên kể lại (Glassdoor). Đây là tín hiệu về chủ đề hay gặp, không phải giáo trình chính thức. Đáp án trong app được viết lại theo hành vi chuẩn của ngôn ngữ, không chép từ nguồn.
- Một nguồn có đáp án sai (nói `await` gây deadlock). App biến đúng lỗi đó thành một lựa chọn sai có giải thích.

## Kết luận
- **Nền tảng ngôn ngữ được hỏi nhiều nhất:** `let`/`var` và `val`/`var`, optional và null safety (unwrap, `!!`, ép unwrap gây crash), value type và reference type, chọn collection (Array và Set).
- **UI khai báo ở mức nhập môn:** state làm UI cập nhật (`@State`, `mutableStateOf`), danh sách (`List`/`Identifiable`, `LazyColumn`), thứ tự modifier, composable chỉ gọi được từ composable.
- **Concurrency cơ bản:** khác nhau giữa *suspend* và *block* là câu hay gặp nhất ở cả hai nền tảng; gọi hàm async/suspend từ code đồng bộ; `launch` và `async`; `withContext`; không dùng `Thread.sleep` trong code async.
- **Ở mức junior hiếm khi hỏi sâu:** actor reentrancy, structured concurrency nâng cao, stability của Compose. Các phần này giữ ở level 2–3.

## Từ phỏng vấn ở công ty product
- Tìm riêng báo cáo phỏng vấn ở công ty tự làm sản phẩm. Kết quả mỏng: phần lớn vẫn là bộ câu tổng hợp, và các trang Glassdoor tìm được không cho biết rõ từng báo cáo thuộc công ty nào. Vì vậy các ý dưới đây ghi là "báo cáo ứng viên", không gắn với công ty cụ thể.
- **Câu hỏi nối tiếp về value type:** sau câu struct và class, người phỏng vấn hay hỏi chuyện gì xảy ra khi sửa một struct nằm trong mảng. Đã thêm câu `ios-swift` về sao chép phần tử struct.
- **Data class và project thật:** ứng viên Android kể bị hỏi vì sao dùng MVVM, Retrofit trong app của mình và xử lý trường của data class thế nào. Đã thêm câu `android-kotlin` về `copy`.
- **Chưa đưa vào quiz:** kể về project đã làm và vòng đời Android (lifecycle) xuất hiện nhiều nhưng không hợp dạng trắc nghiệm, và chưa có topic lifecycle trong track Android. Nên tự chuẩn bị phần kể project.

## Câu đã thêm
13 câu iOS (5 Swift, 4 SwiftUI, 4 concurrency) và 13 câu Android (5 Kotlin, 4 Compose, 4 coroutines), đều là trắc nghiệm level 1, song ngữ, mỗi lựa chọn sai có một hiểu sai đi kèm. Sau đợt này mỗi track có 19 câu level 1 (trước là 6).

## Nguồn
iOS:
- Hacking with Swift, Interview Questions: https://hackingwithswift.com/plus/interview-questions
- shobhakartiwari, iOS junior level interview questions (GitHub): https://awesome.ecosyste.ms/projects/github.com%2Fshobhakartiwari%2Fios_junior_level_interview_questions
- Glassdoor, Junior iOS Engineer interview questions: https://static.glassdoor.com.ar/Interview/junior-ios-engineer-interview-questions-SRCH_KO0,19_IP13.htm
- GoLinuxCloud, iOS Developer Interview Questions and Answers: https://www.golinuxcloud.com/ios-developer-interview-questions/
- Apple WWDC21, Meet async/await in Swift: https://developer.apple.com/wwdc21/10132
- Sheldon Wang, Concurrency & Async/Await (30 Q&A): https://sheldonwangrjt.github.io/interviews/foundation-concurrency
- Emerge Tools, Swift async/await, the full toolkit: https://www.emergetools.com/blog/posts/swift-async-await-the-full-toolkit

Android:
- InterviewBit, Jetpack Compose interview questions: https://www.interviewbit.com/jetpack-compose-interview-questions/
- MindOrks, Android Interview Questions (GitHub): https://github.com/mindorksopensource/android-interview-questions
- Glassdoor, Junior Android Developer interview questions: https://static-pc.glassdoor.fr/Interview/junior-android-developer-interview-questions-SRCH_KO0,24_IP71.htm
- ProAndroidDev, Modern Android Interview Questions: https://proandroiddev.com/modern-android-interview-questions-f2b9889102ee
- amangarg95, Kotlin coroutines interview questions (GitHub): https://github.com/amangarg95/kotlin-coroutines-interview-questions
- ProAndroidDev, Android Interview Series 2024 Part 5 (Kotlin Coroutines): https://proandroiddev.com/android-interview-series-2024-part-5-kotlin-coroutines-3dd1ae81c721

Báo cáo ứng viên và câu hỏi theo cấp độ (tìm cho phần công ty product):
- Glassdoor, Junior Android Developer interview questions (bản .com): https://www.glassdoor.com/Interview/junior-android-developer-interview-questions-SRCH_KO0,24_SDRD.htm
- Glassdoor, Android Developer interview experience (một công ty, trang không ghi rõ tên trong kết quả tìm): https://www.glassdoor.com/Interview/Android-Developer-Interview-Questions-E982483.htm
- Husayn Fakher, Preparing for a Junior Android Developer Interview: https://medium.com/@husayn.fakher/preparing-for-a-junior-android-developer-interview-key-technical-questions-and-answers-75887e021289
- We Work Worldwide, Swift / iOS Interview Questions by Level: https://weworkworldwide.com/swift-developer-interview-questions/
- MeetAssist, iOS and Swift questions from real interviews: https://meetassist.io/interview-questions/ios-swift
- Adaface, iOS interview questions: https://www.adaface.com/blog/ios-interview-questions/
