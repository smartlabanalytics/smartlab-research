# SMARTRIVIA Lab — Hướng dẫn quản lý News (V6.1.0)

Trang News dùng một nguồn dữ liệu: `data/news.csv`. Không cần tạo trang HTML mới cho mỗi bài, không cần tăng số mục menu.

## Thêm hoặc chỉnh sửa bài viết

1. Mở `data/news.csv` từ repository (GitHub hoặc Excel/Google Sheets trên máy).
2. Thêm một dòng mới ở cuối bảng. Giữ đúng tên và thứ tự các cột.
3. Điền nội dung tiếng Anh và tiếng Việt, ngày có thật và minh chứng/căn cứ.
4. Nếu có ảnh, lưu ảnh đã được phép công bố vào `assets/news/`, sau đó nhập đường dẫn tương đối. Không cần ảnh nếu bài chủ yếu là thông báo. Giữ ảnh dung lượng hợp lý (ưu tiên WebP hoặc JPG).
5. Chọn một trong bảy mã chuyên mục dưới đây. Đặt `status=published` khi bài được rà soát và duyệt.
6. Lưu CSV với UTF-8 (có hoặc không BOM). CSV có dấu phẩy/xuống dòng nên dùng công cụ bảng tính hoặc trình chỉnh sửa CSV, không tự nối bằng dấu phẩy.
7. Chạy `python tests/validate-news.py` để kiểm tra nội dung cấu trúc và đường dẫn file, sau đó commit lên GitHub. Trang News, khối ba tin gần nhất ở homepage, và Global Search tự đọc CSV.

## 7 mã chuyên mục

| category | English | Tiếng Việt |
|---|---|---|
| research-highlights | Research Highlights | Điểm nổi bật nghiên cứu |
| awards-recognition | Awards & Recognition | Giải thưởng và ghi nhận |
| academic-engagement | Academic Engagement | Kết nối học thuật |
| partnerships | Partnerships | Hợp tác |
| member-achievements | Member Achievements | Thành tích thành viên |
| research-innovation | Research & Innovation | Nghiên cứu và đổi mới |
| events-announcements | Events & Announcements | Sự kiện và thông báo |

## Trường dữ liệu

| Cột | Quy tắc |
|---|---|
| id | Mã duy nhất, chữ thường ASCII, số và gạch nối; không đổi sau khi xuất bản để không mất link bài. |
| date | `YYYY-MM-DD` khi biết chính xác, hoặc `YYYY` nếu minh chứng chỉ có năm; không suy diễn ngày. Dùng ngày liên quan đến tin tức và mô tả rõ nếu là kế hoạch. |
| category | Một mã trong 7 nhóm ở trên. |
| title_en, title_vi | Tiêu đề tiếng Anh và tiếng Việt; ngắn và có thông tin. |
| summary_en, summary_vi | Tóm tắt 1–2 câu, dùng cho thẻ homepage/News. |
| body_en, body_vi | Nội dung đầy đủ dạng văn bản. Tách đoạn bằng một dòng trống. Không nhập HTML. |
| image | Không bắt buộc; ảnh tương đối dưới assets/ (WebP, JPG, JPEG, PNG hoặc AVIF). |
| image_alt_en, image_alt_vi | Mô tả ảnh cho cả hai ngôn ngữ; bắt buộc khi có ảnh. |
| source_url | Link minh chứng, DOI, trang nguồn hội nghị/tạp chí hoặc trang nội bộ có thật. Chỉ HTTP(S) hoặc đường dẫn trong repo. |
| source_label_en, source_label_vi | Tên liên kết minh chứng, hai ngôn ngữ. |
| featured | `yes` hoặc `no`; ưu tiên tin có cùng ngày, không đẩy tin cũ lên trước tin mới. |
| status | `published` để hiển thị, `draft` để ẩn khỏi UI/tìm kiếm. |

**Lưu ý về công khai:** GitHub Pages là hosting tĩnh. Dòng draft vẫn tồn tại trong file CSV công khai nếu được commit; tính năng này chỉ ẩn khỏi giao diện, không phải kiểm soát truy cập. Không đưa draft bí mật, thông tin cá nhân nhạy cảm hoặc nội dung chưa được phép công bố vào repo. Soạn và duyệt chúng ngoài GitHub trước.

## Cách hoạt động

- Website giữ năm nhóm điều hướng chính. News có đúng một liên kết trong dropdown About/Giới thiệu.
- Trang chủ: khối Latest updates/Tin tức mới hiển thị tối đa 3 tin; có liên kết All news/Tất cả tin tức.
- Trang News: bảy chuyên mục chia sẻ cùng kho bài, có lọc, tìm kiếm bỏ dấu và chuyển ngôn ngữ.
- Bài viết có đường dẫn riêng dạng `news.html?article=<id>`. Copy link để chia sẻ; không phải tạo thêm một trang HTML.
- Bài mới/tin cũ sắp xếp theo ngày giảm dần. Với dữ liệu chỉ rõ năm, giao diện chỉ hiện năm; thứ tự các bài cùng năm không khẳng định ngày xuất bản. `featured=yes` ưu tiên khi ngày trùng.
- Cơ chế tải lại CSV và tìm kiếm dùng đúng trường `status=published`. Trường hợp chưa có tin thì hiển thị trạng thái trống, không có bản ghi giả.
- Preview ảnh là hình minh chứng thật; trên bài chi tiết ảnh được hiển thị đầy đủ và nguồn được đặt cạnh nội dung.

## Quy trình biên tập đề xuất

1. Người phụ trách chuyển tin đã xác nhận và ảnh được phép công bố về bộ phận điều hành Lab.
2. Biên tập song ngữ, kiểm tra tên, ngày, thành tích, DOI/link, vai trò cá nhân và tập thể.
3. Research Lead/đầu mối được uỷ quyền duyệt, nhân sự có quyền GitHub cập nhật CSV.
4. Kiểm tra link trực tiếp và các bộ lọc trên desktop/mobile sau khi GitHub Pages deploy.

Không ghi rằng một công trình là SCI/SSCI/Scopus/Q1 nếu chưa kiểm tra đúng tạp chí, năm và trạng thái xuất bản. Không diễn giải thứ hạng cá nhân thành thứ hạng của Lab.

## Dữ liệu ban đầu

Bốn bài lấy từ nguồn website hiện có: hai ghi nhận Top 2% (2025 và 2026), một ghi nhận Scholarly Index Public Beta (bốn nhóm lĩnh vực) và một thông báo lịch tuyển sinh Academy dự kiến 2027. Chưa tự chuyển các bản ghi công bố provisional/candidate thành bài công bố khoa học đã được duyệt. Năm chuyên mục còn lại sẵn sàng bổ sung khi có tin được duyệt.
