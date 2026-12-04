/**
 * Contrôleur principal — Mission 1 v4.0 (Ultra-accessible 5e/4e)
 * 5 onglets : 0. Comprendre le saut (Labo + 5 Q) | 1. Algorigramme | 2. Chasse au bug | 3. Scratch .sb3 | 4. Envoi
 */
window.M1Main = (function () {

  var selectedToken = null;
  var jumpAnimFrame = null;
  var secretClickCount = 0;

  function $(id) { return document.getElementById(id); }

  function escapeHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatDuration(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + " min " + (s < 10 ? "0" : "") + s + " s";
  }

  function init() {
    window.M1State.load();
    populateClasses();
    updateLocalModeBanner();
    renderStep3Helpers();
    bindGlobalEvents();
    checkReviewQueryParam();

    // Garde anti-fermeture uniquement quand 0+1+2 faits + .sb3 déposé + non envoyé
    window.addEventListener("beforeunload", function (e) {
      var st = window.M1State.get();
      if (st.student && st.student.started && window.M1State.isReadyToSubmit() && !st.submitted) {
        var msg = "DANGER : Tu n'as pas encore envoyé ton travail au professeur !";
        e.preventDefault();
        e.returnValue = msg;
        return msg;
      }
    });

    var state = window.M1State.get();
    if (state.student.started) showWorkspace();
    else showLogin();
  }

  function populateClasses() {
    var sel = $("input-classe");
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Choisis ta classe --</option>';
    var classes = window.M1Config.CLASSES;
    for (var i = 0; i < classes.length; i++) {
      var opt = document.createElement("option");
      opt.value = classes[i];
      opt.textContent = classes[i];
      sel.appendChild(opt);
    }
  }

  function updateLocalModeBanner() {
    var banner = $("local-mode-banner");
    if (!banner) return;
    banner.classList.toggle("hidden", !window.M1Sheets.isLocalTestMode());
  }

  function renderStep3Helpers() {
    if (!window.M1ScratchUI) return;
    var solDemo = $("guide-sol-dropdown");
    if (solDemo) solDemo.innerHTML = window.M1ScratchUI.renderSolDropdownGuide();
    var initDemo = $("guide-init-blocks");
    if (initDemo) initDemo.innerHTML = window.M1ScratchUI.renderInitExample();
    var box = $("step3-toolbox-content");
    if (box) box.innerHTML = window.M1ScratchUI.renderStep3Toolbox();
  }

  function showLogin() {
    $("screen-login").classList.remove("hidden");
    $("screen-workspace").classList.add("hidden");
    $("unsent-sticky-bar").classList.add("hidden");
    var st = window.M1State.get().student;
    $("input-nom").value = st.nom || "";
    $("input-prenom").value = st.prenom || "";
    $("input-classe").value = st.classe || "";
    window.M1Visuals.startHeroAnimation("hero-jump-canvas");
  }

  function showWorkspace() {
    $("screen-login").classList.add("hidden");
    $("screen-workspace").classList.remove("hidden");
    renderStudentHeader();
    renderPreEx0();
    renderPreEx1();
    renderPreEx2();
    renderSb3Report();
    updateNavigation();
    updateUnsentStickyBar();
    window.M1Visuals.drawLabIdle("lab-jump-canvas");
    window.M1Visuals.startBugAnimations();
    switchTab(window.M1State.get().activeTab || "preex0");
  }

  function renderStudentHeader() {
    var state = window.M1State.get();
    var st = state.student;
    var sc = window.M1State.getScores();
    $("header-student-info").textContent = st.prenom + " " + st.nom + " (" + st.classe + ")";
    $("score-pill-preex").textContent = "Étapes 0-1-2 : " + sc.preexTotal + " / 12";
    $("score-pill-sb3").textContent = "Scratch .sb3 : " + sc.sb3Total + " / 8";

    var ready = window.M1State.isReadyToSubmit();
    var pillEl = $("score-pill-total");
    pillEl.classList.remove("pill-sent", "pill-unsent", "pill-neutral");
    if (state.submitted) {
      pillEl.textContent = "Total : " + sc.total + " / 20 (ENVOYÉ)";
      pillEl.classList.add("pill-sent");
    } else if (ready) {
      pillEl.textContent = "Total : " + sc.total + " / 20 (NON ENVOYÉ)";
      pillEl.classList.add("pill-unsent");
    } else {
      pillEl.textContent = "Total : " + sc.total + " / 20";
      pillEl.classList.add("pill-neutral");
    }
  }

  function updateUnsentStickyBar() {
    var state = window.M1State.get();
    var bar = $("unsent-sticky-bar");
    if (!bar) return;
    bar.classList.toggle("hidden", !(state.student.started && window.M1State.isReadyToSubmit() && !state.submitted));
  }

  function updateNavigation() {
    var state = window.M1State.get();
    var unlocked = window.M1State.isScratchUnlocked();
    var ready = window.M1State.isReadyToSubmit();

    var tabScratch = $("tab-btn-scratch");
    var tabSubmit = $("tab-btn-submit");

    if (unlocked) {
      tabScratch.disabled = false;
      tabScratch.classList.remove("locked");
      tabScratch.querySelector(".lock-tag").textContent = "";
      tabSubmit.disabled = false;
      tabSubmit.classList.remove("locked");
      tabSubmit.querySelector(".lock-tag").textContent = "";
      tabSubmit.classList.toggle("tab-pulse-warn", Boolean(ready && !state.submitted));
    } else {
      tabScratch.disabled = true;
      tabScratch.classList.add("locked");
      tabScratch.querySelector(".lock-tag").textContent = " [Verrouillé]";
      tabSubmit.disabled = true;
      tabSubmit.classList.add("locked");
      tabSubmit.querySelector(".lock-tag").textContent = " [Verrouillé]";
      tabSubmit.classList.remove("tab-pulse-warn");
    }

    $("badge-preex0").textContent = state.preex0.checked ? (state.preex0.finalScore + "/3") : "À faire";
    $("badge-preex1").textContent = state.preex1.checked ? (state.preex1.finalScore + "/6") : "À faire";
    $("badge-preex2").textContent = state.preex2.checked ? (state.preex2.finalScore + "/3") : "À faire";
    $("badge-scratch").textContent = state.sb3.lastReport ? (state.sb3.lastReport.score + "/8") : "À faire";
    $("badge-submit").textContent = state.submitted ? "ENVOYÉ" : (ready ? "À ENVOYER !" : "En attente");
    $("badge-submit").classList.toggle("badge-danger", Boolean(ready && !state.submitted));
    $("badge-submit").classList.toggle("badge-ok", Boolean(state.submitted));

    renderStudentHeader();
    updateUnsentStickyBar();
  }

  function switchTab(tabId) {
    var unlocked = window.M1State.isScratchUnlocked();
    if ((tabId === "scratch" || tabId === "submit") && !unlocked) tabId = "preex0";
    var state = window.M1State.get();
    state.activeTab = tabId;
    window.M1State.save();

    var panels = document.querySelectorAll(".tab-panel");
    for (var i = 0; i < panels.length; i++) panels[i].classList.add("hidden");
    var btns = document.querySelectorAll(".tab-btn");
    for (var j = 0; j < btns.length; j++) btns[j].classList.remove("active");

    var targetPanel = $("panel-" + tabId);
    var targetBtn = $("tab-btn-" + tabId);
    if (targetPanel) targetPanel.classList.remove("hidden");
    if (targetBtn) targetBtn.classList.add("active");

    if (tabId === "submit") renderSubmitSummary();
  }

  // ---------------------------------------------------------------------------
  // ÉTAPE 0 : Découverte guidée du saut + Mini-Labo interactif (3 points)
  // ---------------------------------------------------------------------------
  function renderPreEx0() {
    var state = window.M1State.get();
    var labStatus = $("lab-tested-badge");
    if (labStatus) {
      labStatus.textContent = state.preex0.labTested
        ? "Mini-labo testé ! (+0,5 pt gagné)"
        : "Clique sur « Tester le saut ! » pour observer (+0,5 pt)";
      labStatus.className = "lab-badge " + (state.preex0.labTested ? "lab-ok" : "lab-wait");
    }

    var container = $("preex0-questions-list");
    container.innerHTML = "";
    var qs = window.M1Config.PREEX0_QUESTIONS;

    for (var i = 0; i < qs.length; i++) {
      (function (q) {
        var card = document.createElement("div");
        card.className = "qcm-card";
        card.innerHTML =
          '<div class="qcm-title">' + escapeHtml(q.title) + '</div>' +
          '<p class="qcm-simple-text">' + escapeHtml(q.text) + '</p>' +
          '<div class="qcm-visual-wrap">' + window.M1Visuals.renderStep0Visual(q.visual) + '</div>';

        var optsWrap = document.createElement("div");
        optsWrap.className = "fix-list";
        var chosen = state.preex0.answers[q.id] || "";

        for (var j = 0; j < q.options.length; j++) {
          (function (opt) {
            var lbl = document.createElement("label");
            lbl.className = "fix-option" + (chosen === opt.id ? " selected" : "");
            var inp = document.createElement("input");
            inp.type = "radio";
            inp.name = "preex0_" + q.id;
            inp.value = opt.id;
            inp.checked = chosen === opt.id;
            inp.addEventListener("change", function () {
              var st = window.M1State.get();
              st.preex0.answers[q.id] = opt.id;
              window.M1State.markDirty();
              window.M1State.save();
              renderPreEx0();
              updateNavigation();
            });
            var span = document.createElement("span");
            span.textContent = opt.text;
            lbl.appendChild(inp);
            lbl.appendChild(span);
            optsWrap.appendChild(lbl);
          })(q.options[j]);
        }

        card.appendChild(optsWrap);
        container.appendChild(card);
      })(qs[i]);
    }

    $("preex0-attempts-info").textContent =
      "Essais utilisés : " + state.preex0.attempts +
      " (3 essais gratuits, puis -" + window.M1Config.SCORING.RETRY_PENALTY + " pt/essai)";
  }

  function handleRunLab(impulseOverride, gravOverride) {
    var impEl = $("lab-impulse");
    var gravEl = $("lab-gravity");
    if (impulseOverride !== undefined) impEl.value = impulseOverride;
    if (gravOverride !== undefined) gravEl.value = gravOverride;

    var imp = Number(impEl.value);
    var grav = Number(gravEl.value);
    $("lab-impulse-val").textContent = imp;
    $("lab-gravity-val").textContent = grav;

    var state = window.M1State.get();
    if (!state.preex0.labTested) {
      state.preex0.labTested = true;
      window.M1State.save();
      renderPreEx0();
    }

    window.M1Visuals.runLabJump("lab-jump-canvas", imp, grav, function (info) {
      var stBox = $("lab-live-status");
      if (stBox && info.done && info.msg) stBox.textContent = info.msg;
      else if (stBox) stBox.textContent = "En vol... observe la variable gravité qui diminue !";
    });
  }

  function handleCheckPreEx0() {
    var state = window.M1State.get();
    var qs = window.M1Config.PREEX0_QUESTIONS;
    for (var i = 0; i < qs.length; i++) {
      if (!state.preex0.answers[qs[i].id]) {
        alert("Réponds d'abord aux 5 petites questions de l'Étape 0 avant de vérifier !");
        return;
      }
    }

    state.preex0.attempts += 1;
    var res = window.M1PreEx.evaluatePreEx0(state.preex0.answers, state.preex0.labTested, state.preex0.attempts);
    state.preex0.checked = true;
    state.preex0.rawScore = res.rawScore;
    state.preex0.penalty = res.penalty;
    state.preex0.finalScore = res.finalScore;
    window.M1State.markDirty();
    window.M1State.save();

    var box = $("preex0-feedback");
    box.classList.remove("hidden");
    var html = '<div class="fb-header ' + (res.allCorrect ? 'ok' : 'warn') + '">';
    html += '<strong>Résultat Étape 0 : ' + res.finalScore + ' / ' + res.maxScore + ' pts</strong>';
    if (res.penalty > 0) html += ' <span>(Score brut ' + res.rawScore + '/3, malus essais : -' + res.penalty + ' pt)</span>';
    html += '</div><ul class="fb-list">';
    html += '<li class="' + (res.labTested ? 'li-ok' : 'li-err') + '"><strong>Mini-labo interactif :</strong> ' +
      (res.labTested ? 'Testé (+0,5 pt) !' : 'Pense à cliquer sur « Tester le saut ! » dans le mini-labo pour gagner +0,5 pt.') + '</li>';
    for (var j = 0; j < res.details.length; j++) {
      var d = res.details[j];
      html += '<li class="' + (d.ok ? 'li-ok' : 'li-err') + '"><strong>' + escapeHtml(d.title) + ' :</strong> ' + escapeHtml(d.feedback) + '</li>';
    }
    html += '</ul>';
    if (!res.allCorrect) html += '<p class="small-note">Tu peux corriger tes réponses pour gagner plus de points, ou passer à l\'Étape 1.</p>';
    html += '<button type="button" class="btn btn-primary" onclick="window.M1Main.goTab(\'preex1\')">Passer à l\'Étape 1 (Algorigramme) &rarr;</button>';
    box.innerHTML = html;

    renderPreEx0();
    updateNavigation();
  }

  // ---------------------------------------------------------------------------
  // ÉTAPE 1 : Algorigramme officiel en SVG (6 points)
  // ---------------------------------------------------------------------------
  function renderPreEx1() {
    var state = window.M1State.get();
    var bank = $("preex1-token-bank");
    bank.innerHTML = "";
    var usedValues = Object.values(state.preex1.slots);
    var tokens = window.M1Config.PREEX1_TOKENS;

    for (var i = 0; i < tokens.length; i++) {
      (function (tokObj) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "token-btn token-kind-" + tokObj.kind;
        if (selectedToken === tokObj.text) btn.classList.add("selected");
        if (usedValues.indexOf(tokObj.text) !== -1) btn.classList.add("used");
        btn.innerHTML = '<span class="tok-shape-icon">' + (tokObj.kind === "test" ? "&#9670;" : "&#9632;") + '</span> ' + escapeHtml(tokObj.text);
        btn.addEventListener("click", function () {
          selectedToken = (selectedToken === tokObj.text) ? null : tokObj.text;
          renderPreEx1();
        });
        bank.appendChild(btn);
      })(tokens[i]);
    }

    var readyDrop = Boolean(selectedToken);
    $("alg-diagram-a").innerHTML = window.M1Flowchart.renderDiagramA(state.preex1.slots, state.preex1.slotStatus || {}, readyDrop);
    $("alg-diagram-b").innerHTML = window.M1Flowchart.renderDiagramB(state.preex1.slots, state.preex1.slotStatus || {}, readyDrop);

    var svgSlots = document.querySelectorAll(".alg-slot");
    for (var s = 0; s < svgSlots.length; s++) {
      (function (el) {
        var slotId = el.getAttribute("data-slot-id");
        function onActivate() {
          var st = window.M1State.get();
          var curVal = st.preex1.slots[slotId] || "";
          if (selectedToken) {
            var keys = Object.keys(st.preex1.slots);
            for (var k = 0; k < keys.length; k++) {
              if (st.preex1.slots[keys[k]] === selectedToken) {
                st.preex1.slots[keys[k]] = "";
                if (st.preex1.slotStatus) st.preex1.slotStatus[keys[k]] = "";
              }
            }
            st.preex1.slots[slotId] = selectedToken;
            if (!st.preex1.slotStatus) st.preex1.slotStatus = {};
            st.preex1.slotStatus[slotId] = "";
            selectedToken = null;
            window.M1State.markDirty();
            window.M1State.save();
            renderPreEx1();
            updateNavigation();
          } else if (curVal) {
            st.preex1.slots[slotId] = "";
            if (st.preex1.slotStatus) st.preex1.slotStatus[slotId] = "";
            window.M1State.markDirty();
            window.M1State.save();
            renderPreEx1();
            updateNavigation();
          }
        }
        el.addEventListener("click", onActivate);
        el.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); onActivate(); } });
      })(svgSlots[s]);
    }

    $("preex1-attempts-info").textContent = "Essais utilisés : " + state.preex1.attempts + " (3 essais gratuits, puis -" + window.M1Config.SCORING.RETRY_PENALTY + " pt/essai)";
  }

  function handleCheckPreEx1() {
    var state = window.M1State.get();
    var filledCount = Object.values(state.preex1.slots).filter(function (v) { return Boolean(v); }).length;
    if (filledCount === 0) {
      alert("Place d'abord des étiquettes dans les cases de l'algorigramme avant de vérifier !");
      return;
    }

    state.preex1.attempts += 1;
    var res = window.M1PreEx.evaluatePreEx1(state.preex1.slots, state.preex1.attempts);
    state.preex1.checked = true;
    state.preex1.rawScore = res.rawScore;
    state.preex1.penalty = res.penalty;
    state.preex1.finalScore = res.finalScore;
    state.preex1.slotStatus = {};
    for (var i = 0; i < res.details.length; i++) state.preex1.slotStatus[res.details[i].id] = res.details[i].ok ? "ok" : "err";
    window.M1State.markDirty();
    window.M1State.save();

    var box = $("preex1-feedback");
    box.classList.remove("hidden");
    var html = '<div class="fb-header ' + (res.allCorrect ? 'ok' : 'warn') + '"><strong>Résultat Étape 1 (Algorigramme) : ' + res.finalScore + ' / ' + res.maxScore + ' pts</strong>';
    if (res.penalty > 0) html += ' <span>(Score brut ' + res.rawScore + '/6, malus essais : -' + res.penalty + ' pt)</span>';
    html += '</div><ul class="fb-list">';
    for (var j = 0; j < res.details.length; j++) {
      var d = res.details[j];
      html += '<li class="' + (d.ok ? 'li-ok' : 'li-err') + '"><strong>' + escapeHtml(d.label) + ' :</strong> ' + escapeHtml(d.feedback) + '</li>';
    }
    html += '</ul>';
    if (!res.allCorrect) html += '<p class="small-note">Tu peux corriger les cases rouges pour améliorer ta note, ou passer à l\'Étape 2.</p>';
    html += '<button type="button" class="btn btn-primary" onclick="window.M1Main.goTab(\'preex2\')">Passer à l\'Étape 2 (Chasse au bug) &rarr;</button>';
    box.innerHTML = html;

    renderPreEx1();
    updateNavigation();
  }

  // ---------------------------------------------------------------------------
  // ÉTAPE 2 : Chasse au bug sur vrais scripts Scratch 3.0 (3 points)
  // ---------------------------------------------------------------------------
  function bindScratchClickables(containerId, bugKey) {
    var items = $(containerId).querySelectorAll("[data-block-id]");
    for (var i = 0; i < items.length; i++) {
      (function (el) {
        el.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var st = window.M1State.get();
          st.preex2[bugKey + "_block"] = el.getAttribute("data-block-id");
          window.M1State.markDirty();
          window.M1State.save();
          renderPreEx2();
          updateNavigation();
        });
      })(items[i]);
    }
  }

  function renderFixOptions(containerId, bugKey, selectedFixId) {
    var container = $(containerId);
    container.innerHTML = "";
    var fixes = window.M1Config.PREEX2_BUGS[bugKey].fixes;
    for (var i = 0; i < fixes.length; i++) {
      (function (fx) {
        var lbl = document.createElement("label");
        lbl.className = "fix-option" + (selectedFixId === fx.id ? " selected" : "");
        var inp = document.createElement("input");
        inp.type = "radio";
        inp.name = "fix_" + bugKey;
        inp.value = fx.id;
        inp.checked = selectedFixId === fx.id;
        inp.addEventListener("change", function () {
          var st = window.M1State.get();
          st.preex2[bugKey + "_fix"] = fx.id;
          window.M1State.markDirty();
          window.M1State.save();
          renderPreEx2();
          updateNavigation();
        });
        var span = document.createElement("span");
        span.textContent = fx.text;
        lbl.appendChild(inp);
        lbl.appendChild(span);
        container.appendChild(lbl);
      })(fixes[i]);
    }
  }

  function renderPreEx2() {
    var state = window.M1State.get();
    $("bugA-script").innerHTML = window.M1ScratchUI.renderBugA(state.preex2.bugA_block);
    bindScratchClickables("bugA-script", "bugA");
    renderFixOptions("bugA-fixes", "bugA", state.preex2.bugA_fix);

    $("bugB-script").innerHTML = window.M1ScratchUI.renderBugB(state.preex2.bugB_block);
    bindScratchClickables("bugB-script", "bugB");
    renderFixOptions("bugB-fixes", "bugB", state.preex2.bugB_fix);

    $("preex2-attempts-info").textContent = "Essais utilisés : " + state.preex2.attempts + " (3 essais gratuits, puis -" + window.M1Config.SCORING.RETRY_PENALTY + " pt/essai)";
  }

  function handleCheckPreEx2() {
    var state = window.M1State.get();
    if (!state.preex2.bugA_block || !state.preex2.bugA_fix || !state.preex2.bugB_block || !state.preex2.bugB_fix) {
      alert("Clique d'abord sur le bloc (ou l'emplacement +) responsable du bug ET choisis une réparation pour les 2 scripts.");
      return;
    }

    state.preex2.attempts += 1;
    var res = window.M1PreEx.evaluatePreEx2(state.preex2, state.preex2.attempts);
    state.preex2.checked = true;
    state.preex2.rawScore = res.rawScore;
    state.preex2.penalty = res.penalty;
    state.preex2.finalScore = res.finalScore;
    window.M1State.markDirty();
    window.M1State.save();

    var box = $("preex2-feedback");
    box.classList.remove("hidden");
    var html = '<div class="fb-header ' + (res.allCorrect ? 'ok' : 'warn') + '"><strong>Résultat Étape 2 (Chasse au bug) : ' + res.finalScore + ' / ' + res.maxScore + ' pts</strong>';
    if (res.penalty > 0) html += ' <span>(Score brut ' + res.rawScore + '/3, malus essais : -' + res.penalty + ' pt)</span>';
    html += '</div><div class="fb-two-cols">';
    html += '<div><strong>Bug A :</strong><ul><li>' + res.feedbackA.map(escapeHtml).join('</li><li>') + '</li></ul></div>';
    html += '<div><strong>Bug B :</strong><ul><li>' + res.feedbackB.map(escapeHtml).join('</li><li>') + '</li></ul></div>';
    html += '</div>';

    if (window.M1State.isScratchUnlocked()) {
      html += '<button type="button" class="btn btn-primary" onclick="window.M1Main.goTab(\'scratch\')">Accéder à l\'Étape 3 : Coder dans Scratch &rarr;</button>';
    } else {
      var miss = [];
      if (!state.preex0.checked) miss.push("Étape 0 (Comprendre le saut)");
      if (!state.preex1.checked) miss.push("Étape 1 (Algorigramme)");
      html += '<p class="small-note"><strong>Presque !</strong> Valide aussi : ' + miss.join(" et ") + ' pour ouvrir Scratch.</p>';
    }
    box.innerHTML = html;

    renderPreEx2();
    updateNavigation();
  }

  // ---------------------------------------------------------------------------
  // ÉTAPE 3 : Scratch & Analyseur .sb3 (8 points)
  // ---------------------------------------------------------------------------
  async function handleSb3File(file) {
    if (!file) return;
    var errBox = $("sb3-error");
    errBox.classList.add("hidden");

    if (!file.name.toLowerCase().endsWith(".sb3")) {
      errBox.textContent = "Ce fichier ne se termine pas par .sb3. Dans Scratch, clique sur Fichier > Sauvegarder sur votre ordinateur.";
      errBox.classList.remove("hidden");
      return;
    }

    try {
      var buf = await file.arrayBuffer();
      var extracted = await window.M1Zip.extractProjectJson(buf);
      var report = window.M1Sb3Analyzer.analyzeProject(extracted.project);

      var state = window.M1State.get();
      state.sb3.uploads += 1;
      state.sb3.fileName = file.name;
      state.sb3.lastReport = report;
      window.M1State.markDirty();
      window.M1State.save();

      renderSb3Report();
      updateNavigation();
    } catch (err) {
      errBox.textContent = "Erreur lors de l'analyse du fichier : " + err.message;
      errBox.classList.remove("hidden");
    }
  }

  function renderSb3Report() {
    var state = window.M1State.get();
    var report = state.sb3.lastReport;
    var box = $("sb3-report-container");
    if (!report) { box.classList.add("hidden"); return; }
    box.classList.remove("hidden");

    $("sb3-score-big").textContent = report.score + " / " + report.maxScore + " pts";
    $("sb3-meta-line").textContent =
      "Fichier : " + state.sb3.fileName +
      " | Personnage : " + report.playerSpriteName +
      " | Sol : " + report.groundTargetName +
      " | Variable : " + report.gravityVarName +
      " | Dépôt n°" + state.sb3.uploads;

    var warnBox = $("sb3-warnings");
    if (report.warnings && report.warnings.length > 0) {
      warnBox.classList.remove("hidden");
      warnBox.innerHTML = "<strong>Attention :</strong><ul><li>" + report.warnings.map(escapeHtml).join("</li><li>") + "</li></ul>";
    } else warnBox.classList.add("hidden");

    var list = $("sb3-criteria-list");
    list.innerHTML = "";
    for (var i = 0; i < report.criteria.length; i++) {
      var c = report.criteria[i];
      var card = document.createElement("div");
      card.className = "crit-card crit-" + c.status;
      var icon = c.status === "ok" ? "OK" : (c.status === "warn" ? "À AMÉLIORER" : "MANQUANT");
      card.innerHTML =
        '<div class="crit-head"><span class="crit-badge">' + icon + '</span>' +
        '<strong>' + escapeHtml(c.id + " — " + c.title) + '</strong>' +
        '<span class="crit-pts">' + c.points + ' / ' + c.maxPoints + ' pt' + (c.maxPoints > 1 ? 's' : '') + '</span></div>' +
        '<p class="crit-msg">' + escapeHtml(c.message) + '</p>';
      list.appendChild(card);
    }

    var step3Alert = $("step3-unsent-alert");
    if (step3Alert) step3Alert.classList.toggle("hidden", !(window.M1State.isReadyToSubmit() && !state.submitted));

    drawJumpSimulation(report.simulation, report.jumpImpulse, report.gravityStep);
  }

  function drawJumpSimulation(sim, impulse, gravityStep) {
    if (jumpAnimFrame) { cancelAnimationFrame(jumpAnimFrame); jumpAnimFrame = null; }
    var canvas = $("jump-preview-canvas");
    var info = $("jump-preview-stats");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height, groundY = H - 30, scale = (H - 46) / 360;

    if (!sim || !sim.trajectory || sim.trajectory.length < 2) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#f1f5f9"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#64748b"; ctx.font = "13px sans-serif";
      ctx.fillText("Dépose un .sb3 contenant le saut pour voir la trajectoire simulée.", 16, H / 2);
      info.textContent = "En attente de paramètres de saut complets.";
      return;
    }

    info.textContent = "Impulsion = " + impulse + " | Gravité = " + gravityStep +
      " | Hauteur = " + sim.maxHeight + " px | Durée = " + sim.airTimeSec + " s" +
      (sim.valid ? " (Très bon saut !)" : " (À ajuster)");

    var pts = sim.trajectory, frameIdx = 0, pauseFrames = 0;
    function renderFrame() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#eff6ff"; ctx.fillRect(0, 0, W, groundY);
      var ceilY = groundY - window.M1Config.JUMP_VISUAL.MAX_HEIGHT_PX * scale;
      ctx.setLineDash([5, 5]); ctx.strokeStyle = "#ef4444";
      ctx.beginPath(); ctx.moveTo(0, ceilY); ctx.lineTo(W, ceilY); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = "#b91c1c"; ctx.font = "11px sans-serif";
      ctx.fillText("Limite haut de l'écran (280 px)", 8, Math.max(12, ceilY - 4));

      ctx.fillStyle = "#16a34a"; ctx.fillRect(0, groundY, W, H - groundY);
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px sans-serif"; ctx.fillText("Sprite : Sol", 10, groundY + 19);

      ctx.strokeStyle = sim.valid ? "#2563eb" : "#f97316"; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var px = 36 + (i / Math.max(1, pts.length - 1)) * (W - 72);
        var py = Math.max(8, groundY - pts[i].y * scale);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      var cur = pts[frameIdx] || pts[0];
      var sx = 36 + (frameIdx / Math.max(1, pts.length - 1)) * (W - 72);
      var sy = Math.max(14, groundY - cur.y * scale - 10);
      ctx.fillStyle = sim.valid ? "#1d4ed8" : "#ea580c";
      ctx.beginPath(); ctx.arc(sx, sy, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(sx - 4, sy - 4, 3, 3); ctx.fillRect(sx + 2, sy - 4, 3, 3);

      if (frameIdx < pts.length - 1) frameIdx++;
      else { pauseFrames++; if (pauseFrames > 25) { frameIdx = 0; pauseFrames = 0; } }
      jumpAnimFrame = requestAnimationFrame(renderFrame);
    }
    renderFrame();
  }

  // ---------------------------------------------------------------------------
  // ÉTAPE 4 : Bilan & Envoi (sans Code Séance)
  // ---------------------------------------------------------------------------
  function renderSubmitSummary() {
    var state = window.M1State.get();
    var sc = window.M1State.getScores();
    var ready = window.M1State.isReadyToSubmit();

    $("sum-preex0").textContent = sc.preex0 + " / 3 pts (" + state.preex0.attempts + " essai(s))";
    $("sum-preex1").textContent = sc.preex1 + " / 6 pts (" + state.preex1.attempts + " essai(s))";
    $("sum-preex2").textContent = sc.preex2 + " / 3 pts (" + state.preex2.attempts + " essai(s))";
    $("sum-sb3").textContent = state.sb3.lastReport
      ? (sc.sb3Total + " / 8 pts (" + state.sb3.fileName + ", " + state.sb3.uploads + " dépôt(s))")
      : "Aucun fichier .sb3 déposé (0 / 8 pts)";

    var totalStamp = state.submitted ? '<span class="stamp-sent">ENREGISTRÉ</span>'
      : (ready ? '<span class="stamp-unsent">NON ENVOYÉ = 0/20</span>' : '');
    $("sum-total").innerHTML = sc.total + " / 20 pts " + totalStamp;
    $("sum-duration").textContent = formatDuration(window.M1State.getElapsedSeconds());

    if (state.submitted) {
      $("submit-waiting-zone").classList.add("hidden");
      $("submit-danger-zone").classList.add("hidden");
      $("submit-confirmed-zone").classList.remove("hidden");
      $("submit-confirmed-score").textContent =
        (state.officialServerScore !== null && state.officialServerScore !== undefined ? state.officialServerScore : sc.total) + " / 20";
      $("submit-confirmed-detail").textContent = state.lastSubmissionMode === "local_test"
        ? "Mode Test Local : l'envoi simulé a réussi. Tu peux consulter le paquet JSON ci-dessous."
        : "Ton professeur a bien reçu tes réponses et ton analyse Scratch dans son tableau.";
      $("trace-ecrite-card").classList.remove("hidden");
    } else if (ready) {
      $("submit-waiting-zone").classList.add("hidden");
      $("submit-danger-zone").classList.remove("hidden");
      $("submit-confirmed-zone").classList.add("hidden");
      $("trace-ecrite-card").classList.add("hidden");
    } else {
      $("submit-waiting-zone").classList.remove("hidden");
      $("submit-danger-zone").classList.add("hidden");
      $("submit-confirmed-zone").classList.add("hidden");
      $("trace-ecrite-card").classList.add("hidden");
    }

    if (state.backupCode) {
      $("backup-code-box").classList.remove("hidden");
      $("backup-code-text").value = state.backupCode;
    }
  }

  async function handleSubmitWork() {
    var state = window.M1State.get();
    var btn = $("btn-submit-work");
    btn.disabled = true;
    btn.textContent = "ENVOI EN COURS... NE FERME PAS LA PAGE !";

    var result = await window.M1Sheets.submit(state);
    var statusBox = $("submit-status-box");
    statusBox.classList.remove("hidden", "status-ok", "status-warn", "status-err");

    if (result.ok) {
      state.submitted = true;
      state.submittedAt = new Date().toISOString();
      state.lastSubmissionMode = result.mode;
      state.officialServerScore = (result.serverData && result.serverData.totalScore !== undefined)
        ? result.serverData.totalScore
        : window.M1State.getScores().total;
      window.M1State.save();
      statusBox.classList.add(result.mode === "remote" ? "status-ok" : "status-warn");
      statusBox.textContent = result.message;
    } else {
      state.submitted = false;
      window.M1State.save();
      statusBox.classList.add("status-err");
      statusBox.textContent = result.message;
    }

    $("backup-code-box").classList.remove("hidden");
    $("backup-code-text").value = result.backupCode;

    if (result.mode === "local_test") {
      $("local-json-preview").classList.remove("hidden");
      $("local-json-pre").textContent = JSON.stringify(result.payload, null, 2);
    } else $("local-json-preview").classList.add("hidden");

    btn.disabled = false;
    btn.textContent = "ENVOYER MON TRAVAIL AU PROFESSEUR MAINTENANT";
    renderSubmitSummary();
    updateNavigation();
  }

  function checkReviewQueryParam() {
    try {
      var rev = new URLSearchParams(window.location.search).get("review");
      if (rev) openTeacherModal(decodeURIComponent(rev));
    } catch (e) {}
  }

  function openTeacherModal(prefillCode) {
    $("teacher-modal").classList.remove("hidden");
    if (prefillCode) { $("teacher-code-input").value = prefillCode; decodeTeacherInput(); }
  }

  function decodeTeacherInput() {
    var raw = $("teacher-code-input").value;
    var out = $("teacher-decode-output");
    try {
      var dec = window.M1Sheets.decodeBackupCode(raw);
      var d = dec.data;
      var html = '<div class="fb-header ' + (dec.authentic ? 'ok' : 'err') + '">' +
        (dec.authentic ? '<strong>Signature authentique (non falsifiée)</strong>' : '<strong>ALERTE : Signature invalide !</strong>') + '</div>';
      html += '<p><strong>Élève :</strong> ' + escapeHtml(d.p + " " + d.n + " (" + d.c + ")") +
        ' — <strong>Durée :</strong> ' + formatDuration(d.d || 0) +
        ' — <strong>Score affiché :</strong> ' + (d.sc ? d.sc.total : "?") + ' / 20</p>';
      html += '<pre class="json-pre">' + escapeHtml(JSON.stringify(d, null, 2)) + '</pre>';
      out.innerHTML = html;
    } catch (err) {
      out.innerHTML = '<div class="fb-header err">Erreur de décodage : ' + escapeHtml(err.message) + '</div>';
    }
  }

  function bindGlobalEvents() {
    $("login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var nom = $("input-nom").value.trim(), prenom = $("input-prenom").value.trim(), classe = $("input-classe").value.trim();
      if (!nom || !prenom || !classe) { alert("Écris ton Nom, ton Prénom et choisis ta Classe."); return; }
      var state = window.M1State.get();
      state.student = { nom: nom.toUpperCase(), prenom: prenom, classe: classe, started: true };
      if (!state.startedAt) state.startedAt = Date.now();
      window.M1State.save();
      showWorkspace();
    });

    $("tab-btn-preex0").addEventListener("click", function () { switchTab("preex0"); });
    $("tab-btn-preex1").addEventListener("click", function () { switchTab("preex1"); });
    $("tab-btn-preex2").addEventListener("click", function () { switchTab("preex2"); });
    $("tab-btn-scratch").addEventListener("click", function () { switchTab("scratch"); });
    $("tab-btn-submit").addEventListener("click", function () { switchTab("submit"); });
    $("btn-goto-submit-sticky").addEventListener("click", function () { switchTab("submit"); });

    // Mini-labo Étape 0
    $("lab-impulse").addEventListener("input", function (e) { $("lab-impulse-val").textContent = e.target.value; });
    $("lab-gravity").addEventListener("input", function (e) { $("lab-gravity-val").textContent = e.target.value; });
    $("btn-lab-run").addEventListener("click", function () { handleRunLab(); });
    $("btn-lab-preset-normal").addEventListener("click", function () { handleRunLab(15, -1); });
    $("btn-lab-preset-nograv").addEventListener("click", function () { handleRunLab(15, 0); });
    $("btn-lab-preset-strong").addEventListener("click", function () { handleRunLab(20, -1.5); });

    $("btn-check-preex0").addEventListener("click", handleCheckPreEx0);
    $("btn-check-preex1").addEventListener("click", handleCheckPreEx1);
    $("btn-reset-preex1").addEventListener("click", function () {
      var st = window.M1State.get();
      st.preex1.slots = { slot1: "", slot2: "", slot3: "", slot4: "", slot5: "", slot6: "" };
      st.preex1.slotStatus = {};
      selectedToken = null;
      window.M1State.markDirty();
      window.M1State.save();
      renderPreEx1();
      updateNavigation();
    });
    $("btn-check-preex2").addEventListener("click", handleCheckPreEx2);

    var dropzone = $("sb3-dropzone"), fileInput = $("sb3-file-input");
    dropzone.addEventListener("click", function () { fileInput.click(); });
    fileInput.addEventListener("change", function (e) { if (e.target.files && e.target.files[0]) { handleSb3File(e.target.files[0]); fileInput.value = ""; } });
    dropzone.addEventListener("dragover", function (e) { e.preventDefault(); dropzone.classList.add("drag-over"); });
    dropzone.addEventListener("dragleave", function () { dropzone.classList.remove("drag-over"); });
    dropzone.addEventListener("drop", function (e) { e.preventDefault(); dropzone.classList.remove("drag-over"); if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) handleSb3File(e.dataTransfer.files[0]); });

    $("btn-submit-work").addEventListener("click", handleSubmitWork);
    $("btn-submit-early").addEventListener("click", handleSubmitWork);

    $("btn-copy-backup").addEventListener("click", function () {
      var ta = $("backup-code-text"); ta.select();
      try { navigator.clipboard.writeText(ta.value); $("btn-copy-backup").textContent = "Code-Copie copié !"; setTimeout(function () { $("btn-copy-backup").textContent = "Copier mon Code-Copie"; }, 2000); }
      catch (e) { document.execCommand("copy"); }
    });

    $("btn-reset-session").addEventListener("click", function () {
      var st = window.M1State.get();
      var warnMsg = (window.M1State.isReadyToSubmit() && !st.submitted)
        ? "DANGER ! Tu n'as PAS ENCORE ENVOYÉ ton travail !\n\nSi tu changes d'élève maintenant, TOUT SERA EFFACÉ.\n\nContinuer ?"
        : "Réinitialiser la session pour l'élève suivant ?";
      if (confirm(warnMsg)) { window.M1State.reset(); showLogin(); }
    });

    $("version-badge").addEventListener("click", function () { secretClickCount++; if (secretClickCount >= 3) { secretClickCount = 0; openTeacherModal(""); } });
    $("btn-close-teacher").addEventListener("click", function () { $("teacher-modal").classList.add("hidden"); });
    $("btn-decode-teacher").addEventListener("click", decodeTeacherInput);
  }

  document.addEventListener("DOMContentLoaded", init);
  return { goTab: switchTab, openTeacherModal: openTeacherModal };
})();
