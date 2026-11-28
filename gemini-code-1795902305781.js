export default {
  async fetch(request, env) {
    // 1. Cấu hình CORS để ứng dụng web (GitHub Pages, localhost...) gọi được API
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*", // Có thể thay "*" bằng domain cụ thể của bạn, vd: "https://username.github.io"
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, x-goog-api-key",
    };

    // Xử lý Preflight request (OPTIONS) từ trình duyệt
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    try {
      const url = new URL(request.url);

      // Kiểm tra trạng thái hoạt động nếu truy cập trực tiếp bằng trình duyệt
      if (url.pathname === "/" || url.pathname === "") {
        return new Response(
          JSON.stringify({
            status: "ok",
            message: "Gemini AI Proxy Worker is running!",
          }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // 2. Lấy API Key từ biến môi trường (ưu tiên) hoặc từ header client gửi lên
      const apiKey = env.GEMINI_API_KEY || request.headers.get("x-goog-api-key");

      if (!apiKey) {
        return new Response(
          JSON.stringify({
            error: "Thiếu GEMINI_API_KEY. Hãy cấu hình trong Settings -> Variables and Secrets của Worker.",
          }),
          {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // 3. Chuyển hướng đường dẫn sang Google Generative Language API
      // Ví dụ: https://ten-worker.ten-tai-khoan.workers.dev/v1beta/models/gemini-2.5-flash:generateContent
      // Sẽ trỏ tới: https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent
      const targetUrl = new URL(`https://generativelanguage.googleapis.com${url.pathname}${url.search}`);
      targetUrl.searchParams.set("key", apiKey);

      // Sao chép headers cần thiết
      const forwardHeaders = new Headers();
      const contentType = request.headers.get("Content-Type");
      if (contentType) {
        forwardHeaders.set("Content-Type", contentType);
      }

      // 4. Gửi request tới Google Gemini
      const geminiResponse = await fetch(targetUrl.toString(), {
        method: request.method,
        headers: forwardHeaders,
        body: request.method !== "GET" && request.method !== "HEAD" ? request.body : undefined,
      });

      // 5. Trả kết quả về cho ứng dụng web kèm CORS headers
      const responseHeaders = new Headers(geminiResponse.headers);
      Object.entries(corsHeaders).forEach(([key, value]) => {
        responseHeaders.set(key, value);
      });

      return new Response(geminiResponse.body, {
        status: geminiResponse.status,
        statusText: geminiResponse.statusText,