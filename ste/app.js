/* ==========================================================================
   《拆开看看 · Ste 的出厂设置》 V2 — Interactive Responsive Engine
   7 Chapters · Desktop Widescreen Studio + Mobile Scroll · WeChat Hardened
   ========================================================================== */

(function () {
  "use strict";

  const D = window.STE_DATA;
  const TOTAL_CLUES = 23;

  /* ------------------------------------------------------------------------
     1. APPLICATION STATE
     ------------------------------------------------------------------------ */
  const state = {
    lang: "zh", // Default Chinese
    currentChapter: 0,
    visitedChapters: new Set([0]),
    discovered: new Set(["origin"]),
    unboxing: false,
    scratchCleared: [false, false, false],
    emergencyTested: false,
    dnMode: "split", // "split" | "day" | "night"
    splitPct: 50,
    activeWorldTab: 0,
    openXrays: new Set([0]),
    activeXrayFocus: 0,
    openDuels: new Set([0]),
    activeDuelFocus: 0,
    pendulumVal: 56,
    pendulumUserControlled: false,
    openScenarios: new Set([0]),
    finaleUnlocked: false,
    stampedVerdict: null,
    assetsPreloaded: false
  };

  /* ------------------------------------------------------------------------
     2. HAPTICS, CLIPBOARD & TELEMETRY
     ------------------------------------------------------------------------ */
  function haptic(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  function markDiscovered(key) {
    if (!state.discovered.has(key)) {
      state.discovered.add(key);
      renderTelemetry();
    }
  }

  function renderTelemetry() {
    const count = Math.min(TOTAL_CLUES, state.discovered.size);
    const pct = Math.max(6, Math.round((count / TOTAL_CLUES) * 100));
    const lblEl = document.getElementById("telemetry-lbl");
    const cntEl = document.getElementById("telemetry-count");
    const barEl = document.getElementById("telemetry-bar-fill");
    const mobMini = document.getElementById("mob-telemetry-mini");

    if (lblEl) lblEl.textContent = D.meta.telemetryLabel[state.lang];
    if (cntEl) cntEl.textContent = `${count} / ${TOTAL_CLUES}`;
    if (barEl) barEl.style.width = `${pct}%`;
    if (mobMini) mobMini.textContent = `${count}/${TOTAL_CLUES}`;
  }

  function copyToClipboardWeChatSafe(text) {
    const fallbackCopy = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (_) {
        ok = false;
      }
      document.body.removeChild(ta);
      return ok;
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => fallbackCopy()
      );
    }
    return Promise.resolve(fallbackCopy());
  }

  /* ------------------------------------------------------------------------
     3. SILENT BACKGROUND WEBP PRELOADER (0ms LATENCY ON TRANSITIONS)
     ------------------------------------------------------------------------ */
  function ensureImagesInScope(root) {
    (root || document).querySelectorAll("img[data-preload-src]").forEach((img) => {
      const src = img.getAttribute("data-preload-src");
      if (src && !img.getAttribute("src")) {
        img.setAttribute("src", src);
        if (typeof img.decode === "function") {
          img.decode().catch(() => {});
        }
      }
    });
  }

  function startSilentPreload() {
    if (state.assetsPreloaded) return;
    state.assetsPreloaded = true;
    const run = () => ensureImagesInScope(document);
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(run, { timeout: 500 });
    } else {
      window.setTimeout(run, 200);
    }
  }

  /* ------------------------------------------------------------------------
     4. CHAPTER NAVIGATION & ATMOSPHERE
     ------------------------------------------------------------------------ */
  function syncAtmosphere() {
    const c = state.currentChapter;
    document.body.setAttribute("data-chapter", String(c));
    document.body.setAttribute("data-dn-mode", state.dnMode);
    const isDark =
      c === 3 ||
      c === 4 ||
      c === 6 ||
      (c === 2 && state.dnMode === "night");
    document.body.setAttribute("data-dark", isDark ? "true" : "false");
  }

  function renderNavigationMenus() {
    const lang = state.lang;
    const deskNav = document.getElementById("desktop-chapter-nav");
    const mobNav = document.getElementById("mobile-chapter-nav");
    const mobStrip = document.getElementById("mobile-step-strip");
    const mobCurrLbl = document.getElementById("mob-current-chap-lbl");
    const mobPrevBtn = document.getElementById("mob-prev-btn");

    const buildMenu = (container, closeModalOnClick) => {
      if (!container) return;
      container.innerHTML = "";
      D.chaptersNav.forEach((ch) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chapter-nav-item";
        btn.setAttribute("data-active", ch.id === state.currentChapter ? "true" : "false");
        btn.setAttribute("data-visited", state.visitedChapters.has(ch.id) ? "true" : "false");

        btn.innerHTML = `
          <span class="chap-nav-num">${ch.num}</span>
          <span class="chap-nav-icon" aria-hidden="true">${ch.icon}</span>
          <span class="chap-nav-copy">
            <span class="chap-nav-title">${ch.short[lang]}</span>
            <span class="chap-nav-sub">${ch.sub[lang]}</span>
          </span>
          <span class="chap-done-dot" aria-hidden="true"></span>
        `;
        btn.addEventListener("click", () => {
          haptic(10);
          if (closeModalOnClick) {
            document.getElementById("mobile-drawer-backdrop").hidden = true;
          }
          goToChapter(ch.id);
        });
        container.appendChild(btn);
      });
    };

    buildMenu(deskNav, false);
    buildMenu(mobNav, true);

    if (mobStrip) {
      mobStrip.innerHTML = "";
      D.chaptersNav.forEach((ch) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "mob-step-pill";
        pill.setAttribute("aria-label", `${ch.num} ${ch.short[lang]}`);
        pill.setAttribute("data-active", ch.id === state.currentChapter ? "true" : "false");
        pill.setAttribute("data-visited", state.visitedChapters.has(ch.id) ? "true" : "false");
        pill.addEventListener("click", () => {
          haptic(10);
          goToChapter(ch.id);
        });
        mobStrip.appendChild(pill);
      });
    }

    const currObj = D.chaptersNav[state.currentChapter];
    if (mobCurrLbl && currObj) {
      mobCurrLbl.textContent = `${currObj.num} · ${currObj.short[lang]}`;
    }
    if (mobPrevBtn) {
      mobPrevBtn.hidden = state.currentChapter === 0;
    }

    // Footer Prev / Next buttons across chapters
    document.querySelectorAll(".prev-chap-btn").forEach((b) => {
      b.textContent = D.meta.prevChapter[lang];
    });
    document.querySelectorAll("[data-next-btn]").forEach((b) => {
      const nextIdx = Number(b.getAttribute("data-next-btn"));
      const nextObj = D.chaptersNav[nextIdx];
      if (nextObj) {
        b.innerHTML = `<span>${D.meta.nextChapterPrefix[lang]}${nextObj.num} · ${nextObj.short[lang]}</span><span aria-hidden="true">›</span>`;
      }
    });
  }

  function goToChapter(idx) {
    if (idx < 0 || idx > 6) return;
    state.currentChapter = idx;
    state.visitedChapters.add(idx);

    const targetPanel = document.getElementById(`chapter-${idx}`);
    ensureImagesInScope(targetPanel);

    document.querySelectorAll(".chapter-panel").forEach((sec) => {
      const sIdx = Number(sec.getAttribute("data-chapter-idx"));
      sec.setAttribute("data-active", sIdx === idx ? "true" : "false");
    });

    if (idx === 2) markDiscovered(`world_${state.activeWorldTab}`);
    if (idx === 3) markDiscovered(`xray_${state.activeXrayFocus}`);
    if (idx === 4) markDiscovered(`duel_${state.activeDuelFocus}`);
    if (idx === 5) state.openScenarios.forEach((s) => markDiscovered(`scen_${s}`));

    syncAtmosphere();
    renderNavigationMenus();
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (idx === 1) {
      window.requestAnimationFrame(() => {
        resizeAndRepaintScratchCanvases();
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. BILINGUAL CONTENT RENDERER (ALL 7 CHAPTERS)
     ------------------------------------------------------------------------ */
  function renderQuickSpecs() {
    const lang = state.lang;
    document.getElementById("side-spec-heading").textContent = D.quickSpec.heading[lang];
    document.getElementById("mob-spec-heading").textContent = D.quickSpec.heading[lang];

    const fillRows = (el) => {
      if (!el) return;
      el.innerHTML = "";
      D.quickSpec.rows.forEach((r) => {
        const div = document.createElement("div");
        div.className = "quick-spec-row";
        div.innerHTML = `<span class="quick-spec-k">${r.k[lang]}</span><span class="quick-spec-v">${r.v[lang]}</span>`;
        el.appendChild(div);
      });
    };
    fillRows(document.getElementById("side-spec-rows"));
    fillRows(document.getElementById("mob-spec-rows"));
  }

  function renderChapter0() {
    const lang = state.lang;
    const c0 = D.chapter0;
    document.getElementById("c0-tape-title").textContent = c0.tapeTitle[lang];
    document.getElementById("c0-edition-sub").textContent = D.meta.editionBadge[lang];
    document.getElementById("c0-route-tag").textContent = D.meta.routeTag;
    document.getElementById("c0-specimen-title").textContent = c0.specimenTitle[lang];
    document.getElementById("c0-guarantee").textContent = c0.guarantee[lang];
    document.getElementById("c0-warning").textContent = c0.warning[lang];
    document.getElementById("c0-cta-txt").textContent = c0.cta[lang];

    document.getElementById("c0-why-badge").textContent = c0.whyBox.badge[lang];
    document.getElementById("c0-why-title").textContent = c0.whyBox.title[lang];

    const pWrap = document.getElementById("c0-why-paragraphs");
    pWrap.innerHTML = "";
    c0.whyBox.paragraphs[lang].forEach((txt) => {
      const p = document.createElement("p");
      p.textContent = txt;
      pWrap.appendChild(p);
    });

    document.getElementById("c0-rules-title").textContent = c0.whyBox.inspectionRulesTitle[lang];
    const rList = document.getElementById("c0-rules-list");
    rList.innerHTML = "";
    c0.whyBox.inspectionRules[lang].forEach((txt) => {
      const li = document.createElement("li");
      li.textContent = txt;
      rList.appendChild(li);
    });
  }

  function renderChapter1() {
    const lang = state.lang;
    const c1 = D.chapter1;
    document.getElementById("c1-tape-title").textContent = c1.tapeTitle[lang];
    document.getElementById("c1-subtitle").textContent = c1.subtitle[lang];
    document.getElementById("c1-hint").textContent = c1.hint[lang];

    c1.cards.forEach((card, i) => {
      const tEl = document.querySelector(`[data-scratch-title="${i}"]`);
      const rEl = document.querySelector(`[data-scratch-revealed="${i}"]`);
      if (tEl) tEl.textContent = card.revealedTitle[lang];
      if (rEl) rEl.textContent = card.revealed[lang];
    });
    repaintAllScratchCanvases();

    document.getElementById("c1-emergency-lbl").textContent = c1.emergencyBtn.label[lang];
    document.getElementById("emergency-toast").textContent = c1.emergencyBtn.response[lang];

    document.getElementById("c1-paradox-badge").textContent = c1.paradoxBox.badge[lang];
    document.getElementById("c1-paradox-title").textContent = c1.paradoxBox.title[lang];
    document.getElementById("c1-paradox-body").textContent = c1.paradoxBox.body[lang];

    const pList = document.getElementById("c1-paradox-list");
    pList.innerHTML = "";
    c1.paradoxBox.highlights[lang].forEach((h) => {
      const li = document.createElement("li");
      li.textContent = h;
      pList.appendChild(li);
    });
  }

  function renderChapter2() {
    const lang = state.lang;
    const c2 = D.chapter2;
    document.getElementById("c2-tape-title").textContent = c2.tapeTitle[lang];
    document.getElementById("c2-subtitle").textContent = c2.subtitle[lang];
    document.getElementById("c2-comp-hint").textContent = c2.comparatorHint[lang];
    document.getElementById("dn-pill-day-txt").textContent = lang === "zh" ? "白天" : "Jour";
    document.getElementById("dn-pill-night-txt").textContent = lang === "zh" ? "黑夜" : "Nuit";

    const tabsBar = document.getElementById("worlds-tabs-bar");
    tabsBar.innerHTML = "";
    c2.tabs.forEach((tab, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "world-tab-btn";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", idx === state.activeWorldTab ? "true" : "false");
      btn.textContent = tab.pill[lang];
      btn.addEventListener("click", () => {
        haptic(12);
        state.activeWorldTab = idx;
        markDiscovered(`world_${idx}`);
        if (idx === 0) setDayNightMode("day");
        else setDayNightMode("night");
        renderChapter2();
      });
      tabsBar.appendChild(btn);
    });

    const activeTab = c2.tabs[state.activeWorldTab];
    document.getElementById("world-tab-title").textContent = activeTab.title[lang];
    document.getElementById("world-tab-intro").textContent = activeTab.intro[lang];

    const blocksWrap = document.getElementById("world-subblocks");
    blocksWrap.innerHTML = "";
    activeTab.blocks.forEach((b) => {
      const div = document.createElement("div");
      div.className = "world-subblock";
      div.innerHTML = `<h4>${b.h[lang]}</h4><p>${b.p[lang]}</p>`;
      blocksWrap.appendChild(div);
    });
  }

  function getXraySvgIcon(idx) {
    if (idx === 0) {
      return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7 3c0 5 5 6.5 5 9s-5 4-5 9M17 3c0 5-5 6.5-5 9s5 4 5 9"/></svg>`;
    }
    if (idx === 1) {
      return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>`;
    }
    if (idx === 2) {
      return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><circle cx="12" cy="13" r="2"/><path d="M12 7.2V11M10.4 14.3L6.7 16.7M13.6 14.3l3.7 2.4"/></svg>`;
    }
    // Scan 04: Geometric Faceted Prism-Shield (Armor & Heart without broken heart)
    return `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 L20 6 V12.2 C20 16.8 16.5 20.1 12 21.8 C7.5 20.1 4 16.8 4 12.2 V6 L12 2.5 Z"/><path d="M12 2.5 V21.8 M4 6 L12 11.5 L20 6 M6.2 16.5 L12 11.5 L17.8 16.5" opacity="0.82"/></svg>`;
  }

  function triggerXrayScan(idx) {
    state.activeXrayFocus = idx;
    state.openXrays.add(idx);
    markDiscovered(`xray_${idx}`);
    haptic(16);
    renderChapter3(idx);
  }

  function renderChapter3(justScannedIdx) {
    const lang = state.lang;
    const c3 = D.chapter3;
    document.getElementById("c3-tape-title").textContent = c3.tapeTitle[lang];
    document.getElementById("c3-subtitle").textContent = c3.subtitle[lang];
    document.getElementById("c3-lightbox-caption").textContent = c3.lightboxCaption[lang];

    const hotLayer = document.getElementById("xray-hotspots-layer");
    hotLayer.innerHTML = "";
    c3.scans.forEach((sc, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "xray-hotspot-btn";
      b.style.left = `${sc.hotspot.x}%`;
      b.style.top = `${sc.hotspot.y}%`;
      b.setAttribute("data-active", idx === state.activeXrayFocus ? "true" : "false");
      b.innerHTML = `<span>0${idx + 1}</span><span>${sc.shortLabel[lang]}</span>`;
      b.addEventListener("click", () => {
        triggerXrayScan(idx);
        const cardEl = document.getElementById(`xray-card-${idx}`);
        if (cardEl && window.innerWidth < 960) {
          cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
      hotLayer.appendChild(b);
    });

    const stack = document.getElementById("xray-scans-stack");
    stack.innerHTML = "";
    c3.scans.forEach((sc, idx) => {
      const isOpen = state.openXrays.has(idx);
      const card = document.createElement("article");
      card.className = "xray-tile" + (justScannedIdx === idx ? " is-scanning" : "");
      card.id = `xray-card-${idx}`;
      card.setAttribute("data-open", isOpen ? "true" : "false");
      card.innerHTML = `
        <div class="xray-scan-beam" aria-hidden="true"></div>
        <div class="xray-tile-head">
          <span class="xray-icon-box" aria-hidden="true">${getXraySvgIcon(idx)}</span>
          <div class="xray-head-copy">
            <span class="xray-code-tag">${sc.code}</span>
            <h3 class="xray-tile-title">${sc.title[lang]}</h3>
          </div>
          <span class="xray-chevron" aria-hidden="true">›</span>
        </div>
        <div class="xray-tile-body" ${isOpen ? "" : "hidden"}>
          <p class="xray-surface-line">${sc.surface[lang]}</p>
          <p class="xray-deep-line">${sc.deep[lang]}</p>
        </div>
      `;
      card.addEventListener("click", () => {
        if (state.openXrays.has(idx) && state.openXrays.size > 1) {
          state.openXrays.delete(idx);
          renderChapter3();
        } else {
          triggerXrayScan(idx);
        }
      });
      stack.appendChild(card);
    });
  }

  function updatePendulumReadout() {
    const lang = state.lang;
    const readout = document.getElementById("pendulum-readout");
    const orb = document.getElementById("pendulum-orb");
    const track = document.getElementById("pendulum-track");
    if (!readout || !orb) return;

    const v = state.pendulumVal;
    orb.style.left = `${v}%`;
    if (track) track.setAttribute("aria-valuenow", String(Math.round(v)));

    let bucket = "center";
    if (v < 34) bucket = "left";
    else if (v > 66) bucket = "right";
    readout.textContent = D.chapter4.slider.states[bucket][lang];
  }

  function renderChapter4() {
    const lang = state.lang;
    const c4 = D.chapter4;
    document.getElementById("c4-tape-title").textContent = c4.tapeTitle[lang];
    document.getElementById("c4-subtitle").textContent = c4.subtitle[lang];
    document.getElementById("c4-balance-instr").textContent = c4.balanceInstruction[lang];
    document.getElementById("c4-slider-title").textContent = c4.slider.title[lang];
    document.getElementById("c4-left-lbl").textContent = c4.slider.leftLabel[lang];
    document.getElementById("c4-right-lbl").textContent = c4.slider.rightLabel[lang];

    const activeDuel = c4.duels[state.activeDuelFocus];
    const beam = document.getElementById("balance-beam-group");
    if (beam && activeDuel) {
      beam.style.transform = `rotate(${activeDuel.tilt}deg)`;
    }
    document.getElementById("c4-spot-poles").textContent =
      `#${activeDuel.num} · ${activeDuel.left[lang]}  ↔  ${activeDuel.right[lang]}`;
    document.getElementById("c4-spot-insight").textContent = activeDuel.insight[lang];

    const stack = document.getElementById("duels-stack");
    stack.innerHTML = "";
    c4.duels.forEach((d, idx) => {
      const isOpen = state.openDuels.has(idx);
      const card = document.createElement("article");
      card.className = "duel-card";
      card.setAttribute("data-open", isOpen ? "true" : "false");
      card.innerHTML = `
        <div class="duel-head">
          <span class="duel-num">${d.num}</span>
          <div class="duel-vs-row">
            <span class="duel-pole-a">${d.left[lang]}</span>
            <span class="duel-vs-tag">VS</span>
            <span class="duel-pole-b">${d.right[lang]}</span>
          </div>
        </div>
        <div class="duel-body" ${isOpen ? "" : "hidden"}>${d.insight[lang]}</div>
      `;
      card.addEventListener("click", () => {
        haptic(14);
        state.activeDuelFocus = idx;
        markDiscovered(`duel_${idx}`);
        if (state.openDuels.has(idx) && state.openDuels.size > 1) {
          state.openDuels.delete(idx);
        } else {
          state.openDuels.add(idx);
        }
        renderChapter4();
      });
      stack.appendChild(card);
    });

    updatePendulumReadout();
  }

  function renderChapter5() {
    const lang = state.lang;
    const c5 = D.chapter5;
    document.getElementById("c5-tape-title").textContent = c5.tapeTitle[lang];
    document.getElementById("c5-stamp").textContent = c5.stamp[lang];
    document.getElementById("c5-subtitle").textContent = c5.subtitle[lang];
    document.getElementById("c5-hotpot-stamp").textContent =
      lang === "zh" ? "✓ 鸳鸯锅外交方案已批准" : "✓ SOLUTION DIPLOMATIQUE VALIDÉE";
    document.getElementById("c5-culture-lbl").textContent =
      lang === "zh" ? "🎬 他的周日充电片单与爱好" : "🎬 Ses séries noires, animes & plaisirs calmes";

    // Food Whitelist / Blacklist
    const s0 = c5.scenarios[0];
    const wEl = document.getElementById("c5-whitelist");
    const bEl = document.getElementById("c5-blacklist");
    wEl.innerHTML = s0.whitelist[lang].map((x) => `<div><strong>${x}</strong></div>`).join("");
    bEl.innerHTML = s0.blacklist[lang].map((x) => `<div><strong>${x}</strong></div>`).join("");

    // Culture chips
    const s2 = c5.scenarios[2];
    const chipsWrap = document.getElementById("c5-culture-chips");
    chipsWrap.innerHTML = s2.cultureChips[lang].map((c) => `<span class="culture-chip">${c}</span>`).join("");

    // 4 Scenario Cards
    const stack = document.getElementById("scenarios-stack");
    stack.innerHTML = "";
    c5.scenarios.forEach((sc, idx) => {
      const isOpen = state.openScenarios.has(idx);
      const card = document.createElement("article");
      card.className = "scenario-card";
      card.setAttribute("data-open", isOpen ? "true" : "false");

      let extraWidget = "";
      if (idx === 1) {
        const lbl = lang === "zh" ? "冷战 / 赌气概率" : "Guerre froide / Bouderie";
        const val = lang === "zh" ? "0% · 5分钟敞亮直说" : "0 % · 5 min de franchise directe";
        extraWidget = `
          <div class="coldwar-meter-box">
            <div class="coldwar-top-row">
              <span>${lbl}</span>
              <span style="color:#1d6d47;">${val}</span>
            </div>
            <div class="coldwar-bar-track"><div class="coldwar-bar-fill"></div></div>
          </div>
        `;
      } else if (idx === 2) {
        const leftTxt = lang === "zh" ? "网红拥挤都市：🪫 20分钟见底" : "Foule touristique : 🪫 20 min";
        const rightTxt = lang === "zh" ? "海边烧烤·好剧·冰燕麦拿铁：🔋 100%" : "Océan · BBQ · Polar · Oat Latte : 🔋 100 %";
        extraWidget = `
          <div class="food-lists-grid">
            <div class="food-col-card is-black"><strong>${leftTxt}</strong></div>
            <div class="food-col-card is-white"><strong>${rightTxt}</strong></div>
          </div>
        `;
      }

      card.innerHTML = `
        <div class="scenario-head">
          <span class="scenario-icon-medallion" aria-hidden="true">${sc.icon}</span>
          <h3 class="scenario-prompt">${sc.prompt[lang]}</h3>
          <span class="drawer-chevron" aria-hidden="true">${isOpen ? "▴" : "▾"}</span>
        </div>
        <div class="scenario-body" ${isOpen ? "" : "hidden"}>
          <p class="scenario-headline">${sc.headline[lang]}</p>
          ${extraWidget}
          <p class="scenario-result-text">${sc.result[lang]}</p>
        </div>
      `;

      card.addEventListener("click", () => {
        haptic(14);
        markDiscovered(`scen_${idx}`);
        if (state.openScenarios.has(idx) && state.openScenarios.size > 1) {
          state.openScenarios.delete(idx);
        } else {
          state.openScenarios.add(idx);
        }
        renderChapter5();
      });
      stack.appendChild(card);
    });
  }

  function renderChapter6() {
    const lang = state.lang;
    const c6 = D.chapter6;
    document.getElementById("c6-title").textContent = c6.title[lang];
    document.getElementById("c6-line1").textContent = c6.teaserLine1[lang];
    document.getElementById("c6-line2").textContent = c6.teaserLine2[lang];
    document.getElementById("c6-line3").textContent = c6.teaserLine3[lang];
    document.getElementById("c6-tape").textContent = c6.teaserTape[lang];
    document.getElementById("c6-hold-instr").textContent = state.finaleUnlocked
      ? (lang === "zh" ? "✨ 已成功解锁全部心里话" : "✨ Coffre intime déverrouillé")
      : c6.holdInstruction[lang];

    document.getElementById("c6-locked-box-title").textContent =
      lang === "zh" ? "最后一封信尚未解锁" : "Lettre finale verrouillée";
    document.getElementById("c6-locked-box-sub").textContent =
      lang === "zh"
        ? "请长按金色指纹传感器满 2.0 秒，解锁他真正离开法国的原因、2027之后的去向，以及三张微信审核盖章券。"
        : "Maintiens ton doigt 2,0 secondes sur le capteur d'empreinte doré pour déverrouiller l'intégralité de sa lettre et les 3 coupons de verdict WeChat.";

    document.getElementById("vault-locked-placeholder").hidden = state.finaleUnlocked;
    document.getElementById("unlocked-dossier-stack").hidden = !state.finaleUnlocked;

    document.getElementById("c6-unlocked-badge").textContent = c6.unlockedBadge[lang];
    document.getElementById("c6-unlocked-heading").textContent = c6.unlockedHeading[lang];

    const pWrap = document.getElementById("c6-letter-paragraphs");
    pWrap.innerHTML = "";
    c6.unlockedParagraphs[lang].forEach((txt) => {
      const p = document.createElement("p");
      p.textContent = txt;
      pWrap.appendChild(p);
    });

    const tlCard = document.getElementById("c6-timeline-card");
    tlCard.innerHTML = "";
    c6.timelineMilestones.forEach((m) => {
      const row = document.createElement("div");
      row.className = "timeline-row";
      row.innerHTML = `<span class="timeline-year">${m.year[lang]}</span><span class="timeline-text">${m.text[lang]}</span>`;
      tlCard.appendChild(row);
    });

    document.getElementById("c6-verdict-title").textContent = c6.verdictTitle[lang];
    const vList = document.getElementById("c6-verdicts-list");
    vList.innerHTML = "";
    const stampWord = lang === "zh" ? "已盖章" : "TAMPONNÉ";

    c6.verdicts.forEach((v, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "verdict-ticket";
      btn.setAttribute("data-stamped", state.stampedVerdict === idx ? "true" : "false");
      btn.innerHTML = `
        <span class="ticket-stub-icon" aria-hidden="true">${v.icon}</span>
        <span class="ticket-label">${v.label[lang]}</span>
        <span class="ticket-stamp-badge">${stampWord}</span>
      `;
      btn.addEventListener("click", () => {
        state.stampedVerdict = idx;
        haptic([25, 30, 45]);
        renderChapter6();
        const toastEl = document.getElementById("copied-toast");
        copyToClipboardWeChatSafe(v.copyText[state.lang]).then(() => {
          toastEl.textContent = D.chapter6.copiedToast[state.lang];
          toastEl.hidden = false;
          toastEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      });
      vList.appendChild(btn);
    });

    const toastEl = document.getElementById("copied-toast");
    if (toastEl && !toastEl.hidden) {
      toastEl.textContent = c6.copiedToast[lang];
    }
  }

  function applyLanguage(lang) {
    state.lang = lang;
    document.documentElement.setAttribute("lang", lang);

    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-lang-btn") === lang ? "true" : "false");
    });

    document.querySelectorAll("[data-depth-divider]").forEach((el) => {
      el.textContent = D.meta.mobileDepthPrompt[lang];
    });

    renderTelemetry();
    renderQuickSpecs();
    renderNavigationMenus();
    renderChapter0();
    renderChapter1();
    renderChapter2();
    renderChapter3();
    renderChapter4();
    renderChapter5();
    renderChapter6();
  }

  /* ------------------------------------------------------------------------
     6. CHAPTER 1 BRUSHED ALUMINUM <CANVAS> SCRATCH ENGINE
     ------------------------------------------------------------------------ */
  const scratchControllers = [];

  function drawFoilIcon(ctx, iconIdx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = "#1f242b";
    ctx.fillStyle = "#1f242b";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (iconIdx === 0) {
      ctx.beginPath();
      ctx.arc(0, 1, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(-11, -4.5, 9, 6.2);
      ctx.fillRect(2, -4.5, 9, 6.2);
      ctx.beginPath();
      ctx.moveTo(-15, -2.5);
      ctx.lineTo(15, -2.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1, 6, 5.2, 0.15, Math.PI * 0.78);
      ctx.stroke();
    } else if (iconIdx === 1) {
      ctx.rotate(-0.32);
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.lineWidth = 2.1;
      const drawPlate = (x, h) => {
        ctx.beginPath();
        ctx.rect(x - 2.3, -h / 2, 4.6, h);
        ctx.fillStyle = "rgba(31,36,43,0.18)";
        ctx.fill();
        ctx.stroke();
      };
      drawPlate(-11.5, 17);
      drawPlate(-16.5, 11.5);
      drawPlate(11.5, 17);
      drawPlate(16.5, 11.5);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-18, 2, -17, -14, -6.5, -14);
      ctx.bezierCurveTo(-1, -14, 0, -8.5, 0, -7.5);
      ctx.bezierCurveTo(0, -8.5, 1, -14, 6.5, -14);
      ctx.bezierCurveTo(17, -14, 18, 2, 0, 14);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const isCJK = /[\u4e00-\u9fff]/.test(text);
    const units = isCJK ? Array.from(text) : text.split(" ");
    const lines = [];
    let current = "";
    units.forEach((u) => {
      const sep = isCJK || current === "" ? "" : " ";
      const test = current + sep + u;
      if (ctx.measureText(test).width > maxWidth && current !== "") {
        lines.push(current);
        current = u;
      } else {
        current = test;
      }
    });
    if (current) lines.push(current);
    return lines;
  }

  function createScratchController(cardEl, idx) {
    const canvas = cardEl.querySelector("canvas");
    const ctx = canvas.getContext("2d");

    const MASK_W = 240;
    const MASK_H = 100;
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = MASK_W;
    maskCanvas.height = MASK_H;
    const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });

    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let drawing = false;
    let lastNX = 0;
    let lastNY = 0;
    let lastCheck = 0;

    const hairlines = [];
    let seed = (idx + 1) * 1990;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 165; i++) {
      hairlines.push({
        y: rand(),
        x: rand() * 0.35,
        len: 0.3 + rand() * 0.68,
        light: rand() > 0.45,
        alpha: 0.08 + rand() * 0.22
      });
    }

    function render() {
      if (state.scratchCleared[idx] || cssW < 10 || cssH < 10) return;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const grad = ctx.createLinearGradient(0, 0, cssW, cssH * 0.85);
      grad.addColorStop(0.0, "#a7aeb7");
      grad.addColorStop(0.18, "#eef2f6");
      grad.addColorStop(0.36, "#959ca6");
      grad.addColorStop(0.56, "#f7f9fb");
      grad.addColorStop(0.76, "#8c939d");
      grad.addColorStop(1.0, "#dce1e7");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);

      hairlines.forEach((h) => {
        ctx.strokeStyle = h.light
          ? `rgba(255, 255, 255, ${h.alpha})`
          : `rgba(42, 48, 56, ${h.alpha * 0.72})`;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        const py = h.y * cssH;
        ctx.moveTo(h.x * cssW, py);
        ctx.lineTo(Math.min(cssW, (h.x + h.len) * cssW), py);
        ctx.stroke();
      });

      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 2;
      ctx.strokeRect(2.5, 2.5, cssW - 5, cssH - 5);
      ctx.strokeStyle = "rgba(68, 75, 84, 0.32)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(5.5, 5.5, cssW - 11, cssH - 11);

      drawFoilIcon(ctx, idx, 42, cssH / 2);

      const coverStr = D.chapter1.cards[idx].cover[state.lang];
      ctx.font = state.lang === "zh"
        ? '800 17px "PingFang SC", "MiSans", "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif'
        : '800 16.5px "Avenir Next", "Helvetica Neue", sans-serif';
      ctx.textBaseline = "middle";
      const textX = 80;
      const lines = wrapCanvasText(ctx, coverStr, Math.max(90, cssW - textX - 20));
      const lineH = 22;
      const startY = cssH / 2 - ((lines.length - 1) * lineH) / 2;

      lines.forEach((ln, lIdx) => {
        const y = startY + lIdx * lineH;
        ctx.fillStyle = "rgba(255, 255, 255, 0.68)";
        ctx.fillText(ln, textX, y + 1);
        ctx.fillStyle = "#1d2229";
        ctx.fillText(ln, textX, y);
      });

      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(maskCanvas, 0, 0, cssW, cssH);
      ctx.restore();
    }

    function resize() {
      const rect = cardEl.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      cssW = rect.width;
      cssH = rect.height;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      render();
    }

    function checkCoverage() {
      if (state.scratchCleared[idx]) return;
      const data = maskCtx.getImageData(12, 8, MASK_W - 24, MASK_H - 16).data;
      let cleared = 0;
      let total = 0;
      for (let i = 3; i < data.length; i += 16) {
        total++;
        if (data[i] > 128) cleared++;
      }
      if (total > 0 && cleared / total >= 0.48) {
        state.scratchCleared[idx] = true;
        cardEl.setAttribute("data-cleared", "true");
        markDiscovered(`scratch_${idx}`);
        haptic(22);
      }
    }

    function scratchTo(nx1, ny1) {
      maskCtx.save();
      maskCtx.strokeStyle = "#000";
      maskCtx.lineCap = "round";
      maskCtx.lineJoin = "round";
      maskCtx.lineWidth = 26;
      maskCtx.beginPath();
      maskCtx.moveTo(lastNX * MASK_W, lastNY * MASK_H);
      maskCtx.lineTo(nx1 * MASK_W, ny1 * MASK_H);
      maskCtx.stroke();
      maskCtx.restore();

      lastNX = nx1;
      lastNY = ny1;
      render();

      const now = performance.now();
      if (now - lastCheck > 85) {
        lastCheck = now;
        checkCoverage();
      }
    }

    function normPt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        nx: Math.max(0, Math.min(1, (clientX - rect.left) / (rect.width || 1))),
        ny: Math.max(0, Math.min(1, (clientY - rect.top) / (rect.height || 1)))
      };
    }

    canvas.addEventListener(
      "touchstart",
      (e) => {
        if (state.scratchCleared[idx]) return;
        e.preventDefault();
        if (cssW < 10) resize();
        const t = e.touches[0];
        const pt = normPt(t.clientX, t.clientY);
        drawing = true;
        lastNX = pt.nx;
        lastNY = pt.ny;
        scratchTo(pt.nx + 0.006, pt.ny + 0.006);
      },
      { passive: false }
    );

    canvas.addEventListener(
      "touchmove",
      (e) => {
        if (!drawing || state.scratchCleared[idx]) return;
        e.preventDefault();
        const t = e.touches[0];
        const pt = normPt(t.clientX, t.clientY);
        scratchTo(pt.nx, pt.ny);
      },
      { passive: false }
    );

    const endTouch = () => {
      if (!drawing) return;
      drawing = false;
      checkCoverage();
    };
    canvas.addEventListener("touchend", endTouch);
    canvas.addEventListener("touchcancel", endTouch);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    canvas.addEventListener("mousedown", (e) => {
      if (state.scratchCleared[idx]) return;
      e.preventDefault();
      if (cssW < 10) resize();
      const pt = normPt(e.clientX, e.clientY);
      drawing = true;
      lastNX = pt.nx;
      lastNY = pt.ny;
      scratchTo(pt.nx + 0.006, pt.ny + 0.006);
    });

    window.addEventListener("mousemove", (e) => {
      if (!drawing || state.scratchCleared[idx]) return;
      const pt = normPt(e.clientX, e.clientY);
      scratchTo(pt.nx, pt.ny);
    });

    window.addEventListener("mouseup", endTouch);

    return { resize, repaint: render };
  }

  function resizeAndRepaintScratchCanvases() {
    scratchControllers.forEach((c) => c.resize());
  }

  function repaintAllScratchCanvases() {
    scratchControllers.forEach((c) => c.repaint());
  }

  /* ------------------------------------------------------------------------
     7. CHAPTER 2 SPLIT COMPARATOR & CHAPTER 4 PENDULUM + CHAPTER 6 2S HOLD
     ------------------------------------------------------------------------ */
  function setSplitPercent(pct) {
    const clamped = Math.max(8, Math.min(92, pct));
    state.splitPct = clamped;
    const card = document.getElementById("split-scene-card");
    if (card) card.style.setProperty("--split", `${clamped}%`);
  }

  function setDayNightMode(mode) {
    state.dnMode = mode;
    document.getElementById("btn-mode-day").setAttribute("aria-pressed", mode === "day" ? "true" : "false");
    document.getElementById("btn-mode-night").setAttribute("aria-pressed", mode === "night" ? "true" : "false");
    if (mode === "day") setSplitPercent(84);
    else if (mode === "night") setSplitPercent(16);
    else setSplitPercent(50);
    syncAtmosphere();
  }

  function wireInteractiveWidgets() {
    // Chapter 0: Parcel unbox & swinging tag
    const routeTag = document.getElementById("route-tag");
    routeTag.addEventListener("click", () => {
      routeTag.classList.remove("is-swinging");
      void routeTag.offsetWidth;
      routeTag.classList.add("is-swinging");
      haptic(12);
    });

    const unboxAction = () => {
      if (state.unboxing) return;
      state.unboxing = true;
      haptic([20, 30, 45]);
      const stage = document.getElementById("parcel-stage");
      stage.classList.add("is-unboxing");
      window.setTimeout(() => {
        stage.classList.remove("is-unboxing");
        state.unboxing = false;
        goToChapter(1);
      }, 300);
    };
    document.getElementById("unbox-cta-btn").addEventListener("click", unboxAction);
    document.getElementById("wax-seal-btn").addEventListener("click", unboxAction);

    // Chapter 1: Scratch cards + 3D Emergency Mushroom Dome
    document.querySelectorAll(".scratch-card").forEach((el, idx) => {
      scratchControllers.push(createScratchController(el, idx));
    });
    window.addEventListener("resize", resizeAndRepaintScratchCanvases);

    document.getElementById("emergency-btn").addEventListener("click", () => {
      state.emergencyTested = true;
      markDiscovered("emergency");
      const dome = document.getElementById("mushroom-dome");
      const toast = document.getElementById("emergency-toast");
      const chap1 = document.getElementById("chapter-1");
      toast.hidden = false;
      dome.classList.add("is-pressed");
      chap1.classList.remove("is-jolting");
      void chap1.offsetWidth;
      chap1.classList.add("is-jolting");
      haptic([35, 25, 55]);
      window.setTimeout(() => dome.classList.remove("is-pressed"), 240);
    });

    // Chapter 2: Day/Night buttons + Split drag
    document.getElementById("btn-mode-day").addEventListener("click", () => {
      haptic(12);
      setDayNightMode(state.dnMode === "day" ? "split" : "day");
    });
    document.getElementById("btn-mode-night").addEventListener("click", () => {
      haptic(12);
      setDayNightMode(state.dnMode === "night" ? "split" : "night");
    });

    const splitCard = document.getElementById("split-scene-card");
    let draggingSplit = false;
    const scrubSplit = (clientX) => {
      const rect = splitCard.getBoundingClientRect();
      const pct = ((clientX - rect.left) / (rect.width || 1)) * 100;
      setSplitPercent(pct);
      if (pct < 32 && state.dnMode !== "night") {
        state.dnMode = "night";
        syncAtmosphere();
      } else if (pct > 68 && state.dnMode !== "day") {
        state.dnMode = "day";
        syncAtmosphere();
      } else if (pct >= 32 && pct <= 68 && state.dnMode !== "split") {
        state.dnMode = "split";
        syncAtmosphere();
      }
    };

    splitCard.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        draggingSplit = true;
        scrubSplit(e.touches[0].clientX);
      },
      { passive: false }
    );
    splitCard.addEventListener(
      "touchmove",
      (e) => {
        if (!draggingSplit) return;
        e.preventDefault();
        scrubSplit(e.touches[0].clientX);
      },
      { passive: false }
    );
    splitCard.addEventListener("touchend", () => {
      draggingSplit = false;
    });
    splitCard.addEventListener("mousedown", (e) => {
      e.preventDefault();
      draggingSplit = true;
      scrubSplit(e.clientX);
    });
    window.addEventListener("mousemove", (e) => {
      if (draggingSplit) scrubSplit(e.clientX);
    });
    window.addEventListener("mouseup", () => {
      draggingSplit = false;
    });

    // Chapter 4: Autonomous + Draggable Pendulum Orb
    const track = document.getElementById("pendulum-track");
    let draggingOrb = false;

    const loopPendulum = (ts) => {
      if (state.currentChapter === 4 && !state.pendulumUserControlled && !draggingOrb) {
        state.pendulumVal = 56 + Math.sin(ts * 0.0018) * 9;
        updatePendulumReadout();
      }
      window.requestAnimationFrame(loopPendulum);
    };
    window.requestAnimationFrame(loopPendulum);

    const scrubOrb = (clientX) => {
      const rect = track.getBoundingClientRect();
      state.pendulumUserControlled = true;
      state.pendulumVal = Math.max(4, Math.min(96, ((clientX - rect.left) / (rect.width || 1)) * 100));
      updatePendulumReadout();
    };

    track.addEventListener(
      "touchstart",
      (e) => {
        e.preventDefault();
        draggingOrb = true;
        haptic(10);
        scrubOrb(e.touches[0].clientX);
      },
      { passive: false }
    );
    track.addEventListener(
      "touchmove",
      (e) => {
        if (!draggingOrb) return;
        e.preventDefault();
        scrubOrb(e.touches[0].clientX);
      },
      { passive: false }
    );
    track.addEventListener("touchend", () => {
      draggingOrb = false;
    });
    track.addEventListener("mousedown", (e) => {
      e.preventDefault();
      draggingOrb = true;
      scrubOrb(e.clientX);
    });
    window.addEventListener("mousemove", (e) => {
      if (draggingOrb) scrubOrb(e.clientX);
    });
    window.addEventListener("mouseup", () => {
      draggingOrb = false;
    });

    // Chapter 6: 2.0-Second Biometric Fingerprint Hold
    const pad = document.getElementById("fingerprint-pad");
    const ring = document.getElementById("fp-ring-progress");
    const CIRC = 263.89;
    const HOLD_MS = 2000;
    let holding = false;
    let progress = 0;
    let lastTs = 0;

    const updateRing = () => {
      ring.style.strokeDashoffset = String(CIRC * (1 - progress));
    };

    const unlockVault = () => {
      holding = false;
      progress = 1;
      updateRing();
      pad.classList.remove("is-holding");
      state.finaleUnlocked = true;
      markDiscovered("vault");
      haptic([30, 40, 85]);
      renderChapter6();

      if (window.innerWidth < 960) {
        window.setTimeout(() => {
          const stack = document.getElementById("unlocked-dossier-stack");
          if (stack) stack.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    };

    const tickHold = (ts) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(64, ts - lastTs);
      lastTs = ts;

      if (!state.finaleUnlocked) {
        if (holding) {
          progress = Math.min(1, progress + dt / HOLD_MS);
          updateRing();
          if (progress >= 1) unlockVault();
        } else if (progress > 0) {
          progress = Math.max(0, progress - dt / 650);
          updateRing();
        }
      }
      window.requestAnimationFrame(tickHold);
    };
    window.requestAnimationFrame(tickHold);

    const startHold = (e) => {
      if (state.finaleUnlocked) return;
      if (e && e.cancelable) e.preventDefault();
      holding = true;
      pad.classList.add("is-holding");
      haptic(15);
    };

    const stopHold = (e) => {
      if (!holding) return;
      if (e && e.cancelable) e.preventDefault();
      holding = false;
      pad.classList.remove("is-holding");
    };

    pad.addEventListener("touchstart", startHold, { passive: false });
    pad.addEventListener("touchend", stopHold, { passive: false });
    pad.addEventListener("touchcancel", stopHold, { passive: false });
    pad.addEventListener("contextmenu", (e) => e.preventDefault());
    pad.addEventListener("mousedown", startHold);
    window.addEventListener("mouseup", stopHold);
    pad.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") startHold(e);
    });
    pad.addEventListener("keyup", (e) => {
      if (e.key === " " || e.key === "Enter") stopHold(e);
    });
  }

  /* ------------------------------------------------------------------------
     8. GLOBAL WIRING & INITIALIZATION
     ------------------------------------------------------------------------ */
  function init() {
    // Language switchers
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-lang-btn");
        if (target && target !== state.lang) {
          haptic(10);
          applyLanguage(target);
        }
      });
    });

    // Chapter goto buttons
    document.querySelectorAll("[data-goto-chap]").forEach((btn) => {
      btn.addEventListener("click", () => {
        haptic(14);
        goToChapter(Number(btn.getAttribute("data-goto-chap")));
      });
    });

    // Mobile sticky bar back & quick-jump modal
    document.getElementById("mob-prev-btn").addEventListener("click", () => {
      if (state.currentChapter > 0) {
        haptic(10);
        goToChapter(state.currentChapter - 1);
      }
    });

    const backdrop = document.getElementById("mobile-drawer-backdrop");
    document.getElementById("mob-drawer-open-btn").addEventListener("click", () => {
      haptic(10);
      backdrop.hidden = false;
    });
    document.getElementById("mob-drawer-close-btn").addEventListener("click", () => {
      backdrop.hidden = true;
    });
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.hidden = true;
    });

    wireInteractiveWidgets();
    applyLanguage("zh");
    goToChapter(0);
    startSilentPreload();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
