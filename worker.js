const DEFAULT_MODEL = "gemini-2.5-flash";

function corsHeaders(env) {
  const allowOrigin = env.ALLOWED_ORIGIN || "*";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
  };
}

function jsonResponse(payload, status = 200, env = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(env),
    },
  });
}

function mapGeminiError(httpStatus, geminiJson) {
  const rawMessage =
    geminiJson?.error?.message ||
    geminiJson?.message ||
    "Lỗi không xác định từ Gemini API.";
  const upperMsg = String(rawMessage).toUpperCase();

  if (httpStatus === 400) {
    if (upperMsg.includes("API_KEY_INVALID") || upperMsg.includes("API KEY NOT VALID")) {
      return { status: 401, code: "INVALID_KEY", detail: rawMessage };
    }
    return { status: 400, code: "BAD_REQUEST", detail: rawMessage };
  }
  if (httpStatus === 401 || upperMsg.includes("API_KEY_INVALID")) {
    return { status: 401, code: "INVALID_KEY", detail: rawMessage };
  }
  if (httpStatus === 403) {
    return { status: 403, code: "PERMISSION_DENIED", detail: rawMessage };
  }
  if (httpStatus === 404 || (upperMsg.includes("MODEL") && upperMsg.includes("NOT FOUND"))) {
    return { status: 404, code: "MODEL_NOT_FOUND", detail: rawMessage };
  }
  if (httpStatus === 429) {
    if (upperMsg.includes("QUOTA") || upperMsg.includes("EXCEEDED") || upperMsg.includes("BILLING")) {
      return { status: 429, code: "QUOTA_EXCEEDED", detail: rawMessage };
    }
    return { status: 429, code: "RATE_LIMITED", detail: rawMessage };
  }
  return {
    status: httpStatus >= 400 ? httpStatus : 502,
    code: "UNKNOWN",
    detail: rawMessage,
  };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(env) });
    }

    const url = new URL(request.url);
    const model = (env.GEMINI_MODEL || DEFAULT_MODEL).trim();

    if (url.pathname === "/api/health") {
      if (request.method !== "GET") {
        return jsonResponse({ code: "BAD_REQUEST", detail: "Chỉ hỗ trợ GET cho /api/health." }, 405, env);
      }
      if (!env.GEMINI_API_KEY) {
        return jsonResponse(
          { code: "CONFIG_MISSING", detail: "Thiếu biến bí mật GEMINI_API_KEY trên Worker." },
          500,
          env
        );
      }
      return jsonResponse({ ok: true, model }, 200, env);
    }

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return jsonResponse({ code: "BAD_REQUEST", detail: "Chỉ hỗ trợ POST cho /api/chat." }, 405, env);
      }
      if (!env.GEMINI_API_KEY) {
        return jsonResponse(
          { code: "CONFIG_MISSING", detail: "Thiếu biến bí mật GEMINI_API_KEY trên Worker." },
          500,
          env
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ code: "BAD_REQUEST", detail: "Body JSON không hợp lệ." }, 400, env);
      }

      const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
      if (!prompt) {
        return jsonResponse({ code: "BAD_REQUEST", detail: "Thiếu nội dung prompt." }, 400, env);
      }

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);

      try {
        const geminiRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
            },
          }),
        });

        const rawText = await geminiRes.text();
        let geminiJson = {};
        try {
          geminiJson = rawText ? JSON.parse(rawText) : {};
        } catch {
          geminiJson = { detail: rawText.slice(0, 500) };
        }

        if (!geminiRes.ok) {
          const mapped = mapGeminiError(geminiRes.status, geminiJson);
          return jsonResponse({ code: mapped.code, detail: mapped.detail }, mapped.status, env);
        }

        const answer =
          geminiJson?.candidates?.[0]?.content?.parts
            ?.map((p) => p?.text || "")
            .join("")
            .trim() || "";

        if (!answer) {
          return jsonResponse(
            { code: "UNKNOWN", detail: "Gemini không trả về văn bản phản hồi." },
            502,
            env
          );
        }

        return jsonResponse({ answer, model }, 200, env);
      } catch (err) {
        if (err?.name === "AbortError") {
          return jsonResponse(
            { code: "TIMEOUT", detail: "Gemini phản hồi quá thời gian cho phép (45s)." },
            504,
            env
          );
        }
        return jsonResponse(
          { code: "NETWORK", detail: err?.message || "Lỗi kết nối tới Gemini API." },
          502,
          env
        );
      } finally {
        clearTimeout(timeoutId);
      }
    }

    return jsonResponse({ code: "BAD_REQUEST", detail: "Endpoint không tồn tại." }, 404, env);
  },
};
