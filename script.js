
const questionInput = document.getElementById("question");
const result = document.getElementById("result");
const answerBtn = document.getElementById("answerBtn");

function setQuestion(question) {
  questionInput.value = question;
}

function clearQuestion() {
  questionInput.value = "";
  result.textContent = "إجابتك ستظهر هنا...";
}

async function solveQuestion() {
  const question = questionInput.value.trim();

  if (!question) {
    result.textContent = "اكتب السؤال أولاً!";
    return;
  }

  answerBtn.disabled = true;
  answerBtn.textContent = "جاري التفكير...";

  try {
    const response = await fetch("/.netlify/functions/solve", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ question })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "حدث خطأ");
    }

    result.textContent = data.answer;

  } catch (error) {
    result.textContent = "تعذر الاتصال بالمحرك: " + error.message;
  } finally {
    answerBtn.disabled = false;
    answerBtn.textContent = "✨ احصل على الإجابة";
  }
}
