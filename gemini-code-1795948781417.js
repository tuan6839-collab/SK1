const response = await fetch("https://ten-worker.ten-subdomain.workers.dev/api/gemini", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    model: "gemini-2.5-flash",
    payload: {
      contents: [
        {
          parts: [
            { text: "Nhận diện đề toán trong ảnh này" },
            // Nếu có ảnh/PDF base64 thì thêm inlineData vào đây
          ]
        }
      ]
    }
  })
});
const result = await response.json();