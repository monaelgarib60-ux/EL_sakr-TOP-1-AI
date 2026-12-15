exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "الطريقة غير مسموحة. استخدم POST." }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "مفتاح GEMINI_API_KEY غير مضبوط في إعدادات Netlify.",
      }),
    };
  }

  let body;
  try {
    body = event.body ? JSON.parse(event.body) : {};
  } catch (err) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "صيغة البيانات المرسلة غير صالحة (JSON)." }),
    };
  }

  const question =
    typeof body.question === "string"
      ? body.question.trim()
      : typeof body.prompt === "string"
      ? body.prompt.trim()
      : typeof body.message === "string"
      ? body.message.trim()
      : "";

  const imageData = body.image || body.imageBase64 || body.file || null;

  if (!question && !imageData) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({
        error: "من فضلك اكتب سؤالًا أو أرفق صورة قبل الضغط على زر الإجابة.",
      }),
    };
  }

  const parts = [];

  if (question) {
    parts.push({ text: question });
  } else {
    parts.push({
      text: "اشرح محتوى الصورة وأجب عن أي سؤال ظاهر فيها باللغة العربية بوضوح ودقة.",
    });
  }

  if (imageData) {
    let base64Str = "";
    let mimeType =
      typeof body.mimeType === "string" && body.mimeType.trim()
        ? body.mimeType.trim()
        : typeof body.imageType === "string" && body.imageType.trim()
        ? body.imageType.trim()
        : "image/jpeg";

    if (typeof imageData === "string") {
      const dataUrlMatch = imageData.match(/^data:([^;]+);base64,(.+)$/s);
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1];
        base64Str = dataUrlMatch[2];
      } else {
        base64Str = imageData.replace(/\s+/g, "");
      }
    } else if (typeof imageData === "object") {
      base64Str =
        typeof imageData.base64 === "string"
          ? imageData.base64
          : typeof imageData.data === "string"
          ? imageData.data
          : "";
      if (typeof imageData.mimeType === "string" && imageData.mimeType.trim()) {
        mimeType = imageData.mimeType.trim();
      } else if (typeof imageData.type === "string" && imageData.type.trim()) {
        mimeType = imageData.type.trim();
      }
      const nestedMatch = base64Str.match(/^data:([^;]+);base64,(.+)$/s);
      if (nestedMatch) {
        mimeType = nestedMatch[1];
        base64Str = nestedMatch[2];
      } else {
        base64Str = base64Str.replace(/\s+/g, "");
      }
    }

    if (base64Str) {
      parts.push({
        inlineData: {
          mimeType,
          data: base64Str,
        },
      });
    }
  }

  const model = "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  try {
    const geminiResponse = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "أنت مساعد ذكي لمشروع EL_sakr TOP 1 AI. أجب باللغة العربية الفصحى الواضحة أو العربية المبسطة المفهومة بدقة ومنطق، ونظّم إجابتك بخطوات واضحة عند الحاجة.",
            },
          ],
        },
        contents: [
          {
            role: "user",
            parts,
          },
        ],
      }),
    });

    const rawText = await geminiResponse.text();
    let geminiData;
    try {
      geminiData = rawText ? JSON.parse(rawText) : {};
    } catch (parseErr) {
      return {
        statusCode: 502,
        headers,
