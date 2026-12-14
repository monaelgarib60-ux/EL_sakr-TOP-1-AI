
const questionInput = document.getElementById("question");
const result = document.getElementById("result");
const answerBtn = document.getElementById("answerBtn");

let selectedImage = null;

function setQuestion(question) {
  questionInput.value = question;
}

function clearQuestion() {
  questionInput.value = "";
  selectedImage = null;
  document.getElementById("imageInput").value = "";
  document.getElementById("imagePreview").innerHTML = "";
  result.textContent = "إجابتك ستظهر هنا...";
}

document.getElementById("imageInput").addEventListener("change", function () {
  const file = this.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("اختر صورة صحيحة");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert("حجم الصورة أكبر من 5 ميجابايت");
    return;
  }

  selectedImage = file;

  const reader = new FileReader();

  reader.onload = event => {
    document.getElementById("imagePreview").innerHTML =
      `<img src="${event.target.result}" alt="صورة السؤال">`;
  };

  reader.readAsDataURL(file);
});

async function solveQuestion() {
  const question = questionInput.value.trim();

  if (!question) {
    result.textContent = "اكتب السؤال أولاً!";
    return;
  }

  answerBtn.disabled = true;
  answerBtn.textContent = "جاري التفكير...";

  result.textContent = "جاري البحث عن الإجابة...";

  try {
    const response = await fetch("/api/solve", {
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
    result.textContent = error.message;
  } finally {
    answerBtn.disabled = false;
    answerBtn.textContent = "✨ احصل على الإجابة";
  }
}
