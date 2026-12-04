/**
 * Moteur de rendu visuel fidèle aux vrais blocs Scratch 3.0 — Mission 1 v4.0
 */
window.M1ScratchUI = (function () {

  var GREEN_FLAG_SVG =
    '<svg class="sb-flag-icon" viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">' +
      '<rect x="2.5" y="2" width="2" height="14" rx="1" fill="#45993D"/>' +
      '<path d="M4.5 2.5 C7.5 1.2, 10.5 4.2, 14.5 2.8 L14.5 9.8 C10.5 11.2, 7.5 8.2, 4.5 9.5 Z" fill="#4CBF56" stroke="#389438" stroke-width="0.9"/>' +
    '</svg>';

  var LOOP_ARROW_SVG =
    '<svg class="sb-loop-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">' +
      '<path d="M18.5 12 A6.5 6.5 0 1 1 12 5.5 L12 3 L16.5 6.5 L12 10 L12 7.5 A4.5 4.5 0 1 0 16.5 12 Z" fill="rgba(255,255,255,0.92)"/>' +
    '</svg>';

  function esc(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function pillNum(val) { return '<span class="sb-input-num">' + esc(val) + '</span>'; }
  function dropdown(val, cat) { return '<span class="sb-dropdown sb-dd-' + cat + '">' + esc(val) + '<span class="sb-caret">&#9662;</span></span>'; }
  function varReporter(name) { return '<span class="sb-reporter-var">' + esc(name) + '</span>'; }
  function hexBool(cat, innerHtml) { return '<span class="sb-hex sb-cat-' + cat + '"><span class="sb-hex-inner">' + innerHtml + '</span></span>'; }
  function hexSlot() { return '<span class="sb-hex-empty" aria-label="condition vide"></span>'; }

  function stackBlock(cat, innerHtml, id, selectedId, clickable) {
    var cls = "sb-block sb-stack sb-cat-" + cat + (clickable ? " sb-clickable" : "") + (id && selectedId === id ? " sb-selected" : "");
    return '<div class="' + cls + '"' + (id ? ' data-block-id="' + esc(id) + '"' : '') + '>' + innerHtml + '</div>';
  }
  function hatBlock(innerHtml, id, selectedId, clickable) {
    var cls = "sb-block sb-hat sb-cat-event" + (clickable ? " sb-clickable" : "") + (id && selectedId === id ? " sb-selected" : "");
    return '<div class="' + cls + '"' + (id ? ' data-block-id="' + esc(id) + '"' : '') + '>' + innerHtml + '</div>';
  }
  function cBlock(cat, topHtml, bodyHtml, isForever, id, selectedId, clickable) {
    var wrapCls = "sb-cwrap sb-cat-" + cat + (isForever ? " sb-cwrap-cap" : "");
    var headCls = "sb-c-head sb-cat-" + cat + (clickable ? " sb-clickable" : "") + (id && selectedId === id ? " sb-selected" : "");
    return '<div class="' + wrapCls + '"><div class="' + headCls + '"' + (id ? ' data-block-id="' + esc(id) + '"' : '') + '>' + topHtml + '</div>' +
      '<div class="sb-c-body sb-c-spine-' + cat + '">' + bodyHtml + '</div>' +
      '<div class="sb-c-foot sb-cat-' + cat + (isForever ? ' sb-no-notch' : '') + '">' + (isForever ? LOOP_ARROW_SVG : '') + '</div></div>';
  }
  function cLoopUntil(topHtml, bodyHtml, id, selectedId, clickable) {
    var headCls = "sb-c-head sb-cat-control" + (clickable ? " sb-clickable" : "") + (id && selectedId === id ? " sb-selected" : "");
    return '<div class="sb-cwrap sb-cat-control"><div class="' + headCls + '"' + (id ? ' data-block-id="' + esc(id) + '"' : '') + '>' + topHtml + '</div>' +
      '<div class="sb-c-body sb-c-spine-control">' + bodyHtml + '</div>' +
      '<div class="sb-c-foot sb-cat-control">' + LOOP_ARROW_SVG + '</div></div>';
  }
  function insertSlot(id, label, selectedId) {
    var cls = "sb-insert-slot sb-clickable" + (selectedId === id ? " sb-selected-slot" : "");
    return '<div class="' + cls + '" data-block-id="' + esc(id) + '"><span class="sb-insert-plus">+</span> ' + esc(label) + '</div>';
  }

  function renderBugA(selectedId) {
    var condSpace = hexBool("sensing", 'touche ' + dropdown("espace", "sensing") + ' pressée ?');
    var setGrav15 = stackBlock("var", 'mettre ' + dropdown("gravité", "var") + ' à ' + pillNum("15"), "a_set", selectedId, true);
    var ifBlock = cBlock("control", 'si ' + condSpace + ' alors', setGrav15, false, "a_cond", selectedId, true);
    var foreverBlock = cBlock("control", 'répéter indéfiniment', ifBlock, true, "a_forever", selectedId, true);
    var hat = hatBlock('quand ' + GREEN_FLAG_SVG + ' est cliqué', "a_hat", selectedId, true);
    return '<div class="sb-canvas">' + hat + foreverBlock + '</div>';
  }

  function renderBugB(selectedId) {
    var touchSol1 = hexBool("sensing", 'touche le ' + dropdown("Sol", "sensing") + ' ?');
    var notTouchSol = hexBool("operator", 'non ' + touchSol1);
    var touchSol2 = hexBool("sensing", 'touche le ' + dropdown("Sol", "sensing") + ' ?');
    var changeGrav = stackBlock("var", 'ajouter ' + pillNum("-1") + ' à ' + dropdown("gravité", "var"), "b_change", selectedId, true);
    var slotInside = insertSlot("b_inside_slot", "Emplacement 2 (dans « répéter jusqu'à »)", selectedId);
    var repeatUntil = cLoopUntil("répéter jusqu'à ce que " + touchSol2, changeGrav + slotInside, "b_until", selectedId, true);
    var slotAfter = insertSlot("b_after", "Emplacement 3 (juste après « répéter jusqu'à »)", selectedId);
    var ifAir = cBlock("control", 'si ' + notTouchSol + ' alors', repeatUntil + slotAfter, false, "b_if", selectedId, true);
    var foreverBlock = cBlock("control", 'répéter indéfiniment', ifAir, true, "b_forever", selectedId, true);
    var slotBefore = insertSlot("b_before_slot", "Emplacement 1 (avant « répéter indéfiniment »)", selectedId);
    var hat = hatBlock('quand ' + GREEN_FLAG_SVG + ' est cliqué', "b_hat", selectedId, true);
    return '<div class="sb-canvas">' + hat + slotBefore + foreverBlock + '</div>';
  }

  function renderInitExample() {
    var hat = hatBlock('quand ' + GREEN_FLAG_SVG + ' est cliqué', null, null, false);
    var pos = stackBlock("motion", 'aller à x: ' + pillNum("-150") + ' y: ' + pillNum("-60"), null, null, false);
    var rot = stackBlock("motion", 'fixer le sens de rotation ' + dropdown("gauche-droite", "motion"), null, null, false);
    var var0 = stackBlock("var", 'mettre ' + dropdown("gravité", "var") + ' à ' + pillNum("0"), null, null, false);
    return '<div class="sb-canvas sb-canvas-compact">' + hat + pos + rot + var0 + '</div>';
  }

  function renderSolDropdownGuide() {
    var baseBlk = hexBool("sensing", 'touche le ' + dropdown("pointeur de souris", "sensing") + ' ?');
    var solBlk = hexBool("sensing", 'touche le ' + dropdown("Sol", "sensing") + ' ?');
    return (
      '<div class="sol-transform-demo">' +
        '<div><span class="demo-mini-lbl">1. Bloc de base dans Scratch :</span><br>' + baseBlk + '</div>' +
        '<div class="demo-arrow">&rarr; clique sur &#9662; et choisis ton sprite &rarr;</div>' +
        '<div><span class="demo-mini-lbl">2. Résultat avec ton sprite Sol :</span><br>' + solBlk + '</div>' +
      '</div>'
    );
  }

  function renderStep3Toolbox() {
    var categories = [
      {
        name: "Événements", dot: "#FFBF00",
        blocks: [ hatBlock('quand ' + GREEN_FLAG_SVG + ' est cliqué', null, null, false) ]
      },
      {
        name: "Mouvement", dot: "#4C97FF",
        blocks: [
          stackBlock("motion", 'aller à x: ' + pillNum("-150") + ' y: ' + pillNum("-60"), null, null, false),
          stackBlock("motion", 'fixer le sens de rotation ' + dropdown("gauche-droite", "motion"), null, null, false),
          stackBlock("motion", "s'orienter à " + pillNum("90"), null, null, false),
          stackBlock("motion", 'ajouter ' + pillNum("6") + ' à x', null, null, false),
          stackBlock("motion", 'ajouter ' + varReporter("gravité") + ' à y', null, null, false)
        ]
      },
      {
        name: "Apparence", dot: "#9966FF",
        blocks: [ stackBlock("looks", 'costume suivant', null, null, false) ]
      },
      {
        name: "Contrôle", dot: "#FFAB19",
        blocks: [
          cBlock("control", 'répéter indéfiniment', '<div class="sb-mini-empty"></div>', true, null, null, false),
          cBlock("control", 'si ' + hexSlot() + ' alors', '<div class="sb-mini-empty"></div>', false, null, null, false),
          cLoopUntil("répéter jusqu'à ce que " + hexSlot(), '<div class="sb-mini-empty"></div>', null, null, false)
        ]
      },
      {
        name: "Capteurs", dot: "#5CB1D6",
        blocks: [
          '<div class="sb-standalone-hex">' + hexBool("sensing", 'touche ' + dropdown("flèche droite", "sensing") + ' pressée ?') + '</div>',
          '<div class="sb-standalone-hex">' + hexBool("sensing", 'touche ' + dropdown("espace", "sensing") + ' pressée ?') + '</div>',
          '<div class="sb-standalone-hex">' + hexBool("sensing", 'touche le ' + dropdown("pointeur de souris", "sensing") + ' ?') + '<div class="sb-tip-note">&uarr; Clique sur &#9662; et choisis ton sprite <strong>Sol</strong></div></div>'
        ]
      },
      {
        name: "Opérateurs", dot: "#59C059",
        blocks: [
          '<div class="sb-standalone-hex">' + hexBool("operator", hexSlot() + ' et ' + hexSlot()) + '</div>',
          '<div class="sb-standalone-hex">' + hexBool("operator", 'non ' + hexSlot()) + '</div>'
        ]
      },
      {
        name: "Variables (à créer toi-même !)", dot: "#FF8C1A",
        blocks: [
          '<div class="sb-create-var-btn">Bouton : Créer une variable &rarr; « gravité »</div>',
          stackBlock("var", 'mettre ' + dropdown("gravité", "var") + ' à ' + pillNum("0"), null, null, false),
          stackBlock("var", 'ajouter ' + pillNum("-1") + ' à ' + dropdown("gravité", "var"), null, null, false),
          '<div class="sb-standalone-hex">' + varReporter("gravité") + '</div>'
        ]
      }
    ];

    var html = '<div class="toolbox-grid">';
    for (var i = 0; i < categories.length; i++) {
      var cat = categories[i];
      html += '<div class="toolbox-cat"><div class="toolbox-cat-head"><span class="cat-dot" style="background:' + cat.dot + ';"></span>' + esc(cat.name) + '</div><div class="toolbox-items">';
      for (var j = 0; j < cat.blocks.length; j++) html += '<div class="toolbox-item">' + cat.blocks[j] + '</div>';
      html += '</div></div>';
    }
    html += '</div>';
    return html;
  }

  return {
    renderBugA: renderBugA,
    renderBugB: renderBugB,
    renderInitExample: renderInitExample,
    renderSolDropdownGuide: renderSolDropdownGuide,
    renderStep3Toolbox: renderStep3Toolbox
  };
})();
