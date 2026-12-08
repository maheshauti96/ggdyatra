/**
 * GGD Yatra 2027 (Tirupati & Kanchipuram) — Interactive UI & Registration
 */
(function () {
  "use strict";

  const CFG = window.YATRA_CONFIG || {};
  const MAX_MEMBERS = 10;
  const ADVANCE_PER_PERSON = Number(CFG.advancePerPersonINR) || 5000;

  let memberCounter = 0;
  let lastSubmission = null;

  /* ------------------------------------------------------------------------
     0. DARSHAN CURTAIN OPENING EFFECT
     ------------------------------------------------------------------------ */
  function initDarshanIntro() {
    const curtain = document.getElementById("darshan-curtain");
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const directHashJump = Boolean(window.location.hash && window.location.hash !== "#top");

    const finishImmediately = () => {
      document.body.classList.remove("has-intro");
      document.body.classList.add("is-revealed");
      if (curtain) curtain.classList.add("is-done");
    };

    if (!curtain || reducedMotion || directHashJump) {
      finishImmediately();
      return;
    }

    let opened = false;
    const triggerOpen = () => {
      if (opened) return;
      opened = true;
      curtain.classList.add("is-opening");
      document.body.classList.add("is-revealed");
      setTimeout(() => {
        curtain.classList.add("is-done");
        document.body.classList.remove("has-intro");
      }, 980);
    };

    // Part the sanctum curtains automatically after a brief devotional lotus bloom
    const timer = setTimeout(triggerOpen, 900);

    // Allow tapping anywhere to open immediately
    curtain.addEventListener("click", () => {
      clearTimeout(timer);
      triggerOpen();
    });
  }

  /* ------------------------------------------------------------------------
     1. HYDRATE CONFIG VALUES
     ------------------------------------------------------------------------ */
  function hydrateFromConfig() {
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el && value) el.textContent = value;
    };

    setText("hero-dates", CFG.datesDisplay);
    setText("deadline-date-text", CFG.registrationDeadlineDisplay);
    setText("contribution-note", CFG.contributionNote);

    if (CFG.payment) {
      setText("upi-id-display", CFG.payment.upiId);
      setText("upi-account-name", CFG.payment.accountName);
      setText("payment-instructions", CFG.payment.instructions);
    }

    const waUrl = CFG.whatsappGroupUrl || "#";
    ["footer-whatsapp-link", "modal-whatsapp-link", "receipt-whatsapp-btn"].forEach((id) => {
      const link = document.getElementById(id);
      if (link) {
        link.href = waUrl;
        if (waUrl.includes("REPLACE_WITH_YOUR_GROUP_INVITE") || waUrl === "#") {
          link.addEventListener("click", (e) => {
            e.preventDefault();
            alert(
              "Coordinator Note: Please paste your actual 2027 WhatsApp Group invite link in config.js (whatsappGroupUrl) before publishing."
            );
          });
        }
      }
    });

    const previewBanner = document.getElementById("preview-mode-banner");
    if (previewBanner && !isWebhookConfigured()) {
      previewBanner.hidden = false;
    }

    renderSpiritualGuides();
    renderManagementContacts();
    renderSevaTeamsModal();
  }

  function isWebhookConfigured() {
    const url = (CFG.googleSheetWebhookUrl || "").trim();
    return url.length > 0 && /^https?:\/\//i.test(url);
  }

  function formatINR(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
  }

  function renderSpiritualGuides() {
    const grid = document.getElementById("guides-grid");
    if (!grid || !Array.isArray(CFG.spiritualGuides) || CFG.spiritualGuides.length === 0) return;

    grid.innerHTML = CFG.spiritualGuides
      .map((guide) => {
        const zoomClass = guide.image && guide.image.includes("kadamba") ? "is-zoom-match" : "";
        return `
          <article class="guide-card reveal">
            <div class="guide-portrait-ring">
              <div class="guide-portrait-inner">
                <img
                  src="${escapeAttr(guide.image)}"
                  alt="${escapeAttr(guide.name)}"
                  class="${zoomClass}"
                  loading="lazy"
                />
              </div>
            </div>
            <h3>${escapeHtml(guide.name)}</h3>
            <span class="guide-role">Spiritual Guide &bull; GGD VOICE</span>
          </article>
        `;
      })
      .join("");
  }

  function renderManagementContacts() {
    const contacts = Array.isArray(CFG.managementContacts) ? CFG.managementContacts : [];
    if (!contacts.length) return;

    const sectionGrid = document.getElementById("contacts-grid");
    if (sectionGrid) {
      sectionGrid.innerHTML = contacts
        .map((person) => {
          const waHref = `https://wa.me/${String(person.whatsapp || "").replace(/\D/g, "")}?text=${encodeURIComponent(
            "Hare Krishna! Reaching out regarding GGD Yatra 2027 (Tirupati & Kanchipuram Yatra)."
          )}`;
          return `
            <article class="contact-card reveal">
              <span class="contact-role">Yatra Management Team</span>
              <h3>${escapeHtml(person.name)}</h3>
              <a class="contact-phone-link" href="tel:${escapeAttr(person.telHref)}">
                ${escapeHtml(person.phoneDisplay)}
              </a>
              <div class="contact-card-actions">
                <a class="btn btn-primary" href="tel:${escapeAttr(person.telHref)}">Call</a>
                <a class="btn btn-outline-maroon" href="${waHref}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </div>
            </article>
          `;
        })
        .join("");
    }

    const modalStrip = document.getElementById("modal-mgmt-contacts");
    if (modalStrip) {
      modalStrip.innerHTML = contacts
        .map((person) => {
          const waHref = `https://wa.me/${String(person.whatsapp || "").replace(/\D/g, "")}?text=${encodeURIComponent(
            "Hare Krishna! Reaching out regarding GGD Yatra 2027 coordination."
          )}`;
          return `
            <div class="modal-mgmt-pill">
              <strong>${escapeHtml(person.name)}</strong>
              <span class="modal-mgmt-links">
                <a href="tel:${escapeAttr(person.telHref)}">${escapeHtml(person.phoneDisplay)}</a>
                <a class="seva-team-wa" href="${waHref}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
              </span>
            </div>
          `;
        })
        .join("");
    }
  }

  function renderSevaTeamsModal() {
    const grid = document.getElementById("modal-seva-teams");
    if (!grid || !Array.isArray(CFG.sevaTeams)) return;

    grid.innerHTML = CFG.sevaTeams
      .map((team) => {
        const metaLine = [team.coordinator, team.phone].filter(Boolean).map(escapeHtml).join(" • ");
        const waHref = team.whatsapp
          ? `https://wa.me/${String(team.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(
              `Hare Krishna! Reaching out regarding ${team.teamName} for GGD Yatra 2027.`
            )}`
          : "";
        return `
          <div class="seva-team-card">
            <h4>${escapeHtml(team.teamName)}</h4>
            <div class="seva-team-meta">
              ${metaLine ? `<span>${metaLine}</span>` : ""}
              ${
                waHref
                  ? `<a class="seva-team-wa" href="${waHref}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`
                  : ""
              }
            </div>
            <p>${escapeHtml(team.responsibilities)}</p>
          </div>
        `;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     2. FLOATING SCROLLED NAV VISIBILITY (APPEARS CLEANLY AFTER COVER HERO)
     ------------------------------------------------------------------------ */
  function initScrollChrome() {
    const floatingNav = document.getElementById("floating-nav");

    const update = () => {
      const scrollY = window.scrollY || 0;
      const threshold = Math.max(320, window.innerHeight * 0.72);
      if (floatingNav) {
        floatingNav.classList.toggle("is-visible", scrollY > threshold);
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
  }

  /* ------------------------------------------------------------------------
     3. LIVE COUNTDOWN TO DATA FREEZE (DEC 10, 2026)
     ------------------------------------------------------------------------ */
  function initCountdown() {
    const targetMs = new Date(CFG.registrationDeadlineISO || "2026-12-10T23:59:59+05:30").getTime();
    const timerEl = document.getElementById("countdown-timer");
    const elDays = document.getElementById("cd-days");
    const elHours = document.getElementById("cd-hours");
    const elMins = document.getElementById("cd-mins");
    const elSecs = document.getElementById("cd-secs");

    if (!timerEl || Number.isNaN(targetMs)) return;

    const pad = (n) => String(Math.max(0, Math.floor(n))).padStart(2, "0");

    function tick() {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        timerEl.innerHTML =
          '<span class="pulse-badge">Data Freeze Reached &bull; Contact Coordinators for Waitlist</span>';
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);

      if (elDays) elDays.textContent = pad(days);
      if (elHours) elHours.textContent = pad(hours);
      if (elMins) elMins.textContent = pad(mins);
      if (elSecs) elSecs.textContent = pad(secs);
    }

    tick();
    setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------------
     4. MOBILE MENU DRAWER
     ------------------------------------------------------------------------ */
  function initMobileMenu() {
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (!menuBtn || !drawer) return;

    const closeDrawer = () => {
      drawer.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    };

    menuBtn.addEventListener("click", () => {
      const isOpen = !drawer.hidden;
      drawer.hidden = isOpen;
      menuBtn.setAttribute("aria-expanded", String(!isOpen));
    });

    drawer.querySelectorAll("a, button").forEach((el) => {
      el.addEventListener("click", closeDrawer);
    });
  }

  /* ------------------------------------------------------------------------
     5. ITINERARY DAY FILTER TABS
     ------------------------------------------------------------------------ */
  function initItineraryFilter() {
    const tabs = document.querySelectorAll("[data-day-filter]");
    const cards = document.querySelectorAll("#itinerary-list .timeline-card");
    if (!tabs.length || !cards.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const day = tab.getAttribute("data-day-filter");

        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });

        cards.forEach((card) => {
          const match = day === "all" || card.getAttribute("data-day") === day;
          card.hidden = !match;
          if (match) card.classList.add("is-visible");
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. SCROLL REVEAL
     ------------------------------------------------------------------------ */
  function initReveal() {
    const items = Array.from(document.querySelectorAll(".reveal"));
    if (!items.length) return;

    const revealAboveOrInView = () => {
      const cutoff = window.innerHeight * 1.05;
      items.forEach((el) => {
        if (el.classList.contains("is-visible")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= cutoff) el.classList.add("is-visible");
      });
    };

    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: "0px 0px 40px 0px" }
    );

    items.forEach((el) => observer.observe(el));
    revealAboveOrInView();
    window.addEventListener("scroll", revealAboveOrInView, { passive: true });
    window.addEventListener("hashchange", () => setTimeout(revealAboveOrInView, 120));
  }

  /* ------------------------------------------------------------------------
     7. MODALS (SEVA & CONTACTS + OFFICIAL POSTER LIGHTBOX)
     ------------------------------------------------------------------------ */
  function initModals() {
    const modalMap = {
      coordinators: document.getElementById("coordinators-modal"),
      poster: document.getElementById("poster-modal")
    };

    const closeAll = () => {
      Object.values(modalMap).forEach((m) => {
        if (m) m.hidden = true;
      });
      document.body.style.overflow = "";
    };

    const openNamed = (key) => {
      const modal = modalMap[key];
      if (!modal) return;
      closeAll();
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      const closeBtn = modal.querySelector(".modal-close");
      if (closeBtn) closeBtn.focus();
    };

    document.querySelectorAll("[data-open-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openNamed(btn.getAttribute("data-open-modal"));
      });
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closeAll);
    });

    Object.values(modalMap).forEach((modal) => {
      if (!modal) return;
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeAll();
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAll();
    });

    // Playbook details aria-expanded sync
    const playbook = document.getElementById("coordinator-playbook");
    const playbookSummary = document.getElementById("playbook-summary");
    if (playbook && playbookSummary) {
      playbook.addEventListener("toggle", () => {
        playbookSummary.setAttribute("aria-expanded", String(playbook.open));
      });
    }

    // Volunteer button inside Coordinators modal
    const volunteerCta = document.getElementById("modal-volunteer-cta");
    if (volunteerCta) {
      volunteerCta.addEventListener("click", () => {
        closeAll();
        const sevaToggle = document.getElementById("seva-toggle");
        const sevaGrid = document.getElementById("seva-options-grid");
        const sevaFieldset = document.getElementById("seva-fieldset");
        if (sevaToggle && sevaGrid) {
          sevaToggle.checked = true;
          sevaGrid.hidden = false;
        }
        if (sevaFieldset) {
          sevaFieldset.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     8. MULTI-MEMBER FAMILY REGISTRATION FORM + ₹5,000 ADVANCE CALCULATOR
     ------------------------------------------------------------------------ */
  function initRegistrationForm() {
    const form = document.getElementById("registration-form");
    const container = document.getElementById("members-container");
    const addBtn = document.getElementById("add-member-btn");
    const primaryMobileInput = document.getElementById("primary-mobile");
    const sevaToggle = document.getElementById("seva-toggle");
    const sevaGrid = document.getElementById("seva-options-grid");
    const registerAnotherBtn = document.getElementById("register-another-btn");
    const downloadCsvBtn = document.getElementById("download-csv-btn");
    const copyUpiBtn = document.getElementById("copy-upi-btn");

    if (!form || !container) return;

    if (primaryMobileInput) {
      primaryMobileInput.addEventListener("input", () => {
        primaryMobileInput.value = primaryMobileInput.value.replace(/\D/g, "").slice(0, 10);
        syncPrimaryMobileToMembers();
        clearFieldError(primaryMobileInput, "err-primary-mobile");
      });
    }

    if (copyUpiBtn) {
      copyUpiBtn.addEventListener("click", async () => {
        const upiText = document.getElementById("upi-id-display")?.textContent?.trim() || "";
        if (!upiText) return;
        try {
          await navigator.clipboard.writeText(upiText);
          copyUpiBtn.textContent = "Copied!";
          setTimeout(() => {
            copyUpiBtn.textContent = "Copy UPI ID";
          }, 1800);
        } catch (_) {
          copyUpiBtn.textContent = upiText;
        }
      });
    }

    if (sevaToggle && sevaGrid) {
      sevaToggle.addEventListener("change", () => {
        sevaGrid.hidden = !sevaToggle.checked;
        if (!sevaToggle.checked) {
          sevaGrid.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
            cb.checked = false;
          });
        }
      });
    }

    addMemberCard(true);

    if (addBtn) {
      addBtn.addEventListener("click", () => {
        const currentCount = container.querySelectorAll(".member-card").length;
        if (currentCount >= MAX_MEMBERS) return;
        addMemberCard(false);
        const cards = container.querySelectorAll(".member-card");
        const lastCard = cards[cards.length - 1];
        if (lastCard) {
          const nameInput = lastCard.querySelector('[data-field="fullName"]');
          if (nameInput) nameInput.focus();
        }
      });
    }

    form.addEventListener("submit", handleFormSubmit);

    if (downloadCsvBtn) {
      downloadCsvBtn.addEventListener("click", () => {
        if (lastSubmission) downloadSubmissionCsv(lastSubmission);
      });
    }

    if (registerAnotherBtn) {
      registerAnotherBtn.addEventListener("click", () => {
        const receipt = document.getElementById("registration-receipt");
        if (receipt) receipt.hidden = true;
        form.hidden = false;
        form.reset();
        if (sevaGrid) sevaGrid.hidden = true;
        container.innerHTML = "";
        memberCounter = 0;
        addMemberCard(true);
        hideGlobalError();
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }

  function addMemberCard(isFirst) {
    const container = document.getElementById("members-container");
    if (!container) return;

    memberCounter += 1;
    const uid = memberCounter;
    const primaryMobile = (document.getElementById("primary-mobile")?.value || "").trim();

    const card = document.createElement("div");
    card.className = "member-card";
    card.dataset.uid = String(uid);

    card.innerHTML = `
      <div class="member-card-head">
        <span class="member-card-title"></span>
        ${isFirst ? "" : '<button type="button" class="remove-member-btn">Remove</button>'}
      </div>

      <div class="form-field">
        <label for="m-name-${uid}">Full Name (As Per Aadhaar) <span class="req">*</span></label>
        <input
          type="text"
          id="m-name-${uid}"
          data-field="fullName"
          placeholder="Enter full name exactly as printed on Aadhaar card"
          autocomplete="name"
          required
        />
        <span class="field-error" data-err="fullName"></span>
      </div>

      <div class="field-grid two-col" style="margin-top: 0.9rem;">
        <div class="form-field">
          <label for="m-age-${uid}">Age <span class="req">*</span></label>
          <input
            type="number"
            id="m-age-${uid}"
            data-field="age"
            min="1"
            max="105"
            inputmode="numeric"
            placeholder="Age in years"
            required
          />
          <span class="field-error" data-err="age"></span>
        </div>

        <div class="form-field">
          <label for="m-gender-${uid}">Gender <span class="req">*</span></label>
          <select id="m-gender-${uid}" data-field="gender" required>
            <option value="">Select gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
          <span class="field-error" data-err="gender"></span>
        </div>
      </div>

      <div class="field-grid two-col" style="margin-top: 0.95rem;">
        <div class="form-field">
          <label for="m-aadhaar-${uid}">12-Digit Aadhaar Number <span class="req">*</span></label>
          <input
            type="text"
            id="m-aadhaar-${uid}"
            data-field="aadhaar"
            inputmode="numeric"
            maxlength="14"
            placeholder="XXXX XXXX XXXX"
            required
          />
          <span class="field-hint">12 digits required for TTD Special Entry Darshan</span>
          <span class="field-error" data-err="aadhaar"></span>
        </div>

        <div class="form-field">
          <label for="m-mobile-${uid}">Devotee Mobile <span class="req">*</span></label>
          <input
            type="tel"
            id="m-mobile-${uid}"
            data-field="mobile"
            inputmode="numeric"
            maxlength="10"
            placeholder="10-digit mobile number"
            value="${escapeAttr(primaryMobile)}"
            required
          />
          <label class="same-mobile-toggle">
            <input type="checkbox" data-same-mobile checked />
            <span>Same as primary WhatsApp mobile</span>
          </label>
          <span class="field-error" data-err="mobile"></span>
        </div>
      </div>
    `;

    const aadhaarInput = card.querySelector('[data-field="aadhaar"]');
    aadhaarInput.addEventListener("input", () => {
      const digits = aadhaarInput.value.replace(/\D/g, "").slice(0, 12);
      aadhaarInput.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
      clearMemberError(card, "aadhaar");
    });

    const mobileInput = card.querySelector('[data-field="mobile"]');
    const sameMobileCb = card.querySelector("[data-same-mobile]");

    const applySameMobileState = () => {
      const pm = (document.getElementById("primary-mobile")?.value || "").trim();
      if (sameMobileCb.checked) {
        mobileInput.value = pm;
        mobileInput.readOnly = true;
        mobileInput.style.backgroundColor = "#f7f2e8";
        clearMemberError(card, "mobile");
      } else {
        mobileInput.readOnly = false;
        mobileInput.style.backgroundColor = "#ffffff";
      }
    };

    applySameMobileState();

    sameMobileCb.addEventListener("change", () => {
      applySameMobileState();
      if (!sameMobileCb.checked) mobileInput.focus();
    });

    mobileInput.addEventListener("input", () => {
      mobileInput.value = mobileInput.value.replace(/\D/g, "").slice(0, 10);
      clearMemberError(card, "mobile");
    });

    ["fullName", "age", "gender"].forEach((field) => {
      const el = card.querySelector(`[data-field="${field}"]`);
      if (el) {
        el.addEventListener("input", () => clearMemberError(card, field));
        el.addEventListener("change", () => clearMemberError(card, field));
      }
    });

    const removeBtn = card.querySelector(".remove-member-btn");
    if (removeBtn) {
      removeBtn.addEventListener("click", () => {
        card.remove();
        refreshMemberHeadings();
      });
    }

    container.appendChild(card);
    refreshMemberHeadings();
  }

  function syncPrimaryMobileToMembers() {
    const pm = (document.getElementById("primary-mobile")?.value || "").trim();
    document.querySelectorAll("#members-container .member-card").forEach((card) => {
      const cb = card.querySelector("[data-same-mobile]");
      const input = card.querySelector('[data-field="mobile"]');
      if (cb && cb.checked && input) {
        input.value = pm;
        clearMemberError(card, "mobile");
      }
    });
  }

  function refreshMemberHeadings() {
    const cards = document.querySelectorAll("#members-container .member-card");
    const count = cards.length;
    const totalAdvance = count * ADVANCE_PER_PERSON;

    cards.forEach((card, index) => {
      const titleEl = card.querySelector(".member-card-title");
      if (titleEl) {
        titleEl.textContent =
          index === 0 ? "Yatri 1 — Primary Devotee / Alumnus" : `Yatri ${index + 1} — Family Member`;
      }
    });

    const pill = document.getElementById("member-counter-pill");
    if (pill) {
      pill.innerHTML = `<span id="member-count-num">${count}</span> ${
        count === 1 ? "Yatri" : "Yatris"
      }`;
    }

    const headerAdvancePill = document.getElementById("header-advance-pill");
    if (headerAdvancePill) {
      headerAdvancePill.textContent = `Advance: ${formatINR(totalAdvance)}`;
    }

    const formulaEl = document.getElementById("advance-formula-text");
    if (formulaEl) {
      formulaEl.textContent = `${count} ${count === 1 ? "Yatri" : "Yatris"} × ${formatINR(
        ADVANCE_PER_PERSON
      )}/- = ${formatINR(totalAdvance)}/-`;
    }

    const addBtn = document.getElementById("add-member-btn");
    if (addBtn) {
      addBtn.disabled = count >= MAX_MEMBERS;
      addBtn.style.opacity = count >= MAX_MEMBERS ? "0.55" : "1";
    }
  }

  /* ------------------------------------------------------------------------
     9. VALIDATION & SUBMISSION
     ------------------------------------------------------------------------ */
  function clearFieldError(inputEl, errId) {
    if (inputEl) inputEl.classList.remove("is-invalid");
    const errEl = document.getElementById(errId);
    if (errEl) errEl.textContent = "";
  }

  function setFieldError(inputEl, errId, msg) {
    if (inputEl) inputEl.classList.add("is-invalid");
    const errEl = document.getElementById(errId);
    if (errEl) errEl.textContent = msg;
  }

  function clearMemberError(card, field) {
    const input = card.querySelector(`[data-field="${field}"]`);
    const err = card.querySelector(`[data-err="${field}"]`);
    if (input) input.classList.remove("is-invalid");
    if (err) err.textContent = "";
  }

  function setMemberError(card, field, msg) {
    const input = card.querySelector(`[data-field="${field}"]`);
    const err = card.querySelector(`[data-err="${field}"]`);
    if (input) input.classList.add("is-invalid");
    if (err) err.textContent = msg;
  }

  function showGlobalError(msg) {
    const el = document.getElementById("form-global-error");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }

  function hideGlobalError() {
    const el = document.getElementById("form-global-error");
    if (!el) return;
    el.textContent = "";
    el.hidden = true;
  }

  function validateForm() {
    hideGlobalError();
    let firstInvalid = null;

    const markFirst = (el) => {
      if (!firstInvalid && el) firstInvalid = el;
    };

    const primaryMobileEl = document.getElementById("primary-mobile");
    const primaryEmailEl = document.getElementById("primary-email");
    const confirmCb = document.getElementById("aadhaar-confirm");

    const primaryMobile = (primaryMobileEl?.value || "").replace(/\D/g, "");
    if (!/^\d{10}$/.test(primaryMobile) || /^(\d)\1{9}$/.test(primaryMobile)) {
      setFieldError(primaryMobileEl, "err-primary-mobile", "Please enter a valid 10-digit mobile number.");
      markFirst(primaryMobileEl);
    } else {
      clearFieldError(primaryMobileEl, "err-primary-mobile");
    }

    const primaryEmail = (primaryEmailEl?.value || "").trim();
    if (primaryEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(primaryEmail)) {
      setFieldError(primaryEmailEl, "err-primary-email", "Please enter a valid email address.");
      markFirst(primaryEmailEl);
    } else {
      clearFieldError(primaryEmailEl, "err-primary-email");
    }

    const cards = document.querySelectorAll("#members-container .member-card");
    const members = [];

    cards.forEach((card) => {
      const nameEl = card.querySelector('[data-field="fullName"]');
      const ageEl = card.querySelector('[data-field="age"]');
      const genderEl = card.querySelector('[data-field="gender"]');
      const aadhaarEl = card.querySelector('[data-field="aadhaar"]');
      const mobileEl = card.querySelector('[data-field="mobile"]');

      const fullName = (nameEl?.value || "").trim();
      const ageNum = parseInt(ageEl?.value || "", 10);
      const gender = (genderEl?.value || "").trim();
      const aadhaarDigits = (aadhaarEl?.value || "").replace(/\D/g, "");
      const mobileDigits = (mobileEl?.value || "").replace(/\D/g, "");

      if (fullName.length < 2) {
        setMemberError(card, "fullName", "Enter full name exactly as on Aadhaar.");
        markFirst(nameEl);
      } else {
        clearMemberError(card, "fullName");
      }

      if (Number.isNaN(ageNum) || ageNum < 1 || ageNum > 105) {
        setMemberError(card, "age", "Enter valid age (1–105).");
        markFirst(ageEl);
      } else {
        clearMemberError(card, "age");
      }

      if (!gender) {
        setMemberError(card, "gender", "Select gender.");
        markFirst(genderEl);
      } else {
        clearMemberError(card, "gender");
      }

      if (!/^\d{12}$/.test(aadhaarDigits) || /^(\d)\1{11}$/.test(aadhaarDigits)) {
        setMemberError(card, "aadhaar", "Enter a valid 12-digit Aadhaar number.");
        markFirst(aadhaarEl);
      } else {
        clearMemberError(card, "aadhaar");
      }

      if (!/^\d{10}$/.test(mobileDigits) || /^(\d)\1{9}$/.test(mobileDigits)) {
        setMemberError(card, "mobile", "Enter a valid 10-digit mobile number.");
        markFirst(mobileEl);
      } else {
        clearMemberError(card, "mobile");
      }

      members.push({
        fullName,
        age: ageNum,
        gender,
        aadhaar: aadhaarDigits.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3"),
        mobile: mobileDigits
      });
    });

    if (!confirmCb?.checked) {
      setFieldError(
        confirmCb,
        "err-aadhaar-confirm",
        "Please confirm that all devotee details match their original Aadhaar cards."
      );
      markFirst(confirmCb);
    } else {
      clearFieldError(confirmCb, "err-aadhaar-confirm");
    }

    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      firstInvalid.focus({ preventScroll: true });
      showGlobalError("Please review the highlighted fields before submitting.");
      return null;
    }

    const travelMode =
      document.querySelector('input[name="travelMode"]:checked')?.value ||
      "Joining Group Train from Pune";

    const paymentRef = (document.getElementById("payment-ref")?.value || "").trim();

    const sevaToggleChecked = Boolean(document.getElementById("seva-toggle")?.checked);
    const sevaTeams = sevaToggleChecked
      ? Array.from(document.querySelectorAll('input[name="sevaTeams"]:checked')).map((el) => el.value)
      : [];

    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, "0");
    const regId = `GGD27-${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;

    return {
      registrationId: regId,
      submittedAt: now.toISOString(),
      primaryMobile,
      primaryEmail,
      travelMode,
      advancePerPersonINR: ADVANCE_PER_PERSON,
      totalAdvanceINR: members.length * ADVANCE_PER_PERSON,
      paymentRef: paymentRef || "Pending / Via Coordinator",
      sevaTeams,
      members
    };
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const payload = validateForm();
    if (!payload) return;

    const submitBtn = document.getElementById("submit-btn");
    const btnLabel = submitBtn?.querySelector(".btn-label");
    const btnSpinner = submitBtn?.querySelector(".btn-spinner");

    const setLoading = (loading) => {
      if (!submitBtn) return;
      submitBtn.disabled = loading;
      if (btnLabel) btnLabel.textContent = loading ? "Submitting Registration..." : "Submit Yatra Registration";
      if (btnSpinner) btnSpinner.hidden = !loading;
    };

    setLoading(true);

    try {
      let mode = "preview";

      if (isWebhookConfigured()) {
        mode = "live";
        const response = await fetch(CFG.googleSheetWebhookUrl.trim(), {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });

        if (response.type !== "opaque") {
          const text = await response.text();
          let data = null;
          try {
            data = JSON.parse(text);
          } catch (_) {
            data = null;
          }
          if (!response.ok || (data && data.ok === false)) {
            throw new Error((data && data.error) || "Unable to save to Google Sheet right now.");
          }
          if (data && data.registrationId) {
            payload.registrationId = data.registrationId;
          }
        }
      } else {
        await new Promise((resolve) => setTimeout(resolve, 420));
        try {
          const existing = JSON.parse(
            localStorage.getItem("ggd_yatra_2027_preview_submissions") || "[]"
          );
          existing.push(payload);
          localStorage.setItem("ggd_yatra_2027_preview_submissions", JSON.stringify(existing));
        } catch (_) {
          // Ignore storage quota errors
        }
      }

      lastSubmission = payload;
      showReceipt(payload, mode);
    } catch (err) {
      showGlobalError(
        `Submission could not be completed (${
          err && err.message ? err.message : "network error"
        }). Please retry or contact our Management Team.`
      );
    } finally {
      setLoading(false);
    }
  }

  function showReceipt(payload, mode) {
    const form = document.getElementById("registration-form");
    const receipt = document.getElementById("registration-receipt");
    const idEl = document.getElementById("receipt-id");
    const countEl = document.getElementById("receipt-count");
    const advanceEl = document.getElementById("receipt-advance");
    const travelEl = document.getElementById("receipt-travel");
    const tbody = document.getElementById("receipt-table-body");
    const modeMsg = document.getElementById("receipt-mode-msg");

    if (!form || !receipt) return;

    if (idEl) idEl.textContent = payload.registrationId;
    if (countEl) {
      countEl.textContent = `${payload.members.length} ${
        payload.members.length === 1 ? "Devotee" : "Devotees"
      }`;
    }
    if (advanceEl) {
      advanceEl.textContent = `${formatINR(payload.totalAdvanceINR)} (${payload.paymentRef})`;
    }
    if (travelEl) travelEl.textContent = payload.travelMode;

    if (modeMsg) {
      modeMsg.innerHTML =
        mode === "live"
          ? "Your family&rsquo;s details have been saved to the <strong>GGD Yatra 2027 Master Sheet</strong>. Please join the WhatsApp group below for advance confirmation &amp; TTD updates."
          : "<strong>Preview Mode Test Successful!</strong> Your validation, ₹5,000/person advance calculation &amp; receipt flow work cleanly. Download the CSV copy below, or connect your Google Sheet URL in <code>config.js</code> to go live.";
    }

    if (tbody) {
      tbody.innerHTML = payload.members
        .map(
          (m, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td><strong>${escapeHtml(m.fullName)}</strong></td>
              <td>${escapeHtml(String(m.age))} / ${escapeHtml(m.gender)}</td>
              <td><code>${escapeHtml(maskAadhaar(m.aadhaar))}</code></td>
            </tr>
          `
        )
        .join("");
    }

    form.hidden = true;
    receipt.hidden = false;
    receipt.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function maskAadhaar(formattedAadhaar) {
    const digits = String(formattedAadhaar || "").replace(/\D/g, "");
    if (digits.length !== 12) return "XXXX XXXX XXXX";
    return `XXXX XXXX ${digits.slice(8)}`;
  }

  function downloadSubmissionCsv(payload) {
    const headers = [
      "Registration ID",
      "Submitted At",
      "Full Name (As Per Aadhaar)",
      "Age",
      "Gender",
      "Aadhaar Number",
      "Devotee Mobile",
      "Primary Contact Mobile",
      "Primary Email",
      "Member #",
      "Family Size",
      "Travel Mode",
      "Advance Due (INR)",
      "UPI / UTR Reference",
      "Seva Volunteering"
    ];

    const csvEscape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = payload.members.map((m, i) => [
      payload.registrationId,
      payload.submittedAt,
      m.fullName,
      m.age,
      m.gender,
      m.aadhaar,
      m.mobile,
      payload.primaryMobile,
      payload.primaryEmail,
      i + 1,
      payload.members.length,
      payload.travelMode,
      i === 0 ? payload.totalAdvanceINR : "",
      i === 0 ? payload.paymentRef : "",
      i === 0 ? payload.sevaTeams.join(", ") || "None" : ""
    ]);

    const csvString = [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${payload.registrationId}-ggd-yatra-2027.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* ------------------------------------------------------------------------
     UTILITIES
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  /* ------------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initDarshanIntro();
    hydrateFromConfig();
    initScrollChrome();
    initCountdown();
    initMobileMenu();
    initItineraryFilter();
    initReveal();
    initModals();
    initRegistrationForm();
  });
})();
