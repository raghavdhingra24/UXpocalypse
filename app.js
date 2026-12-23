/* ============================================================
   SAPDRIVE — a deliberately hostile (but finishable) UX maze
   ============================================================ */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------
     State
     ------------------------------------------------------------ */
  const COOKIE_KEYS = ["analytics", "ads", "partners"];
  const COOKIE_LABELS = { analytics: "Analytics", ads: "Ads", partners: "Partners" };
  const FREQ = [
    { id: "never", name: "Never", detail: "0 emails, forever-ish" },
    { id: "monthly", name: "Monthly", detail: "≈ 1 email per month" },
    { id: "weekly", name: "Weekly", detail: "≈ 1 email per week" },
    { id: "daily", name: "Daily", detail: "≈ 1 email per day" },
    { id: "blink", name: "Every 5 min", detail: "≈ 288 emails per day" }
  ];
  const WORD_TARGET = 50;

  const state = {
    cookies: { essential: true, analytics: true, ads: true, partners: true },
    cookiesOptedOut: false,
    newsletterIndex: 3,
    newsletterOptedOut: false,
    planOptedOut: false,
    deleted: false,
    escapeShown: false,
    deleteRevealed: false,
    cookieChoiceMade: false,
    reason: "",
    quizAnswers: { q1: null, q2: null, q3: null },
    quizLocked: false,
    cartCount: 0,
    cartTotal: 0
  };

  /* ------------------------------------------------------------
     DOM references
     ------------------------------------------------------------ */
  const site = $("#site");
  const ending = $("#ending");
  const cookieOverlay = $("#cookieOverlay");
  const cookieBanner = $("#cookieBanner");
  const cookieModal = $("#cookieModal");
  const cookieClose = $("#cookieClose");
  const cookieMain = $("#cookieMain");
  const cookieConfirm = $("#cookieConfirm");
  const cookieEscape = $("#cookieEscape");
  const dodgeMeter = $("#dodgeMeter");
  const dodgeCountEl = $("#dodgeCount");
  const reasonOverlay = $("#reasonOverlay");
  const reasonInput = $("#reasonInput");
  const wordMeter = $(".word-meter");
  const wordStatus = $("#wordStatus");
  const wordHint = $("#wordHint");
  const wordFill = $("#wordFill");
  const reasonError = $("#reasonError");
  const reasonErrorCount = $("#reasonErrorCount");
  const trapOverlay = $("#trapOverlay");
  const trapModal = $("#trapModal");
  const processingOverlay = $("#processingOverlay");
  const processFill = $("#processFill");
  const processingLine = $("#processingLine");
  const toastStack = $("#toastStack");
  const newsletterRange = $("#newsletterRange");
  const newsletterCard = $("#newsletter-card");
  const resubscribeBtn = $("#resubscribeBtn");
  const freqName = $("#freqName");
  const freqDetail = $("#freqDetail");
  const newsletterFineprint = $("#newsletterFineprint");
  const upgradeCard = $("#upgrade-card");
  const planStatus = $("#planStatus");
  const upgradeDesc = $("#upgradeDesc");
  const cancelUpgradeBtn = $("#cancelUpgradeBtn");
  const reupgradeBtn = $("#reupgradeBtn");
  const productUpgradeBtn = $("#productUpgradeBtn");
  const deleteAccountBtn = $("#deleteAccountBtn");
  const dangerCard = $("#delete-card");
  const deleteLead = $("#deleteLead");
  const prereqBox = $("#prereqBox");
  const prereqList = $("#prereqList");
  const prereqGoBtn = $("#prereqGoBtn");
  const cartBtn = $("#cartBtn");
  const cartCount = $("#cartCount");
  const accountOverlay = $("#accountOverlay");
  const accountBtn = $("#accountBtn");
  const accountClose = $("#accountClose");
  const accountPlanOption = $("#accountPlanOption");
  const accountDeleteOption = $("#accountDeleteOption");
  const accountPlanSummary = $("#accountPlanSummary");
  const accountEscape = $("#accountEscape");
  const escapeBanner = $("#escapeBanner");
  const escapeChip = $("#escapeChip");
  const escapeTitle = $("#escapeTitle");
  const escapeSub = $("#escapeSub");
  const quizOverlay = $("#quizOverlay");
  const quizClose = $("#quizClose");
  const quizTitle = $("#quizTitle");
  const quizContinueBtn = $("#quizContinueBtn");

  const trapViews = {
    "1": $("#trap1"),
    "2": $("#trap2"),
    "3a": $("#trap3a"),
    "3b": $("#trap3b")
  };

  /* ------------------------------------------------------------
     Overlay / focus helpers
     ------------------------------------------------------------ */
  const overlayStack = [];

  function openOverlay(el, focusEl = null) {
    el.hidden = false;
    if (!overlayStack.includes(el)) overlayStack.push(el);
    document.body.classList.add("has-overlay");
    // Old toasts belong to the screen behind the new modal; don't let them cover it.
    toastStack.replaceChildren();
    if (focusEl) {
      setTimeout(() => {
        if (!el.hidden) focusEl.focus({ preventScroll: true });
      }, 70);
    }
  }

  function closeOverlay(el) {
    el.hidden = true;
    const index = overlayStack.indexOf(el);
    if (index > -1) overlayStack.splice(index, 1);
    if (!overlayStack.length) document.body.classList.remove("has-overlay");
  }

  function topOverlay() {
    return overlayStack[overlayStack.length - 1] || null;
  }

  function getFocusable(root) {
    return $$(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      root
    ).filter((el) => !el.closest("[hidden]") && el.getClientRects().length > 0);
  }

  function restartAnimation(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function scrollToEl(el, block = "center") {
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block });
  }

  /* ------------------------------------------------------------
     Toasts
     ------------------------------------------------------------ */
  function toast(message, tone = "", duration = 3400) {
    while (toastStack.children.length >= 2) toastStack.firstElementChild.remove();
    const el = document.createElement("div");
    el.className = "toast" + (tone ? ` toast-${tone}` : "");
    el.textContent = message;
    toastStack.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-leaving");
      setTimeout(() => el.remove(), 240);
    }, duration);
  }

  /* ============================================================
     DASHBOARD
     ============================================================ */
  function optionalCookiesOn(cookies = state.cookies) {
    return COOKIE_KEYS.filter((key) => cookies[key]);
  }

  function isCookieTaskDone() {
    return state.cookiesOptedOut && optionalCookiesOn().length === 0;
  }

  function taskStatus() {
    return {
      cookies: isCookieTaskDone(),
      newsletter: state.newsletterOptedOut,
      plan: state.planOptedOut,
      account: state.deleted
    };
  }

  function getMissingTasks() {
    const missing = [];
    if (!isCookieTaskDone()) {
      const n = optionalCookiesOn().length;
      missing.push({
        key: "cookies",
        label: n > 0
          ? `Cookie jar: ${n} non-essential cookie${n === 1 ? "" : "s"} still active`
          : "Cookie jar: rejection not saved yet"
      });
    }
    if (!state.newsletterOptedOut) {
      missing.push({
        key: "newsletter",
        label: `Sap-Letter: still sending ${FREQ[state.newsletterIndex].name} emails`
      });
    }
    if (!state.planOptedOut) {
      missing.push({ key: "plan", label: "SapDrive Plus: still billing $9.99/mo" });
    }
    return missing;
  }

  function renderEscapeBanner(allClear) {
    escapeBanner.classList.toggle("is-clear", allClear);
    escapeBanner.classList.toggle("is-blocked", !allClear && state.deleteRevealed);
    if (allClear) {
      escapeChip.textContent = "THE GREAT ESCAPE · ALL CLEAR";
      escapeChip.className = "chip chip-lime";
      escapeTitle.textContent = state.deleteRevealed
        ? "All clear! The Danger Zone is open."
        : "All clear! You're ready to delete your account.";
      escapeSub.textContent = state.deleteRevealed
        ? "You've opted out of everything. The delete button below is real now — first the mandatory exit quiz, then your 50-word essay."
        : "Every task is done. Click “Delete my account…” above to open the Danger Zone, take the exit quiz, and get the real ending.";
    } else if (state.deleteRevealed) {
      escapeChip.textContent = "DELETE ACCOUNT · NOT SO FAST";
      escapeChip.className = "chip chip-coral";
      escapeTitle.textContent = "You need to finish The Great Escape first.";
      escapeSub.textContent = "Deleting your account is locked until you complete your escape plan below. Finish every task, then come back to the Danger Zone.";
    } else {
      escapeChip.textContent = "THE GREAT ESCAPE";
      escapeChip.className = "chip chip-lime";
      escapeTitle.textContent = "The great escape";
      escapeSub.textContent = "Opt out of everything, delete your account, keep your dignity. Complete the tasks below to unlock the Danger Zone.";
    }
  }

  function renderDashboard() {
    const done = taskStatus();
    const doneCount = Object.values(done).filter(Boolean).length;
    const allClear = done.cookies && done.newsletter && done.plan;

    // Mission checklist
    $$(".mission-list li").forEach((li) => {
      const button = $(".mission-link", li);
      button.classList.toggle("is-done", Boolean(done[li.dataset.task]));
    });
    $("#progressLabel").textContent = doneCount === 4 ? "4 / 4 — ALL CLEAR" : `${doneCount} / 4 done`;
    $("#progressFill").style.width = `${(doneCount / 4) * 100}%`;
    $("#progressBar").setAttribute("aria-valuenow", String(doneCount));
    $("#missionCard").classList.toggle("is-complete", allClear);
    $("#missionTitle").textContent = allClear
      ? (state.deleteRevealed
          ? "All clear! The Danger Zone is open."
          : "All clear! You may delete your account.")
      : "Opt out of everything. Delete everything. Keep your dignity.";
    $("#missionSub").textContent = allClear
      ? (state.deleteRevealed
          ? "Everything is opted out. Head to the Danger Zone below for the mandatory exit quiz, essay, and real ending."
          : "Everything is opted out. Click “Delete my account…” above to open the Danger Zone and take the mandatory exit quiz.")
      : "Complete all four tasks to unlock the real ending. Yes, there is a real ending.";

    // Cookie card
    const activeCookies = optionalCookiesOn();
    const n = activeCookies.length;
    const cookieDone = isCookieTaskDone();
    $("#taskCookieDetail").textContent = cookieDone
      ? "0 non-essential cookies. Jar: empty."
      : n > 0
        ? `${n} non-essential cookie${n === 1 ? "" : "s"} still nibbling`
        : "All toggles off — save your choices to seal it";
    $("#cookieStatusText").textContent = cookieDone
      ? "0 non-essential cookies. Your jar is empty and the cats are pretending not to cry."
      : n === 0
        ? "Your jar has 0 non-essential cookies lined up. Open cookie settings and press save to make it official."
        : `${n} non-essential cookie${n === 1 ? " is" : "s are"} currently nibbling on your data. They're very friendly.`;
    COOKIE_KEYS.forEach((key) => {
      const pill = $(`[data-pill="${key}"]`);
      const on = Boolean(state.cookies[key]);
      pill.classList.toggle("is-on", on);
      pill.classList.toggle("is-off", !on);
      pill.textContent = `${COOKIE_LABELS[key]}: ${on ? "ON" : "OFF"}`;
    });
    $("#openCookiesBtn").textContent = state.cookiesOptedOut ? "Review cookie settings" : "Open cookie settings";

    // Newsletter
    const freq = FREQ[state.newsletterIndex];
    $("#taskNewsletterDetail").textContent = state.newsletterOptedOut
      ? "Unsubscribed. 0 emails, forever-ish."
      : `Currently: ${freq.name} (${freq.detail})`;
    updateNewsletterUI();

    // Upgrade / plan
    $("#taskPlanDetail").textContent = state.planOptedOut
      ? "Cancelled. Now on SapDrive Basic (brave)."
      : "Currently paying $9.99/mo for 2TB of vibes";
    renderPlan();

    // The Great Escape panel + blocked/clear banner (entry button only after Delete clicked)
    accountPlanOption.hidden = !state.deleteRevealed;
    accountEscape.hidden = !state.escapeShown;
    renderEscapeBanner(allClear);

    // Account task + danger zone (hidden until chosen from the account dialog)
    $("#taskAccountDetail").textContent = state.deleted
      ? "Deleted. You are free."
      : !state.deleteRevealed
        ? (allClear
            ? "All clear! Click “Delete my account…” above."
            : "Locked until the three tasks above are done")
        : allClear
          ? "Unlocked! Take the mandatory exit quiz, then delete below."
          : "Danger Zone open below — finish the three tasks above first.";
    dangerCard.hidden = !(state.escapeShown && state.deleteRevealed);
    dangerCard.classList.toggle("is-ready", allClear);
    if (allClear) {
      deleteLead.textContent = "Everything is opted out. We have no legal way to keep you. (We checked.) Click below to take the mandatory exit quiz, then the reason-for-leaving essay.";
      deleteAccountBtn.textContent = "Delete my account & vanish (for real)";
      prereqBox.hidden = true;
    } else {
      deleteLead.textContent = "Finish your escape plan above, then come back here for the real ending. The button below will tell you what's missing.";
      deleteAccountBtn.textContent = "Delete my account…";
      const missing = getMissingTasks();
      if (state.deleteRevealed || !prereqBox.hidden) {
        prereqBox.hidden = false;
        renderPrereqBox(missing);
      }
    }
  }

  function renderPrereqBox(missing) {
    prereqList.replaceChildren();
    missing.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = item.label;
      prereqList.appendChild(li);
    });
    prereqGoBtn.dataset.target = missing[0]?.key || "";
    prereqGoBtn.textContent = "Take me to the first unfinished joy →";
  }

  function renderPlan() {
    const cancelled = state.planOptedOut;
    upgradeCard.classList.toggle("is-cancelled", cancelled);
    planStatus.textContent = cancelled ? "CANCELLED" : "ACTIVE";
    planStatus.classList.toggle("is-cancelled", cancelled);
    planStatus.classList.toggle("is-active", !cancelled);
    upgradeDesc.textContent = cancelled
      ? "You're on SapDrive Basic: 0GB cloud, 0 priority cat support, and 100% character-building. Dave's computer is breathing a sigh of relief."
      : "Your upgrade is active. 2TB of cloud storage, priority cat support, and the warm feeling of paying $9.99/month for a service you have opened twice.";
    cancelUpgradeBtn.hidden = cancelled;
    reupgradeBtn.hidden = !cancelled;
    productUpgradeBtn.textContent = cancelled ? "Re-upgrade to Plus" : "Upgrade to Plus";
    productUpgradeBtn.disabled = !cancelled;
    productUpgradeBtn.setAttribute("aria-disabled", String(!cancelled));
    productUpgradeBtn.title = cancelled ? "Return to SapDrive Plus" : "You are already on SapDrive Plus";
    accountPlanSummary.textContent = cancelled ? "SapDrive Basic (free-ish)" : "SapDrive Plus ($9.99/mo)";
  }

  /* ============================================================
     NEWSLETTER FREQUENCY
     ============================================================ */
  function updateNewsletterUI(previewIndex = null) {
    const optedOut = state.newsletterOptedOut;
    const index = optedOut ? 0 : previewIndex !== null ? previewIndex : state.newsletterIndex;
    const freq = FREQ[index] || FREQ[0];

    freqName.textContent = optedOut ? "Never (allegedly)" : freq.name;
    freqDetail.textContent = optedOut ? "0 emails, forever-ish" : freq.detail;
    newsletterRange.value = String(index);
    newsletterRange.disabled = optedOut;
    newsletterRange.setAttribute(
      "aria-valuetext",
      optedOut ? "Never, zero emails" : `${freq.name}, ${freq.detail}`
    );
    newsletterCard.classList.toggle("is-opted-out", optedOut);
    resubscribeBtn.hidden = !optedOut;
    newsletterFineprint.innerHTML = optedOut
      ? "You are receiving <strong>0 emails</strong>. The cats are inconsolable. This is what you wanted."
      : "Drag the slider to <strong>Never</strong> to reduce your dosage to zero. Good luck.";
  }

  newsletterRange.addEventListener("input", () => {
    if (state.newsletterOptedOut) return;
    updateNewsletterUI(Number(newsletterRange.value));
  });

  newsletterRange.addEventListener("change", () => {
    if (state.newsletterOptedOut) return;
    const index = Number(newsletterRange.value);
    if (index === 0) {
      openTrap("1", "#trap1KeepBtn");
      return;
    }
    state.newsletterIndex = index;
    updateNewsletterUI();
    renderDashboard();
  });

  resubscribeBtn.addEventListener("click", () => {
    state.newsletterOptedOut = false;
    state.newsletterIndex = 3;
    renderDashboard();
    toast("Welcome back! We took the liberty of choosing Daily. 📬", "amber");
  });

  /* ============================================================
     BOTTOM COOKIE BANNER
     ============================================================ */
  let bannerObserver = null;

  function syncBannerHeight() {
    if (cookieBanner.hidden) return;
    const height = Math.ceil(cookieBanner.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--banner-h", `${height}px`);
  }

  function showCookieBanner() {
    if (state.cookieChoiceMade) return;
    cookieBanner.hidden = false;
    document.body.classList.add("has-cookie-banner");
    syncBannerHeight();
    if ("ResizeObserver" in window) {
      bannerObserver = new ResizeObserver(syncBannerHeight);
      bannerObserver.observe(cookieBanner);
    }
    window.addEventListener("resize", syncBannerHeight);
  }

  function hideCookieBanner() {
    if (cookieBanner.hidden) return;
    cookieBanner.hidden = true;
    document.body.classList.remove("has-cookie-banner");
    document.documentElement.style.removeProperty("--banner-h");
    if (bannerObserver) {
      bannerObserver.disconnect();
      bannerObserver = null;
    }
  }

  $("#bannerAcceptBtn").addEventListener("click", () => {
    COOKIE_KEYS.forEach((key) => { cookieDraft[key] = true; });
    commitCookies(false);
    toast("All cookies accepted! The cats are purring. 🍪", "amber");
  });

  // Rejecting from the banner still runs you through the guilt-trip confirm view.
  $("#bannerRejectBtn").addEventListener("click", () => openCookieModal("confirm"));
  $("#bannerSettingsBtn").addEventListener("click", () => openCookieModal("main"));

  /* ============================================================
     COOKIE MODAL + SHY CLOSE BUTTON
     ============================================================ */
  let cookieDraft = { ...state.cookies };
  let currentCookieView = "main";
  let dodgeCount = 0;
  const MAX_DODGES = 6;
  let lastDodgeAt = 0;
  let lastPointer = { x: -999, y: -999 };
  let lastPointerType = "";

  function showCookieView(name) {
    currentCookieView = name;
    cookieMain.hidden = name !== "main";
    cookieConfirm.hidden = name !== "confirm";
    cookieEscape.hidden = name !== "escape";
    cookieClose.hidden = name !== "main";
    cookieOverlay.scrollTop = 0;
    if (name === "main") resetDodge();
    const focusTarget =
      name === "confirm" ? $("#confirmAcceptAllBtn") :
      name === "escape" ? $("#escapeRejectBtn") :
      $("#cookieModal");
    setTimeout(() => {
      if (!cookieOverlay.hidden && focusTarget) focusTarget.focus({ preventScroll: true });
    }, 60);
  }

  function renderCookieDraft() {
    cookieDraft.essential = true;
    $$(".pixel-switch", cookieMain).forEach((btn) => {
      const key = btn.dataset.cookie;
      const on = Boolean(cookieDraft[key]);
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-checked", String(on));
    });
  }

  function openCookieModal(view = "main") {
    const initialView = view === "confirm" ? "confirm" : "main";
    cookieDraft = { ...state.cookies, essential: true };
    if (initialView === "confirm") {
      COOKIE_KEYS.forEach((key) => { cookieDraft[key] = false; });
    }
    renderCookieDraft();
    showCookieView(initialView);
    const focusTarget = initialView === "confirm" ? $("#confirmRejectBtn") : $("#saveCookiesBtn");
    openOverlay(cookieOverlay, focusTarget);
  }

  function commitCookies(optedOut) {
    state.cookies = { essential: true, analytics: Boolean(cookieDraft.analytics), ads: Boolean(cookieDraft.ads), partners: Boolean(cookieDraft.partners) };
    if (optedOut) {
      COOKIE_KEYS.forEach((key) => { state.cookies[key] = false; });
    }
    state.cookiesOptedOut = Boolean(optedOut);
    state.cookieChoiceMade = true;
    hideCookieBanner();
    renderDashboard();
  }

  function closeCookieModal(showClosedToast = false) {
    closeOverlay(cookieOverlay);
    if (showClosedToast) {
      toast("Cookie dialog closed. No preferences changed or rejected. 🍪", "amber");
    }
  }

  cookieClose.addEventListener("click", (event) => {
    if (currentCookieView !== "main") return;
    // A mouse click that somehow lands before the hover trigger still makes it hop once.
    if (event.detail > 0 && lastPointerType !== "touch" && dodgeCount < MAX_DODGES) {
      jumpClose(lastPointer.x, lastPointer.y, cookieClose.getBoundingClientRect());
      return;
    }
    closeCookieModal(true);
  });

  cookieModal.addEventListener("click", (event) => {
    const btn = event.target.closest(".pixel-switch");
    if (!btn || btn.disabled || !(btn.dataset.cookie in cookieDraft)) return;
    const key = btn.dataset.cookie;
    cookieDraft[key] = !cookieDraft[key];
    renderCookieDraft();
  });

  $("#rejectAllLink").addEventListener("click", () => {
    COOKIE_KEYS.forEach((key) => { cookieDraft[key] = false; });
    renderCookieDraft();
    toast("Toggles flipped! Now press “Save my choices” (we believe in you).", "amber");
  });

  $("#acceptAllBtn").addEventListener("click", () => {
    COOKIE_KEYS.forEach((key) => { cookieDraft[key] = true; });
    commitCookies(false);
    closeCookieModal();
    toast("All cookies accepted! The cats are purring. 🍪", "amber");
  });

  $("#saveCookiesBtn").addEventListener("click", () => {
    const leftover = optionalCookiesOn(cookieDraft).length;
    if (leftover > 0) {
      commitCookies(false);
      closeCookieModal();
      toast(`Saved! ${leftover} non-essential cookie${leftover === 1 ? "" : "s"} still active. You can change this anytime (we'd prefer you didn't).`, "amber");
      return;
    }
    if (state.cookiesOptedOut) {
      commitCookies(true);
      closeCookieModal();
      toast("Still zero cookies. We remain devastated. 🍪", "good");
      return;
    }
    showCookieView("confirm");
  });

  $("#confirmAcceptAllBtn").addEventListener("click", () => {
    COOKIE_KEYS.forEach((key) => { cookieDraft[key] = true; });
    commitCookies(false);
    closeCookieModal();
    toast("All cookies accepted! The cats win. 🍪", "amber");
  });

  $("#confirmRejectBtn").addEventListener("click", () => {
    COOKIE_KEYS.forEach((key) => { cookieDraft[key] = false; });
    commitCookies(true);
    closeCookieModal();
    toast("0 non-essential cookies saved. Crumbs: 0. Dignity: +1. 🍪", "good");
  });

  $("#backToCookieMainBtn").addEventListener("click", () => showCookieView("main"));

  $("#escapeRejectBtn").addEventListener("click", () => {
    COOKIE_KEYS.forEach((key) => { cookieDraft[key] = false; });
    commitCookies(true);
    closeCookieModal();
    toast("Fire exit used successfully. 0 non-essential cookies saved. 🍪🚪", "good");
  });

  $("#escapeBackBtn").addEventListener("click", () => showCookieView("main"));

  $("#escapeAcceptBtn").addEventListener("click", () => {
    COOKIE_KEYS.forEach((key) => { cookieDraft[key] = true; });
    commitCookies(false);
    closeCookieModal();
    toast("All cookies accepted! The cats win. 🍪", "amber");
  });

  function updateDodgeMeter() {
    const remaining = Math.max(0, MAX_DODGES - dodgeCount);
    $$("i", dodgeMeter).forEach((pip, i) => pip.classList.toggle("is-used", i < dodgeCount));
    dodgeCountEl.textContent = remaining > 0 ? `${remaining} hop${remaining === 1 ? "" : "s"} left` : "caught! click the ×";
  }

  function resetDodge() {
    dodgeCount = 0;
    lastDodgeAt = 0;
    cookieClose.style.left = "";
    cookieClose.style.top = "";
    cookieClose.style.right = "";
    cookieClose.classList.remove("is-tired", "is-dodging");
    cookieClose.setAttribute("aria-label", "Close cookie dialog without saving");
    updateDodgeMeter();
  }

  function jumpClose(pointerX, pointerY, rect) {
    if (dodgeCount >= MAX_DODGES) return;
    const modalRect = cookieModal.getBoundingClientRect();
    const bw = rect.width;
    const bh = rect.height;

    // Which way is "away" from the cursor?
    const centerX = rect.left + bw / 2;
    const centerY = rect.top + bh / 2;
    const awayX = centerX >= pointerX ? 1 : -1;
    const awayY = centerY >= pointerY ? 1 : -1;

    // Each hop is exactly 50% of the button's width and 50% of its height.
    const stepX = awayX * bw * 0.5;
    const stepY = awayY * bh * 0.5;

    const minX = Math.max(modalRect.left + 8, 8);
    const maxX = Math.max(minX, Math.min(modalRect.right - bw - 8, window.innerWidth - bw - 8));
    const minY = Math.max(modalRect.top + 8, 8);
    const maxY = Math.max(minY, Math.min(modalRect.bottom - bh - 8, window.innerHeight - bh - 8));

    let nx = rect.left + stepX;
    let ny = rect.top + stepY;
    if (nx < minX || nx > maxX) nx = rect.left - stepX;
    if (ny < minY || ny > maxY) ny = rect.top - stepY;
    nx = Math.min(Math.max(nx, minX), maxX);
    ny = Math.min(Math.max(ny, minY), maxY);

    // The button is absolutely positioned inside the 4px-bordered modal.
    cookieClose.style.right = "auto";
    cookieClose.style.left = `${nx - modalRect.left - 4}px`;
    cookieClose.style.top = `${ny - modalRect.top - 4}px`;

    dodgeCount += 1;
    lastDodgeAt = performance.now();
    restartAnimation(cookieClose, "is-dodging");
    updateDodgeMeter();

    if (dodgeCount >= MAX_DODGES) {
      cookieClose.classList.add("is-tired");
      cookieClose.setAttribute("aria-label", "Close cookie dialog without saving (tired, catchable)");
      toast("The × is out of breath! Catch it now. 🏃", "amber", 3400);
    }
  }

  function tryDodge(pointerX, pointerY) {
    if (cookieOverlay.hidden || currentCookieView !== "main" || dodgeCount >= MAX_DODGES) return;
    const now = performance.now();
    if (now - lastDodgeAt < 160) return;
    const rect = cookieClose.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const distance = Math.hypot(pointerX - centerX, pointerY - centerY);
    if (distance > 92) return;
    jumpClose(pointerX, pointerY, rect);
  }

  document.addEventListener("pointermove", (event) => {
    lastPointer = { x: event.clientX, y: event.clientY };
    lastPointerType = event.pointerType || "mouse";
    if (event.pointerType === "touch") return;
    tryDodge(event.clientX, event.clientY);
  }, { passive: true });

  document.addEventListener("pointerdown", (event) => {
    lastPointer = { x: event.clientX, y: event.clientY };
    lastPointerType = event.pointerType || "mouse";
  }, true);

  /* ============================================================
     REASON FOR LEAVING (>= 50 words)
     ============================================================ */
  function countWords(text) {
    const words = text.trim().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu);
    return words ? words.length : 0;
  }

  function updateReasonUI() {
    const count = countWords(reasonInput.value);
    state.reason = reasonInput.value;
    const met = count >= WORD_TARGET;
    wordStatus.textContent = met ? `${count} words — 50-word minimum met` : `${count} / ${WORD_TARGET} words`;
    wordFill.style.width = `${Math.min(100, (count / WORD_TARGET) * 100)}%`;
    wordMeter.classList.toggle("is-met", met);
    wordHint.textContent = met
      ? "minimum met! Our feelings are officially hurt."
      : "minimum 50 words, no emoji-only essays";
    if (met && !reasonError.hidden) {
      reasonError.hidden = true;
      reasonInput.classList.remove("is-invalid");
    }
  }

  function openReasonOverlay() {
    reasonInput.value = state.reason;
    reasonError.hidden = true;
    reasonInput.classList.remove("is-invalid");
    updateReasonUI();
    openOverlay(reasonOverlay, null);
    setTimeout(() => {
      if (!reasonOverlay.hidden) {
        reasonOverlay.scrollTop = 0;
        reasonInput.focus({ preventScroll: true });
      }
    }, 80);
  }

  function closeReasonOverlay(showToast = true) {
    state.reason = reasonInput.value;
    closeOverlay(reasonOverlay);
    if (showToast) toast("No deletion today. Your essay is saved in case you change your mind. 📝", "amber");
  }

  reasonInput.addEventListener("input", updateReasonUI);
  $("#reasonClose").addEventListener("click", () => closeReasonOverlay());
  $("#reasonCancelBtn").addEventListener("click", () => closeReasonOverlay());

  $("#reasonContinueBtn").addEventListener("click", () => {
    const count = countWords(reasonInput.value);
    if (count < WORD_TARGET) {
      reasonErrorCount.textContent = String(count);
      reasonError.hidden = false;
      reasonInput.classList.add("is-invalid");
      restartAnimation(reasonError, "shake");
      restartAnimation(wordMeter, "shake");
      reasonInput.focus({ preventScroll: true });
      return;
    }
    state.reason = reasonInput.value;
    closeOverlay(reasonOverlay);
    openTrap("3a", "#trap3KeepBtn");
  });

  /* ============================================================
     RETENTION TRAPS
     ============================================================ */
  let currentTrapView = null;

  function showTrapView(key, focusSelector = null) {
    Object.values(trapViews).forEach((view) => { view.hidden = true; });
    const view = trapViews[key];
    view.hidden = false;
    currentTrapView = key;
    const titleId = key === "3a" ? "trap3Title" : key === "3b" ? "trap3bTitle" : `trap${key}Title`;
    trapOverlay.setAttribute("aria-labelledby", titleId);
    trapOverlay.scrollTop = 0;
    if (key === "3b") resetTrap3Confirmation();
    const target = focusSelector
      ? $(focusSelector, view)
      : view.querySelector("button:not([disabled]), input:not([disabled])");
    setTimeout(() => {
      if (!trapOverlay.hidden && target) target.focus({ preventScroll: true });
    }, 70);
  }

  function openTrap(key, focusSelector = null) {
    openOverlay(trapOverlay, null);
    showTrapView(key, focusSelector);
  }

  function closeTrap() {
    closeOverlay(trapOverlay);
    currentTrapView = null;
  }

  function cancelActiveTrap() {
    if (!currentTrapView) return;
    if (currentTrapView === "1") {
      closeTrap();
      updateNewsletterUI();
      renderDashboard();
      toast("No changes. Your Sap-Letter dosage is safe. 📬", "amber");
    } else if (currentTrapView === "2") {
      closeTrap();
      toast("No changes. Your upgrade is safe (and still billing). 💳", "amber");
    } else {
      closeTrap();
      resetTrap3Confirmation();
      toast("Account kept! The graph is smiling again. 📈", "amber");
    }
  }

  // Trap 1 — newsletter retention
  $("#trap1KeepBtn").addEventListener("click", () => {
    state.newsletterOptedOut = false;
    state.newsletterIndex = 3;
    closeTrap();
    renderDashboard();
    toast("Crisis averted! Your inbox remains blessed. 📬", "amber");
  });

  $("#trap1MonthlyBtn").addEventListener("click", () => {
    state.newsletterOptedOut = false;
    state.newsletterIndex = 1;
    closeTrap();
    renderDashboard();
    toast("We'll take it. Monthly it is. (We'll think about you daily.) 📬", "amber");
  });

  $("#trap1UnsubBtn").addEventListener("click", () => {
    state.newsletterOptedOut = true;
    state.newsletterIndex = 0;
    closeTrap();
    renderDashboard();
    toast("Unsubscribed. The cats are inconsolable. 😿", "good");
  });

  // Trap 2 — upgrade retention
  $("#trap2KeepBtn").addEventListener("click", () => {
    closeTrap();
    toast("Your upgrade lives on! Dave's computer thanks you. 💳", "amber");
  });

  $("#trap2PauseBtn").addEventListener("click", () => {
    closeTrap();
    toast("Paused for 97 years! It still bills you monthly, obviously. 💳", "amber");
  });

  $("#trap2CancelBtn").addEventListener("click", () => {
    state.planOptedOut = true;
    closeTrap();
    renderDashboard();
    toast("Upgrade cancelled. Welcome to SapDrive Basic: 0GB cloud and 100% character. 🛡️", "good");
  });

  // Trap 3 — account deletion retention
  function resetTrap3Confirmation() {
    const check = $("#trap3ConfirmCheck");
    check.checked = false;
    $("#trap3DeleteBtn").disabled = true;
  }

  $("#trap3KeepBtn").addEventListener("click", () => {
    closeTrap();
    resetTrap3Confirmation();
    toast("Phew! Account saved. Your 3 loyalty points are safe (and still worth $0.03).", "amber");
  });

  $("#trap3KeepBtn2").addEventListener("click", () => {
    closeTrap();
    resetTrap3Confirmation();
    toast("Phew! Account saved. Your 3 loyalty points are safe (and still worth $0.03).", "amber");
  });

  $("#trap3PauseBtn").addEventListener("click", () => {
    closeTrap();
    resetTrap3Confirmation();
    toast("Account paused for 97 years! It remains fully active in the meantime. 😊", "amber");
  });

  $("#trap3NextBtn").addEventListener("click", () => showTrapView("3b"));

  $("#trap3ConfirmCheck").addEventListener("change", (event) => {
    $("#trap3DeleteBtn").disabled = !event.target.checked;
  });

  $("#trap3DeleteBtn").addEventListener("click", () => {
    if (!$("#trap3ConfirmCheck").checked) return;
    closeTrap();
    startProcessing();
  });

  $$("[data-trap-close]").forEach((btn) => {
    btn.addEventListener("click", () => cancelActiveTrap());
  });

  /* ============================================================
     PROCESSING -> REAL ENDING
     ============================================================ */
  let processingStarted = false;

  async function startProcessing() {
    if (processingStarted) return;
    processingStarted = true;
    openOverlay(processingOverlay, null);
    processFill.style.width = "0%";
    processingLine.textContent = "Untangling cookies…";
    const stepMs = reduceMotion ? 120 : 680;

    const steps = [
      { pct: 14, line: "Untangling cookies… (the essential ones are clinging on)" },
      { pct: 34, line: "Whispering “unsubscribe” to 14,000 cat memes…" },
      { pct: 56, line: "Cancelling SapDrive Plus… Dave's computer sighs." },
      { pct: 78, line: "Deleting 1 account, 0 backups, 3 loyalty points…" },
      { pct: 93, line: "Wiping one (1) tear from a pixel cat…" },
      { pct: 100, line: "Done. No take-backs. (Okay, one tiny quiz.)" }
    ];

    await sleep(stepMs);
    for (const step of steps) {
      processingLine.textContent = step.line;
      processFill.style.width = `${step.pct}%`;
      await sleep(stepMs);
    }
    await sleep(reduceMotion ? 100 : 500);

    state.deleted = true;
    closeOverlay(processingOverlay);
    showEnding();
  }

  function launchConfetti() {
    const container = $("#confetti");
    const colors = ["#f2bd4c", "#e26b4d", "#bddc77", "#fffdf2", "#f3a7b9", "#9bc44b", "#6ea9cc"];
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 46; i += 1) {
      const bit = document.createElement("i");
      bit.className = "confetti-bit";
      bit.style.left = `${(i * 37 + Math.random() * 9) % 100}%`;
      bit.style.background = colors[i % colors.length];
      bit.style.width = `${8 + (i % 3) * 4}px`;
      bit.style.height = `${8 + ((i + 1) % 3) * 4}px`;
      bit.style.animationDuration = `${5 + ((i * 7) % 60) / 10}s`;
      bit.style.animationDelay = `${-((i * 13) % 100) / 10}s`;
      fragment.appendChild(bit);
    }
    container.replaceChildren(fragment);
  }

  function closeAllOverlays() {
    [cookieOverlay, accountOverlay, quizOverlay, reasonOverlay, trapOverlay, processingOverlay].forEach((el) => { el.hidden = true; });
    overlayStack.length = 0;
    document.body.classList.remove("has-overlay");
    hideCookieBanner();
  }

  function showEnding() {
    closeAllOverlays();
    site.hidden = true;
    ending.hidden = false;
    document.body.classList.add("show-ending");
    document.title = "ACCOUNT DELETED — You escaped SapDrive";

    const html = document.documentElement;
    const previousBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    html.style.scrollBehavior = previousBehavior;

    const year = new Date().getFullYear();
    const serial = String(Math.floor(1000 + Math.random() * 9000));
    $("#certId").textContent = `SD-${year}-${serial}`;
    launchConfetti();

    const heading = $("#endingTitle");
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }

  /* ============================================================
     BIASED "USABILITY" QUIZ
     ============================================================ */
  const quizForm = $("#quizForm");
  const quizResult = $("#quizResult");
  const quizError = $("#quizError");
  const quizFill = $("#quizFill");

  function resetQuiz() {
    state.quizLocked = false;
    state.quizAnswers = { q1: null, q2: null, q3: null };
    $$(".quiz-opt").forEach((opt) => {
      opt.setAttribute("aria-pressed", "false");
      opt.classList.remove("is-rejected", "is-corrected");
    });
    $$(".quiz-note", quizForm).forEach((note) => {
      note.hidden = true;
      note.textContent = "";
    });
    quizError.hidden = true;
    quizResult.hidden = true;
    quizForm.hidden = false;
    quizFill.style.width = "0%";
  }

  function openQuizOverlay() {
    openOverlay(quizOverlay, state.quizLocked ? quizContinueBtn : quizTitle);
    quizOverlay.scrollTop = 0;
  }

  function closeQuizOverlay(showToast = true, restoreFocus = true) {
    if (quizOverlay.hidden) return;
    const passed = state.quizLocked;
    closeOverlay(quizOverlay);
    if (restoreFocus && !accountOverlay.hidden) {
      setTimeout(() => {
        if (!accountOverlay.hidden && quizOverlay.hidden) deleteAccountBtn.focus({ preventScroll: true });
      }, 0);
    }
    if (showToast) {
      toast(passed
        ? "Exit quiz passed! Account deletion is unlocked whenever you're ready. 📝"
        : "Quiz skipped. Account deletion stays locked (for your own good). 📝", "amber");
    }
  }

  quizClose.addEventListener("click", () => closeQuizOverlay());

  $$(".quiz-q", quizForm).forEach((question) => {
    const key = question.dataset.quiz;
    const note = $(".quiz-note", question);
    const options = $$(".quiz-opt", question);

    options.forEach((option) => {
      option.setAttribute("aria-pressed", "false");
      option.addEventListener("click", () => {
        if (state.quizLocked) return;
        quizError.hidden = true;

        if (option.classList.contains("quiz-trap")) {
          // "Correct" the negative answer to the first positive option.
          const fix = options.find((opt) => !opt.classList.contains("quiz-trap"));
          options.forEach((opt) => opt.setAttribute("aria-pressed", "false"));
          fix.setAttribute("aria-pressed", "true");
          state.quizAnswers[key] = fix.dataset.value;
          note.textContent = option.dataset.trapMsg || "Typo detected! We fixed that for you. 💚";
          note.hidden = false;
          restartAnimation(option, "is-rejected");
          restartAnimation(fix, "is-corrected");
        } else {
          options.forEach((opt) => opt.setAttribute("aria-pressed", "false"));
          option.setAttribute("aria-pressed", "true");
          state.quizAnswers[key] = option.dataset.value;
          note.hidden = true;
          note.textContent = "";
        }
      });
    });
  });

  quizForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const missing = ["q1", "q2", "q3"].filter((key) => !state.quizAnswers[key]);
    if (missing.length) {
      quizError.hidden = false;
      restartAnimation(quizError, "shake");
      scrollToEl(quizError, "nearest");
      return;
    }

    state.quizLocked = true;
    quizForm.hidden = true;
    quizResult.hidden = false;
    quizFill.style.width = "0%";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { quizFill.style.width = "100%"; });
    });
    scrollToEl(quizResult, "center");
    setTimeout(() => {
      if (!quizOverlay.hidden && !quizResult.hidden) quizContinueBtn.focus({ preventScroll: true });
    }, reduceMotion ? 60 : 420);
  });

  quizContinueBtn.addEventListener("click", () => {
    if (!state.quizLocked) return;
    closeOverlay(quizOverlay);
    closeAccountDialog(false);
    openReasonOverlay();
  });

  $("#retakeQuizBtn").addEventListener("click", () => {
    resetQuiz();
    if (!quizOverlay.hidden) quizOverlay.scrollTop = 0;
    quizTitle.focus({ preventScroll: true });
  });

  /* ============================================================
     CART + STORE / ACCOUNT NAVIGATION
     ============================================================ */
  function updateCart() {
    cartCount.textContent = String(state.cartCount);
    restartAnimation(cartBtn, "bump");
  }

  $$("[data-add-to-cart]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cartCount += 1;
      state.cartTotal += Number(btn.dataset.price || 0);
      updateCart();
      const total = state.cartTotal % 1 === 0 ? state.cartTotal : state.cartTotal.toFixed(2);
      toast(`Added ${btn.dataset.addToCart} to cart. Total: $${total}. (Checkout is a myth.)`, "good");
    });
  });

  cartBtn.addEventListener("click", () => {
    if (state.cartCount === 0) {
      toast("Your cart is empty. Might we suggest a pen drive? Or twelve?", "amber");
      return;
    }
    const total = state.cartTotal % 1 === 0 ? state.cartTotal : state.cartTotal.toFixed(2);
    toast(`Cart: ${state.cartCount} item${state.cartCount === 1 ? "" : "s"}, $${total}. Checkout has been discontinued for your protection.`, "amber");
  });

  function reupgrade() {
    state.planOptedOut = false;
    renderDashboard();
    toast("Welcome back to Plus! $9.99/mo (obviously). 💳", "amber");
  }

  productUpgradeBtn.addEventListener("click", () => {
    if (!state.planOptedOut) {
      toast("You're already on SapDrive Plus. Greedy. (We respect it.)", "amber");
      return;
    }
    reupgrade();
  });

  reupgradeBtn.addEventListener("click", reupgrade);

  cancelUpgradeBtn.addEventListener("click", () => {
    if (state.planOptedOut) return;
    openTrap("2", "#trap2KeepBtn");
  });

  $("#openCookiesBtn").addEventListener("click", () => openCookieModal("main"));
  $$("[data-open-cookies]").forEach((btn) => btn.addEventListener("click", () => openCookieModal("main")));

  function goToTask(key) {
    if (key === "cookies") {
      openCookieModal();
    } else if (key === "newsletter") {
      if (accountOverlay.hidden) {
        openAccountDialog(accountClose, "newsletter");
      } else {
        scrollToEl(newsletterCard, "center");
        setTimeout(() => {
          if (!accountOverlay.hidden && !state.newsletterOptedOut) newsletterRange.focus({ preventScroll: true });
        }, reduceMotion ? 50 : 500);
      }
    } else if (key === "plan") {
      scrollToEl(upgradeCard, "center");
      setTimeout(() => {
        if (!accountOverlay.hidden && !state.planOptedOut) cancelUpgradeBtn.focus({ preventScroll: true });
      }, reduceMotion ? 50 : 500);
    } else if (key === "account-delete") {
      if (accountOverlay.hidden) {
        openAccountDialog(accountClose);
        state.escapeShown = true;
        state.deleteRevealed = true;
        renderDashboard();
        return;
      }
      state.escapeShown = true;
      state.deleteRevealed = true;
      renderDashboard();
      scrollToEl(dangerCard, "center");
      if (getMissingTasks().length === 0) {
        setTimeout(() => {
          if (!accountOverlay.hidden && !dangerCard.hidden) deleteAccountBtn.focus({ preventScroll: true });
        }, reduceMotion ? 50 : 500);
      } else {
        toast("Not so fast! Finish the other tasks in The Great Escape first. 🗺️", "amber");
      }
    }
  }

  $(".mission-list").addEventListener("click", (event) => {
    const link = event.target.closest(".mission-link");
    if (!link) return;
    goToTask(link.dataset.goto);
  });

  prereqGoBtn.addEventListener("click", () => {
    const target = prereqGoBtn.dataset.target;
    if (target) goToTask(target);
  });

  deleteAccountBtn.addEventListener("click", () => {
    const missing = getMissingTasks();
    if (missing.length) {
      prereqBox.hidden = false;
      renderPrereqBox(missing);
      restartAnimation(prereqBox, "shake");
      toast("Not so fast! A few subscriptions still love you. 💚", "amber");
      return;
    }
    if (!state.quizLocked) {
      openQuizOverlay();
      return;
    }
    closeAccountDialog(false);
    openReasonOverlay();
  });

  $$("#restartBtn, #restartTopBtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.location.href = window.location.pathname + window.location.search;
    });
  });


  /* ============================================================
     ACCOUNT DIALOG (ACCOUNT CENTER + THE GREAT ESCAPE)
     ============================================================ */
  let accountOpener = null;

  function openAccountDialog(focusEl = accountClose, view = "main") {
    accountOpener = document.activeElement instanceof HTMLElement ? document.activeElement : accountBtn;
    const target = view === "newsletter"
      ? (state.newsletterOptedOut ? resubscribeBtn : newsletterRange)
      : focusEl;
    openOverlay(accountOverlay, target);
    accountOverlay.scrollTop = 0;
    if (view === "newsletter") {
      setTimeout(() => {
        if (!accountOverlay.hidden) scrollToEl(newsletterCard, "center");
      }, reduceMotion ? 40 : 220);
    }
  }

  function closeAccountDialog(restoreFocus = true) {
    if (accountOverlay.hidden) return;
    closeOverlay(accountOverlay);
    if (restoreFocus) {
      const target = accountOpener && accountOpener.isConnected && accountOpener.getClientRects().length
        ? accountOpener
        : accountBtn;
      setTimeout(() => {
        if (accountOverlay.hidden) target.focus({ preventScroll: true });
      }, 0);
    }
  }

  accountBtn.addEventListener("click", () => openAccountDialog(accountClose));
  accountClose.addEventListener("click", () => closeAccountDialog());

  // Nav / hero / skip links pointing at #account open the account center instead of jumping.
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href='#account'], [data-open-account]");
    if (!link) return;
    event.preventDefault();
    const view = link.dataset.openAccount === "newsletter" ? "newsletter" : "main";
    openAccountDialog(accountClose, view);
  });

  accountPlanOption.addEventListener("click", () => {
    state.escapeShown = true;
    renderDashboard();
    requestAnimationFrame(() => {
      scrollToEl(accountEscape, "start");
      setTimeout(() => {
        if (!accountOverlay.hidden) accountEscape.focus({ preventScroll: true });
      }, reduceMotion ? 50 : 350);
    });
  });

  accountDeleteOption.addEventListener("click", () => {
    state.escapeShown = true;
    state.deleteRevealed = true;
    renderDashboard();
    const allClear = getMissingTasks().length === 0;
    requestAnimationFrame(() => {
      if (allClear) scrollToEl(dangerCard, "center");
      else scrollToEl(accountEscape, "start");
    });
    setTimeout(() => {
      if (accountOverlay.hidden) return;
      if (allClear && !dangerCard.hidden) {
        deleteAccountBtn.focus({ preventScroll: true });
      } else {
        accountEscape.focus({ preventScroll: true });
      }
    }, reduceMotion ? 80 : 480);
    toast(allClear
      ? "All clear! Danger Zone opened. One mandatory exit quiz and essay stand between you and freedom. 🗑️"
      : "Not so fast! You need to finish The Great Escape first. 🗺️", "amber");
  });

  /* ============================================================
     GLOBAL KEYBOARD / RESIZE
     ============================================================ */
  document.addEventListener("keydown", (event) => {
    const top = topOverlay();
    if (!top) return;

    if (event.key === "Escape") {
      if (event.repeat) return;
      event.preventDefault();
      if (top === cookieOverlay) {
        if (currentCookieView !== "main") {
          showCookieView("main");
        } else {
          toast("Nice try. Esc is not a cookie preference. The × is the exit (eventually). 😼", "amber", 3400);
        }
      } else if (top === accountOverlay) {
        closeAccountDialog();
      } else if (top === quizOverlay) {
        closeQuizOverlay();
      } else if (top === reasonOverlay) {
        closeReasonOverlay();
      } else if (top === trapOverlay) {
        cancelActiveTrap();
      }
      return;
    }

    if (event.key === "Tab") {
      const focusables = getFocusable(top);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !top.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !top.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!cookieOverlay.hidden && currentCookieView === "main") resetDodge();
    }, 150);
  });

  /* ============================================================
     INIT
     ============================================================ */
  resetQuiz();
  renderDashboard();
  renderCookieDraft();
  updateDodgeMeter();
  showCookieBanner();
})();
