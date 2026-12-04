/**
 * Rendu SVG de deux vrais algorigrammes (arbres de décision) au formalisme officiel Cycle 4 :
 * - Ovale = Début
 * - Losange = Test / Condition avec branches OUI et NON
 * - Rectangle = Action / Instruction
 * - Flèches orthogonales orientées + boucle de retour infinie vers le haut
 */
window.M1Flowchart = (function () {

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function splitTwoLines(text, maxChars) {
    if (!text) return ["Cliquer pour", "placer ici"];
    if (text.length <= maxChars) return [text];
    var words = text.split(" ");
    var line1 = "";
    var line2 = "";
    for (var i = 0; i < words.length; i++) {
      if ((line1 + " " + words[i]).trim().length <= maxChars || !line1) {
        line1 = (line1 + " " + words[i]).trim();
      } else {
        line2 = (line2 + " " + words[i]).trim();
      }
    }
    return line2 ? [line1, line2] : [line1];
  }

  function slotColors(val, status, shape, readyDrop) {
    var fill = shape === "diamond" ? "#fffbeb" : "#eff6ff";
    var stroke = shape === "diamond" ? "#d97706" : "#2563eb";
    var dash = val ? "none" : "7,4";
    var strokeW = readyDrop ? "3" : "2.2";

    if (status === "ok") {
      fill = "#dcfce7";
      stroke = "#15803d";
      dash = "none";
      strokeW = "2.8";
    } else if (status === "err") {
      fill = "#fee2e2";
      stroke = "#b91c1c";
      dash = "none";
      strokeW = "2.8";
    }
    return { fill: fill, stroke: stroke, dash: dash, strokeW: strokeW };
  }

  function renderDiamondSlot(cx, cy, rx, ry, slotId, tag, val, status, readyDrop) {
    var c = slotColors(val, status, "diamond", readyDrop);
    var pts = cx + "," + (cy - ry) + " " + (cx + rx) + "," + cy + " " + cx + "," + (cy + ry) + " " + (cx - rx) + "," + cy;
    var lines = splitTwoLines(val, 18);
    var textY = lines.length === 1 ? cy + 8 : cy + 2;
    var textCls = val ? "alg-val" : "alg-placeholder";
    var readyCls = readyDrop ? " alg-ready" : "";

    var tspanHtml = "";
    if (lines.length === 1) {
      tspanHtml = '<text x="' + cx + '" y="' + textY + '" text-anchor="middle" class="' + textCls + '">' + esc(lines[0]) + '</text>';
    } else {
      tspanHtml =
        '<text x="' + cx + '" y="' + (cy + 1) + '" text-anchor="middle" class="' + textCls + '">' + esc(lines[0]) + '</text>' +
        '<text x="' + cx + '" y="' + (cy + 17) + '" text-anchor="middle" class="' + textCls + '">' + esc(lines[1]) + '</text>';
    }

    return (
      '<g class="alg-slot' + readyCls + '" data-slot-id="' + slotId + '" tabindex="0" role="button" aria-label="' + esc(tag) + '">' +
        '<polygon points="' + pts + '" fill="' + c.fill + '" stroke="' + c.stroke + '" stroke-width="' + c.strokeW + '" stroke-dasharray="' + c.dash + '"/>' +
        '<text x="' + cx + '" y="' + (cy - 18) + '" text-anchor="middle" class="alg-tag">' + esc(tag) + '</text>' +
        tspanHtml +
      '</g>'
    );
  }

  function renderRectSlot(cx, cy, w, h, slotId, tag, val, status, readyDrop) {
    var c = slotColors(val, status, "rect", readyDrop);
    var x = cx - w / 2;
    var y = cy - h / 2;
    var lines = splitTwoLines(val, 24);
    var textCls = val ? "alg-val" : "alg-placeholder";
    var readyCls = readyDrop ? " alg-ready" : "";

    var tspanHtml = "";
    if (lines.length === 1) {
      tspanHtml = '<text x="' + cx + '" y="' + (cy + 11) + '" text-anchor="middle" class="' + textCls + '">' + esc(lines[0]) + '</text>';
    } else {
      tspanHtml =
        '<text x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle" class="' + textCls + '">' + esc(lines[0]) + '</text>' +
        '<text x="' + cx + '" y="' + (cy + 19) + '" text-anchor="middle" class="' + textCls + '">' + esc(lines[1]) + '</text>';
    }

    return (
      '<g class="alg-slot' + readyCls + '" data-slot-id="' + slotId + '" tabindex="0" role="button" aria-label="' + esc(tag) + '">' +
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + c.fill + '" stroke="' + c.stroke + '" stroke-width="' + c.strokeW + '" stroke-dasharray="' + c.dash + '"/>' +
        '<text x="' + cx + '" y="' + (y + 16) + '" text-anchor="middle" class="alg-tag">' + esc(tag) + '</text>' +
        tspanHtml +
      '</g>'
    );
  }

  function renderBadge(x, y, text, isYes) {
    var fill = isYes ? "#dcfce7" : "#fee2e2";
    var stroke = isYes ? "#15803d" : "#b91c1c";
    var col = isYes ? "#15803d" : "#b91c1c";
    return (
      '<g>' +
        '<rect x="' + (x - 20) + '" y="' + (y - 10) + '" width="40" height="20" rx="10" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.2"/>' +
        '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" fill="' + col + '" font-size="11" font-weight="800">' + text + '</text>' +
      '</g>'
    );
  }

  function svgDefs(suffix) {
    return (
      '<defs>' +
        '<marker id="arr-' + suffix + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
          '<path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/>' +
        '</marker>' +
        '<marker id="arr-loop-' + suffix + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
          '<path d="M 0 1 L 10 5 L 0 9 z" fill="#b45309"/>' +
        '</marker>' +
      '</defs>'
    );
  }

  /**
   * Algorigramme A : Déclenchement du saut (2 losanges + 1 rectangle + branches NON qui bouclent)
   */
  function renderDiagramA(slots, slotStatus, readyDrop) {
    var cx = 205;
    var railX = 435;
    var mergeY = 82;

    var svg = '<svg class="alg-svg" viewBox="0 0 490 540" role="img" aria-label="Algorigramme A : Déclenchement du saut">';
    svg += svgDefs("a");

    // Ovale DÉBUT
    svg += '<rect x="' + (cx - 65) + '" y="16" width="130" height="38" rx="19" fill="#e0e7ff" stroke="#4338ca" stroke-width="2.4"/>';
    svg += '<text x="' + cx + '" y="40" text-anchor="middle" class="alg-oval-txt">DÉBUT</text>';

    // Flèche Début -> Test 1
    svg += '<line x1="' + cx + '" y1="54" x2="' + cx + '" y2="108" stroke="#334155" stroke-width="2.2" marker-end="url(#arr-a)"/>';

    // Point de jonction boucle infinie
    svg += '<circle cx="' + cx + '" cy="' + mergeY + '" r="4" fill="#b45309"/>';

    // Losange Test 1 (centre 205, 162 ; rx=135, ry=52)
    svg += renderDiamondSlot(cx, 162, 135, 52, "slot1", "TEST 1 (LOSANGE)", slots.slot1, slotStatus.slot1, readyDrop);

    // Flèche Test 1 NON -> rail de retour
    svg += '<path d="M ' + (cx + 135) + ' 162 L ' + railX + ' 162" fill="none" stroke="#334155" stroke-width="2.2"/>';
    svg += renderBadge(386, 162, "NON", false);

    // Flèche Test 1 OUI -> Test 2
    svg += '<line x1="' + cx + '" y1="214" x2="' + cx + '" y2="266" stroke="#334155" stroke-width="2.2" marker-end="url(#arr-a)"/>';
    svg += renderBadge(cx, 238, "OUI", true);

    // Losange Test 2 (centre 205, 320 ; rx=135, ry=52)
    svg += renderDiamondSlot(cx, 320, 135, 52, "slot2", "TEST 2 (LOSANGE)", slots.slot2, slotStatus.slot2, readyDrop);

    // Flèche Test 2 NON -> rail de retour
    svg += '<path d="M ' + (cx + 135) + ' 320 L ' + railX + ' 320" fill="none" stroke="#334155" stroke-width="2.2"/>';
    svg += renderBadge(386, 320, "NON", false);

    // Flèche Test 2 OUI -> Action 1
    svg += '<line x1="' + cx + '" y1="372" x2="' + cx + '" y2="424" stroke="#334155" stroke-width="2.2" marker-end="url(#arr-a)"/>';
    svg += renderBadge(cx, 396, "OUI", true);

    // Rectangle Action 1 (centre 205, 456 ; w=240, h=60)
    svg += renderRectSlot(cx, 456, 240, 60, "slot3", "ACTION 1 (RECTANGLE)", slots.slot3, slotStatus.slot3, readyDrop);

    // Rail de retour en boucle infinie (Action 1 -> bas -> droite -> remonte -> mergeY)
    svg += '<path d="M ' + cx + ' 486 L ' + cx + ' 518 L ' + railX + ' 518 L ' + railX + ' ' + mergeY + ' L ' + (cx + 7) + ' ' + mergeY + '" fill="none" stroke="#b45309" stroke-width="2.3" marker-end="url(#arr-loop-a)"/>';
    svg += '<text x="' + (railX + 14) + '" y="305" text-anchor="middle" transform="rotate(90 ' + (railX + 14) + ' 305)" class="alg-loop-txt">Boucle : Répéter indéfiniment</text>';

    svg += '</svg>';
    return svg;
  }

  /**
   * Algorigramme B : Gravité & Atterrissage
   * (Losange Test 3 -> boucle conditionnelle interne "Touche Sol ?" -> Action 2 -> boucle retour interne -> sortie OUI -> Action 3 -> boucle retour externe)
   */
  function renderDiagramB(slots, slotStatus, readyDrop) {
    var cx = 230;
    var outerRailX = 456;
    var innerRailX = 36;
    var mergeTopY = 76;
    var innerMergeY = 236;

    var svg = '<svg class="alg-svg" viewBox="0 0 495 540" role="img" aria-label="Algorigramme B : Gravité et Atterrissage">';
    svg += svgDefs("b");

    // Ovale DÉBUT
    svg += '<rect x="' + (cx - 65) + '" y="14" width="130" height="36" rx="18" fill="#e0e7ff" stroke="#4338ca" stroke-width="2.4"/>';
    svg += '<text x="' + cx + '" y="37" text-anchor="middle" class="alg-oval-txt">DÉBUT</text>';

    // Flèche Début -> Test 3
    svg += '<line x1="' + cx + '" y1="50" x2="' + cx + '" y2="96" stroke="#334155" stroke-width="2.2" marker-end="url(#arr-b)"/>';
    svg += '<circle cx="' + cx + '" cy="' + mergeTopY + '" r="4" fill="#b45309"/>';

    // Losange Test 3 (centre 230, 146 ; rx=130, ry=48)
    svg += renderDiamondSlot(cx, 146, 130, 48, "slot4", "TEST 3 (LOSANGE)", slots.slot4, slotStatus.slot4, readyDrop);

    // Branche NON de Test 3 -> rail externe
    svg += '<path d="M ' + (cx + 130) + ' 146 L ' + outerRailX + ' 146" fill="none" stroke="#334155" stroke-width="2.2"/>';
    svg += renderBadge(404, 146, "NON", false);

    // Branche OUI de Test 3 -> Entrée boucle "Répéter jusqu'à"
    svg += '<line x1="' + cx + '" y1="194" x2="' + cx + '" y2="254" stroke="#334155" stroke-width="2.2" marker-end="url(#arr-b)"/>';
    svg += renderBadge(cx, 214, "OUI", true);
    svg += '<circle cx="' + cx + '" cy="' + innerMergeY + '" r="3.8" fill="#0284c7"/>';

    // Losange fixe : Condition d'arrêt de la boucle "Répéter jusqu'à" (centre 230, 294 ; rx=115, ry=38)
    var fxPts = cx + ',256 ' + (cx + 115) + ',294 ' + cx + ',332 ' + (cx - 115) + ',294';
    svg += '<polygon points="' + fxPts + '" fill="#f1f5f9" stroke="#475569" stroke-width="2"/>';
    svg += '<text x="' + cx + '" y="287" text-anchor="middle" class="alg-tag">TEST BOUCLE (FIXE)</text>';
    svg += '<text x="' + cx + '" y="304" text-anchor="middle" class="alg-val">Touche [Sol] ?</text>';

    // Branche NON (toujours en l'air) -> descend vers Action 2 (Rectangle)
    svg += '<path d="M ' + (cx - 115) + ' 294 L 80 294 L 80 374 L 114 374" fill="none" stroke="#334155" stroke-width="2.2" marker-end="url(#arr-b)"/>';
    svg += renderBadge(80, 334, "NON", false);

    // Rectangle Action 2 (chute) (centre 230, 374 ; w=224, h=54)
    svg += renderRectSlot(cx, 374, 224, 54, "slot5", "ACTION 2 (RECTANGLE)", slots.slot5, slotStatus.slot5, readyDrop);

    // Retour boucle interne "Répéter jusqu'à" depuis le bas d'Action 2 -> gauche -> remonte à innerMergeY
    svg += '<path d="M ' + cx + ' 401 L ' + cx + ' 418 L ' + innerRailX + ' 418 L ' + innerRailX + ' ' + innerMergeY + ' L ' + (cx - 7) + ' ' + innerMergeY + '" fill="none" stroke="#0284c7" stroke-width="2.2" stroke-dasharray="5,3" marker-end="url(#arr-b)"/>';
    svg += '<text x="20" y="328" text-anchor="middle" transform="rotate(-90 20 328)" class="alg-subloop-txt">Répéter jusqu\'à Sol</text>';

    // Branche OUI du losange fixe (sol retouché !) -> descend contourner Action 2 -> Action 3 (Atterrissage)
    svg += '<path d="M ' + (cx + 115) + ' 294 L 398 294 L 398 464 L 351 464" fill="none" stroke="#15803d" stroke-width="2.3" marker-end="url(#arr-b)"/>';
    svg += renderBadge(398, 360, "OUI", true);

    // Rectangle Action 3 (Atterrissage) (centre 230, 464 ; w=234, h=56)
    svg += renderRectSlot(cx, 464, 234, 56, "slot6", "ACTION 3 (RECTANGLE)", slots.slot6, slotStatus.slot6, readyDrop);

    // Retour boucle externe infinie (Action 3 -> bas -> droite -> remonte -> mergeTopY)
    svg += '<path d="M ' + cx + ' 492 L ' + cx + ' 522 L ' + outerRailX + ' 522 L ' + outerRailX + ' ' + mergeTopY + ' L ' + (cx + 7) + ' ' + mergeTopY + '" fill="none" stroke="#b45309" stroke-width="2.3" marker-end="url(#arr-loop-b)"/>';
    svg += '<text x="' + (outerRailX + 15) + '" y="305" text-anchor="middle" transform="rotate(90 ' + (outerRailX + 15) + ' 305)" class="alg-loop-txt">Boucle : Répéter indéfiniment</text>';

    svg += '</svg>';
    return svg;
  }

  return {
    renderDiagramA: renderDiagramA,
    renderDiagramB: renderDiagramB
  };
})();
