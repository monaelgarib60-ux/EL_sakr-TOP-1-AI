
exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*"
  };

  const reply = (statusCode, data) => ({
    statusCode,
    headers,
    body: JSON.stringify(data)
  });

  if (event.httpMethod === "OPTIONS") {
    return reply(200, { ok: true });
  }

  if (event.httpMethod !== "POST") {
    return reply(405, { error: "طريقة الطلب غير مسموحة" });
  }

  try {
    let body;

    try {
      body = JSON.parse(event.body || "{}");
    } catch {
      return reply(400, { error: "بيانات السؤال غير صحيحة" });
    }

    const question = body.question;

    if (typeof question !== "string" || !question.trim()) {
      return reply(400, { error: "اكتب السؤال أولاً" });
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return reply(500, {
        error: "مفتاح OPENAI_API_KEY غير مضبوط في Netlify"
      });
    }

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          input: question.trim()
        })
      }
    );

    const raw = await response.text();

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return reply(502, {
        error: "محرك الذكاء الاصطناعي أرسل استجابة غير مفهومة"
      });
    }

    if (!response.ok) {
      return reply(response.status, {
        error: data.error?.message || "فشل الاتصال بمحرك الذكاء الاصطناعي"
      });
    }

    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    if (!answer) {
      return reply(502, {
        error: "لم يتم العثور على إجابة في رد المحرك"
      });
    }

    return reply(200, { answer });

  } catch (error) {
    console.error("Solve function error:", error);

    return reply(500, {
      error: "حدث خطأ داخلي أثناء معالجة السؤال"
    });
  }
};
