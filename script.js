
import { firebaseConfig } from "./firebase-config.js";

import {
  initializeApp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// عناصر الصفحة
const authModal = document.getElementById("authModal");
const openAuthBtn = document.getElementById("openAuthBtn");
const closeAuth = document.getElementById("closeAuth");
const authForm = document.getElementById("authForm");

const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authSubmit = document.getElementById("authSubmit");
const authMessage = document.getElementById("authMessage");

const showLogin = document.getElementById("showLogin");
const showRegister = document.getElementById("showRegister");

const userName = document.getElementById("userName");
const userAvatar = document.getElementById("userAvatar");
const userStatus = document.getElementById("userStatus");
const logoutBtn = document.getElementById("logoutBtn");

const languageBtn = document.getElementById("languageBtn");
const connectBtn = document.getElementById("connectBtn");

let authMode = "login";
let currentLanguage = "en";

// رسائل
function message(text, success = false) {
  if (!authMessage) return;

  authMessage.textContent = text;
  authMessage.style.color = success ? "#38e68b" : "#ff7070";
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = text;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

// فتح وإغلاق نافذة الحساب
function openModal() {
  if (!authModal) return;
  authModal.classList.add("active");
  message("");
}

function closeModal() {
  if (!authModal) return;
  authModal.classList.remove("active");
}

openAuthBtn?.addEventListener("click", openModal);
closeAuth?.addEventListener("click", closeModal);

authModal?.addEventListener("click", (event) => {
  if (event.target === authModal) {
    closeModal();
  }
});

// تغيير وضع تسجيل الدخول والتسجيل
function setAuthMode(mode) {
  authMode = mode;
  message("");

  const isRegister = mode === "register";

  if (authName) {
    authName.hidden = !isRegister;
    authName.required = isRegister;
  }

  const loginText = currentLanguage === "ar"
    ? "تسجيل الدخول"
    : "Login";

  const registerText = currentLanguage === "ar"
    ? "إنشاء حساب"
    : "Create Account";

  if (authSubmit) {
    authSubmit.textContent = isRegister ? registerText : loginText;
  }

  if (showLogin) {
    showLogin.classList.toggle("active", !isRegister);
  }

  if (showRegister) {
    showRegister.classList.toggle("active", isRegister);
  }
}

showLogin?.addEventListener("click", () => {
  setAuthMode("login");
});

showRegister?.addEventListener("click", () => {
  setAuthMode("register");
});

// التسجيل وتسجيل الدخول
authForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = authEmail?.value.trim();
  const password = authPassword?.value;
  const name = authName?.value.trim();

  if (!email || !password) {
    message(currentLanguage === "ar"
      ? "أدخل البريد الإلكتروني وكلمة المرور."
      : "Enter your email and password.");
    return;
  }

  if (authMode === "register" && !name) {
    message(currentLanguage === "ar"
      ? "أدخل اسمك."
      : "Enter your name.");
    return;
  }

  authSubmit.disabled = true;
  authSubmit.textContent = currentLanguage === "ar"
    ? "يرجى الانتظار..."
    : "Please wait...";

  try {
    if (authMode === "register") {
      const result = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      await updateProfile(result.user, {
        displayName: name
      });

      try {
        await setDoc(doc(db, "users", result.user.uid), {
          uid: result.user.uid,
          name: name,
          email: email,
          createdAt: serverTimestamp()
        });
      } catch (error) {
        console.error("Profile save error:", error);
        message(currentLanguage === "ar"
          ? "تم إنشاء الحساب، لكن تعذر حفظ بيانات الملف الشخصي."
          : "Account created, but profile data could not be saved.");
        return;
      }

      message(currentLanguage === "ar"
        ? "تم إنشاء الحساب بنجاح!"
        : "Account created successfully!", true);

    } else {
      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      message(currentLanguage === "ar"
        ? "تم تسجيل الدخول بنجاح!"
        : "Login successful!", true);
    }

    setTimeout(closeModal, 900);

  } catch (error) {
    console.error(error);

    const errors = {
      "auth/email-already-in-use": currentLanguage === "ar"
        ? "هذا البريد مسجل بالفعل."
        : "This email is already registered.",

      "auth/invalid-email": currentLanguage === "ar"
        ? "البريد الإلكتروني غير صحيح."
        : "Invalid email address.",

      "auth/weak-password": currentLanguage === "ar"
        ? "كلمة المرور ضعيفة. استخدم 6 أحرف على الأقل."
        : "Password is too weak. Use at least 6 characters.",

      "auth/invalid-credential": currentLanguage === "ar"
        ? "البريد أو كلمة المرور غير صحيحة."
        : "Incorrect email or password.",

      "auth/too-many-requests": currentLanguage === "ar"
        ? "محاولات كثيرة. حاول لاحقاً."
        : "Too many attempts. Try again later."
    };

    message(errors[error.code] ||
      (currentLanguage === "ar"
        ? "حدث خطأ. تحقق من الاتصال وحاول مجدداً."
        : "Something went wrong. Check your connection and try again."));
  } finally {
    authSubmit.disabled = false;
    setAuthMode(authMode);
  }
});

// مراقبة حالة المستخدم
onAuthStateChanged(auth, (user) => {
  if (user) {
    const name = user.displayName ||
      user.email?.split("@")[0] ||
      "User";

    if (userName) userName.textContent = name;
    if (userStatus) {
      userStatus.textContent = currentLanguage === "ar"
        ? "متصل"
        : "Online";
    }

    if (userAvatar) {
      userAvatar.textContent = name.charAt(0).toUpperCase();
    }

    if (openAuthBtn) openAuthBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = false;

  } else {
    if (userName) {
      userName.textContent = currentLanguage === "ar"
        ? "زائر"
        : "Guest User";
    }

    if (userStatus) {
      userStatus.textContent = currentLanguage === "ar"
        ? "غير متصل"
        : "Not connected";
    }

    if (userAvatar) userAvatar.textContent = "G";

    if (openAuthBtn) openAuthBtn.hidden = false;
    if (logoutBtn) logoutBtn.hidden = true;
  }
});

// تسجيل الخروج
logoutBtn?.addEventListener("click", async () => {
  try {
    await signOut(auth);
    closeModal();
    showToast(currentLanguage === "ar"
      ? "تم تسجيل الخروج."
      : "Logged out successfully.");
  } catch (error) {
    console.error(error);
    showToast("Logout failed.");
  }
});

// التنقل بين الأقسام
const content = document.getElementById("content");

const pages = {
  home: {
    en: "Welcome to DISCORD HUB",
    ar: "مرحباً بك في DISCORD HUB"
  },
  servers: {
    en: "Server Manager",
    ar: "إدارة السيرفرات"
  },
  bots: {
    en: "Bot Builder",
    ar: "صانع البوتات"
  },
  security: {
    en: "Security Center",
    ar: "مركز الحماية"
  },
  gaming: {
    en: "Gaming Arena",
    ar: "ساحة الألعاب"
  },
  analytics: {
    en: "Analytics",
    ar: "الإحصائيات"
  },
  templates: {
    en: "Template Library",
    ar: "مكتبة القوالب"
  }
};

function showPage(page) {
  if (!content) return;

  const selected = pages[page] || pages.home;
  const title = selected[currentLanguage];

  content.innerHTML = `
    <div class="page-heading">
      <h1>${title}</h1>
      <p>${currentLanguage === "ar"
        ? "اختر الأداة التي تريد استخدامها."
        : "Choose the tool you want to use."}</p>
    </div>
    <div class="page-content">
      <p>${currentLanguage === "ar"
        ? "سيتم إضافة وظائف هذا القسم في المرحلة القادمة."
        : "Features for this section will be added in the next stage."}</p>
    </div>
  `;

  document.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  document.getElementById("sidebar")?.classList.remove("open");
}

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

// زر القائمة
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");

menuToggle?.addEventListener("click", () => {
  sidebar?.classList.toggle("open");
});

// تغيير اللغة
function changeLanguage() {
  currentLanguage = currentLanguage === "en" ? "ar" : "en";

  document.documentElement.lang = currentLanguage;
  document.documentElement.dir =
    currentLanguage === "ar" ? "rtl" : "ltr";

  document.querySelectorAll("[data-en][data-ar]").forEach((element) => {
    element.textContent = element.dataset[currentLanguage];
  });

  if (languageBtn) {
    languageBtn.textContent =
      currentLanguage === "ar" ? "EN" : "AR";
  }

  setAuthMode(authMode);

  const activePage =
    document.querySelector("[data-page].active")?.dataset.page || "home";

  showPage(activePage);
}

languageBtn?.addEventListener("click", changeLanguage);

// اتصال Discord
connectBtn?.addEventListener("click", () => {
  showToast(currentLanguage === "ar"
    ? "ربط Discord يحتاج إعداد OAuth وخادماً آمناً."
    : "Discord connection requires OAuth setup and a secure backend.");
});

// البداية
setAuthMode("login");
showPage("home");
