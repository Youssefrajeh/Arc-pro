(function () {
  const C = window.ARC_CONFIG;
  const T = window.ARC_TEXT;
  const configured = !C.supabaseUrl.startsWith("YOUR_");
  const db = configured && window.supabase ? window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey) : null;

  let lang = "ar";
  try { const saved = localStorage.getItem("arc-lang"); if (saved === "ar" || saved === "en") lang = saved; } catch (e) {}
  let selectedDate = null;
  let selectedTime = null;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const t = (k) => (T[lang] && T[lang][k]) || T.en[k] || k;
  const pad = (n) => String(n).padStart(2, "0");
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toMin = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  const waUrl = (text) => `https://wa.me/${C.phone.replace(/\D/g, "")}` + (text ? `?text=${encodeURIComponent(text)}` : "");

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $$("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    renderDays();
    if (selectedDate) loadSlots(selectedDate);
  }

  function setLinks() {
    $$(".wa-link").forEach((a) => (a.href = waUrl()));
    $$(".tel-link").forEach((a) => { a.href = `tel:${C.phone}`; a.textContent = C.phoneDisplay; });
    $$(".mail-link").forEach((a) => { a.href = `mailto:${C.email}`; a.textContent = C.email; });
    $$(".ig-link").forEach((a) => (a.href = C.instagram));
    $$(".fb-link").forEach((a) => (a.href = C.facebook));
    $("#year").textContent = new Date().getFullYear();
  }

  function openDays() {
    const out = [];
    const d = new Date(); d.setHours(0, 0, 0, 0);
    for (let i = 0; i <= C.daysAhead; i++) {
      const x = new Date(d); x.setDate(d.getDate() + i);
      if (C.openDays.includes(x.getDay())) out.push(x);
    }
    return out;
  }

  function renderDays() {
    const box = $("#days");
    const loc = lang === "ar" ? "ar-SY" : "en-GB";
    const wd = new Intl.DateTimeFormat(loc, { weekday: "short" });
    const md = new Intl.DateTimeFormat(loc, { day: "numeric" });
    const mo = new Intl.DateTimeFormat(loc, { month: "short" });
    box.innerHTML = "";
    openDays().forEach((d) => {
      const iso = isoDate(d);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "day";
      b.setAttribute("aria-pressed", String(iso === selectedDate));
      b.innerHTML = `<small></small><b></b><small></small>`;
      const [s1, bb, s2] = b.children;
      s1.textContent = wd.format(d); bb.textContent = md.format(d); s2.textContent = mo.format(d);
      b.addEventListener("click", () => {
        selectedDate = iso; selectedTime = null;
        $$(".day", box).forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", "true");
        loadSlots(iso);
      });
      box.appendChild(b);
    });
  }

  async function loadSlots(iso) {
    const box = $("#slots");
    box.innerHTML = `<p class="muted">${t("loading")}</p>`;
    let taken = [];
    if (db) {
      const { data, error } = await db.rpc("taken_slots", { d: iso });
      if (!error && data) taken = data.map((r) => (typeof r === "string" ? r : r.taken_slots || "").slice(0, 5));
    }
    if (iso !== selectedDate) return;
    const now = new Date();
    const isToday = iso === isoDate(now);
    const earliest = now.getHours() * 60 + now.getMinutes() + 60;
    const times = [];
    for (let m = toMin(C.openFrom); m + C.slotMinutes <= toMin(C.openUntil); m += C.slotMinutes) {
      if (isToday && m < earliest) continue;
      times.push(fromMin(m));
    }
    box.innerHTML = "";
    if (!times.length || times.every((x) => taken.includes(x))) {
      box.innerHTML = `<p class="muted">${t("noSlots")}</p>`;
      return;
    }
    times.forEach((tm) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slot";
      b.textContent = tm;
      b.disabled = taken.includes(tm);
      b.setAttribute("aria-pressed", String(tm === selectedTime));
      b.addEventListener("click", () => {
        selectedTime = tm;
        $$(".slot", box).forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", "true");
      });
      box.appendChild(b);
    });
  }

  async function submit(e) {
    e.preventDefault();
    const f = e.target;
    const msg = $("#formMsg");
    const v = {
      name: f.name.value.trim(),
      phone: f.phone.value.trim(),
      email: f.email.value.trim() || null,
      service: f.service.value,
      notes: f.notes.value.trim() || null,
    };
    msg.textContent = "";
    if (v.name.length < 2 || v.phone.replace(/\D/g, "").length < 6 || !selectedDate || !selectedTime) {
      msg.textContent = t("errFill");
      return;
    }
    const btn = $("#submitBtn");
    btn.disabled = true;
    const row = { ...v, appt_date: selectedDate, appt_time: selectedTime, lang };
    let error = null;
    if (db) ({ error } = await db.from("bookings").insert(row));
    btn.disabled = false;
    if (error) {
      if (error.code === "23505") { msg.textContent = t("errTaken"); loadSlots(selectedDate); }
      else msg.textContent = t("errGeneric");
      return;
    }
    const serviceLabel = f.service.options[f.service.selectedIndex].textContent;
    const text = `${t("waBooking")}\n${v.name}\n${v.phone}\n${serviceLabel}\n${selectedDate} ${selectedTime}`;
    $("#doneWa").href = waUrl(text);
    if (!db) window.open(waUrl(text), "_blank", "noopener");
    f.hidden = true;
    $("#done").hidden = false;
    $("#done").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  $("#langBtn").addEventListener("click", () => {
    lang = lang === "ar" ? "en" : "ar";
    try { localStorage.setItem("arc-lang", lang); } catch (e) {}
    applyLang();
  });
  $("#bookForm").addEventListener("submit", submit);
  setLinks();
  applyLang();
})();
