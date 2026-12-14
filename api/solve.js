
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { question } = req.body || {};

    if (!question || typeof question !== "string") {
      return res.status(400).json({
        error: "اكتب السؤال أولاً"
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "محرك الذكاء الاصطناعي غير مضبوط"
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
          model: "gpt-5.5",
          instructions:
            "أنت EL_sakr AI، مساعد ذكي. أجب عن الأسئلة بدقة ووضوح باللغة العربية، واشرح خطوات الحل عندما يكون ذلك مفيداً.",
          input: question
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "حدث خطأ في محرك الذكاء الاصطناعي"
      });
    }

    const answer = (data.output || [])
      .filter(item => item.type === "message")
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    return res.status(200).json({
      answer: answer || "لم يتم العثور على إجابة."
    });

  } catch (error) {
    return res.status(500).json({
      error: "حدث خطأ أثناء معالجة السؤال"
    });
  }
}
