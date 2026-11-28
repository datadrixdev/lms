// Datadrix LMS Client Scripts

document.addEventListener("DOMContentLoaded", () => {
  // Password Visibility Toggle
  initPasswordToggles();

  // Real-time password requirements verification
  initPasswordStrengthCheck();
});

function initPasswordToggles() {
  const toggleButtons = document.querySelectorAll(".password-toggle-btn");
  toggleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      const input = document.getElementById(targetId);
      if (!input) return;

      const icon = btn.querySelector("i");
      if (input.type === "password") {
        input.type = "text";
        if (icon) {
          icon.classList.remove("bi-eye");
          icon.classList.add("bi-eye-slash");
        }
      } else {
        input.type = "password";
        if (icon) {
          icon.classList.remove("bi-eye-slash");
          icon.classList.add("bi-eye");
        }
      }
    });
  });
}

function initPasswordStrengthCheck() {
  const newPasswordInput = document.getElementById("new_password");
  if (!newPasswordInput) return;

  const reqLength = document.getElementById("req-length");
  const reqUpper = document.getElementById("req-upper");
  const reqLower = document.getElementById("req-lower");
  const reqNumber = document.getElementById("req-number");
  const reqSpecial = document.getElementById("req-special");

  if (!reqLength || !reqUpper || !reqLower || !reqNumber || !reqSpecial) return;

  newPasswordInput.addEventListener("input", () => {
    const val = newPasswordInput.value;

    updateReqItem(reqLength, val.length >= 12);
    updateReqItem(reqUpper, /[A-Z]/.test(val));
    updateReqItem(reqLower, /[a-z]/.test(val));
    updateReqItem(reqNumber, /\d/.test(val));
    updateReqItem(reqSpecial, /[!@#$%^&*(),.?":{}|<>\-_=+[\];/]/.test(val));
  });
}

function updateReqItem(element, isMet) {
  const icon = element.querySelector("i");
  if (isMet) {
    element.classList.remove("unmet");
    element.classList.add("met");
    if (icon) {
      icon.className = "bi bi-check-circle-fill text-success";
    }
  } else {
    element.classList.remove("met");
    element.classList.add("unmet");
    if (icon) {
      icon.className = "bi bi-circle text-muted";
    }
  }
}
