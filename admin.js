(function () {
  const C = window.ARC_CONFIG;
  if (C.supabaseUrl.startsWith("YOUR_") || !window.supabase) {
    document.querySelector(".admin .wrap").textContent = "Booking database is not connected yet. / قاعدة بيانات الحجز غير متصلة بعد.";
    return;
  }
  const db = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);

  const A = {
    en: {
      lang: "العربية", logout: "Log out", loginTitle: "Admin login", email: "Email", password: "Password", login: "Log in",
      loginErr: "Wrong email or password.", notAdmin: "This account is not allowed to see appointments.",
      title: "Appointments", show: "Show: ", fUpcoming: "Upcoming", fPending: "Waiting for confirmation", fAll: "All (latest 200)",
      refresh: "Refresh", empty: "No appointments here.", loadErr: "Could not load appointments.",
      confirm: "Confirm + WhatsApp", whatsapp: "WhatsApp", call: "Call", done: "Mark done", cancel: "Cancel", cancelAsk: "Cancel this appointment?",
      pending: "Pending", confirmed: "Confirmed", cancelled: "Cancelled", doneS: "Done",
      lower: "Lower-limb prosthesis", upper: "Upper-limb prosthesis", fitting: "Fitting / adjustment", repair: "Repair / follow-up", other: "Other / consultation"
    },
    ar: {
      lang: "English", logout: "تسجيل الخروج", loginTitle: "دخول الإدارة", email: "البريد الإلكتروني", password: "كلمة المرور", login: "دخول",
      loginErr: "البريد أو كلمة المرور غير صحيحة.", notAdmin: "هذا الحساب غير مسموح له برؤية المواعيد.",
      title: "المواعيد", show: "عرض: ", fUpcoming: "القادمة", fPending: "بانتظار التأكيد", fAll: "الكل (آخر 200)",
      refresh: "تحديث", empty: "لا توجد مواعيد هنا.", loadErr: "تعذّر تحميل المواعيد.",
      confirm: "تأكيد + واتساب", whatsapp: "واتساب", call: "اتصال", done: "تم", cancel: "إلغاء", cancelAsk: "هل تريد إلغاء هذا الموعد؟",
      pending: "قيد الانتظار", confirmed: "مؤكد", cancelled: "ملغى", doneS: "منتهي",
      lower: "طرف سفلي", upper: "طرف علوي", fitting: "تركيب / ضبط", repair: "صيانة / متابعة", other: "أخرى / استشارة"
    }
  };
  const MSG = {
    en: (b) => `Hello ${b.name}, your appointment at ARC Prosthetics & Mobility is confirmed for ${b.appt_date} at ${b.appt_time.slice(0, 5)}. If you need to change it, just reply here. Ahmad Rajeh`,
    ar: (b) => `مرحبًا ${b.name}، تم تأكيد موعدك في ARC للأطراف الصناعية يوم ${b.appt_date} الساعة ${b.appt_time.slice(0, 5)}. إذا احتجت إلى تغيير الموعد، أرسل لنا هنا. أحمد راجح`
  };

  let lang = "ar";
  try { const s = localStorage.getItem("arc-admin-lang"); if (s === "ar" || s === "en") lang = s; } catch (e) {}
  const $ = (s) => document.querySelector(s);
  const a = (k) => A[lang][k] || k;
  const statusLabel = { pending: "pending", confirmed: "confirmed", cancelled: "cancelled", done: "doneS" };

  function waNumber(phone) {
    let d = String(phone).replace(/\D/g, "");
    if (d.startsWith("00")) d = d.slice(2);
    else if (d.startsWith("0")) d = "963" + d.slice(1);
    return d;
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $("#langBtn").textContent = a("lang");
    document.querySelectorAll("[data-a]").forEach((el) => (el.textContent = a(el.dataset.a)));
  }

  function btn(label, cls, onClick, href) {
    const el = document.createElement(href ? "a" : "button");
    el.className = "btn " + cls;
    el.textContent = label;
    if (href) { el.href = href; if (href.startsWith("http")) { el.target = "_blank"; el.rel = "noopener"; } }
    else { el.type = "button"; el.addEventListener("click", onClick); }
    return el;
  }

  async function setStatus(id, status) {
    const { error } = await db.from("bookings").update({ status }).eq("id", id);
    if (error) alertMsg(a("loadErr"));
    await load();
  }
  function alertMsg(text) { const p = document.createElement("p"); p.className = "msg"; p.textContent = text; $("#list").prepend(p); }

  async function load() {
    const list = $("#list");
    const f = $("#filter").value;
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    let q = db.from("bookings").select("*");
    if (f === "upcoming") q = q.gte("appt_date", iso).in("status", ["pending", "confirmed"]).order("appt_date").order("appt_time");
    else if (f === "pending") q = q.eq("status", "pending").order("appt_date").order("appt_time");
    else q = q.order("appt_date", { ascending: false }).order("appt_time", { ascending: false }).limit(200);
    const { data, error } = await q;
    list.innerHTML = "";
    if (error) { alertMsg(a("loadErr")); return; }
    if (!data.length) { const p = document.createElement("p"); p.className = "muted"; p.textContent = a("empty"); list.append(p); return; }
    data.forEach((b) => {
      const row = document.createElement("article");
      row.className = "bk";
      const when = document.createElement("div");
      when.className = "when";
      when.textContent = `${b.appt_date}  ${b.appt_time.slice(0, 5)}`;
      const who = document.createElement("div");
      who.className = "who";
      const name = document.createElement("b"); name.textContent = b.name;
      const info = document.createElement("small");
      info.textContent = [b.phone, b.email, a(b.service), b.notes].filter(Boolean).join(" · ");
      who.append(name, info);
      const badge = document.createElement("span");
      badge.className = "badge " + b.status;
      badge.textContent = a(statusLabel[b.status]);
      const acts = document.createElement("div");
      acts.className = "acts";
      const num = waNumber(b.phone);
      const msg = (MSG[b.lang] || MSG.ar)(b);
      if (b.status === "pending") {
        acts.append(btn(a("confirm"), "green", async () => {
          window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
          await setStatus(b.id, "confirmed");
        }));
      }
      acts.append(btn(a("whatsapp"), "light", null, `https://wa.me/${num}`));
      acts.append(btn(a("call"), "light", null, `tel:+${num}`));
      if (b.status === "confirmed") acts.append(btn(a("done"), "light", () => setStatus(b.id, "done")));
      if (b.status === "pending" || b.status === "confirmed") {
        acts.append(btn(a("cancel"), "light", () => { if (confirm(a("cancelAsk"))) setStatus(b.id, "cancelled"); }));
      }
      row.append(when, who, badge, acts);
      list.append(row);
    });
  }

  async function showPanel() {
    const { data } = await db.auth.getSession();
    const signedIn = !!data.session;
    $("#loginBox").hidden = signedIn;
    $("#panel").hidden = !signedIn;
    $("#logoutBtn").hidden = !signedIn;
    if (signedIn) {
      const { data: ok } = await db.rpc("is_admin");
      if (!ok) { $("#panel").hidden = true; $("#loginBox").hidden = false; $("#loginMsg").textContent = a("notAdmin"); return; }
      load();
    }
  }

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#loginMsg").textContent = "";
    const { error } = await db.auth.signInWithPassword({ email: e.target.email.value.trim(), password: e.target.password.value });
    if (error) { $("#loginMsg").textContent = a("loginErr"); return; }
    showPanel();
  });
  $("#logoutBtn").addEventListener("click", async () => { await db.auth.signOut(); showPanel(); });
  $("#langBtn").addEventListener("click", () => {
    lang = lang === "ar" ? "en" : "ar";
    try { localStorage.setItem("arc-admin-lang", lang); } catch (e) {}
    applyLang();
    if (!$("#panel").hidden) load();
  });
  $("#filter").addEventListener("change", load);
  $("#refresh").addEventListener("click", load);
  applyLang();
  showPanel();
})();
