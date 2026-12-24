# SMARTRIVIA Lab V6.11 — News Editor & Publishing Workspace

V6.11 extends the existing V6.1.0 News feature, without adding public navigation menus or altering the 4 original News records. This editor is a **local authoring tool**, not a web account/admin system, not a private CMS, and not an automatically authenticated GitHub publisher.

## Đăng tin nhanh (quy trình 4 bước)

1. Sau khi cập nhật V6.11, mở địa chỉ: `https://smartlabanalytics.github.io/smartlab-research/management/news-editor.html`. Công cụ tự đọc CSV mới nhất trên website. Hoặc giải nén bản FULL trên máy, mở `management/news-editor.html` bằng trình duyệt và chọn **Mở CSV trên máy** → `data/news.csv` hiện hành.
2. Dán thông báo/email acceptance hoặc bài viết gốc. Bấm **Tạo bản nháp tự động**. Công cụ nhận diện dạng thông báo, phân loại 7 chuyên mục và tạo nháp song ngữ theo mẫu đối với acceptance hội nghị tiếng Anh có tiêu đề bài và tên hội nghị nhận diện được. Bấm **Dùng ví dụ WCSC 2027** để thử — không tự đăng bài ví dụ. Các thông báo khác giữ văn bản nguồn; hoàn thiện bản dịch bằng AI hoặc thủ công.
3. Kiểm tra nội dung EN/VI ở biểu mẫu và phần xem trước. Chọn ngày đăng thật (ngày hội nghị không phải ngày đăng), bổ sung URL minh chứng và ảnh được phép sử dụng (tùy chọn), mô tả ảnh song ngữ; chọn **Đã duyệt để xuất bản** và xác nhận đã rà soát. Bấm **Lưu vào kho làm việc**. Bản nháp chỉ được lưu trong bộ nhớ phiên, chưa đăng lên website.
4. Bấm **Tải ZIP cập nhật News**. Nếu công cụ đang chạy trên web, nó kiểm tra CSV hiện tại chưa đổi kể từ lúc tải; nếu có thay đổi, xuất gói công khai bị chặn để tránh ghi đè bài của người khác. Giải nén ZIP, copy đúng đường dẫn `data/news.csv` và `assets/news/...` vào repository. Commit qua GitHub; chờ GitHub Pages deploy rồi xem trang News và Latest updates. Nếu không có ảnh mới, có thể tải riêng CSV.

## AI News Import

V6.11 không sử dụng API key công khai hoặc dịch vụ AI bên thứ ba trong JavaScript. Hai chế độ:

- **Tạo bản nháp tự động:** xử lý quy tắc cục bộ. Nhận diện từ khóa, tiêu đề bài báo trích dẫn, tên hội nghị, ngày và địa điểm trong dạng thông báo acceptance quen thuộc; giữ đúng trạng thái accepted for presentation, không biến thành đã xuất bản Scopus. Bỏ các khối News 1/News 2 hoàn toàn trùng; tin khác nhau phải nhập từng bài. Không suy diễn ngày đăng và nguồn.
- **Biên tập AI linh hoạt:** bấm **Sao chép prompt AI** → **Mở ChatGPT** → dán prompt → sao chép JSON trả về → mở **Nhập kết quả JSON từ AI** → dán JSON → **Điền kết quả vào bài**. JSON chỉ chứa trường nội dung được cho phép; không thực thi code hoặc ghi trực tiếp lên website. Soát lại dữ kiện và bản dịch trước khi lưu. Nếu clipboard bị từ chối, giao diện mở prompt để sao chép thủ công.
- Không cho vào thông báo AI các địa chỉ email cá nhân, mã truy cập, nội dung bình duyệt bí mật hoặc thông tin nhạy cảm. Ở chế độ cục bộ, công cụ không gửi nội dung raw đến dịch vụ AI nào; khi anh chủ động dán vào ChatGPT thì đó là thao tác riêng.
- AI chưa tự dịch hoặc gọi API trong background. Nếu muốn AI một-click qua API và đăng GitHub trực tiếp, cần backend/connector xác thực riêng; không đưa secret hay personal access token vào mã nguồn tĩnh.

## Lưu phiên, sửa và kiểm soát trùng

- Kho News cho phép tìm kiếm theo tiêu đề, ID và chuyên mục, mở sửa hoặc xóa bài. ID bài đã lưu được giữ ổn định để tránh hỏng đường dẫn chia sẻ.
- Kiểm tra trùng theo ID, tiêu đề chuẩn hóa hoặc nội dung trùng, và trường hợp cùng paper + hội nghị nhận diện được. Vẫn cần biên tập viên xác định các bài gần giống về ý nghĩa.
- Không xuất khi biểu mẫu có thay đổi chưa lưu; bấm lưu trước. Chọn **Lưu phiên làm việc riêng (JSON)** để lưu mọi bản nháp, dữ liệu gốc, thay đổi đang sửa và ảnh mới. **Không upload JSON lên repository**: JSON có thể chứa nội dung riêng tư, bản nháp và ảnh. Dùng **Mở phiên làm việc JSON** để tiếp tục.
- Mới tải ZIP không đồng nghĩa đã đăng tin. Mọi thay đổi chỉ công khai sau khi người có quyền repo commit và GitHub Pages deploy.
- ZIP chứa CSV đầy đủ đã duyệt và ảnh mới đang được tham chiếu; không đưa các bài nháp mới vào CSV công khai. Nếu CSV nguồn đã có draft, chúng được giữ nguyên khi vẫn là draft; đây vốn là dữ liệu công khai. Nếu chuyển một bài đã xuất bản sang nháp, công cụ hỏi xác nhận và bỏ bài khỏi bản xuất công khai. File ảnh cũ trên repo không tự xóa.
- Chỉ dùng ảnh có quyền công bố, tối đa 8 MB/file, PNG/JPG/WebP/AVIF (kiểm tra chữ ký định dạng cơ bản). Preview ảnh là minh chứng thật do biên tập viên cung cấp, không tạo ảnh tự động. 
- Nếu chạy web, xuất bản bị chặn khi CSV trực tuyến đã thay đổi hoặc không thể kiểm tra nguồn. Lưu JSON, tải CSV mới và đối chiếu các thay đổi để không làm mất bài người khác. Khi mở editor offline bằng file://, không thể kiểm tra phiên bản live; phải lấy CSV mới nhất trước khi chỉnh.

## Cấu trúc chuyên mục (giữ nguyên V6.1.0)

| Category | Tiếng Việt |
|---|---|
| research-highlights | Điểm nổi bật nghiên cứu |
| awards-recognition | Giải thưởng và ghi nhận |
| academic-engagement | Kết nối học thuật |
| partnerships | Hợp tác |
| member-achievements | Thành tích thành viên |
| research-innovation | Nghiên cứu và đổi mới |
| events-announcements | Sự kiện và thông báo |

CSV vẫn dùng 17 cột chuẩn: id, date, category, title_en, title_vi, summary_en, summary_vi, body_en, body_vi, image, image_alt_en, image_alt_vi, source_url, source_label_en, source_label_vi, featured, status. Đọc thêm `NEWS_EDITOR_GUIDE.md` của V6.1.0 nếu chỉnh CSV trực tiếp.

## Lưu ý kiểm chứng học thuật

Mỗi bài phải giữ đúng tình trạng thực tế. Ví dụ WCSC 2027 do người dùng cung cấp là chấp nhận **trình bày**, chưa phải xác nhận bài đã xuất bản hoặc lập chỉ mục Scopus. Kỷ yếu dự kiến nên ghi là planned/expected theo thông báo, không khẳng định đã được xuất bản. Bản V6.11 giữ nguyên 4 bài News hiện hành và chỉ đưa WCSC vào nút ví dụ, chờ anh bổ sung ngày đăng và minh chứng.
