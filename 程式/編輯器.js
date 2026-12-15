/* 托蘭連擊編輯器
 * 資料結構：
 *   combos: [{ id, name, checked, slots: [{ skill, effect }] }]
 *   skill / effect 都是圖示 id（檔名去掉 .png）
 * 一組連擊最多 10 招，第一招不能設定連擊效果（遊戲規則）。
 * 技能的連擊限制在 連擊限制.js（被動、EX、無法放入連擊、不能當第一招）。
 */
(function () {
  "use strict";

  const MAX_SLOTS = 10;
  const STORE_KEY = "toram-combo-editor-v1";
  const RECENT_KEY = "toram-combo-editor-recent";
  const ICONS = window.TORAM_ICONS || { skills: [], effects: [] };
  const NAMES = window.TORAM_NAMES || { skills: {}, effects: {} };
  const RULES = window.TORAM_RULES || {};
  const GROUPS = window.TORAM_GROUPS || [];
  const MODE_KEY = "toram-combo-editor-group";
  const MP_KEY = "toram-combo-editor-showmp";
  const MP = window.TORAM_MP || {};
  const MPR = window.TORAM_MP_RULES || { halveNext: [], allMp: [], asuraExempt: [], notes: {} };
  const TREE_OF = {};
  const BIG_OF = {}, TYPE_OF = {}, TREE_ICON = {};
  for (const g of GROUPS) if (g.icon) TREE_ICON[g.tree] = g.icon;
  const TREE_EXTRA = window.TORAM_TREE_ICON_EXTRA || {};
  const treeImg = (tree, cls) => {
    const id = TREE_ICON[tree];
    const src = (IMG.skills[id] && IMG.skills[id].src) || TREE_EXTRA[id];
    return src ? el("img", { class: cls || "tree-ic", src, alt: "" }) : null;
  };
  for (const g of GROUPS) {
    for (const id of g.dmg) { TREE_OF[id] = g.tree; BIG_OF[id] = g.big; TYPE_OF[id] = "dmg"; }
    for (const id of g.buff) { TREE_OF[id] = g.tree; BIG_OF[id] = g.big; TYPE_OF[id] = "buff"; }
  }

  // ---------- 模糊搜尋 ----------
  // 不分大小寫、忽略空白和符號、全形轉半形；字不用連續，照順序出現就算（例如「威攻」找得到「威力攻擊」）
  function norm(t) {
    return String(t || "").normalize("NFKC").toLowerCase().replace(/[\s\-_.,'’·．・\/／:：()（）]+/g, "");
  }
  // loose = false 時只比對連續的字；true 時字可以不連續
  function fuzzy(q, target, loose) {
    if (!q) return true;
    const t = norm(target);
    if (t.includes(q)) return true;
    if (!loose) return false;
    let k = 0;
    for (const ch of t) { if (ch === q[k]) k++; if (k === q.length) return true; }
    return false;
  }
  const showMp = () => document.getElementById("optMp").checked;

  // ---------- MP 計算 ----------
  // 規則來源：布偶的魔法書（連擊效果、MP消耗減半、各技能說明）
  //   計算順序：位置變化 → 下一招減半 → 修羅氣場 +100 → 連擊效果
  //   連擊：MP -100×(連擊位置-1)；增幅：最後一招 MP 加倍；
  //   補位：該招不扣 MP，改存成「保存MP」給後面的技能用，連擊結束還有剩就扣自己（多個補位時後者覆蓋前者）；
  //   反射：預設沒受到傷害，下一招 MP -100（受到傷害的話就不會減）
  const MP_LIMIT = 2000;
  // ---------- Ctrl＋右鍵：開啟布偶的魔法書技能頁 ----------
  const GRIMOIRE = window.TORAM_GRIMOIRE || {};
  const grimoireUrl = (id) => GRIMOIRE[id] ? "https://cy-grimoire.com/character/skill-info/" + GRIMOIRE[id] : null;
  const GRIMOIRE_HINT = "（Ctrl＋右鍵：開啟布偶的魔法書）";
  // ---------- 手機：長按技能圖示跳出技能小卡 ----------
  let lastTouch = 0, suppressClick = false;
  function skillSheet(id) {
    let sh = document.getElementById("skillSheet");
    if (!sh) {
      sh = el("div", { id: "skillSheet", class: "sheet-wrap" });
      // 剛打開的 0.4 秒內不理會點背景（手指放開時產生的點擊會落在背景上）
      sh.addEventListener("click", (e) => { if (e.target === sh && Date.now() - (+sh.dataset.openAt || 0) > 400) sh.hidden = true; });
      document.body.append(sh);
    }
    const im = IMG.skills[id];
    const r = RULES[id];
    const rows = [
      ["技能樹", TREE_OF[id] ? `${BIG_OF[id]}・${TREE_OF[id]}` : "—"],
      ["類型", TYPE_OF[id] === "dmg" ? "輸出" : TYPE_OF[id] === "buff" ? "Buff／輔助" : "—"],
      ["MP", MP[id] == null ? "?" : String(MP[id])],
      ["連擊", r ? RULE_TEXT[r] : "可以放入連擊"],
    ];
    const url = grimoireUrl(id);
    sh.innerHTML = "";
    sh.append(el("div", { class: "sheet" },
      el("div", { class: "sheet-grip" }),
      el("div", { class: "sheet-head" },
        im ? el("img", { src: im.src, alt: "" }) : null,
        el("div", {}, el("div", { class: "sheet-name" }, label("skills", id)), el("div", { class: "sheet-en" }, id))),
      el("div", { class: "sheet-rows" }, ...rows.map(([k, v]) => el("div", { class: "sheet-row" }, el("span", {}, k), el("b", {}, v)))),
      el("div", { class: "sheet-btns" },
        url ? el("a", { class: "sheet-link", href: url, target: "_blank", rel: "noopener" }, "在布偶的魔法書查看")
          : el("span", { class: "sheet-none" }, "布偶的魔法書沒有這個技能的頁面"),
        el("button", { onclick: () => { sh.hidden = true; } }, "關閉"))));
    sh.dataset.openAt = Date.now();
    sh.hidden = false;
  }
  function bindLongPress(node, id) {
    let timer = null, x0 = 0, y0 = 0;
    const cancel = () => { clearTimeout(timer); timer = null; };
    node.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      lastTouch = Date.now(); x0 = e.clientX; y0 = e.clientY; cancel(); suppressClick = false;
      timer = setTimeout(() => { timer = null; suppressClick = true; skillSheet(id); if (navigator.vibrate) navigator.vibrate(15); }, 500);
    });
    node.addEventListener("pointermove", (e) => { if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) cancel(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => node.addEventListener(ev, () => {
      cancel();
      // 長按放開後若沒有產生點擊，也要清掉，免得吞掉下一次點擊
      if (suppressClick) setTimeout(() => { suppressClick = false; }, 400);
    }));
    // 長按後放開手指產生的那次點擊不要算（不然會把技能放進連擊）
    node.addEventListener("click", (e) => { if (suppressClick) { suppressClick = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  function bindGrimoire(node, id, noLongPress) {
    if (!noLongPress) bindLongPress(node, id);
    node.addEventListener("contextmenu", (e) => {
      // 手機長按會觸發右鍵選單，擋掉
      if (Date.now() - lastTouch < 1500) { e.preventDefault(); return; }
      if (!(e.ctrlKey || e.metaKey)) return;
      const url = grimoireUrl(id);
      e.preventDefault();
      if (!url) { toast("布偶的魔法書沒有這個技能的頁面"); return; }
      window.open(url, "_blank", "noopener");
    });
  }
  function computeMP(c) {
    const per = [], notes = new Set();
    let halve = false, asura = false, reflect = false, refund = false;
    let pool = 0, paid = 0, unknown = false, allMp = false, reflectSave = 0, breakAt = -1;
    c.slots.forEach((s, i) => {
      const id = s.skill, last = i === c.slots.length - 1;
      if (breakAt >= 0) { per.push({ base: MP[id], cost: null, skipped: true, pool: 0 }); return; }
      let b = MP[id];
      if (b == null) { unknown = true; per.push({ base: null, cost: null, pool }); halve = false; return; }
      if (id === MPR.aerialSlay && i > 0) b = 100;
      if (id === MPR.horizonCut) { if (i === 0) b = 300; else if (last) b = 0; }
      if (halve) b = Math.ceil(b / 200) * 100;
      if (asura && id !== MPR.asura && !MPR.asuraExempt.includes(TREE_OF[id])) b += 100;
      let cost = b;
      if (s.effect === "Consecutive") cost = Math.max(0, cost - 100 * i);
      if (reflect) { reflectSave += Math.min(100, cost); cost = Math.max(0, cost - 100); }
      if (s.effect === "Smite" && last) cost *= 2;
      // 斷連：實際需要的 MP 超過上限 2000 時施放不出來，連擊在這招中斷
      if (s.effect !== "Save" && cost > MP_LIMIT) {
        breakAt = i; per.push({ base: MP[id], cost, broken: true, pool: 0 }); return;
      }
      let back = 0;
      if (refund) { back = Math.ceil(cost / 200) * 100; }
      let self;
      if (s.effect === "Save") { pool = cost; self = 0; }
      let use = 0;
      if (s.effect !== "Save") { use = Math.min(pool, cost); pool -= use; self = cost - use; }
      paid += self - back;
      per.push({ base: MP[id], cost: s.effect === "Save" ? 0 : cost, self, saved: s.effect === "Save" ? cost : 0, use, back, pool });
      if (MPR.allMp.includes(id)) allMp = true;
      if (MPR.notes[id]) notes.add(`${label("skills", id)}：${MPR.notes[id]}`);
      // 多重狩獵：主手弩＋副手小刀時變成「獵狼猛襲」，下一招 MP 減半（依格子上的勾選）
      halve = MPR.halveNext.includes(id) || (id === "Multiple Hunt" && !!s.dagger);
      if (id === MPR.asura) asura = true;
      reflect = s.effect === "Reflection";
      refund = id === MPR.horizonCut;
    });
    if (breakAt >= 0) {
      notes.add(`第 ${breakAt + 1} 招需要 ${per[breakAt].cost} MP（超過 ${MP_LIMIT}），連擊在這招斷連：這招${breakAt < c.slots.length - 1 ? "和後面的招式" : ""}不施放、不計入` +
        (pool > 0 ? `，補位剩下的 ${pool} 保存MP 也不會扣` : ""));
    } else {
      paid += pool; // 補位剩下的保存MP，連擊結束時扣自己
      if (pool > 0) notes.add(`補位剩下的 ${pool} 保存MP 會在連擊結束時扣除（已算進總和）`);
    }
    if (allMp) notes.add("含「消耗全部 MP」的技能，實際消耗會比總和多");
    if (reflectSave) notes.add(`反射以沒受到傷害計算（已少 ${reflectSave}），受到傷害的話總 MP 會多這些`);
    if (unknown) notes.add("有技能查不到 MP，未算進總和");
    return { per, total: Math.max(0, paid), notes: [...notes] };
  }
  // 技能下方的 MP：第一行是這招實際消耗，第二行（有的話）是補位保存MP的剩餘量
  const mpLines = (p) => p.skipped ? ["未施放"] : p.broken ? [`MP ${p.cost}`, "斷連"] :
    [p.base == null ? "MP ?" : `MP ${p.cost}`].concat(p.pool > 0 ? [`(${p.pool})`] : []);
  const RULE_TEXT = { passive: "被動技能，無法放入連擊", ex: "EX 技能，無法放入連擊",
    no: "無法放入連擊", notLead: "無法放在連擊的第一招" };
  const canCombo = (id) => !["passive", "ex", "no"].includes(RULES[id]);
  const notLead = (id) => RULES[id] === "notLead";
  // 這一格有沒有違反規則（讀進舊存檔時可能會有），回傳說明文字
  function slotProblem(c, i) {
    const s = c.slots[i];
    if (!s) return null;
    if (!canCombo(s.skill)) return RULE_TEXT[RULES[s.skill]];
    if (i === 0 && notLead(s.skill)) return RULE_TEXT.notLead;
    if (c.slots.findIndex((x) => x.skill === s.skill) !== i) return "同一組連擊裡重複了";
    return null;
  }

  // ---------- 圖示 ----------
  const IMG = { skills: {}, effects: {} };
  const ready = [];
  for (const kind of ["skills", "effects"]) {
    for (const ic of ICONS[kind]) {
      const im = new Image();
      ready.push(new Promise((r) => { im.onload = r; im.onerror = r; }));
      im.src = ic.src;
      IMG[kind][ic.id] = im;
    }
  }
  const label = (kind, id) => (NAMES[kind] && NAMES[kind][id]) || id;

  // ---------- 狀態 ----------
  let state = load() || { combos: [newCombo(1)] };
  let sel = { c: 0, i: 0 };
  let insertAt = null; // 插入模式：下一個選的技能插在這個位置（null = 一般模式，選技能會取代該格）
  let tab = "skills";
  let recent = loadRecent();

  function newCombo(n) {
    return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: "連擊 " + n, note: "", checked: true, slots: [] };
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && Array.isArray(s.combos) && s.combos.length) return sanitize(s);
    } catch (e) { /* ignore */ }
    return null;
  }
  function sanitize(s) {
    s.combos = s.combos.map((c, n) => ({
      id: c.id || newCombo(n + 1).id,
      name: typeof c.name === "string" ? c.name : "連擊 " + (n + 1),
      note: typeof c.note === "string" ? c.note : "",
      checked: c.checked !== false,
      slots: (c.slots || []).filter((x) => x && x.skill).slice(0, MAX_SLOTS)
        .map((x, i) => Object.assign({ skill: String(x.skill), effect: i === 0 ? null : (x.effect || null),
          note: typeof x.note === "string" ? x.note : "" }, x.dagger ? { dagger: true } : {})),
    }));
    return s;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function loadRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch (e) { return []; }
  }
  function pushRecent(id) {
    recent = [id, ...recent.filter((x) => x !== id)].slice(0, 10);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) { /* ignore */ }
  }

  // ---------- 繪製一格（編輯畫面和匯出共用） ----------
  // R = 外框半徑。一格的大小是 W x H，圓心在 (CX, CY)
  const geo = (R) => ({ W: R * 2.55, H: R * 2.25, CX: R * 1.05, CY: R * 1.2 });

  function slotPath(ctx, cx, cy, R) {
    const tipX = cx + R * 1.45;
    const th = Math.acos(1 / 1.45);
    ctx.beginPath();
    ctx.moveTo(tipX, cy);
    ctx.lineTo(cx + R * Math.cos(-th), cy + R * Math.sin(-th));
    ctx.arc(cx, cy, R, -th, th, true);
    ctx.closePath();
  }

  function drawSlot(ctx, x, y, R, slot, opt) {
    opt = opt || {};
    const g = geo(R);
    const cx = x + g.CX, cy = y + g.CY;

    if (opt.selected) {
      ctx.save();
      ctx.shadowColor = "#5fd0ff"; ctx.shadowBlur = R * 0.35;
      slotPath(ctx, cx, cy, R + R * 0.04);
      ctx.strokeStyle = "#5fd0ff"; ctx.lineWidth = R * 0.08; ctx.stroke();
      ctx.restore();
    }

    // 銅色外框（圓 + 右側尖角）
    const grad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    grad.addColorStop(0, "#f0d79c");
    grad.addColorStop(0.45, "#a9803f");
    grad.addColorStop(1, "#4f3517");
    slotPath(ctx, cx, cy, R);
    ctx.fillStyle = grad; ctx.fill();
    ctx.lineWidth = Math.max(1, R * 0.045); ctx.strokeStyle = "#1e1308"; ctx.stroke();

    // 內圈
    const rIn = R * 0.84;
    ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, Math.PI * 2);
    const ig = ctx.createRadialGradient(cx, cy - rIn * 0.3, rIn * 0.1, cx, cy, rIn);
    ig.addColorStop(0, "#3a3127"); ig.addColorStop(1, "#0c0906");
    ctx.fillStyle = ig; ctx.fill();
    ctx.lineWidth = Math.max(1, R * 0.05); ctx.strokeStyle = "#2a1b0b"; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, rIn - R * 0.03, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1, R * 0.025); ctx.strokeStyle = "#d6b46e"; ctx.stroke();

    // 技能圖示
    if (slot && slot.skill) {
      const im = IMG.skills[slot.skill];
      const rIc = R * 0.78;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, rIc, 0, Math.PI * 2); ctx.clip();
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      if (im && im.complete && im.naturalWidth) {
        ctx.drawImage(im, cx - rIc, cy - rIc, rIc * 2, rIc * 2);
      } else {
        ctx.fillStyle = "#c33"; ctx.font = `${R * 0.3}px sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("?", cx, cy);
      }
      ctx.restore();
    } else if (opt.empty) {
      ctx.fillStyle = "#8a7655";
      ctx.font = `bold ${R * 0.8}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("+", cx, cy + R * 0.04);
    }

    // 左上角連擊效果
    if (slot && slot.effect) {
      const im = IMG.effects[slot.effect];
      const s = R * 0.9;
      const bx = cx - R * 0.6, by = cy - R * 0.78;
      if (im && im.complete && im.naturalWidth) {
        ctx.save();
        ctx.shadowColor = "#000"; ctx.shadowBlur = R * 0.12;
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        ctx.drawImage(im, bx - s / 2, by - s / 2, s, s);
        ctx.restore();
      }
    }
  }

  // ---------- Markdown（註解用的簡易版） ----------
  // 支援：# 標題、**粗體**、*斜體*、`程式碼`、~~刪除線~~、- 清單、1. 編號清單、> 引用、--- 分隔線
  function mdInline(str) {
    const runs = [], re = /(\*\*|__)(.+?)\1|(\*|_)(.+?)\3|`([^`]+)`|~~(.+?)~~/g;
    let last = 0, m;
    while ((m = re.exec(str))) {
      if (m.index > last) runs.push({ t: str.slice(last, m.index) });
      if (m[2] != null) runs.push({ t: m[2], b: true });
      else if (m[4] != null) runs.push({ t: m[4], i: true });
      else if (m[5] != null) runs.push({ t: m[5], code: true });
      else runs.push({ t: m[6], del: true });
      last = re.lastIndex;
    }
    if (last < str.length) runs.push({ t: str.slice(last) });
    return runs;
  }
  function mdBlocks(text) {
    return String(text || "").split(/\r?\n/).map((line) => {
      let m;
      if ((m = line.match(/^(#{1,3})\s+(.*)$/))) return { type: "h", level: m[1].length, runs: mdInline(m[2]) };
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) return { type: "hr" };
      if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) return { type: "li", mark: "•", runs: mdInline(m[1]) };
      if ((m = line.match(/^\s*(\d+)[.)]\s+(.*)$/))) return { type: "li", mark: m[1] + ".", runs: mdInline(m[2]) };
      if ((m = line.match(/^>\s?(.*)$/))) return { type: "quote", runs: mdInline(m[1]) };
      return { type: "p", runs: mdInline(line) };
    });
  }
  const escHtml = (t) => t.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  function mdHtml(text) {
    const inl = (runs) => runs.map((r) => {
      const t = escHtml(r.t);
      return r.b ? `<b>${t}</b>` : r.i ? `<i>${t}</i>` : r.code ? `<code>${t}</code>` : r.del ? `<s>${t}</s>` : t;
    }).join("");
    return mdBlocks(text).map((bk) => bk.type === "h" ? `<div class="md-h md-h${bk.level}">${inl(bk.runs)}</div>`
      : bk.type === "hr" ? `<hr>` : bk.type === "li" ? `<div class="md-li"><span class="md-mark">${escHtml(bk.mark)}</span>${inl(bk.runs)}</div>`
      : bk.type === "quote" ? `<div class="md-quote">${inl(bk.runs)}</div>` : `<div>${inl(bk.runs) || "&nbsp;"}</div>`).join("");
  }
  const hasMd = (t) => /(\*\*|__|`|~~|^\s*#{1,3}\s|^\s*[-*+]\s|^\s*\d+[.)]\s|^>|(^|[^*])\*[^*\s])/m.test(t || "");
  // 在 canvas 上排版 Markdown：回傳每一行的片段和高度
  function mdLayout(ctx, text, maxW, size, opt) {
    opt = opt || {};
    const lines = [];
    const fontOf = (r, scale, bold) => `${r.i ? "italic " : ""}${r.b || bold ? "bold " : ""}${Math.round(size * scale)}px ${r.code ? "Consolas, monospace" : FONT}`;
    for (const bk of mdBlocks(text)) {
      if (bk.type === "hr") { lines.push({ hr: true, h: size * 0.9, segs: [] }); continue; }
      const scale = bk.type === "h" ? [0, 1.35, 1.2, 1.1][bk.level] : 1;
      const bold = bk.type === "h";
      const lh = size * scale * 1.42;
      const indent = bk.type === "li" ? size * 1.3 : bk.type === "quote" ? size * 0.9 : 0;
      let line = { segs: [], h: lh, w: indent, quote: bk.type === "quote" };
      if (bk.type === "li") line.segs.push({ t: bk.mark, font: fontOf({}, 1, false), x: size * 0.2, kind: "mark" });
      const push = () => { lines.push(line); line = { segs: [], h: lh, w: indent, quote: bk.type === "quote" }; };
      for (const r of bk.runs) {
        const font = fontOf(r, scale, bold);
        ctx.font = font;
        for (const tk of tokens(r.t)) {
          let tw = ctx.measureText(tk).width;
          if (line.w + tw > maxW && line.w > indent) { push(); if (/^\s+$/.test(tk)) continue; }
          // 單一個超長的字：硬切
          let rest = tk;
          while (line.w + ctx.measureText(rest).width > maxW && rest.length > 1) {
            let k = rest.length - 1;
            while (k > 1 && line.w + ctx.measureText(rest.slice(0, k)).width > maxW) k--;
            line.segs.push({ t: rest.slice(0, k), font, x: line.w, r }); push(); rest = rest.slice(k);
          }
          tw = ctx.measureText(rest).width;
          line.segs.push({ t: rest, font, x: line.w, r }); line.w += tw;
        }
      }
      if (!bk.runs.length || !bk.runs.some((r) => r.t)) line.h = size * 0.8;
      push();
    }
    while (lines.length && !lines[lines.length - 1].segs.length && !lines[lines.length - 1].hr) lines.pop();
    if (opt.maxLines && lines.length > opt.maxLines) {
      lines.length = opt.maxLines;
      const lst = lines[lines.length - 1].segs; if (lst.length) lst[lst.length - 1].t = lst[lst.length - 1].t.replace(/.$/, "…");
    }
    return { lines, height: lines.reduce((a, l) => a + l.h, 0) };
  }
  // 畫出 mdLayout 的結果；align = "left" 或 "center"（center 時 x 是中線）
  function mdDraw(ctx, lay, x, y, colors, align, stroke) {
    let yy = y;
    for (const ln of lay.lines) {
      const mid = yy + ln.h / 2;
      if (ln.hr) {
        ctx.strokeStyle = colors.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, mid); ctx.lineTo(x + (colors.hrW || 100), mid); ctx.stroke();
        yy += ln.h; continue;
      }
      const ox = align === "center" ? x - ln.w / 2 : x;
      if (ln.quote) { ctx.fillStyle = colors.line; ctx.fillRect(ox + 2, yy + ln.h * 0.12, 3, ln.h * 0.76); }
      for (const sg of ln.segs) {
        ctx.font = sg.font; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        const r = sg.r || {};
        const w = ctx.measureText(sg.t).width;
        if (r.code) { ctx.fillStyle = colors.codeBg; ctx.fillRect(ox + sg.x - 2, yy + ln.h * 0.15, w + 4, ln.h * 0.7); }
        const col = sg.kind === "mark" ? colors.mark : r.code ? colors.code : ln.quote ? colors.quote : colors.text;
        if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineJoin = "round"; ctx.strokeText(sg.t, ox + sg.x, mid); }
        ctx.fillStyle = col; ctx.fillText(sg.t, ox + sg.x, mid);
        if (r.del) { ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, ln.h * 0.06); ctx.beginPath(); ctx.moveTo(ox + sg.x, mid); ctx.lineTo(ox + sg.x + w, mid); ctx.stroke(); }
      }
      yy += ln.h;
    }
  }

  // ---------- 匯出 ----------
  const FONT = '"Microsoft JhengHei", "PingFang TC", "Noto Sans TC", sans-serif';

  function exportOptions() {
    return {
      title: document.getElementById("optTitle").checked,
      names: document.getElementById("optNames").checked,
      notes: document.getElementById("optNotes").checked,
      bg: document.getElementById("optBg").value,
      scale: parseFloat(document.getElementById("optScale").value) || 1,
      mp: showMp(),
    };
  }

  // 把文字切成可換行的片段：中日文一個字一段，英文一個單字一段
  function tokens(text) {
    return text.match(/[　-鿿＀-￯]|[^\s　-鿿＀-￯]+\s*|\s+/g) || [];
  }
  function wrap(ctx, text, maxW, maxLines) {
    const out = [];
    for (const para of String(text || "").split(/\r?\n/)) {
      let line = "";
      for (const tk of tokens(para)) {
        const test = line + tk;
        if (ctx.measureText(test.trimEnd()).width <= maxW || !line) {
          line = test;
          // 單一個超長的字，硬切
          while (ctx.measureText(line.trimEnd()).width > maxW && line.length > 1) {
            let k = line.length - 1;
            while (k > 1 && ctx.measureText(line.slice(0, k)).width > maxW) k--;
            out.push(line.slice(0, k)); line = line.slice(k);
          }
        } else { out.push(line.trimEnd()); line = tk.trimStart(); }
      }
      out.push(line.trimEnd());
    }
    while (out.length && !out[out.length - 1]) out.pop();
    if (maxLines && out.length > maxLines) {
      out.length = maxLines;
      out[maxLines - 1] = out[maxLines - 1].replace(/.$/, "…");
    }
    return out;
  }

  function layoutCombos(ctx, combos, o) {
    const R = 44 * o.scale;
    const g = geo(R);
    const pad = Math.round(R * 0.5);
    // 總 MP 寫在標題列，開了 MP 就一定留標題列
    const titleH = (o.title || o.mp) ? Math.round(R * 0.75) : 0;
    const gap = Math.round(R * 0.5);
    const f = {
      title: `bold ${Math.round(R * 0.42)}px ${FONT}`,
      name: `${Math.round(R * 0.27)}px ${FONT}`,
      snote: `${Math.round(R * 0.27)}px ${FONT}`,
      note: `${Math.round(R * 0.33)}px ${FONT}`,
    };
    const lh = { name: R * 0.34, snote: R * 0.34, note: R * 0.46 };
    const capW = g.W * 0.92;
    const rows = combos.map((c) => {
      const mpc = o.mp ? computeMP(c) : null;
      const n = Math.max(1, c.slots.length);
      const hasNote = o.notes && c.note && c.note.trim();
      const w = Math.max(n * g.W, hasNote ? Math.min(6, MAX_SLOTS) * g.W : 0);
      // 每格底下的技能名稱和小註解
      const caps = c.slots.map((s, i) => {
        ctx.font = f.name;
        const nm = o.names ? wrap(ctx, label("skills", s.skill), capW, 2) : [];
        const mp = mpc ? mpLines(mpc.per[i]) : [];
        const sn = o.notes && s.note ? mdLayout(ctx, s.note, capW, R * 0.27, { maxLines: 3 }) : { lines: [], height: 0 };
        return { nm, mp, sn };
      });
      const capH = Math.max(0, ...caps.map((k) => (k.nm.length + k.mp.length) * lh.name + k.sn.height));
      const noteLay = hasNote ? mdLayout(ctx, c.note, w - R * 0.5, R * 0.33) : { lines: [], height: 0 };
      const noteH = noteLay.lines.length ? noteLay.height + R * 0.5 : 0;
      return { combo: c, mpc, w, caps, capH: capH ? capH + R * 0.12 : 0, noteLay, noteH,
        h: titleH + g.H + (capH ? capH + R * 0.12 : 0) + noteH };
    });
    const width = Math.ceil(pad * 2 + Math.max(...rows.map((r) => r.w)));
    const height = Math.ceil(pad * 2 + rows.reduce((a, r) => a + r.h, 0) + gap * (rows.length - 1));
    return { R, g, pad, titleH, gap, rows, width, height, f, lh };
  }

  function renderCombos(combos, o) {
    const cv = document.createElement("canvas");
    const L = layoutCombos(cv.getContext("2d"), combos, o);
    cv.width = L.width; cv.height = L.height;
    const ctx = cv.getContext("2d");
    const dark = o.bg === "dark";
    const C = dark
      ? { title: "#f5e6c4", name: "#e6d6b6", snote: "#ffd36b", note: "#eadfc9", noteBg: "#1a140d", noteLine: "#6b5636", mp: "#7fc4ff",
          mdMark: "#e2b26b", mdCode: "#ffd9a0", mdQuote: "#b9ab92", codeBg: "rgba(255,255,255,.08)" }
      : { title: "#222", name: "#222", snote: "#8a5a00", note: "#222", noteBg: "rgba(255,255,255,.75)", noteLine: "#b9a37a", mp: "#1f5fb8",
          mdMark: "#8a5a00", mdCode: "#6b3d00", mdQuote: "#555", codeBg: "rgba(0,0,0,.07)" };

    if (dark) {
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, cv.width, cv.height);
      const b = Math.max(2, L.R * 0.07);
      ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = b;
      ctx.strokeRect(b / 2, b / 2, cv.width - b, cv.height - b);
      ctx.strokeStyle = "#3a2a14"; ctx.lineWidth = Math.max(1, b / 2);
      ctx.strokeRect(b * 1.6, b * 1.6, cv.width - b * 3.2, cv.height - b * 3.2);
    }
    const text = (str, x, y, font, color, align) => {
      ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
      if (!dark) { ctx.lineWidth = L.R * 0.07; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineJoin = "round"; ctx.strokeText(str, x, y); }
      ctx.fillText(str, x, y);
    };

    let y = L.pad;
    L.rows.forEach((row, ri) => {
      if (ri > 0 && dark) {
        ctx.strokeStyle = "#3a2a14"; ctx.lineWidth = Math.max(1, L.R * 0.03);
        ctx.beginPath(); ctx.moveTo(L.pad, y - L.gap / 2); ctx.lineTo(cv.width - L.pad, y - L.gap / 2); ctx.stroke();
      }
      if (o.title) text(row.combo.name || "", L.pad, y + L.titleH / 2, L.f.title, C.title);
      if (row.mpc && row.combo.slots.length) {
        const tt = `總 MP ${row.mpc.total}`;
        ctx.font = L.f.title;
        const w0 = o.title && row.combo.name ? ctx.measureText(row.combo.name).width + L.R * 0.4 : 0;
        text(tt, L.pad + w0, y + L.titleH / 2, L.f.name, C.mp);
      }
      const ry = y + L.titleH;
      // 從右往左畫，左邊那格會蓋在右邊那格上，和遊戲一致
      for (let i = row.combo.slots.length - 1; i >= 0; i--) {
        drawSlot(ctx, L.pad + i * L.g.W, ry, L.R, row.combo.slots[i]);
      }
      // 技能名稱和每招註解
      let cy0 = ry + L.g.H + L.R * 0.12;
      row.caps.forEach((k, i) => {
        const cx = L.pad + i * L.g.W + L.g.CX;
        let yy = cy0 + L.lh.name / 2;
        for (const ln of k.nm) { text(ln, cx, yy, L.f.name, C.name, "center"); yy += L.lh.name; }
        for (const ln of k.mp) { text(ln, cx, yy, L.f.name, C.mp, "center"); yy += L.lh.name; }
        if (k.sn.lines.length) mdDraw(ctx, k.sn, cx, yy - L.lh.name / 2, { text: C.snote, mark: C.snote, code: C.snote, codeBg: C.codeBg, quote: C.snote, line: C.noteLine }, "center", dark ? 0 : L.R * 0.07);
      });
      // 整組的註解
      if (row.noteLay.lines.length) {
        const top = ry + L.g.H + row.capH + L.R * 0.15;
        const h = row.noteLay.height + L.R * 0.25;
        ctx.fillStyle = C.noteBg; ctx.strokeStyle = C.noteLine; ctx.lineWidth = Math.max(1, L.R * 0.025);
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(L.pad, top, row.w, h, L.R * 0.12); else ctx.rect(L.pad, top, row.w, h);
        ctx.fill(); ctx.stroke();
        mdDraw(ctx, row.noteLay, L.pad + L.R * 0.25, top + L.R * 0.125,
          { text: C.note, mark: C.mdMark, code: C.mdCode, codeBg: C.codeBg, quote: C.mdQuote, line: C.noteLine, hrW: row.w - L.R * 0.5 }, "left", 0);
      }
      y += row.h + (ri < L.rows.length - 1 ? L.gap : 0);
    });
    return cv;
  }

  function fileSafe(s) {
    return (s || "combo").replace(/[\\/:*?"<>|]+/g, "_").trim() || "combo";
  }

  function download(cv, name) {
    return new Promise((resolve) => {
      cv.toBlob((blob) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fileSafe(name) + ".png";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        resolve();
      }, "image/png");
    });
  }

  async function exportChecked() {
    const list = state.combos.filter((c) => c.checked && c.slots.length);
    if (!list.length) { toast("沒有勾選、或勾選的連擊是空的"); return; }
    const o = exportOptions();
    const mode = document.getElementById("exportMode").value;
    if (mode === "merge") {
      await download(renderCombos(list, o), list.length === 1 ? list[0].name : "連擊合併");
    } else {
      for (const c of list) {
        await download(renderCombos([c], o), c.name || "連擊" + (state.combos.indexOf(c) + 1));
        await new Promise((r) => setTimeout(r, 350));
      }
    }
    toast(mode === "merge" ? "已匯出 1 張圖片" : `已匯出 ${list.length} 張圖片`);
  }

  async function exportOne(ci) {
    const c = state.combos[ci];
    if (!c.slots.length) { toast("這組連擊還是空的"); return; }
    await download(renderCombos([c], exportOptions()), c.name || "連擊" + (ci + 1));
  }

  // ---------- 編輯動作 ----------
  function fixFirst(c) {
    if (c.slots[0] && c.slots[0].effect) {
      c.slots[0].effect = null;
      toast("第一招不能有連擊效果，已移除");
    }
  }
  function curCombo() { return state.combos[sel.c]; }

  function pickSkill(id) {
    const c = curCombo(); if (!c) return;
    if (!canCombo(id)) { toast(`${label("skills", id)}：${RULE_TEXT[RULES[id]]}`); return; }
    if (insertAt !== null) {
      if (c.slots.length >= MAX_SLOTS) { toast("一組連擊最多 10 招"); return; }
      if (insertAt === 0 && notLead(id)) { toast(`${label("skills", id)}：${RULE_TEXT.notLead}`); return; }
      if (c.slots.some((x) => x.skill === id)) { toast(`${label("skills", id)} 已經在這組連擊裡了`); return; }
      c.slots.splice(insertAt, 0, { skill: id, effect: null, note: "" });
      pushRecent(id);
      sel.i = insertAt; insertAt = null;
      commit(); toast(`已插入「${label("skills", id)}」到第 ${sel.i + 1} 招`);
      return;
    }
    if (sel.i === 0 && notLead(id)) { toast(`${label("skills", id)}：${RULE_TEXT.notLead}`); return; }
    if (c.slots.some((x, i) => x.skill === id && i !== sel.i)) { toast(`${label("skills", id)} 已經在這組連擊裡了`); return; }
    if (sel.i < c.slots.length) {
      c.slots[sel.i].skill = id;
    } else if (c.slots.length < MAX_SLOTS) {
      c.slots.push({ skill: id, effect: null, note: "" });
    } else { toast("一組連擊最多 10 招"); return; }
    pushRecent(id);
    sel.i = Math.min(sel.i + 1, MAX_SLOTS - 1);
    commit();
  }
  function pickEffect(id) {
    const c = curCombo(); if (!c) return;
    if (sel.i >= c.slots.length) { toast("先在這格放技能，再設定效果"); return; }
    if (sel.i === 0 && id) { toast("連擊的第一項技能無法設定特殊效果"); return; }
    c.slots[sel.i].effect = id;
    commit();
  }
  function moveSlot(ci, from, to) {
    const c = state.combos[ci];
    if (from < 0 || from >= c.slots.length) return;
    to = Math.max(0, Math.min(c.slots.length - 1, to));
    if (from === to) return;
    const next = c.slots.slice();
    const [s] = next.splice(from, 1);
    next.splice(to, 0, s);
    if (notLead(next[0].skill) && !notLead(c.slots[0].skill)) {
      toast(`${label("skills", next[0].skill)}：${RULE_TEXT.notLead}`); return;
    }
    c.slots = next;
    fixFirst(c);
    sel = { c: ci, i: to };
    commit();
  }
  function removeSlot() {
    const c = curCombo();
    if (sel.i >= c.slots.length) return;
    c.slots.splice(sel.i, 1);
    if (sel.i === 0 && c.slots[0] && notLead(c.slots[0].skill)) {
      toast(`「${label("skills", c.slots[0].skill)}」變成第一招了，它${RULE_TEXT.notLead}`);
    }
    fixFirst(c);
    sel.i = Math.min(sel.i, c.slots.length);
    commit();
  }

  function commit() { insertAt = null; save(); render(); }

  // ---------- 畫面 ----------
  const UI_R = 34;
  const dpr = () => Math.min(window.devicePixelRatio || 1, 3);

  // ---------- 拖曳換位置（自己寫的，電腦和手機都能用） ----------
  // 電腦：按住滑鼠拖動。手機：長按約 0.35 秒（格子浮起）後移動手指拖曳；浮起後不動直接放開＝開技能小卡。
  // 拖動時其他格子會滑開讓位，放開後技能滑進新位置。
  let drag = null;
  function bindSlotDrag(cv, box, ci, i, id) {
    let pend = null;
    const clearPend = () => { if (pend) { clearTimeout(pend.timer); box.classList.remove("lifted"); pend = null; } };
    cv.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || drag) return;
      const touch = e.pointerType === "touch";
      if (touch) lastTouch = Date.now();
      pend = { x0: e.clientX, y0: e.clientY, touch, armed: !touch, timer: null };
      if (touch) pend.timer = setTimeout(() => {
        if (!pend) return;
        pend.armed = true; box.classList.add("lifted");
        if (navigator.vibrate) navigator.vibrate(15);
      }, 350);
    });
    // 手機：格子浮起後，阻止畫面跟著捲動
    cv.addEventListener("touchmove", (e) => { if (drag || (pend && pend.armed)) e.preventDefault(); }, { passive: false });
    cv.addEventListener("pointermove", (e) => {
      if (drag || !pend) return;
      const d = Math.hypot(e.clientX - pend.x0, e.clientY - pend.y0);
      if (!pend.armed) { if (pend.touch && d > 10) clearPend(); return; }
      if (d > 6) { const p = pend; pend = null; clearTimeout(p.timer); startDrag(e, cv, box, ci, i); }
    });
    cv.addEventListener("pointerup", () => {
      if (!pend) return;
      const p = pend; clearPend();
      if (p.touch && p.armed) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 400); skillSheet(id); }
    });
    cv.addEventListener("pointercancel", clearPend);
    cv.addEventListener("click", (e) => { if (suppressClick) { suppressClick = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  function startDrag(e, cv, box, ci, from) {
    const row = box.parentElement;
    const boxes = [...row.querySelectorAll(".slot")].filter((b) => b.dataset.filled === "1");
    const rects = boxes.map((b) => b.getBoundingClientRect());
    const r0 = cv.getBoundingClientRect();
    const ghost = document.createElement("canvas");
    ghost.width = cv.width; ghost.height = cv.height;
    ghost.getContext("2d").drawImage(cv, 0, 0);
    ghost.style.width = r0.width + "px"; ghost.style.height = r0.height + "px";
    ghost.className = "drag-ghost";
    document.body.append(ghost);
    drag = { ci, from, to: from, boxes, rects, ghost, ox: e.clientX - r0.left, oy: e.clientY - r0.top };
    box.classList.remove("lifted"); box.classList.add("drag-src");
    document.body.classList.add("dragging-slot");
    moveGhost(e.clientX, e.clientY);
    window.addEventListener("pointermove", onDragMove, { passive: false });
    window.addEventListener("pointerup", onDragEnd);
    window.addEventListener("pointercancel", cancelDrag);
    window.addEventListener("keydown", onDragKey);
    hideTip();
  }
  function moveGhost(x, y) {
    drag.ghost.style.left = (x - drag.ox) + "px";
    drag.ghost.style.top = (y - drag.oy) + "px";
  }
  function dragTarget(x, y) {
    let best = drag.from, bd = Infinity;
    drag.rects.forEach((r, k) => {
      const cx = r.left + r.width * 0.42, cy = r.top + r.height * 0.3;
      const d = Math.hypot(x - cx, (y - cy) * 1.6);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  function layoutPreview() {
    const n = drag.boxes.length;
    const order = [...Array(n).keys()];
    order.splice(drag.from, 1); order.splice(drag.to, 0, drag.from);
    order.forEach((k, pos) => {
      const a = drag.rects[k], b = drag.rects[pos];
      drag.boxes[k].style.transform = (a === b) ? "" : `translate(${b.left - a.left}px, ${b.top - a.top}px)`;
    });
  }
  function onDragMove(e) {
    if (!drag) return;
    e.preventDefault();
    moveGhost(e.clientX, e.clientY);
    const to = dragTarget(e.clientX, e.clientY);
    if (to !== drag.to) { drag.to = to; layoutPreview(); }
  }
  function endDrag() {
    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragEnd);
    window.removeEventListener("pointercancel", cancelDrag);
    window.removeEventListener("keydown", onDragKey);
    document.body.classList.remove("dragging-slot");
    const d = drag; drag = null;
    d.ghost.remove();
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 300);
    return d;
  }
  function onDragEnd() {
    if (!drag) return;
    const d = endDrag();
    if (d.to !== d.from) moveSlot(d.ci, d.from, d.to);
    render();
    // 放下的那招彈一下
    const boxes = document.querySelectorAll(`.combo[data-ci="${d.ci}"] .slot`);
    const landed = boxes[d.to !== d.from && sel.c === d.ci && sel.i === d.to ? d.to : d.from];
    if (landed) { landed.classList.add("dropped"); setTimeout(() => landed.classList.remove("dropped"), 400); }
  }
  function cancelDrag() { if (!drag) return; endDrag(); render(); }
  function onDragKey(e) { if (e.key === "Escape") cancelDrag(); }

  function slotCanvas(ci, i, slot, selected) {
    const g = geo(UI_R);
    const k = dpr();
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(g.W * k); cv.height = Math.ceil(g.H * k);
    cv.style.width = g.W + "px"; cv.style.height = g.H + "px";
    const ctx = cv.getContext("2d");
    ctx.scale(k, k);
    drawSlot(ctx, 0, 0, UI_R, slot, { selected, empty: !slot });
    cv.title = slot ? `第 ${i + 1} 招：${label("skills", slot.skill)}` + (slot.effect ? `（${label("effects", slot.effect)}）` : "") + "\n" + GRIMOIRE_HINT : "點這格，再從右邊選技能";
    if (slot) bindGrimoire(cv, slot.skill, true);
    cv.onclick = () => { sel = { c: ci, i }; insertAt = null; render(); setPickerOpen(true); };
    const box = el("div", { class: "slot" + (selected ? " on" : "") +
      (insertAt !== null && ci === sel.c && i === insertAt ? " ins-here" : "") }, cv);
    box.style.width = g.W + "px";
    if (slot) { box.dataset.filled = "1"; bindSlotDrag(cv, box, ci, i, slot.skill); }
    if (slot) {
      box.append(el("div", { class: "cap" }, label("skills", slot.skill)));
      if (slot.skill === "Multiple Hunt" && slot.dagger) box.append(el("div", { class: "cap mh" }, "弩＋小刀"));
      if (showMp()) {
        for (const ln of mpLines(computeMP(state.combos[ci]).per[i])) box.append(el("div", { class: "cap mp" + (ln === "斷連" || ln === "未施放" ? " brk" : "") }, ln));
      }
      if (slot.note) { const n = el("div", { class: "cap note md" }); n.innerHTML = mdHtml(slot.note); box.append(n); }
      const bad = slotProblem(state.combos[ci], i);
      if (bad) { box.classList.add("bad"); box.append(el("div", { class: "cap warn" }, "⚠ " + bad)); }
    }
    return box;
  }

  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === "class") e.className = attrs[k];
      else if (k.startsWith("on")) e[k] = attrs[k];
      else if (k in e) e[k] = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    for (const kid of kids) if (kid != null) e.append(kid);
    return e;
  }

  function renderCombosUI() {
    const root = document.getElementById("combos");
    root.innerHTML = "";
    state.combos.forEach((c, ci) => {
      const active = sel.c === ci;
      const head = el("div", { class: "combo-head" },
        el("label", { class: "chk", title: "勾選的連擊會被匯出" },
          el("input", { type: "checkbox", checked: c.checked, onchange: (e) => { c.checked = e.target.checked; save(); } }), "匯出"),
        el("input", { type: "text", value: c.name, placeholder: "連擊名稱",
          oninput: (e) => { c.name = e.target.value; save(); renderPickerInfo(); } }),
        el("span", { class: "count" }, `${c.slots.length}/${MAX_SLOTS}`),
        showMp() && c.slots.length ? el("span", { class: "mp-total" }, `總 MP ${computeMP(c).total}`) : null,
        el("button", { title: "上移", disabled: ci === 0, onclick: () => swapCombo(ci, ci - 1) }, "↑"),
        el("button", { title: "下移", disabled: ci === state.combos.length - 1, onclick: () => swapCombo(ci, ci + 1) }, "↓"),
        el("button", { onclick: () => dupCombo(ci) }, "複製"),
        el("button", { onclick: () => exportOne(ci) }, "匯出這組"),
        el("button", { class: "danger", onclick: () => delCombo(ci) }, "刪除"),
      );
      const row = el("div", { class: "row" });
      const n = c.slots.length;
      for (let i = 0; i < n; i++) row.append(slotCanvas(ci, i, c.slots[i], active && sel.i === i));
      if (n < MAX_SLOTS) row.append(slotCanvas(ci, n, null, active && sel.i >= n));

      const preview = el("div", { class: "md-preview", title: "Markdown 預覽（匯出的圖片會照這個樣子）" });
      const showPreview = () => { preview.hidden = !hasMd(c.note); if (!preview.hidden) preview.innerHTML = mdHtml(c.note); };
      const note = el("textarea", { class: "combo-note", rows: 2, value: c.note || "",
        oninput: (e) => { c.note = e.target.value; save(); showPreview(); } });
      showPreview();
      const box = el("div", { class: "combo" + (active ? " active" : ""), "data-ci": ci }, head, row);
      if (showMp() && c.slots.length) {
        const ns = computeMP(c).notes;
        if (ns.length) box.append(el("div", { class: "mp-notes" }, ns.join("　／　")));
      }
      const bad = c.slots.map((_, i) => slotProblem(c, i)).filter(Boolean);
      if (bad.length) {
        box.classList.add("warn");
        box.append(el("div", { class: "combo-warn" }, "⚠ 這組連擊不符合遊戲規則：" +
          c.slots.map((sl, i) => slotProblem(c, i) ? `第 ${i + 1} 招「${label("skills", sl.skill)}」${slotProblem(c, i)}` : null).filter(Boolean).join("；")));
      }
      if (active) box.append(slotTools(c));
      box.append(note, preview);
      root.append(box);
    });
  }

  function markActive() {
    document.querySelectorAll(".combo").forEach((b) => b.classList.toggle("active", +b.dataset.ci === sel.c));
  }

  function slotTools(c) {
    const has = sel.i < c.slots.length;
    const s = has ? c.slots[sel.i] : null;
    return el("div", { class: "slot-tools" },
      el("button", { disabled: !has || sel.i === 0, onclick: () => moveSlot(sel.c, sel.i, sel.i - 1) }, "◀ 左移"),
      el("button", { disabled: !has || sel.i >= c.slots.length - 1, onclick: () => moveSlot(sel.c, sel.i, sel.i + 1) }, "右移 ▶"),
      el("button", { disabled: !has, onclick: removeSlot }, "移除這招"),
      el("button", { disabled: !(s && s.effect), onclick: () => pickEffect(null) }, "清除效果"),
      el("button", { class: insertAt === sel.i && has ? "on" : "", disabled: !has || c.slots.length >= MAX_SLOTS,
        title: "在這招前面插入一招：按下後再從右邊選技能", onclick: () => toggleInsert(sel.i) }, "向前插入"),
      el("button", { class: insertAt === sel.i + 1 && has ? "on" : "", disabled: !has || c.slots.length >= MAX_SLOTS,
        title: "在這招後面插入一招：按下後再從右邊選技能", onclick: () => toggleInsert(sel.i + 1) }, "向後插入"),
      el("input", { type: "text", class: "slot-note", disabled: !has, value: s ? s.note || "" : "",
        oninput: (e) => { s.note = e.target.value; save(); updateCaption(); } }),
      s && s.skill === "Multiple Hunt" ? el("label", { class: "mh-opt", title: "主手弩＋副手小刀時，多重狩獵會變成獵狼猛襲，下一招 MP 消耗減半" },
        el("input", { type: "checkbox", checked: !!s.dagger, onchange: (e) => {
          if (e.target.checked) s.dagger = true; else delete s.dagger; commit(); } }),
        "弩＋小刀（下一招 MP 減半）") : null,
      el("span", { class: "hint" }, "可以直接拖曳技能換位置"),
    );
  }

  function toggleInsert(at) {
    insertAt = insertAt === at ? null : at;
    render(); setPickerOpen(true);
    if (insertAt !== null) toast(`插入模式：從右邊選一個技能，會插在第 ${at + 1} 招的位置（Esc 取消）`);
  }

  // 打註解時只更新那一格的小字，避免整個畫面重畫讓輸入框失焦
  function updateCaption() {
    const box = document.querySelector(`.combo[data-ci="${sel.c}"] .slot.on`);
    const s = curCombo().slots[sel.i];
    if (!box || !s) return;
    let n = box.querySelector(".cap.note");
    if (s.note) { if (!n) { n = el("div", { class: "cap note md" }); box.append(n); } n.innerHTML = mdHtml(s.note); }
    else if (n) n.remove();
  }

  function swapCombo(a, b) {
    const t = state.combos[a]; state.combos[a] = state.combos[b]; state.combos[b] = t;
    if (sel.c === a) sel.c = b; else if (sel.c === b) sel.c = a;
    commit();
  }
  function dupCombo(ci) {
    const src = state.combos[ci];
    const c = JSON.parse(JSON.stringify(src));
    c.id = newCombo(0).id; c.name = src.name + " 複製";
    state.combos.splice(ci + 1, 0, c);
    sel = { c: ci + 1, i: Math.min(c.slots.length, MAX_SLOTS - 1) };
    commit();
  }
  function delCombo(ci) {
    const c = state.combos[ci];
    if (c.slots.length && !confirm(`刪除「${c.name}」？`)) return;
    state.combos.splice(ci, 1);
    if (!state.combos.length) state.combos.push(newCombo(1));
    sel = { c: Math.min(sel.c, state.combos.length - 1), i: 0 };
    commit();
  }

  function renderPickerInfo() {
    const c = curCombo();
    const info = document.getElementById("selInfo");
    if (!c) { info.textContent = ""; return; }
    const s = c.slots[sel.i];
    let t = `${c.name || "連擊"}・第 ${sel.i + 1} 招`;
    if (s) t += `：${label("skills", s.skill)}` + (s.effect ? ` ＋ ${label("effects", s.effect)}` : "");
    else t += "（空格，選技能放進來）";
    if (insertAt !== null) t = `${c.name || "連擊"}・插入模式：選技能插到第 ${insertAt + 1} 招（Esc 取消）`;
    const firstPos = insertAt !== null ? insertAt === 0 : sel.i === 0;
    if (tab === "skills") t += firstPos ? "　※反灰：不能當第一招或已在這組裡" : "　※反灰：已在這組連擊裡";
    info.textContent = t;
  }

  function cell(kind, id, onClick) {
    const ic = IMG[kind][id];
    const r = kind === "skills" ? RULES[id] : null;
    const b = el("button", { class: "cell", "data-id": kind === "skills" ? id : "",
      title: label(kind, id) + (r ? `（${RULE_TEXT[r]}）` : ""), onclick: onClick },
      el("img", { src: ic ? ic.src : "", alt: "", loading: "lazy" }),
      el("span", {}, label(kind, id)));
    if (r === "notLead") b.append(el("em", { class: "tag" }, "不能當第一招"));
    if (kind === "skills" && showMp()) b.append(el("em", { class: "mpv" }, MP[id] == null ? "MP ?" : `MP ${MP[id]}`));
    if (kind === "skills") { bindGrimoire(b, id); b.title += GRIMOIRE_HINT; }
    const info = kind === "effects" && (window.TORAM_EFFECT_INFO || {})[id];
    if (info) {
      b.removeAttribute("title");
      b.onmouseenter = () => showTip(b, label(kind, id), info);
      b.onmouseleave = hideTip;
    }
    return b;
  }

  function renderPicker() {
    hideTip();
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    const q = norm(document.getElementById("search").value);
    const grid = document.getElementById("grid");
    grid.innerHTML = "";
    grid.classList.toggle("effects", tab === "effects");
    // 搜尋：技能名稱、英文檔名、技能樹、大分類都找得到（「暗殺技能樹」「射擊」都可以），支援模糊搜尋
    const qt = q.replace(/技能樹$|樹$/, "");
    let loose = false;
    const inGroup = (id) => qt && [TREE_OF[id], BIG_OF[id]].some((g) => g && (fuzzy(qt, g, loose) || qt.includes(norm(g))));
    // 篩選：技能樹／大分類、輸出／Buff
    const passFilter = (id) => (!fTrees.size || fTrees.has(TREE_OF[id])) && (!fType || TYPE_OF[id] === fType);
    const match = (kind, id) => (kind !== "skills" || passFilter(id)) &&
      (!q || fuzzy(q, id, loose) || fuzzy(q, label(kind, id), loose) || (kind === "skills" && inGroup(id)));
    // 先找連續符合的；一個都沒有才改用不連續的模糊比對
    if (q) {
      const pool = tab === "skills" ? ICONS.skills.filter((ic) => canCombo(ic.id)) : ICONS.effects;
      loose = !pool.some((ic) => match(tab, ic.id));
    }

    const mode = document.getElementById("groupMode").value;
    document.getElementById("groupMode").hidden = tab !== "skills";
    document.getElementById("filterRow").hidden = tab !== "skills";
    if (tab !== "skills") document.getElementById("filterPanel").hidden = true;
    if (tab === "skills") {
      const usable = (id) => IMG.skills[id] && canCombo(id) && match("skills", id);
      const add = (ids) => { for (const id of ids) grid.append(cell("skills", id, () => pickSkill(id))); };
      const head = (txt, sub) => grid.append(el("div", { class: "grp" + (sub ? " sub" : "") }, txt));
      const grouped = new Set();
      for (const g of GROUPS) for (const id of [...g.dmg, ...g.buff]) grouped.add(id);
      const rest = ICONS.skills.map((ic) => ic.id).filter((id) => !grouped.has(id) && usable(id));
      if (mode === "tree") {
        let big = null;
        for (const g of GROUPS) {
          const ids = [...g.dmg, ...g.buff].filter(usable);
          if (!ids.length) continue;
          if (g.big !== big) { big = g.big; head(big); }
          const h = el("div", { class: "grp sub" }, treeImg(g.tree), g.tree);
          grid.append(h); add(ids);
        }
        if (rest.length) { head("未分類"); add(rest); }
      } else if (mode === "type") {
        for (const [key, title] of [["dmg", "輸出"], ["buff", "Buff／輔助"]]) {
          const ids = GROUPS.flatMap((g) => g[key]).filter(usable);
          if (ids.length) { head(title); add(ids); }
        }
        if (rest.length) { head("未分類"); add(rest); }
      } else if (mode === "mp") {
        const ids = ICONS.skills.map((ic) => ic.id).filter(usable);
        const vals = [...new Set(ids.map((id) => MP[id]))].sort((a, b) => (a == null) - (b == null) || a - b);
        for (const v of vals) {
          const list = ids.filter((id) => MP[id] === v);
          if (list.length) { head(v == null ? "MP 不明" : `MP ${v}`); add(list); }
        }
      } else {
        add(ICONS.skills.map((ic) => ic.id).filter(usable));
      }
    } else {
      grid.append(el("button", { class: "cell none", title: "不設定效果", onclick: () => pickEffect(null) },
        el("span", {}, "✕ 無效果")));
      for (const ic of ICONS.effects) if (match("effects", ic.id)) grid.append(cell("effects", ic.id, () => pickEffect(ic.id)));
    }
    if (!grid.children.length) grid.append(el("div", { class: "hint" }, "找不到符合的圖示"));

    const rw = document.getElementById("recentWrap");
    const rec = document.getElementById("recent");
    rec.innerHTML = "";
    const r = recent.filter((id) => IMG.skills[id] && canCombo(id));
    rw.hidden = tab !== "skills" || !r.length;
    for (const id of r) rec.append(cell("skills", id, () => pickSkill(id)));
    renderPickerInfo();
    updatePickerOff();
  }

  // 反灰：選到第一格時不能當第一招的技能，以及這組連擊裡已經有的技能
  function updatePickerOff() {
    const c = curCombo();
    const ins = insertAt !== null;
    const used = new Set(c ? c.slots.filter((x, i) => ins || i !== sel.i).map((x) => x.skill) : []);
    const first = ins ? insertAt === 0 : sel.i === 0;
    document.querySelectorAll(".picker .cell[data-id]").forEach((b) => {
      const id = b.dataset.id; if (!id) return;
      const lead = first && notLead(id), dup = used.has(id);
      b.classList.toggle("off", lead || dup);
      b.classList.toggle("used", dup);
    });
  }

  function render() {
    if (sel.c >= state.combos.length) sel.c = state.combos.length - 1;
    renderCombosUI();
    renderPickerInfo();
    updatePickerOff();
  }

  // 連擊效果說明的浮動提示
  function showTip(anchor, title, text) {
    const tip = document.getElementById("tip");
    tip.innerHTML = "";
    tip.append(el("b", {}, title), el("div", {}, text));
    tip.hidden = false;
    const r = anchor.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.bottom + 6;
    if (y + h > window.innerHeight - 8) y = r.top - h - 6;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hideTip() { document.getElementById("tip").hidden = true; }

  let toastTimer;
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  // ---------- 綁定 ----------
  document.querySelectorAll(".tab").forEach((b) => b.onclick = () => {
    tab = b.dataset.tab;
    document.getElementById("search").placeholder = tab === "skills" ? "搜尋技能或技能樹…" : "搜尋效果…";
    renderPicker();
  });
  document.getElementById("search").oninput = renderPicker;
  // ---------- 篩選（勾選技能樹、輸出／Buff） ----------
  const FILTER_KEY = "toram-combo-editor-filter";
  const fTrees = new Set();
  let fType = "";
  try {
    const f = JSON.parse(localStorage.getItem(FILTER_KEY)) || {};
    (f.trees || []).forEach((t) => fTrees.add(t)); fType = f.type || "";
  } catch (e) { /* ignore */ }
  function saveFilter() {
    try { localStorage.setItem(FILTER_KEY, JSON.stringify({ trees: [...fTrees], type: fType })); } catch (e) { /* ignore */ }
  }
  const panel = document.getElementById("filterPanel");
  const bigs = [...new Set(GROUPS.map((g) => g.big))];
  for (const big of bigs) {
    const trees = GROUPS.filter((g) => g.big === big).map((g) => g.tree);
    const bigBox = el("input", { type: "checkbox", "data-big": big });
    const box = el("div", { class: "fgroup" },
      el("label", { class: "fbig" }, bigBox, big),
      el("div", { class: "ftrees" }, ...trees.map((t) =>
        el("label", { class: "ftree", title: t }, el("input", { type: "checkbox", "data-tree": t }), treeImg(t), el("span", {}, t)))));
    panel.append(box);
    bigBox.onchange = () => { for (const t of trees) bigBox.checked ? fTrees.add(t) : fTrees.delete(t); syncFilter(); };
  }
  panel.querySelectorAll("input[data-tree]").forEach((b) => b.onchange = () => {
    b.checked ? fTrees.add(b.dataset.tree) : fTrees.delete(b.dataset.tree); syncFilter();
  });
  function syncFilter(skipRender) {
    panel.querySelectorAll("input[data-tree]").forEach((b) => { b.checked = fTrees.has(b.dataset.tree); });
    panel.querySelectorAll("input[data-big]").forEach((b) => {
      const trees = GROUPS.filter((g) => g.big === b.dataset.big).map((g) => g.tree);
      const n = trees.filter((t) => fTrees.has(t)).length;
      b.checked = n === trees.length; b.indeterminate = n > 0 && n < trees.length;
    });
    document.querySelectorAll("#filterType button").forEach((b) => b.classList.toggle("on", b.dataset.v === fType));
    const tg = document.getElementById("filterToggle");
    tg.textContent = (fTrees.size ? `技能樹（${fTrees.size}）` : "技能樹：全部") + (panel.hidden ? " ▾" : " ▴");
    tg.classList.toggle("on", fTrees.size > 0);
    saveFilter();
    if (!skipRender) renderPicker();
  }
  document.getElementById("filterToggle").onclick = () => { panel.hidden = !panel.hidden; syncFilter(true); };
  document.querySelectorAll("#filterType button").forEach((b) => b.onclick = () => { fType = b.dataset.v; syncFilter(); });
  document.getElementById("filterClear").onclick = () => {
    fTrees.clear(); fType = ""; document.getElementById("search").value = ""; syncFilter();
  };
  syncFilter(true);
  try { document.getElementById("optMp").checked = localStorage.getItem(MP_KEY) !== "0"; } catch (e) { /* ignore */ }
  document.getElementById("optMp").onchange = (e) => {
    try { localStorage.setItem(MP_KEY, e.target.checked ? "1" : "0"); } catch (err) { /* ignore */ }
    render(); renderPicker();
  };
  try { const m = localStorage.getItem(MODE_KEY); if (m) document.getElementById("groupMode").value = m; } catch (e) { /* ignore */ }
  document.getElementById("groupMode").onchange = (e) => {
    try { localStorage.setItem(MODE_KEY, e.target.value); } catch (err) { /* ignore */ }
    renderPicker();
  };
  document.getElementById("btnAdd").onclick = () => {
    state.combos.push(newCombo(state.combos.length + 1));
    sel = { c: state.combos.length - 1, i: 0 };
    commit();
    const boxes = document.querySelectorAll(".combo");
    boxes[boxes.length - 1].scrollIntoView({ behavior: "smooth", block: "center" });
  };
  document.getElementById("btnExport").onclick = exportChecked;
  // 操作說明
  const helpModal = document.getElementById("helpModal");
  document.getElementById("btnHelp").onclick = () => { helpModal.hidden = false; };
  document.getElementById("helpClose").onclick = () => { helpModal.hidden = true; };
  helpModal.addEventListener("click", (e) => { if (e.target === helpModal) helpModal.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !helpModal.hidden) helpModal.hidden = true; });
  document.getElementById("btnSave").onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "托蘭連擊存檔.json";
    document.body.appendChild(a); a.click(); a.remove();
  };
  document.getElementById("btnLoad").onclick = () => document.getElementById("fileLoad").click();
  document.getElementById("fileLoad").onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then((t) => {
      const s = sanitize(JSON.parse(t));
      if (!s.combos.length) throw new Error("empty");
      state = s; sel = { c: 0, i: 0 }; commit(); toast("已讀取存檔");
    }).catch(() => toast("讀不到這個存檔"));
    e.target.value = "";
  };
  document.getElementById("btnReset").onclick = () => {
    if (!confirm("清空所有連擊？")) return;
    state = { combos: [newCombo(1)] }; sel = { c: 0, i: 0 }; commit();
  };
  // 點外面時收起選單
  document.addEventListener("click", (e) => {
    document.querySelectorAll("details.opts[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; });
  });
  // 鍵盤：方向鍵選格、Delete 移除
  document.addEventListener("keydown", (e) => {
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const c = curCombo(); if (!c) return;
    if (e.key === "Escape" && insertAt !== null) { insertAt = null; render(); return; }
    if (e.key.startsWith("Arrow")) insertAt = null;
    if (e.key === "ArrowRight") { sel.i = Math.min(sel.i + 1, Math.min(c.slots.length, MAX_SLOTS - 1)); render(); }
    else if (e.key === "ArrowLeft") { sel.i = Math.max(0, sel.i - 1); render(); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); removeSlot(); }
  });

  // ---------- 手機版：技能選擇區塊可以往下收起、往上拉開 ----------
  const isMobile = () => window.matchMedia("(max-width: 860px)").matches;
  function setPickerOpen(open) {
    if (!isMobile()) return;
    document.getElementById("picker").classList.toggle("collapsed", !open);
    document.body.classList.toggle("picker-collapsed", !open);
    document.getElementById("handleLabel").textContent = open ? "技能選擇 ▼" : "技能選擇 ▲";
  }
  (function () {
    const handle = document.getElementById("pickerHandle");
    const picker = document.getElementById("picker");
    let y0 = null;
    handle.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; }, { passive: true });
    handle.addEventListener("touchmove", (e) => { if (y0 !== null) e.preventDefault(); }, { passive: false });
    handle.addEventListener("touchend", (e) => {
      if (y0 === null) return;
      const dy = e.changedTouches[0].clientY - y0; y0 = null;
      if (dy > 30) setPickerOpen(false);
      else if (dy < -30) setPickerOpen(true);
      else setPickerOpen(picker.classList.contains("collapsed"));
      e.preventDefault();
    });
    handle.addEventListener("click", () => setPickerOpen(picker.classList.contains("collapsed")));
  })();

  // 給除錯或自動測試用
  window.ToramCombo = { get state() { return state; }, set state(s) { state = sanitize(s); commit(); },
    renderCombos, pickSkill, pickEffect, select: (c, i) => { sel = { c, i }; render(); } };

  Promise.all(ready).then(() => { render(); renderPicker(); });
})();
