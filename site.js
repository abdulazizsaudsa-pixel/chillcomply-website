/* ChillComply website behaviour: language, menu, tabs, reveal, forms. No third-party scripts. */
(function () {
  "use strict";
  var CFG = window.CC_CONFIG || {};
  var root = document.documentElement;

  /* ---------- language ---------- */
  function lang() { return root.getAttribute("lang") === "ar" ? "ar" : "en"; }
  function setLang(l) {
    root.setAttribute("lang", l);
    root.setAttribute("dir", l === "ar" ? "rtl" : "ltr");
    try { localStorage.setItem("cc_lang", l); } catch (e) {}
    var t = document.body.getAttribute("data-title-" + l);
    if (t) document.title = t;
    document.querySelectorAll("[data-ph-en]").forEach(function (el) {
      el.setAttribute("placeholder", el.getAttribute("data-ph-" + l) || "");
    });
    document.querySelectorAll("[data-opt-en]").forEach(function (el) {
      el.textContent = el.getAttribute("data-opt-" + l) || "";
    });
    document.querySelectorAll("[data-aria-en]").forEach(function (el) {
      el.setAttribute("aria-label", el.getAttribute("data-aria-" + l) || "");
    });
  }
  document.querySelectorAll("[data-lang-toggle]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(lang() === "en" ? "ar" : "en"); });
  });
  setLang(lang());

  /* ---------- mobile menu ---------- */
  var menuBtn = document.querySelector(".menu-btn");
  var panel = document.getElementById("mobile-panel");
  if (menuBtn && panel) {
    menuBtn.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  /* ---------- tabs (product showcase) ---------- */
  document.querySelectorAll("[data-tabs]").forEach(function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll("[role=tab]"));
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute("aria-controls"));
        if (p) p.hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var rtl = lang() === "ar";
        var next = (e.key === "ArrowRight") !== rtl ? 1 : -1;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); select((i + next + tabs.length) % tabs.length, true); }
        if (e.key === "Home") { e.preventDefault(); select(0, true); }
        if (e.key === "End") { e.preventDefault(); select(tabs.length - 1, true); }
      });
    });
  });

  /* ---------- gentle reveal for sections below the first screen ---------- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-rv]")).filter(function (el) {
      return el.getBoundingClientRect().top > window.innerHeight * 0.9;
    });
    if (items.length) {
      root.classList.add("js");
      items.forEach(function (el) { el.classList.add("rv"); });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -8% 0px" });
      items.forEach(function (el) { io.observe(el); });
      setTimeout(function () { items.forEach(function (el) { el.classList.add("in"); }); }, 4000);
    }
  }

  /* ---------- forms ---------- */
  var MSG = {
    en: {
      required: "Please fill in this field.",
      email: "Please enter a valid email address, for example name@company.com.",
      choose: "Please choose an option.",
      tooLong: "This is too long.",
      fix: "Please check the highlighted fields.",
      sending: "Sending…",
      sent: "Thank you. Your request has been sent. We will reply by email.",
      mailto: "Your email app should now open with your message ready to send. If it did not open, send the text below to ",
      failed: "Sorry, the form could not be sent. Please try again, or email us at "
    },
    ar: {
      required: "يرجى تعبئة هذا الحقل.",
      email: "يرجى إدخال بريد إلكتروني صحيح، مثل name@company.com.",
      choose: "يرجى اختيار أحد الخيارات.",
      tooLong: "النص أطول من المسموح.",
      fix: "يرجى مراجعة الحقول المحددة.",
      sending: "جارٍ الإرسال…",
      sent: "شكرًا لك. تم إرسال طلبك، وسنرد عليك عبر البريد الإلكتروني.",
      mailto: "يُفترض أن يفتح تطبيق البريد لديك الآن والرسالة جاهزة للإرسال. إن لم يفتح، أرسل النص أدناه إلى ",
      failed: "تعذّر إرسال النموذج. يرجى المحاولة مرة أخرى أو مراسلتنا على "
    }
  };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function fieldOf(el) { return el.closest(".field"); }
  function setErr(el, text) {
    var f = fieldOf(el); if (!f) return;
    var e = f.querySelector(".err");
    f.classList.toggle("invalid", !!text);
    el.setAttribute("aria-invalid", text ? "true" : "false");
    if (e) e.textContent = text || "";
  }
  function check(el) {
    var m = MSG[lang()], v = (el.value || "").trim();
    if (el.type === "checkbox") return "";
    if (el.required && !v) return el.tagName === "SELECT" ? m.choose : m.required;
    if (v && el.type === "email" && !EMAIL_RE.test(v)) return m.email;
    if (el.maxLength > 0 && v.length > el.maxLength) return m.tooLong;
    return "";
  }

  document.querySelectorAll("form[data-cc-form]").forEach(function (form) {
    var status = form.querySelector(".status");
    var btn = form.querySelector("button[type=submit]");
    var inputs = Array.prototype.slice.call(form.querySelectorAll("input:not(.hp input),select,textarea"));
    inputs.forEach(function (el) {
      el.addEventListener("blur", function () { if (el.value) setErr(el, check(el)); });
      el.addEventListener("input", function () { if (fieldOf(el) && fieldOf(el).classList.contains("invalid")) setErr(el, check(el)); });
    });

    function show(kind, html) {
      status.hidden = false;
      status.className = "status " + kind;
      status.innerHTML = html;
      status.focus();
    }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var m = MSG[lang()];
      if (form.querySelector(".hp input").value) return; // bot trap: silently ignore
      var firstBad = null;
      inputs.forEach(function (el) { var msg = check(el); setErr(el, msg); if (msg && !firstBad) firstBad = el; });
      if (firstBad) { show("bad", esc(m.fix)); firstBad.focus(); return; }

      var data = {}, lines = [];
      inputs.forEach(function (el) {
        if (!el.name) return;
        var label = (fieldOf(el) && fieldOf(el).getAttribute("data-label")) || el.name;
        if (el.type === "checkbox") {
          if (!el.checked) return;
          data[el.name] = (data[el.name] ? data[el.name] + ", " : "") + el.value;
          return;
        }
        data[el.name] = el.value.trim();
      });
      Object.keys(data).forEach(function (k) {
        var el = form.querySelector('[name="' + k + '"]');
        var label = (el && fieldOf(el) && fieldOf(el).getAttribute("data-label")) || k;
        if (data[k]) lines.push(label + ": " + data[k]);
      });
      data.form = form.getAttribute("data-cc-form");
      data.language = lang();
      data.page = location.pathname;
      var subject = form.getAttribute("data-subject") || "ChillComply website enquiry";
      var to = CFG.contactEmail || "";

      if (CFG.formEndpoint) {
        btn.disabled = true; var old = btn.innerHTML; btn.textContent = m.sending;
        fetch(CFG.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(Object.assign({ _subject: subject }, data))
        }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          form.reset();
          show("ok", esc(m.sent));
        }).catch(function () {
          show("bad", esc(m.failed) + '<a href="mailto:' + esc(to) + '">' + esc(to) + "</a>");
        }).then(function () { btn.disabled = false; btn.innerHTML = old; });
        return;
      }
      // No form service configured: hand the message to the visitor's email app. Nothing is sent from this page.
      var body = lines.join("\n");
      var href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      show("ok", esc(m.mailto) + '<a href="' + esc(href) + '">' + esc(to) + "</a>.<pre>" + esc(body) + "</pre>");
      window.location.href = href;
    });
  });
})();
