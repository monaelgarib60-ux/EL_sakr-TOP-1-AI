
exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*"
  };

  const send = (statusCode, data) => ({
    statusCode,
    headers,
    body: JSON.stringify(data)
  });

  if (event.httpMethod === "OPTIONS") {
    return send(200, { message: "OK" });
  }

  if (event.httpMethod !== "POST") {
    return send(405, { error: "Method not allowed" });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return send(500, {
        error: "مفتاح Gemini غير موجود في إعدادات Netlify."
      });
    }

    let body;

    try {
      body = JSON.parse(event.body || "{}");
    } catch {
      return send(400, { error: "بيانات الطلب غير صحيحة." });
    }

    const question = body.question;

    if (!question || typeof question !== "string" || !question.trim()) {
      return send(400, { error: "اكتب السؤال أولاً." });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model: "gemini-3.8-flash",
          input: question.trim()
        })
      }
    );

    const raw = await response.text();
    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      return send(502, {
        error: "استجابة Gemini غير مفهومة."
      });
    }

    if (!response.ok) {
      return send(response.status, {
        error: data.error?.message || "حدث خطأ أثناء الاتصال بـ Gemini."
      });
    }

    const answer = (data.steps || [])
      .filter(step => step.type === "model_output")
      .flatMap(step => step.content || [])
      .filter(item => item.type === "text")
      .map(item => item.text || "")
      .join("\n")
      .trim();

    if (!answer) {
      return send(502, {
        error: "Gemini لم يرجع إجابة نصية."
      });
    }

    return send(200, { answer });

  } catch (error) {
    return send(500, {
      error: "حدث خطأ في الخادم: " + error.message
    });
  }
};
