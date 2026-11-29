# Gia Sư AI Toán 10 – CT GDPT 2018

Ứng dụng hỗ trợ dạy và học môn Toán lớp 10 theo Chương trình GDPT 2018, tích hợp soạn thảo công thức LaTeX (MathLive + MathJax), kết nối tới Gemini API thông qua Cloudflare Worker.

## Cấu trúc thư mục

- `index.html`: Giao diện web tĩnh, trình soạn thảo công thức, các chế độ hỗ trợ học tập, tạo đề luyện tập và lưu lịch sử trên trình duyệt.
- `config.js`: Cấu hình sẵn địa chỉ Cloudflare Worker (tùy chọn).
- `src/worker.js`: Mã nguồn Cloudflare Worker cung cấp `/api/health` và `/api/chat`.
- `wrangler.toml`: Cấu hình triển khai Cloudflare Worker.

## Triển khai Cloudflare Worker

1. Cài đặt Wrangler CLI và đăng nhập tài khoản Cloudflare:
   ```bash
   npx wrangler login
   ```
2. Thiết lập bí mật `GEMINI_API_KEY`:
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```
3. Triển khai Worker:
   ```bash
   npx wrangler deploy
   ```

## Triển khai giao diện web (GitHub Pages / Cloudflare Pages)

1. Tải toàn bộ thư mục lên repository GitHub.
2. Bật GitHub Pages (hoặc kết nối repo với Cloudflare Pages) để xuất bản `index.html`.
3. Điền URL Worker (dạng `https://ten-worker.ten-tai-khoan.workers.dev`) vào ô cấu hình trên trang hoặc trong `config.js`.
