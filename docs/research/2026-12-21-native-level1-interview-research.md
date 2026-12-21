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

## Đợt 2 (2026-12-21): câu level 2–3 cho Senior và Staff

Mục đích: track iOS và Android mới có 12 câu level 2 và 3 câu level 3, nên bài Staff chủ yếu lấy câu level 2, và bài thứ hai trong ngày bị thiếu câu.

### Cách làm
- Tìm 4 nhóm từ khoá: câu phỏng vấn senior iOS (Swift 6, `Sendable`, actor isolation, copy-on-write), SwiftUI (identity, `@Observable` và `ObservableObject`), senior Android (Compose stability, `SupervisorJob`, `stateIn`, `SavedStateHandle`), Kotlin nâng cao (reified, variance, delegation, `shareIn`).
- Nguồn chủ yếu là bộ câu tổng hợp, blog và báo cáo ứng viên; dùng làm tín hiệu chủ đề. Đáp án được viết lại theo tài liệu chính thức (WWDC, tài liệu Android và kotlinx.coroutines), không chép từ nguồn.

### Kết luận
- **iOS, Swift 6 là nền bắt buộc ở vòng senior:** `Sendable` (khi nào `@unchecked Sendable` là dấu hiệu xấu), ranh giới `@MainActor`, region-based isolation, và cách migrate code cũ từng phần. Câu hỏi nối tiếp hay gặp: vì sao không gắn `@MainActor` cho mọi thứ.
- **iOS, các chủ đề kinh điển vẫn được hỏi:** copy-on-write, retain cycle trong closure, actor reentrancy, protocol có associated type.
- **SwiftUI:** view identity được nhắc là nguồn bug production phổ biến nhất; câu về `@Observable` xoáy vào chỗ migrate không hoàn toàn máy móc (`@State` khác `@StateObject` ở cách khởi tạo).
- **Android, Compose:** stability và strong skipping (thay đổi từ Kotlin 2.0.20), `remember` với key, side-effect API, `rememberSaveable` khác `SavedStateHandle`.
- **Android, coroutines và Flow:** `stateIn` với `WhileSubscribed`, `stateIn` khác `shareIn`, hot và cold flow, `SupervisorJob` chỉ cách ly con trực tiếp, `CoroutineExceptionHandler` chỉ ở coroutine gốc.
- **Kotlin:** `inline`/`reified`, variance (`List` khác `MutableList`), class delegation và property delegation.
- **Chưa đưa vào quiz:** chủ đề phụ thuộc phiên bản như `nonisolated(nonsending)` mặc định và isolated `deinit` (Swift 6.2), vì đáp án đổi theo cài đặt project.

### Câu đã thêm
- iOS: 12 câu nhanh (6 level 2, 6 level 3; 8 mcq, 4 spot-bug) và 2 câu open (`ios-swiftui-017` level 2 về identity, `ios-concurrency-017` level 3 về migrate Swift 6).
- Android: 13 câu nhanh (7 level 2, 6 level 3; 9 mcq, 4 spot-bug) và 2 câu open (`android-compose-017` level 2 về side-effect API, `android-coroutines-018` level 3 về structured concurrency và xử lý lỗi).
- Sau đợt này: iOS có 19/18/9 câu nhanh ở level 1/2/3, Android có 19/19/9.

### Nguồn
iOS:
- Stackademic, 12 questions senior iOS rounds ask in 2026: https://blog.stackademic.com/stop-preparing-for-2020-ios-interviews-these-12-questions-are-what-senior-rounds-ask-in-2026-c8f2a406d0da
- Dev Genius, Senior iOS interview question trends 2025: https://blog.devgenius.io/latest-senior-ios-interview-question-trends-2025-57516dfb389e
- techinterview.org, Swift and iOS Interview Questions (2025): https://www.techinterview.org/post/3233460869/swift-ios-interview-questions/
- swift-engineer, 100+ Interview Questions, Organized: https://swift-engineer.pages.dev/12-architecture-interview/interview-questions-100
- Apple WWDC21, Demystify SwiftUI: https://developer.apple.com/wwdc21/10022
- Apple WWDC23, Discover Observation in SwiftUI: https://developer.apple.com/videos/play/wwdc2023/10149
- Apple Developer Forums, `@Observable` extra initializations: https://developer.apple.com/forums/thread/775334

Android:
- GoLinuxCloud, Senior Android Developer Interview Questions: https://www.golinuxcloud.com/senior-android-developer-interview-questions/
- Dev Genius, Modern Android interview 2026: Compose internals and stability: https://blog.devgenius.io/cracking-the-modern-android-interview-2026-edition-jetpack-compose-internals-stability-36433070dd1f
- tauqir295, Compose stability and the Compose compiler: https://tauqir295.github.io/android-interview-prep/deep-dives/compose/stability-and-compose-compiler/
- Level Up Coding, Tricky Android interview questions (ViewModel state handling): https://levelup.gitconnected.com/tricky-android-interview-questions-viewmodel-state-handling-edition-a2f7a99c705f
- ProAndroidDev, The Android interview questions nobody could answer: https://proandroiddev.com/as-an-interviewer-i-asked-these-android-questions-can-you-answer-them-d623472568f7
- androidbytesensei, Senior Kotlin interview questions: https://androidbytesensei.gitbook.io/interview-preparation/interview-questions/senior-kotlin-interview-questions
- MindOrks, Android Interview Questions (GitHub): https://github.com/mindorksopensource/android-interview-questions
- Glassdoor, Senior Android Engineer interview questions: https://static.glassdoor.de/Interview/senior-android-engineer-interview-questions-SRCH_KO0,23_IP30.htm
