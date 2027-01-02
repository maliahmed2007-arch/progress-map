// App shell: bottom navigation, villa search, bottom sheet, install, offline and update notices.
(function () {
  const isMap = !!document.getElementById("map");
  let ar = false;
  try { ar = localStorage.getItem("progress_lang") === "ar"; } catch (e) {}
  const T = (a, e) => ar ? a : e;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  /* ---- messages ---- */
  function message(text, action, onAction, onClose) {
    document.querySelectorAll(".app-msg").forEach(x => x.remove());
    const m = document.createElement("div");
    m.className = "app-msg"; m.dir = ar ? "rtl" : "ltr"; m.setAttribute("role", "status");
    const s = document.createElement("span"); s.textContent = text; m.append(s);
    const btn = (label, fn) => { const b = document.createElement("button"); b.textContent = label;
      b.onclick = () => { m.remove(); if (fn) fn(); }; m.append(b); return b; };
    if (action) btn(action, onAction);
    btn("✕", onClose).setAttribute("aria-label", T("إغلاق", "Close"));
    document.body.append(m);
  }

  /* ---- navigation ---- */
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const nav = document.createElement("nav");
  nav.className = "app-nav"; nav.dir = ar ? "rtl" : "ltr";
  const isHome = () => isMap && location.hash === "#home";
  const link = (id, href, d, label) => `<a id="${id}" href="${href}">${icon(d)}${label}</a>`;
  nav.innerHTML =
    link("navHome", "index.html#home", "M4 11l8-7l8 7v9h-5v-6H9v6H4z", T("الرئيسية", "Home"))
    + link("navMap", "index.html#map", "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", T("الخريطة", "Map"))
    + link("navMat", "materials.html", "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5l8-4.5M12 12v9", T("المستودع", "Warehouse"))
    + `<button type="button" id="navUp" hidden>${icon("M12 16V4M7 9l5-5l5 5M4 16v4h16v-4")}${T("رفع", "Upload")}</button>`
    + `<button type="button" id="navInstall" hidden>${icon("M4 5h16v11H4zM9 20h6M12 8v5M9.5 10.5l2.5 2.5l2.5-2.5")}${T("تثبيت", "Install")}</button>`;
  const markNav = () => {
    const on = !isMap ? "navMat" : isHome() ? "navHome" : "navMap";
    nav.querySelectorAll("a").forEach(x => x.id === on ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"));
  };
  markNav();
  document.body.append(nav);

  /* ---- map page: bottom sheet + search ---- */
  if (isMap) {
    document.body.classList.add("app-map");
    const panel = document.getElementById("panel");
    const closeSheet = () => document.body.classList.remove("sheet");
    const openSheet = () => {
      if (!panel.querySelector(".app-x")) {
        const x = document.createElement("button");
        x.className = "app-x"; x.textContent = "✕"; x.setAttribute("aria-label", T("إغلاق", "Close"));
        x.onclick = closeSheet; panel.prepend(x);
      }
      document.body.classList.add("sheet");
    };
    const show = window.showDetails;
    let last = null;
    window.showDetails = slot => {
      const top = slot.b === last ? panel.scrollTop : 0;
      show(slot); openSheet(); panel.scrollTop = top; last = slot.b;
    };
    if (selected) openSheet();
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });

    const find = document.createElement("button");
    find.className = "btn"; find.id = "appFind"; find.textContent = T("بحث عن فيلا", "Find villa");
    document.getElementById("langBtn").before(find);
    find.onclick = () => {
      const v = prompt(T("رقم الفيلا (1 - 126)", "Villa number (1 - 126)"));
      if (v === null) return;
      const n = parseInt(v.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)), 10);
      if (!DATA[n]) { message(T("اكتب رقم من 1 إلى 126", "Enter a number from 1 to 126")); return; }
      selected = n; renderMap(); window.showDetails({b: n});
      const tile = document.querySelector(`#map .tile[data-b="${n}"]`);
      if (tile) tile.scrollIntoView({block: "center", inline: "center"});
    };

    // Inside an installed app a plain download is awkward: offer the share sheet (Save to Files, WhatsApp...).
    if (standalone && navigator.canShare) {
      const plain = window.downloadTaskEdits;
      window.downloadTaskEdits = () => {
        const body = JSON.stringify({map: TASK_EDIT_MAP, updated: new Date().toISOString(), edits: EDITS}, null, 2);
        const file = new File([body], TASK_EDITS_FILE, {type: "application/json"});
        if (!navigator.canShare({files: [file]})) return plain();
        navigator.share({files: [file]}).catch(e => { if (e.name !== "AbortError") plain(); });
      };
      document.getElementById("taskEditDlBtn").onclick = () => window.downloadTaskEdits();
    }
  }

  if (!isMap) {
    const lang = document.createElement("button");
    lang.id = "langBtn"; lang.textContent = "عربي / EN";
    lang.onclick = () => { store.set("progress_lang", ar ? "en" : "ar"); location.reload(); };
    document.getElementById("csv").after(lang);
  }

  /* ---- home: progress + warehouse together ---- */
  if (isMap) {
    const home = document.createElement("main");
    home.id = "appHome"; home.dir = ar ? "rtl" : "ltr";
    document.querySelector(".wrap").before(home);
    // Which approved task shows that a group's material is installed (same links as materials.html).
    const INSTALLED = {"Lighting fixtures": "3rd Fix", "Wiring devices": "3rd Fix Sockets", "Conduits & fittings": "Wall RF",
                       "Back boxes": "Wall RF", "Panel boards": "Termination Panel", "Earthing": "T&C"};
    const NAMES = {"Lighting fixtures": "وحدات الإنارة", "Wiring devices": "مفاتيح وبرايز", "Conduits & fittings": "مواسير ولوازمها",
                   "Back boxes": "علب خلفية", "Cables & wires": "كابلات وأسلاك", "Earthing": "تأريض", "Panel boards": "لوحات كهرباء"};
    // Cables & wires are installed in different stages, so the home page shows one row per stage (same item rules as materials.html).
    const PARTS = {"Cables & wires": [
      {name: T("سلك 2.5 مم", "Wire 2.5 mm²"), task: "Wiring FF", is: /\*2\.5mm2.*\bwire\b/i},
      {name: T("سلك 4 مم", "Wire 4 mm²"), task: "Wiring FF", is: /\*4mm2.*\bwire\b/i},
      {name: T("سلك 6 مم", "Wire 6 mm²"), task: "Wiring FF", is: /\*6mm2.*\bwire\b/i},
      {name: T("كابل التلفزيون RG6", "RG6 TV cable"), task: "TV Wiring", is: /RG6/i},
      {name: T("كابل رئيسي 4×25 مم", "Main cable 4×25 mm²"), task: "Cable", is: /4\*25mm2.*\bcable\b/i},
      {name: T("كابل 1×16 مم", "Cable 1×16 mm²"), task: "Cable", is: /1\*16mm2.*\bcable\b/i},
      {name: T("نحاس عاري 35 مم", "Bare copper 35 mm²"), task: "T&C", is: /bare copper/i}]};
    const doneIn = t => Object.values(DATA).filter(d => (d.extra && t in d.extra) ? d.extra[t] : d.tasks.some(x => x.name === t && x.t)).length;
    let groups = null, stockDate = "", failed = false;
    fetch("materials.html").then(r => r.text()).then(h => {
      const base = JSON.parse(h.match(/const BASE = (\{.*\});/)[1]);
      const fixed = JSON.parse(h.match(/const GROUP_VILLAS ?= ?(\{.*?\});/)[1]);
      const n = base.buildings; 
      groups = [...new Set(base.items.map(i => i.cat))].map(cat => {
        const items = base.items.filter(i => i.cat === cat && +i.per > 0 && !/out of scope/i.test(i.note || ""));
        const pct = items.reduce((s, i) => s + Math.min(100, ((+i.recv || 0) + (+i.old || 0)) / (i.per * n) * 100), 0) / (items.length || 1);
        const villas = list => list.map(i => Math.min(n, Math.floor(((+i.recv || 0) + (+i.old || 0)) / i.per)));
        const v = villas(items), rest = PARTS[cat] && PARTS[cat].map(() => []);
        if (rest) items.forEach(i => { const k = PARTS[cat].findIndex(x => x.is.test(i.item)); if (k >= 0) rest[k].push(i); else console.warn("No home row for", i.item); });
        const parts = rest && PARTS[cat].map((x, k) => ({cat, n, name: x.name, task: x.task, got: Math.min(...villas(rest[k])), blank: !rest[k].length}))
          .filter(x => !x.blank);
        return {cat, n, pct, got: fixed[cat] !== undefined ? fixed[cat] : (v.length ? Math.min(...v) : 0), blank: !v.length && !fixed[cat], parts};
      });
    }).catch(() => { failed = true; }).finally(() => { if (isHome()) draw(); });

    fetch("stock.json").then(r => r.json()).then(s => { stockDate = s.date; if (isHome()) draw(); }).catch(() => {});

    const bar = (p, c) => `<i class="h-bar"><i style="width:${Math.min(100, p)}%;background:${c}"></i></i>`;
    function draw() {
      const supply = groups ? Math.round(groups.reduce((a, g) => a + g.pct, 0) / groups.length * 10) / 10 : null;
      home.innerHTML = `
        <div class="h-top">
          <a href="#map"><b>${OVERALL.pct}%</b><span>${T("تقدم الكهرباء", "Electrical progress")}</span></a>
          <a href="materials.html"><b>${supply === null ? "–" : supply + "%"}</b><span>${T("توريد المواد", "Materials supplied")}</span></a>
        </div>
        <h2>${T("التقدم حسب المنطقة", "Progress by zone")}</h2>
        ${ZONES.map(z => { const s = zoneStats(z.id); return `<button type="button" class="h-row" data-zone="${z.id}">
          <span>${T("منطقة", "Zone")} ${z.id} <small>${T("فلل", "villas")} <bdi>${z.from}–${z.to}</bdi></small></span><b>${s.pct}%</b>${bar(s.pct, "#38bdf8")}</button>`; }).join("")}
        <h2>${T("المواد مقابل التركيب", "Materials against installation")}</h2>
        <p>${T("عدد الفلل اللي وصلت موادها، وعدد الفلل اللي اتركبت فيها حسب الـ RFIs المعتمدة.", "Villas supplied, and villas installed according to approved RFIs.")}</p>
        ${failed ? `<p>${T("تعذّر قراءة بيانات المواد.", "Could not read the materials data.")}</p>` : !groups ? `<p>…</p>` : groups.flatMap(g => g.parts && g.parts.length ? g.parts : [g]).map(g => {
          const t = g.task || INSTALLED[g.cat], d = t ? doneIn(t) : null, left = g.got - d;
          const note = g.blank ? T("الكميات لسه ماتسجلتش", "quantities not entered yet") : d === null ? T(`وصل ${g.got} من ${g.n}`, `${g.got} of ${g.n} supplied`)
            : T(`وصل ${g.got} · اتركب ${d}`, `${g.got} supplied · ${d} installed`);
          const tail = d === null || g.blank ? "" : left < 0 ? `<em class="bad">${T(`التركيب أكتر من المسجّل بـ ${-left}`, `${-left} more installed than recorded`)}</em>`
            : g.got >= g.n ? `<em>${T("التوريد مكتمل", "Fully supplied")}</em>`
            : `<em class="${left < 10 ? "bad" : ""}">${T(`يكفي ${left} فيلا كمان`, `enough for ${left} more`)}</em>`;
          return `<a class="h-row" href="materials.html#${encodeURIComponent(g.cat)}"><span>${g.name || (ar ? NAMES[g.cat] || esc(g.cat) : esc(g.cat))} <small>${note}</small></span>${tail}
            <i class="h-bar"><i style="width:${g.got / g.n * 100}%;background:#64748b"></i>${d === null ? "" : `<i style="width:${d / g.n * 100}%;background:#22c55e"></i>`}</i></a>`;
        }).join("")}
        <p class="h-key"><i style="background:#64748b"></i>${T("وصل", "Supplied")} <i style="background:#22c55e"></i>${T("اتركب", "Installed")}
          ${stockDate ? `· ${T("رصيد المستودع بتاريخ", "stock sheet of")} <bdi>${esc(stockDate)}</bdi>` : ""}</p>`;
      home.querySelectorAll("[data-zone]").forEach(x => x.onclick = () => {
        activeZone = +x.dataset.zone; renderZones(); renderMap(); location.hash = "map";
      });
    }
    const view = () => {
      const h = isHome();
      document.body.classList.toggle("home", h);
      if (h) { document.body.classList.remove("sheet"); draw(); }
      markNav(); scrollTo(0, 0);
    };
    addEventListener("hashchange", view);
    if (isHome()) view();
  }

  /* ---- upload the RFI log straight to the repository (the workflow then rebuilds the page) ----
     Owner only: the button is hidden until the repository owner signs in on this device with a GitHub key.
     Five quick taps on the page title open the sign-in. GitHub itself refuses anyone without write access. */
  const REPO = "maliahmed2007-arch/progress-map", BRANCH = "main", TOKEN = "wali_gh_token";
  const stampOf = h => (h.match(/log of [^<]*generated [\d-]+ [\d:]+/) || [""])[0];
  const liveStamp = async () => stampOf(await (await fetch("index.html", {cache: "no-cache"})).text());

  // Text files inside an .xlsx (zip) whose name matches; null when this browser cannot unpack it.
  async function unzip(buf, want) {
    if (typeof DecompressionStream === "undefined") return null;
    const v = new DataView(buf), dec = new TextDecoder(), out = {};
    let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return out;
    let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i > 0; i--) {
      const nl = v.getUint16(p + 28, true), name = dec.decode(new Uint8Array(buf, p + 46, nl));
      if (want.test(name)) {
        const at = v.getUint32(p + 42, true), size = v.getUint32(p + 20, true);
        const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
        let body = new Blob([new Uint8Array(buf, from, size)]);
        if (v.getUint16(p + 10, true) === 8) {
          let stream;
          try { stream = new DecompressionStream("deflate-raw"); } catch (x) { return null; }
          body = await new Response(body.stream().pipeThrough(stream)).blob();
        }
        out[name] = new DOMParser().parseFromString(await body.text(), "text/xml");
      }
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return out;
  }
  const tags = (n, t) => [...n.getElementsByTagNameNS("*", t)];
  async function sheetNames(buf) {
    const z = await unzip(buf, /^xl\/workbook\.xml$/);
    return z && (z["xl/workbook.xml"] ? tags(z["xl/workbook.xml"], "sheet").map(s => s.getAttribute("name")) : []);
  }

  /* Warehouse balance sheet: columns "رقم الصنف", "اسم الصنف", "الكمية المتوفرة". Returns null if it is not that sheet. */
  async function readStock(buf) {
    const z = await unzip(buf, /^xl\/(sharedStrings|worksheets\/[^/]+)\.xml$/);
    if (!z) throw Error(T("المتصفح ده قديم ومش بيقدر يقرا الشيت، حدّثه أو استخدم متصفح تاني", "This browser is too old to read the sheet. Update it or use another one"));
    const text = n => tags(n, "t").filter(t => t.parentNode.localName !== "rPh").map(t => t.textContent).join("");
    const shared = z["xl/sharedStrings.xml"] ? tags(z["xl/sharedStrings.xml"], "si").map(text) : [];
    const tidy = s => String(s).replace(/\s+/g, " ").trim();
    for (const name of Object.keys(z).filter(n => n.includes("worksheets/"))) {
      const rows = tags(z[name], "row").map(r => {
        const o = {};
        tags(r, "c").forEach(c => {
          const type = c.getAttribute("t"), val = tags(c, "v")[0];
          const s = type === "inlineStr" ? text(c) : !val ? "" : type === "s" ? shared[+val.textContent] || "" : val.textContent;
          if (s !== "") o[(c.getAttribute("r") || "").replace(/\d+/g, "")] = tidy(s);
        });
        return o;
      });
      const col = (r, label) => Object.keys(r).find(k => r[k] === label);
      const at = rows.findIndex(r => col(r, "رقم الصنف") && col(r, "الكمية المتوفرة"));
      if (at < 0) continue;
      const code = col(rows[at], "رقم الصنف"), qty = col(rows[at], "الكمية المتوفرة"), label = col(rows[at], "اسم الصنف");
      const stock = {}, seen = new Set(); let sum = 0, total = null;
      for (const r of rows.slice(at + 1)) {
        if (/^\d{6,}$/.test(r[code] || "")) {
          const q = Number(r[qty] || 0), id = [r[code], r[label], q].join("|");
          if (!(q >= 0)) throw Error(T(`كمية مش مفهومة في الشيت: صنف ${r[code]}`, `Unreadable quantity in the sheet: item ${r[code]}`));
          if (seen.has(id)) continue; // the report prints some lines twice; its own total counts them once
          seen.add(id); sum += q;
          stock[r[code]] = {name: r[label] || "", qty: (stock[r[code]] ? stock[r[code]].qty : 0) + q};
        } else if (Object.values(r).some(x => /^عدد الاصناف/.test(x)) && r[qty] !== undefined) total = Number(r[qty]);
      }
      return {stock, sum, total};
    }
    return null;
  }
  const base64 = buf => new Promise((ok, no) => {
    const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = no; r.readAsDataURL(new Blob([buf]));
  });
  // The id git gives a file: equal ids mean the same file is already in the repository.
  const gitId = async buf => {
    const all = await new Blob([`blob ${buf.byteLength}\0`, buf]).arrayBuffer();
    return [...new Uint8Array(await crypto.subtle.digest("SHA-1", all))].map(x => x.toString(16).padStart(2, "0")).join("");
  };
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

  const dlg = document.createElement("dialog");
  dlg.className = "app-up"; dlg.dir = ar ? "rtl" : "ltr";
  dlg.innerHTML = `<form method="dialog"><h2 id="uTitle"></h2><button class="u-x" aria-label="${T("إغلاق", "Close")}">✕</button></form>
    <div id="uForm">${[["log", T("لوج البروجرس (RFIs)", "Progress log (RFIs)")], ["stock", T("رصيد المستودع", "Warehouse stock")]].map(([k, title]) => `
      <section class="u-box"><h3>${title}</h3>
        <label>${T("الملف (.xlsx)", "File (.xlsx)")}<input type="file" id="${k}File" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
        <label>${T("تاريخ الملف", "File date")}<input type="date" id="${k}Date"></label>
        ${k === "stock" ? `<div id="uPlan" hidden></div>` : ""}
        <button type="button" class="u-go" id="${k}Go">${T("رفع", "Upload")}</button>
        <p id="${k}Msg" role="status"></p></section>`).join("")}</div>
    <form id="uKeyBox">
      <label>${T("الإيميل", "Email")}<input type="email" id="uMail" name="username" autocomplete="username" required></label>
      <label>${T("مفتاح GitHub (مرة واحدة بس)", "GitHub key (once only)")}<input type="password" id="uKey" name="password" autocomplete="current-password" required placeholder="github_pat_…"></label>
      <details><summary>${T("أجيب المفتاح منين؟", "Where do I get the key?")}</summary><ol>
        <li>${T("افتح", "Open")} <a target="_blank" rel="noopener" href="https://github.com/settings/personal-access-tokens/new">${T("صفحة إنشاء المفتاح", "the token page")}</a></li>
        <li>Repository access: <b>Only select repositories</b> ← progress-map</li>
        <li>Permissions: <b>Contents</b> = <b>Read and write</b></li>
        <li>${T("اضغط Generate token وانسخه هنا", "Press Generate token and paste it here")}</li></ol>
        <p>${T("المفتاح زي كلمة السر: ماتبعتوش لحد، وماتحفظوش على جهاز مشترك.", "Treat the key like a password: do not share it or save it on a shared device.")}</p></details>
      <p class="u-tip">${T("المفتاح هو اللي بيثبت حسابك. الإيميل عشان المتصفح يحفظ المفتاح باسمك ويملاه على أجهزتك.", "The key is what proves your account. The email lets your browser save the key under your name and fill it on your devices.")}</p>
      <button type="submit" class="u-go" id="uGo">${T("دخول", "Sign in")}</button></form>
    <p id="uMsg" role="status"></p>
    <p class="u-alt" id="uAlt"><a target="_blank" rel="noopener" href="https://github.com/${REPO}/upload/${BRANCH}/log">${T("أو ارفع اللوج من موقع GitHub من غير مفتاح", "Or upload the log on GitHub without a key")}</a>
      <button type="button" id="uForget">${T("مسح المفتاح من الجهاز", "Remove the key")}</button></p>`;
  document.body.append(dlg);
  const $ = id => document.getElementById(id);
  let pending = null; // warehouse balances waiting for confirmation
  const sayIn = id => (t, bad) => { $(id).textContent = t; $(id).className = bad ? "bad" : ""; };
  const say = sayIn("uMsg"), LOG = {k: "log", say: sayIn("logMsg")}, STOCK = {k: "stock", say: sayIn("stockMsg")};
  const keyUi = () => { const has = !!store.get(TOKEN); 
    $("uKeyBox").hidden = $("uGo").hidden = has; $("uForm").hidden = $("uAlt").hidden = $("navUp").hidden = !has;
    $("uTitle").textContent = has ? T("رفع الملفات", "Upload files") : T("دخول صاحب المشروع", "Owner sign-in"); };
  const openUp = $("navUp").onclick = () => { keyUi(); say("");
    [LOG, STOCK].forEach(b => { if (!$(b.k + "Go").disabled && !pending) b.say(""); if (!$(b.k + "Date").value) $(b.k + "Date").value = today(); });
    dlg.showModal(); };
  $("uForget").onclick = () => { try { localStorage.removeItem(TOKEN); } catch (e) {} say(""); keyUi(); dlg.close(); };
  keyUi();
  let taps = [];
  document.querySelector("h1").addEventListener("click", () => {
    taps = [...taps.filter(t => Date.now() - t < 3000), Date.now()];
    if (taps.length >= 5) { taps = []; openUp(); }
  });
  async function signIn() {
    const key = $("uKey").value.trim();
    if (!key) return say(T("اكتب مفتاح GitHub", "Enter the GitHub key"), true);
    $("uGo").disabled = true; say(T("بتأكد من الحساب…", "Checking the account…"));
    try {
      const r = await fetch("https://api.github.com/user", {headers: {Authorization: "Bearer " + key, Accept: "application/vnd.github+json"}, cache: "no-store"});
      if (r.status === 401) throw Error(T("المفتاح غلط أو انتهت مدته", "The key is wrong or has expired"));
      if (!r.ok) throw Error("GitHub: " + r.status);
      if ((await r.json()).login !== REPO.split("/")[0]) throw Error(T("الحساب ده مش صاحب المشروع", "This account is not the project owner"));
      store.set(TOKEN, key);
      // Keep the sign-in: ask the browser not to clear it, and to save the key in the owner's password manager.
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      if (window.PasswordCredential) navigator.credentials.store(new PasswordCredential({id: $("uMail").value.trim(), password: key})).catch(() => {});
      $("uKey").value = ""; keyUi();
      say(T("أهلًا، تقدر ترفع دلوقتي", "Signed in. You can upload now"));
    } catch (e) {
      say(e instanceof TypeError ? T("مشكلة في الاتصال، جرّب تاني", "Connection problem, try again") : e.message, true);
    } finally { $("uGo").disabled = false; }
  }
  [LOG, STOCK].forEach(b => {
    const fresh = () => { if (b === STOCK) clearPending(); b.say(""); };
    $(b.k + "Date").onchange = fresh;
    $(b.k + "File").onchange = () => {
      fresh();
      const f = $(b.k + "File").files[0], m = f && f.name.match(/(\d{2})-(\d{2})-(\d{4})/);
      if (m) $(b.k + "Date").value = `${m[3]}-${m[2]}-${m[1]}`;
    };
  });
  // Puts one file in the repository; false when the same file is already there.
  async function push(path, buf, message, key) {
    const url = `https://api.github.com/repos/${REPO}/contents/${path}`;
    const headers = {Authorization: "Bearer " + key, Accept: "application/vnd.github+json"};
    const old = await fetch(`${url}?ref=${BRANCH}`, {headers, cache: "no-store"});
    if (old.status === 401) { try { localStorage.removeItem(TOKEN); } catch (e) {} keyUi(); throw Error(T("المفتاح غلط أو انتهت مدته", "The key is wrong or has expired")); }
    if (!old.ok && old.status !== 404) throw Error("GitHub: " + old.status);
    const body = {message, branch: BRANCH, content: await base64(buf)};
    if (old.ok) {
      body.sha = (await old.json()).sha;
      if (body.sha === await gitId(buf)) return false;
    }
    const put = await fetch(url, {method: "PUT", headers, body: JSON.stringify(body)});
    if (put.status === 403 || put.status === 404) throw Error(T("المفتاح مالوش صلاحية كتابة على progress-map", "The key cannot write to progress-map"));
    if (put.status === 409) throw Error(T("المستودع بيتحدّث دلوقتي، جرّب تاني بعد دقيقة", "The repository is being updated, try again in a minute"));
    if (!put.ok) throw Error("GitHub: " + put.status);
    return true;
  }
  // Waits until check() says the new data is on the page.
  async function waitLive(check, news, say) {
    say(T("اترفع ✓ الصفحة بتتحدّث، بتاخد كام دقيقة…", "Uploaded ✓ The page is being rebuilt, this takes a few minutes…"));
    for (let i = 0; i < 32; i++) {
      await new Promise(r => setTimeout(r, 15000));
      if (await check().catch(() => false)) {
        say(T("الصفحة اتحدّثت ✓", "The page is up to date ✓"));
        return message(news, T("تحديث", "Refresh"), () => location.reload());
      }
    }
    say(T("الملف اترفع، بس الصفحة لسه ماتحدّثتش. راجع تبويب Actions في GitHub.", "The file is uploaded but the page has not changed yet. Check the Actions tab on GitHub."), true);
  }
  const SAME = () => Error(T("نفس الملف ده مرفوع قبل كده، مفيش حاجة جديدة", "This exact file is already uploaded"));
  const newer = d => Error(T(`الصفحة عليها ملف أحدث (${d}). راجع التاريخ أو الملف.`, `The page already has a newer file (${d}). Check the date or the file.`));
  const iso = dmy => dmy.split("-").reverse().join("-");

  async function sendLog(buf, day, key) {
    const say = LOG.say;
    const before = await liveStamp().catch(() => "");
    const live = before.match(/log of (\d{2}-\d{2}-\d{4})/);
    if (live && day < iso(live[1])) throw newer(live[1]);
    say(T("برفع اللوج…", "Uploading…"));
    const d = iso(day);
    if (!await push(`log/RFI_Master_Log_-_MK31_${d}.xlsx`, buf, `Upload RFI log ${d}`, key)) throw SAME();
    $("logFile").value = "";
    await waitLive(async () => { const now = await liveStamp(); return now && before && now !== before; }, T("اللوج الجديد ظهر", "The new log is live"), say);
  }

  /* Warehouse sheet: read on this device, shown for checking, then only our balances are uploaded as stock.json. */
  const clearPending = () => { pending = null; $("uPlan").hidden = true; $("uPlan").textContent = ""; $("stockGo").textContent = T("رفع", "Upload"); };
  const liveStock = async () => { const r = await fetch("stock.json", {cache: "no-cache"}); if (!r.ok) throw Error("stock.json: " + r.status); return r.json(); };
  async function previewStock(buf, day) {
    const say = STOCK.say;
    const read = await readStock(buf);
    if (!read) throw Error(T("ده مش شيت رصيد المستودع. لو ده اللوج، ارفعه من خانة لوج البروجرس.", "This is not the warehouse stock sheet. If it is the RFI log, use the progress log box."));
    const map = await (await fetch("app/stock-map.json", {cache: "no-cache"})).json(), old = await liveStock();
    if (day < iso(old.date)) throw newer(old.date);
    const {stock, sum, total} = read, bal = {}, missing = [], up = []; let changed = 0;
    Object.keys(map.items).forEach(item => {
      const codes = map.items[item], lost = codes.filter(c => !stock[c]);
      bal[item] = codes.reduce((a, c) => a + (stock[c] ? stock[c].qty : 0), 0);
      if (lost.length) missing.push(`${item} (${lost.join(", ")})`);
      if (bal[item] !== old.bal[item]) changed++;
      if (bal[item] > old.bal[item]) up.push(`${item}: ${old.bal[item]} → ${bal[item]}`);
    });
    if (missing.length > Object.keys(map.items).length / 2) throw Error(T("الشيت ده مفيهوش أغلب أصنافنا، راجع إنه شيت الكهرباء كامل", "Most of our items are not in this sheet. Check that it is the full electrical sheet"));
    const known = new Set([...Object.values(map.items).flat(), ...map.ignore]);
    const fresh = Object.keys(stock).filter(c => !known.has(c)).map(c => `${c} · ${stock[c].name} (${stock[c].qty})`);
    const box = $("uPlan"); box.textContent = "";
    const add = (tag, t, bad) => { const x = document.createElement(tag); x.textContent = t; if (bad) x.className = "bad"; box.append(x); return x; };
    const list = (title, a, bad) => { if (!a.length) return; add("b", title, bad); const u = add("ul", ""); a.forEach(t => { const li = document.createElement("li"); li.dir = "auto"; li.textContent = t; u.append(li); }); };
    add("p", T(`شيت رصيد المستودع: ${changed} صنف رصيده اتغيّر من ${Object.keys(bal).length}. تاريخ الرصيد ${iso(day)}.`, `Warehouse sheet: ${changed} of ${Object.keys(bal).length} balances changed. Sheet date ${iso(day)}.`));
    if (total !== null && Math.abs(total - sum) > 0.01) add("p", T(`مجموع الأصناف ${sum} مختلف عن الإجمالي المكتوب في الشيت ${total}. راجع الشيت.`, `Items add up to ${sum} but the sheet total says ${total}. Check the sheet.`), true);
    list(T("مش موجود في الشيت، وهيتحسب 0:", "Not in the sheet, will count as 0:"), missing, true);
    list(T("أصناف جديدة مش محسوبة (ابعتها لـ Claude لو تبعنا):", "New items, not counted (tell Claude if they are ours):"), fresh, true);
    list(T("رصيدها زاد:", "Balance went up:"), up);
    pending = {date: iso(day), bal}; box.hidden = false; say("");
    $("stockGo").textContent = T("تأكيد ورفع الرصيد", "Confirm and upload");
  }
  async function sendStock(p, key) {
    const say = STOCK.say;
    say(T("برفع الرصيد…", "Uploading…"));
    const text = JSON.stringify(p, null, 1) + "\n";
    if (!await push("stock.json", new TextEncoder().encode(text).buffer, `Update warehouse stock ${p.date}`, key)) throw SAME();
    $("stockFile").value = "";
    await waitLive(async () => JSON.stringify(await liveStock()) === JSON.stringify(p), T("رصيد المستودع اتحدّث", "The warehouse stock is updated"), say);
  }
  $("uKeyBox").onsubmit = e => { e.preventDefault(); signIn(); };
  const run = (b, work) => { $(b.k + "Go").onclick = async () => {
    const say = b.say, key = store.get(TOKEN), f = $(b.k + "File").files[0], day = $(b.k + "Date").value;
    if (!key) return keyUi();
    if (!f) return say(T("اختار الملف الأول", "Choose the file first"), true);
    if (!day) return say(T("اختار تاريخ الملف", "Choose the file date"), true);
    if (day > today()) return say(T("تاريخ الملف في المستقبل، راجعه", "The file date is in the future"), true);
    $(b.k + "Go").disabled = true;
    try { await work(f, day, key); } catch (e) {
      const t = e instanceof TypeError ? T("مشكلة في الاتصال، جرّب تاني", "Connection problem, try again") : e.message;
      say(t, true); if (!store.get(TOKEN)) sayIn("uMsg")(t, true); // the key was refused: the sign-in is showing now
    } finally { $(b.k + "Go").disabled = false; }
  }; };
  run(LOG, async (f, day, key) => {
    LOG.say(T("بفحص الملف…", "Checking the file…"));
    const buf = await f.arrayBuffer(), names = await sheetNames(buf).catch(() => []);
    if (names && !names.includes("WIR-RFIs Log")) throw Error(T("ده مش ملف اللوج: مفيهوش شيت «WIR-RFIs Log». لو ده رصيد المستودع، ارفعه من الخانة التانية.",
      "This is not the log: it has no \u201cWIR-RFIs Log\u201d sheet. If it is the warehouse stock, use the other box."));
    await sendLog(buf, day, key);
  });
  run(STOCK, async (f, day, key) => {
    if (pending) { const p = pending; clearPending(); return sendStock(p, key); }
    STOCK.say(T("بفحص الملف…", "Checking the file…"));
    await previewStock(await f.arrayBuffer(), day);
  });

  /* ---- offline bar ---- */
  const off = document.createElement("div");
  off.className = "app-off"; off.dir = ar ? "rtl" : "ltr"; off.setAttribute("role", "status");
  off.textContent = T("مفيش إنترنت: دي آخر نسخة محفوظة", "Offline: showing the last saved copy");
  const net = () => { if (navigator.onLine) off.remove(); else document.body.prepend(off); };
  addEventListener("online", net); addEventListener("offline", net); net();

  /* ---- new log available while the app stayed open ---- */
  const mine = isMap ? stampOf(document.querySelector("header .sub").textContent) : "";
  let checked = Date.now();
  document.addEventListener("visibilitychange", async () => {
    if (!mine || document.hidden || !navigator.onLine || Date.now() - checked < 5 * 60000) return;
    checked = Date.now();
    try {
      const now = await liveStamp();
      if (now && now !== mine) message(T("فيه لوج جديد اتحدّث", "A newer log is available"), T("تحديث", "Refresh"), () => location.reload());
    } catch (e) {}
  });

  /* ---- install ---- */
  const KEY = "wali_app_install_hint";
  const dismissed = () => store.set(KEY, "1");
  if (!standalone) {
    if (ios && !store.get(KEY)) message(T("لتثبيت التطبيق: افتح الصفحة في Safari، اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»",
                       "To install: open in Safari, tap Share, then Add to Home Screen"), null, null, dismissed);
    addEventListener("beforeinstallprompt", e => {
      e.preventDefault();
      const button = document.getElementById("navInstall"); // stays available after the message is closed
      const install = () => { button.hidden = true; document.querySelectorAll(".app-msg").forEach(x => x.remove()); e.prompt(); };
      button.hidden = false; button.onclick = install;
      if (!store.get(KEY)) message(T("ثبّت التطبيق على جهازك", "Install this app"), T("تثبيت", "Install"), install, dismissed);
    });
    addEventListener("appinstalled", () => { document.getElementById("navInstall").hidden = true; });
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
