# GIA SƯ AI TOÁN 10 – GITHUB PAGES + CLOUDFLARE WORKER

## 1. Kiến trúc bảo mật
- GitHub Pages chỉ chứa giao diện HTML/CSS/JS và URL Worker.
- Gemini API Key chỉ lưu ở Cloudflare Worker Secret `GEMINI_API_KEY`.
- Không dán API Key vào `index.html`, `config.js`, GitHub Actions, README hoặc mã nguồn công khai.
- Học sinh không cần biết hoặc nhập API Key.

## 2. Triển khai máy chủ AI (Cloudflare Worker)
1. Tạo tài khoản Cloudflare và mở **Workers & Pages**.
2. Chọn **Create Worker**, đặt tên `gia-su-ai-toan10`.
3. Mở Worker > **Edit code**, thay nội dung bằng `worker/src/index.js` trong gói này; hoặc dùng Wrangler theo hướng dẫn bên dưới.
4. Trong Worker > **Settings > Variables and Secrets**, thêm Secret:
   - Name: `GEMINI_API_KEY`
   - Value: API Key tạo từ Google AI Studio.
   Chọn loại **Secret**, không chọn biến văn bản thường. Không gửi khóa cho học sinh.
5. Trong Variables, đặt `GEMINI_MODEL` = `gemini-2.5-flash` (có thể thay bằng model đang được cấp cho tài khoản Google AI Studio).
6. Đặt `ALLOWED_ORIGIN` thành origin GitHub Pages, ví dụ `https://TEN_TAI_KHOAN.github.io`. Nếu dùng URL dự án dạng `/TEN_REPO/`, origin vẫn chỉ là `https://TEN_TAI_KHOAN.github.io`, không thêm đường dẫn.
7. Deploy Worker. Ghi lại URL dạng `https://gia-su-ai-toan10.<subdomain>.workers.dev`.

### Cách dùng Wrangler (tùy chọn)
Cài Node.js và Wrangler, đăng nhập Cloudflare:
```bash
npm install -g wrangler
cd worker
wrangler login
wrangler secret put GEMINI_API_KEY
# Dán khóa khi được hỏi; không ghi khóa vào lệnh hoặc file.
wrangler deploy
```
Các biến model/origin có thể chỉnh trong `worker/wrangler.toml`. Sau khi thay `ALLOWED_ORIGIN`, deploy lại.

## 3. Cấu hình giao diện
Mở `config.js`, thay:
```js
WORKER_URL: "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev"
```
bằng URL Worker thật. Đây chỉ là địa chỉ máy chủ, không phải khóa bí mật.

## 4. Đẩy giao diện lên GitHub Pages
1. Tạo repository mới trên GitHub. Có thể đặt Public.
2. Upload `index.html` và `config.js` ở thư mục gốc repository. Không cần upload thư mục `worker` lên GitHub Pages; có thể giữ trong repo để quản lý mã nguồn Worker nhưng không chứa API Key.
3. Vào **Settings > Pages**.
4. Ở **Build and deployment**, chọn **Deploy from a branch**.
5. Chọn branch `main`, folder `/(root)`, nhấn Save.
6. Chờ GitHub Pages cấp URL, mở trang và kiểm tra.
7. Nếu Worker báo `ORIGIN_BLOCKED`, cập nhật `ALLOWED_ORIGIN` đúng origin GitHub Pages trong Worker.

## 5. Kiểm tra
- Bấm **Kiểm tra kết nối AI**: nếu thành công sẽ hiển thị model đang dùng.
- Thử gửi một câu hỏi ngắn.
- Các mã lỗi trả về có hướng dẫn: `CONFIG_MISSING`, `INVALID_KEY`, `PERMISSION_DENIED`, `MODEL_NOT_FOUND`, `QUOTA_EXCEEDED`, `RATE_LIMITED`, `TIMEOUT`, `ORIGIN_BLOCKED`...
- Trình soạn thảo công thức dùng MathLive để nhập cấu trúc toán học, MathJax để xem trước/hiển thị. Có thể dùng LaTeX tương thích MathType; đây không phải phần mềm MathType bản quyền và không xuất file `.docx` trực tiếp.

## 6. Lưu ý quan trọng về chống lạm dụng
- Không có cách bảo đảm tuyệt đối “không bị khóa API” khi cung cấp AI công khai. Proxy giữ kín khóa nhưng không tự tạo thêm quota.
- Đặt giới hạn ngân sách/quota và theo dõi mức dùng tại Google AI Studio/Google Cloud.
- Giới hạn origin chỉ ngăn website khác gọi trực tiếp từ trình duyệt; nó không phải xác thực người dùng và không ngăn được script giả mạo Origin.
- Trước khi phát rộng cho học sinh, nên bổ sung xác thực/mã lớp hoặc mã truy cập, giới hạn lượt theo tài khoản/IP bằng Cloudflare Rate Limiting/WAF và theo dõi chi phí. Không chia sẻ một khóa API cho cả lớp ở phía trình duyệt.
- Nếu gặp 429, kiểm tra quota/rate limit của dự án Google; không tăng tốc độ retry vô hạn. Worker chỉ retry giới hạn tối đa 3 lần cho 429/5xx.
- Model Gemini khả dụng, quota và giá thay đổi theo tài khoản/khu vực; kiểm tra model trong Google AI Studio. Mặc định `gemini-2.5-flash` là cấu hình khởi đầu, có thể đổi bằng biến `GEMINI_MODEL`.

## 7. Cấu trúc gói
```text
GiaSu_AI_Toan10_GitHub_Cloudflare/
  index.html
  config.js
  README.md
  .gitignore
  worker/
    wrangler.toml
    src/index.js
```
