/* Klimaeinkommen Schweiz — Rechner, Diagramme, Sprache.
   Annahmen und Faktoren stehen in model.js, Texte in i18n.js.
   Keine externen Abhängigkeiten. */

(function () {
"use strict";

/* ============ Auszahlung ============ */

// Aufschlag pro Tonne für eine Quelle, die heute schon `paid` trägt
const topUp = (price, paid) => Math.max(0, price - paid);

/* Ertrag pro Kopf und Jahr. Nur der Aufschlag fliesst in den Topf. Angerechnet
   wird allein die CO2-Abgabe auf Heizöl und Gas von 120 Franken pro Tonne; die
   Mineralölsteuer ist eine Strassenabgabe und zählt nicht (siehe model.js). */
function revenuePerPerson(price, scale) {
  const f = (scale === undefined) ? 1 : scale;
  return MODEL.sources.reduce((s, q) => s + q.t * f * topUp(price, q.paid), 0);
}

// Rückzahlung pro Auszahleinheit und Jahr
function rebatePerUnit(price, scale) {
  return revenuePerPerson(price, scale) * MODEL.residents
         * (1 - MODEL.deduction) / MODEL.units;
}

const pathScale = year => PATH_INDEX[year] / INDEX_TODAY;

function priceIn(year) {
  const step = (MODEL.maxPrice - MODEL.minPrice) / (MODEL.endYear - MODEL.startYear);
  return Math.round((MODEL.minPrice + (year - MODEL.startYear) * step) / 5) * 5;
}
function yearAt(price) {
  const span = MODEL.endYear - MODEL.startYear;
  return Math.round(MODEL.startYear +
    (price - MODEL.minPrice) * span / (MODEL.maxPrice - MODEL.minPrice));
}

const CATS = ["food", "fly", "heat", "car", "stuff"];
const STEPS = { food:5, fly:6, heat:4, car:5, stuff:5 };

/* ============ Zustand ============ */

const state = {
  price: MODEL.minPrice,
  adults: 2,
  kids: 2,
  mode: "rough",                                  // rough | exact
  level: { food:2, fly:2, heat:2, car:2, stuff:2 },
  detail: {}
};

const persons   = () => state.adults + state.kids;
const eqPersons = () => state.adults + state.kids * KID_SHARE;
const units     = () => (state.adults === 1 ? 1.5 : state.adults) + state.kids * 0.5;
const sizeEff   = () => SIZE_EFF[Math.min(persons(), 5)] || 0.83;

// Wohnfläche, wenn die Person nichts anderes sagt
const defaultArea = () => {
  const want = 45 + 25 * persons();
  const o = DETAIL.heat.fields.find(f => f.k === "area").opts;
  return o.reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a);
};

function applyPreset(cat) {
  const p = PRESETS[cat][state.level[cat]];
  Object.keys(p).forEach(k => { state.detail[k] = p[k]; });
  if (cat === "heat") state.detail.area = defaultArea();
}
CATS.forEach(applyPreset);

/* ============ Rechnen ============ */

function catTonnes(cat) {
  const c = DETAIL[cat], d = state.detail;
  let t = 0;

  if (cat === "heat") {
    const carrier = c.fields[0];
    const cond    = c.fields[2];
    const kwh = cond.v[cond.opts.indexOf(d.cond)];
    const kg  = carrier.v[carrier.opts.indexOf(d.carrier)];
    t = d.area * kwh * kg / 1000;
  } else if (cat === "car") {
    const drive = c.fields[0];
    t = d.km * drive.v[drive.opts.indexOf(d.drive)] / 1000;
  } else {
    if (c.base) t += c.base;
    c.fields.forEach(function (f) {
      t += (f.kind === "n") ? d[f.k] * f.f : f.v[f.opts.indexOf(d[f.k])];
    });
  }

  if (c.scale === "size") t *= sizeEff();
  if (c.per === "eq")     t *= eqPersons();
  return t;
}

/* Zwei verschiedene Werte, mit Absicht.
   catSector: Auf welchem Preisniveau der Aufschlag erhoben wird. Gilt für den
   ganzen Bereich, damit die saubere Wahl nie teurer kommt als die schmutzige.
   catPaidToday: Was diese Wahl heute tatsächlich an Abgaben kostet. Ein
   Elektroauto zahlt keine Mineralölsteuer, ein Benziner schon. */
function catSector(cat) {
  const c = DETAIL[cat];
  return (c.sectorPaid !== undefined) ? c.sectorPaid : c.paid;
}
function catPaidToday(cat) {
  const c = DETAIL[cat];
  if (!c.paidBy) return c.paid;
  return c.paidBy[cat === "heat" ? state.detail.carrier : state.detail.drive];
}

function compute() {
  let tonnes = 0, newCost = 0, today = 0;
  const per = {}, cost = {};

  CATS.forEach(function (cat) {
    const t = catTonnes(cat);
    const heute = catPaidToday(cat);
    per[cat] = t;
    tonnes  += t;
    newCost += t * topUp(state.price, catSector(cat));   // was neu dazukommt
    today   += t * heute;                                 // was heute schon läuft
    // Was diese Kategorie insgesamt an Klimaabgaben kostet — hier wird
    // sichtbar, dass ein Benziner heute schon viel zahlt und ein E-Auto nicht.
    cost[cat] = t * heute + t * topUp(state.price, catSector(cat));
  });

  const inY = units() * rebatePerUnit(state.price);

  return {
    per: per, cost: cost, tonnes: tonnes,
    inM: inY / 12, outM: newCost / 12,
    todayM: today / 12,
    netM: (inY - newCost) / 12,
    netY: inY - newCost, inY: inY
  };
}

/* ============ Sprache ============ */

const SUPPORTED = ["de", "en"];
let LANG = (function () {
  const q = new URLSearchParams(location.search).get("lang");
  if (SUPPORTED.indexOf(q) > -1) return q;
  if (location.hash === "#en") return "en";
  return "de";
})();

const t = k => (I18N[LANG] && I18N[LANG][k] !== undefined) ? I18N[LANG][k] : (I18N.de[k] || k);

function nf(v, dec) {
  const s = new Intl.NumberFormat(LANG === "de" ? "de-CH" : "en-GB", {
    minimumFractionDigits: dec || 0, maximumFractionDigits: dec === undefined ? 0 : dec
  }).format(v);
  return LANG === "de" ? s.replace(".", ",") : s;   // im Fliesstext steht das Komma
}
const chf = v => nf(Math.round(v)) + ".–";

/* ============ Helfer ============ */

const $  = s => document.querySelector(s);
const $$ = s => Array.prototype.slice.call(document.querySelectorAll(s));

const SEV = ["#00733A", "#3E7F2A", "#8A6D00", "#B3540F", "#C81E21", "#9E1A1C"];
const sevColor = (i, n) =>
  n <= 1 ? SEV[0] : SEV[Math.min(SEV.length - 1, Math.round(i / (n - 1) * (SEV.length - 1)))];

/* Wie stark belastet eine Kategorie, verglichen mit dem Durchschnitt?
   Daraus die Farbe im Genau-Modus. */
function catSeverity(cat) {
  const share = { food:0.20, fly:0.18, heat:0.14, car:0.08, stuff:0.40 }[cat];
  const ref = MODEL.avgT * share * (DETAIL[cat].per === "eq" ? eqPersons() : persons() / 2.2);
  const r = catTonnes(cat) / (ref || 1);
  return Math.max(0, Math.min(1, (r - 0.25) / 1.75));
}

/* ============ Aufbau ============ */

function buildCounts() {
  [["adults", [1,2,3,4,5]], ["kids", [0,1,2,3,4]]].forEach(function (pair) {
    const box = document.querySelector('[data-field="' + pair[0] + '"]');
    if (!box || box.childElementCount) return;
    pair[1].forEach(function (n) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = n; b.dataset.value = n;
      b.setAttribute("aria-pressed", String(state[pair[0]] === n));
      b.addEventListener("click", function () {
        state[pair[0]] = n;
        Array.prototype.forEach.call(box.children, c =>
          c.setAttribute("aria-pressed", String(+c.dataset.value === n)));
        state.detail.area = defaultArea();
        render();
      });
      box.appendChild(b);
    });
  });
}

function buildSliders() {
  const box = $("#sliders");
  if (box.childElementCount) return;
  CATS.forEach(function (cat) {
    const n = STEPS[cat];
    const wrap = document.createElement("div");
    wrap.className = "sl";
    wrap.innerHTML =
      '<div class="sl-top"><label for="sl-' + cat + '" data-i18n="cat.' + cat + '"></label>' +
      '<span class="sl-val" id="slv-' + cat + '"></span></div>' +
      '<input type="range" class="sl-range" id="sl-' + cat + '" min="0" max="' + (n-1) +
      '" step="1" value="' + state.level[cat] + '">' +
      '<div class="sl-ticks" aria-hidden="true">' +
      Array.from({length:n}, () => "<i></i>").join("") + '</div>';
    box.appendChild(wrap);
    wrap.querySelector("input").addEventListener("input", function (e) {
      state.level[cat] = parseInt(e.target.value, 10);
      applyPreset(cat);
      render();
    });
  });
}

function buildExact() {
  const box = $("#exact");
  if (box.childElementCount) return;
  CATS.forEach(function (cat) {
    const g = document.createElement("div");
    g.className = "xg";
    g.innerHTML = '<div class="xg-top"><h4 data-i18n="cat.' + cat + '"></h4>' +
                  '<span class="xg-t" id="xgt-' + cat + '"></span></div>';
    const grid = document.createElement("div");
    grid.className = "xg-grid";

    DETAIL[cat].fields.forEach(function (f) {
      const id = "x-" + f.k;
      const row = document.createElement("div");
      row.className = "xf";
      row.innerHTML = '<label for="' + id + '" data-i18n="f.' + f.k + '"></label>' +
                      '<select id="' + id + '"></select>';
      grid.appendChild(row);

      const sel = row.querySelector("select");
      f.opts.forEach(function (o) {
        const op = document.createElement("option");
        op.value = o;
        sel.appendChild(op);
      });
      sel.addEventListener("change", function (e) {
        state.detail[f.k] = (f.kind === "n") ? parseFloat(e.target.value) : e.target.value;
        render();
      });
    });

    g.appendChild(grid);
    box.appendChild(g);
  });
}

function buildTeuer() {
  const box = $("#teuer");
  box.innerHTML = '<div class="te-head"><span data-i18n="teuer.col1"></span>' +
                  '<span data-i18n="teuer.col2"></span></div>';
  ITEMS.forEach(function (it) {
    const row = document.createElement("div");
    row.className = "te-row";
    row.innerHTML = '<div class="te-name"><span></span><em id="tp-' + it.key + '"></em></div>' +
                    '<div class="te-val" id="tv-' + it.key + '"></div>';
    box.appendChild(row);
  });
}

const HH = [["hh.1",84],["hh.2",82],["hh.3",81],["hh.4",65],["hh.5",63],["hh.6",61],["hh.7",53]];

function buildHousehold() {
  const box = $("#hhRows");
  box.innerHTML = "";
  HH.forEach(function (row) {
    const el = document.createElement("div");
    el.className = "row alt";
    el.innerHTML = '<div class="lab">' + t(row[0]) + '</div>' +
      '<div class="track"><div class="bar-f" style="width:' + row[1] + '%"></div>' +
      '<div class="v">' + row[1] + ' %</div></div>';
    box.appendChild(el);
  });
}

const YEARS = [2028, 2030, 2035, 2040, 2045, 2050];

function buildColumns() {
  const prices = YEARS.map(priceIn);
  const maxP = Math.max.apply(null, prices);
  const pc = $("#priceCols"); pc.innerHTML = "";
  YEARS.forEach(function (y, i) {
    const el = document.createElement("div");
    el.className = "col";
    el.innerHTML = '<div class="cv">' + prices[i] + '</div><div class="cb" style="height:' +
      (prices[i] / maxP * 100) + '%"></div><div class="cl">' + y + '</div>';
    pc.appendChild(el);
  });

  const back = YEARS.map((y,i) => 3 * rebatePerUnit(prices[i], pathScale(y)) / 12);
  const maxB = Math.max.apply(null, back);
  const bc = $("#backCols"); bc.innerHTML = "";
  YEARS.forEach(function (y, i) {
    const el = document.createElement("div");
    el.className = "col alt";
    el.innerHTML = '<div class="cv">' + nf(back[i]) + '</div><div class="cb" style="height:' +
      (back[i] / maxB * 100) + '%"></div><div class="cl">' + y + '</div>';
    bc.appendChild(el);
  });
}

/* Reihenfolge der Einwände: zuerst die häufigsten, dann der Umfang des
   Systems, dann die Umsetzung, zuletzt die grosse Frage nach dem Sinn. */
const FAQ_ORDER = [1, 2, 3, 11, 7, 8, 5, 4, 9, 10, 6];

function buildFaq() {
  const box = $("#faq"); box.innerHTML = "";
  for (const i of FAQ_ORDER) {
    const d = document.createElement("details");
    const s = document.createElement("summary"); s.textContent = t("faq.q" + i);
    const a = document.createElement("div"); a.className = "a"; a.textContent = t("faq.a" + i);
    d.appendChild(s); d.appendChild(a); box.appendChild(d);
  }
}

/* ============ Rendern ============ */

function labelFor(f, v) {
  if (f.kind === "o") return t(f.k + "." + v);
  if (f.unit === "m2") return v + " m²";
  if (f.unit === "km") return nf(v) + " km";
  return v === 0 ? t("u.zero") : v + "× " + t("u." + f.unit);
}

function applyText() {
  document.documentElement.lang = t("html.lang");
  document.title = t("meta.title");
  const md = document.querySelector('meta[name="description"]');
  if (md) md.setAttribute("content", t("meta.desc"));

  $$("[data-i18n]").forEach(function (el) {
    const v = I18N[LANG][el.getAttribute("data-i18n")];
    if (v !== undefined) el.textContent = v;
  });
  $$("[data-lang]").forEach(function (b) {
    const on = b.dataset.lang === LANG;
    b.setAttribute("aria-current", String(on));
    b.title = on ? "" : t("lang.other");
  });

  const mail = $("#ctaMail");
  if (mail) mail.href = "mailto:schulihuli@gmail.com?subject=" + encodeURIComponent(t("cta.subject"));

  ITEMS.forEach((it, i) => { $$("#teuer .te-name span")[i].textContent = t("teuer." + it.key); });

  // Auswahlfelder beschriften
  CATS.forEach(function (cat) {
    DETAIL[cat].fields.forEach(function (f) {
      const sel = $("#x-" + f.k);
      if (!sel) return;
      Array.prototype.forEach.call(sel.options, (o, i) => { o.textContent = labelFor(f, f.opts[i]); });
    });
  });

  buildHousehold(); buildColumns(); buildFaq();
}

function renderTeuer() {
  ITEMS.forEach(function (it) {
    const add = it.kg / 1000 * Math.max(0, state.price - it.paid);
    $("#tp-" + it.key).textContent = it.paid > 0 ? t("teuer.paid").replace("{v}", it.paid) : "";
    const val = $("#tv-" + it.key);
    if (add < 0.005) { val.textContent = t("teuer.nothing"); val.className = "te-val none"; }
    else { val.textContent = "+ " + (add >= 10 ? nf(add) : nf(add, 2)) + " CHF"; val.className = "te-val"; }
  });
}

function render() {
  const r = compute();

  $("#priceVal").textContent = state.price;
  $("#priceYear").textContent = t("price.year").replace("{y}", yearAt(state.price));

  $("#poVal").textContent  = nf(r.inM);
  $("#poYear").textContent = t("out.year").replace("{v}", nf(r.inY));

  renderTeuer();

  // Regler
  CATS.forEach(function (cat) {
    const i = state.level[cat], n = STEPS[cat], col = sevColor(i, n);
    const lab = $("#slv-" + cat);
    if (lab) { lab.textContent = t(cat + "." + i); lab.style.color = col; }
    const rng = $("#sl-" + cat);
    if (rng) {
      rng.style.setProperty("--sl", col);
      rng.value = i;
      Array.prototype.forEach.call(rng.parentNode.querySelectorAll(".sl-ticks i"),
        (tk, j) => { tk.style.background = j <= i ? col : "var(--rule)"; });
    }
  });

  // Auswahlfelder
  CATS.forEach(function (cat) {
    DETAIL[cat].fields.forEach(function (f) {
      const sel = $("#x-" + f.k);
      if (sel) sel.value = state.detail[f.k];
    });
    const tag = $("#xgt-" + cat);
    if (tag) {
      const sv = catSeverity(cat);
      tag.textContent = nf(r.per[cat], 1) + " t · " + nf(r.cost[cat]) + " Fr.";
      tag.style.color = sevColor(Math.round(sv * 5), 6);
    }
  });

  // Ergebnis
  $("#rIn").textContent  = chf(r.inM);
  $("#rOut").textContent = chf(r.outM);
  $("#rNet").textContent = (r.netM >= 0 ? "+" : "−") + " " + chf(Math.abs(r.netM));
  $("#rPaid").textContent = t("r.paid").replace("{v}", chf(r.todayM));

  const total = r.inM + r.outM || 1;
  $("#mIn").style.width  = (r.inM / total * 100) + "%";
  $("#mOut").style.width = (r.outM / total * 100) + "%";

  const neg = r.netM < 0;
  $("#rNetRow").classList.toggle("neg", neg);
  const nearly = Math.abs(r.netM) < 8;
  $("#rVerdict").textContent = nearly ? t("r.even") : (neg ? t("r.lose") : t("r.win"));
  $("#rYear").textContent = t("r.year")
    .replace("{v}", (r.netY >= 0 ? "+" : "−") + nf(Math.abs(r.netY)));

  $("#rFoot").textContent = t("r.foot")
    .replace("{t}", nf(r.tonnes, 1)).replace("{p}", nf(r.tonnes / persons(), 1));
}

function setMode(m) {
  state.mode = m;
  if (m === "rough") CATS.forEach(applyPreset);
  $("#sliders").hidden = (m !== "rough");
  $("#exact").hidden   = (m !== "exact");
  $$("[data-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  render();
}

/* ============ Hero ============ */

function heroSlip() {
  const el = $("#slipVal");
  if (!el) return;
  const target = 3 * rebatePerUnit(MODEL.minPrice) / 12;
  const fmt = v => new Intl.NumberFormat("de-CH",
    { minimumFractionDigits:2, maximumFractionDigits:2 }).format(v);

  el.textContent = fmt(target);                    // immer zuerst der richtige Betrag
  if (document.hidden) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const dur = 900, t0 = performance.now();
  (function step(now) {
    const p = Math.min(1, (now - t0) / dur);
    el.textContent = fmt(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

/* ============ Start ============ */

function setLang(l) {
  if (SUPPORTED.indexOf(l) < 0 || l === LANG) return;
  LANG = l;
  const u = new URL(location.href);
  u.searchParams.set("lang", l);
  history.replaceState(null, "", u);
  applyText(); render();
}

buildCounts(); buildSliders(); buildExact(); buildTeuer();
applyText(); setMode("rough"); heroSlip();

$$("[data-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
$$("[data-mode]").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
$("#price").addEventListener("input", function (e) {
  state.price = parseInt(e.target.value, 10);
  render();
});

})();

