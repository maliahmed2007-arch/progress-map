// Arabic interface: translates the fixed English text of index.html and materials.html on screen.
// Item names, notes and RFI numbers come from the logs and stay as written. Loaded after app.js.
(function () {
  try { if (localStorage.getItem("progress_lang") !== "ar") return; } catch (e) { return; }
  const ltr = s => "\u2066" + s + "\u2069"; // keeps dates and ranges in reading order inside Arabic text
  const STAGE = {
    "Not started": "لم يبدأ", "1st Fix": "المرحلة الأولى", "2nd Fix": "المرحلة الثانية", "3rd Fix": "المرحلة الثالثة",
    "T&C": "الاختبارات", "Snagging list": "قائمة الملاحظات", "Snagging": "الملاحظات", "Completely finished": "منتهي بالكامل"};
  const TASK = {"Wall RF": "جدار الروف", "Wiring FF": "أسلاك الدور الأول", "TV Wiring": "أسلاك الدش", "Cable": "الكابلات الرئيسية",
    "3rd Fix": "تركيب الإنارة", "3rd Fix Sockets": "تركيب المفاتيح والبرايز", "T&C": "الاختبارات النهائية", "Termination Panel": "لوحات الكهرباء"};
  const EXACT = {
    ...STAGE,
    "Wali Ahd — Progress": "ولي العهد — تقدم الأعمال", "All": "الكل", "All zones": "كل المناطق",
    "✎ Edit layout": "✎ تعديل الخريطة", "✓ Done editing": "✓ إنهاء التعديل", "⬇ Download layout": "⬇ تنزيل الخريطة", "↺ Reset": "↺ رجوع للأصل",
    "💾 Save task edits": "💾 حفظ تعديلات التاسكات", "⬆ Import task edits": "⬆ استيراد التعديلات", "↺ Reset task edits": "↺ مسح التعديلات",
    "✎ Edit tasks": "✎ تعديل التاسكات", "↺ Reset building": "↺ مسح تعديلات المبنى",
    "Select a building on the map.": "اختار مبنى من الخريطة.", "Slot not assigned.": "المكان ده مالوش مبنى.",
    "Click a tile, type its building number, then Download layout.": "اضغط على مربع، اكتب رقم المبنى، وبعدين «تنزيل الخريطة».",
    "Changes save automatically in this browser. Download": "التعديلات بتتحفظ تلقائي على الجهاز ده. نزّل",
    "and place it in the project root to keep them across map updates and devices.": "وارفعه في الفولدر الرئيسي للمستودع عشان تظهر لكل الناس.",
    "Task": "التاسك", "P": "الحالة", "Edit": "تعديل", "Task weight": "وزن التاسك",
    "✓ Done": "✓ تم", "✗ Undone": "✗ مش تم",
    "has no tasks on this map": "مالهاش تاسكات في الخريطة دي",
    // materials.html
    "Waly Al Ahd Project - Materials Status": "مشروع ولي العهد - حالة المواد",
    "Supply status of each material group. Select a group for the full item list.": "حالة توريد كل مجموعة مواد. اختار مجموعة عشان تشوف كل أصنافها.",
    "Buildings": "عدد المباني", "Export CSV": "تصدير CSV", "← All groups": "→ كل المجموعات",
    "Supply % = villas supplied ÷ number of buildings. A group's villas supplied follows its weakest item: (stock before deliveries + received) ÷ quantity per building, rounded down. Items marked \"Out of scope\" are not counted.":
      "نسبة التوريد = عدد الفلل اللي وصلت موادها ÷ عدد المباني. عدد فلل المجموعة بيتحسب على أقل صنف فيها: (رصيد قبل التوريد + المستلم) ÷ كمية المبنى الواحد. الأصناف المكتوب عليها «Out of scope» مش محسوبة.",
    "Stock before deliveries = what the warehouse already held when deliveries for this project began. Received = delivered to the warehouse. Missing = Total project − (Stock before deliveries + Received). Installed = installed on site (auto from the progress map: villas done × quantity per building). In warehouse (calc) = Stock before deliveries + Received − Installed. Material on site = In warehouse (calc) − Stock sheet balance: what has left the warehouse but is not yet counted as installed.":
      "رصيد قبل التوريد = اللي كان موجود في المستودع قبل بداية توريد المشروع. المستلم = اللي وصل المستودع. الناقص = إجمالي المشروع − (رصيد قبل التوريد + المستلم). المركّب = اللي اتركب في الموقع (تلقائي من خريطة التقدم: عدد الفلل اللي خلصت × كمية المبنى). في المستودع (محسوب) = رصيد قبل التوريد + المستلم − المركّب. مواد في الموقع = في المستودع (محسوب) − رصيد كشف المستودع: يعني اللي خرج من المستودع ولسه مش محسوب مركّب.",
    "Outside project scope": "مواد خارج نطاق المشروع",
    "Outside project scope = Stock sheet balance − In warehouse (calc), when the warehouse holds more than this project should have left. Material on site cannot be calculated for these items (—).":
      "مواد خارج نطاق المشروع = رصيد كشف المستودع − في المستودع (محسوب)، لما الموجود يكون أكتر من اللي المفروض يفضل من المشروع ده. الأصناف دي مينفعش نحسب لها «مواد في الموقع» (—).",
    "Item": "الصنف", "Qty / building": "الكمية / مبنى", "Total project": "إجمالي المشروع", "Received": "المستلم", "Stock before deliveries": "رصيد قبل التوريد", "Missing": "الناقص", "Installed": "المركّب",
    "In warehouse (calc)": "في المستودع (محسوب)", "Stock sheet": "كشف المستودع", "Material on site": "مواد في الموقع",
    "Villas supplied": "فلل وصلت موادها", "Supply %": "نسبة التوريد", "Notes": "ملاحظات",
    "Overall supply": "إجمالي التوريد", "Material groups": "مجموعات المواد", "Items": "الأصناف", "View details →": "التفاصيل ←",
    "Lighting fixtures": "وحدات الإنارة", "Wiring devices": "مفاتيح وبرايز", "Conduits & fittings": "مواسير ولوازمها", "Back boxes": "علب خلفية",
    "Cables & wires": "كابلات وأسلاك", "Earthing": "تأريض", "Panel boards": "لوحات كهرباء",
    "pcs": "قطعة", "m": "متر", "roll": "لفة",
    // dialogs
    "Reset all task edits for this map?": "تمسح كل تعديلات التاسكات؟", "Task edits imported.": "التعديلات اتضافت.",
    "Enter 1-126 or blank.": "اكتب رقم من 1 إلى 126 أو سيبها فاضية.",
    "Building number for this slot (1-126, or blank to clear):": "رقم المبنى للمكان ده (1-126، أو فاضي للمسح):",
    "Reload the layout embedded in this file?": "ترجع للخريطة الأصلية؟",
  };
  const stage = s => STAGE[s] || s;
  const RULES = [
    [/^(\d+) buildings · click a building for done \/ remaining · log of (\S+) · generated (.+)$/, (_, n, d, g) => `${n} مبنى · اضغط على مبنى لتفاصيله · لوج ${ltr(d)} · آخر تحديث ${ltr(g)}`],
    [/^Building (\d+)$/, (_, n) => `مبنى ${n}`],
    [/^zone (\d)$/i, (_, n) => `منطقة ${n}`],
    [/^villas (\d+–\d+)$/, (_, r) => `فلل ${ltr(r)}`],
    [/^villas (\d+–\d+) · (\d+) bldgs$/, (_, r, n) => `فلل ${ltr(r)} · ${n} مبنى`],
    [/^(\d+) \/ (\d+) tasks$/, (_, a, b) => `${a} من ${b} تاسك`],
    [/^complete · (\d+) \/ (\d+) tasks$/, (_, a, b) => `مكتمل · ${a} من ${b} تاسك`],
    [/^overall completion · (\d+) \/ (\d+) tasks done$/, (_, a, b) => `نسبة الإنجاز الكلية · ${a} من ${b} تاسك تم`],
    [/^(.+) completion · (\d+) \/ (\d+) tasks done$/, (_, s, a, b) => `إنجاز ${stage(s)} · ${a} من ${b} تاسك تم`],
    [/^· (\d+) \/ (\d+) buildings (not started|finished|completely finished)$/, (_, a, b, w) => `· ${a} من ${b} مبنى ${w === "not started" ? "لم يبدأ" : w === "finished" ? "منتهي" : "منتهي بالكامل"}`],
    [/^(1st Fix|2nd Fix|3rd Fix|T&C|Snagging) · (\d+\/\d+)(?: · ([\d.]+%) of (\d+%))?$/, (_, s, c, a, b) => `${stage(s)} · ${ltr(c)}${a ? ` · ${a} من ${b}` : ""}`],
    [/^Saved ✓ (.+)$/, (_, t) => `اتحفظ ✓ ${ltr(t)}`],
    [/^Building (\d+) is already placed in (.+)\. Swap them\?$/, (_, n, b) => `مبنى ${n} موجود في ${ltr(b)}. تبدّلهم؟`],
    [/^Could not read (\S+): (.+)$/, (_, f, e) => `تعذّرت قراءة ${ltr(f)}: ${ltr(e)}`],
    [/^(\d+) items$/, (_, n) => `${n} صنف`],
    [/^\/ (\d+)$/, (_, n) => `من ${n}`],
    [/^\/ (\d+) · ([\d.]+%)$/, (_, n, p) => `من ${n} · ${p}`],
    [/^Stock sheet · (.*)$/, (_, d) => `كشف المستودع · ${ltr(d)}`],
    [/^Auto: villas with (.+) done x qty per building$/, (_, t) => `تلقائي: عدد الفلل اللي خلص فيها «${TASK[t] || t}» × كمية المبنى`],
    [/^Installed \(auto\) from the progress map(?: · log of (\S+))?: (.+?) → .*$/, (_, d, list) =>
      `المركّب (تلقائي) من خريطة التقدم${d ? ` · لوج ${ltr(d)}` : ""}: ` + list.replace(/([^,]+?) done in (\d+) villas(?:, )?/g, (x, t, n) => `${TASK[t.trim()] || t} في ${n} فيلا، `).replace(/، $/, "")
      + ". المواسير والعلب بتتبع جدار الروف، والأسلاك بتتبع أسلاك الدور الأول، وكابل RG6 بيتبع أسلاك الدش، والكابلات الرئيسية بتتبع تمديدها، والإنارة والمفاتيح بيتبعوا تركيبهم، والتأريض بيتبع الاختبارات النهائية، واللوحات بتتبع تركيبها."],
  ];
  function tr(text) {
    const s = text.trim();
    if (!s) return text;
    let out = Object.prototype.hasOwnProperty.call(EXACT, s) ? EXACT[s] : null;
    for (let i = 0; out === null && i < RULES.length; i++) if (RULES[i][0].test(s)) out = s.replace(...RULES[i]);
    return out === null ? text : text.match(/^\s*/)[0] + out + text.match(/\s*$/)[0];
  }
  function walk(root) {
    if (root.nodeType === 3) { const v = tr(root.data); if (v !== root.data) root.data = v; return; }
    if (root.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/i.test(root.tagName)) return;
    if (root.title) { const v = tr(root.title); if (v !== root.title) root.title = v; }
    root.childNodes.forEach(walk);
  }
  document.documentElement.lang = "ar";
  document.documentElement.dir = "rtl";
  document.title = tr(document.title);
  walk(document.body);
  new MutationObserver(ms => ms.forEach(m => m.type === "characterData" ? walk(m.target) : m.addedNodes.forEach(walk)))
    .observe(document.body, {childList: true, characterData: true, subtree: true});
  ["alert", "confirm", "prompt"].forEach(k => { const plain = window[k].bind(window); window[k] = (t, ...a) => plain(tr(String(t)), ...a); });
})();
