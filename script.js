
const questionInput = document.getElementById("question");
const result = document.getElementById("result");
const answerBtn = document.getElementById("answerBtn");
const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");

let selectedImage = null;

// اختيار سؤال جاهز
function setQuestion(question) {
  questionInput.value = question;
  questionInput.focus();
}

// مسح السؤال والصورة
function clearQuestion() {
  questionInput.value = "";
  imageInput.value = "";
  selectedImage = null;
  imagePreview.innerHTML = "";

  result.innerHTML = `
    <div class="robot">🤖</div>
    <p>إجابتك ستظهر هنا...</p>
    <small>EL_sakr AI جاهز لمساعدتك</small>
  `;
}

// معاينة الصورة
imageInput.addEventListener("change", function () {
  const file = this.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("من فضلك اختر صورة صحيحة");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert("حجم الصورة يجب ألا يتجاوز 5 ميجابايت");
    this.value = "";
    return;
  }

  selectedImage = file;

  const reader = new FileReader();

  reader.onload = function (event) {
    imagePreview.innerHTML = `
      <img src="${event.target.result}" alt="معاينة السؤال">
    `;
  };

  reader.readAsDataURL(file);
});

// إرسال السؤال لمحرك الذكاء الاصطناعي
async function solveQuestion() {
  const question = questionInput.value.trim();

  if (!question && !selectedImage) {
    result.textContent = "اكتب سؤالاً أو اختر صورة أولاً!";
    return;
  }

  answerBtn.disabled = true;
  answerBtn.textContent = "⏳ جاري التفكير...";

  result.textContent = "جاري تحليل السؤال وتجهيز الإجابة...";

  try {
    const formData = new FormData();

    formData.append("question", question);

    if (selectedImage) {
      formData.append("image", selectedImage);
    }

    const response = await fetch("/api/solve", {
      method: "POST",
      body: formData
    });

    if (!response.ok) {
      throw new Error("تعذر الاتصال بمحرك الذكاء الاصطناعي");
    }

    const data = await response.json();

    if (!data.answer) {
      throw new Error("لم يتم استلام إجابة");
    }

    result.textContent = data.answer;

  } catch (error) {
    result.textContent =
      "محرك الذكاء الاصطناعي غير متصل حالياً.\n" +
      "نحتاج إعداد Backend وربطه بخدمة ذكاء اصطناعي حتى تبدأ الأداة في الإجابة فعلياً.";
  } finally {
    answerBtn.disabled = false;
    answerBtn.textContent = "✨ احصل على الإجابة";
  }
}
