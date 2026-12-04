/**
 * Animations pédagogiques & schémas SVG explicites — Mission 1 v4.0
 * Aide visuelle immédiate pour des élèves de 5e/4e (y compris non francophones natifs) :
 * - Animation d'accueil (marche + saut fluide)
 * - Mini-laboratoire interactif de physique du saut (Étape 0)
 * - 5 mini-schémas SVG pour les questions de l'Étape 0
 * - 2 animations en boucle pour les Bugs A (envole) et B (traverse le sol) de l'Étape 2
 */
window.M1Visuals = (function () {

  var animIds = { hero: null, lab: null, bugA: null, bugB: null };

  function drawCuteChar(ctx, x, y, facing, color) {
    ctx.save();
    ctx.translate(x, y);
    // Corps rond
    ctx.fillStyle = color || "#2563eb";
    ctx.beginPath();
    ctx.arc(0, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1e3a8a";
    ctx.lineWidth = 2;
    ctx.stroke();
    // Pieds
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-8, -3, 6, 4);
    ctx.fillRect(2, -3, 6, 4);
    // Yeux orientés
    var ex = facing >= 0 ? 3 : -3;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ex - 3, -17, 3.2, 0, Math.PI * 2);
    ctx.arc(ex + 4, -17, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(ex - 2.2, -17, 1.5, 0, Math.PI * 2);
    ctx.arc(ex + 4.8, -17, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 1. Animation d'accueil (sur écran de connexion) : personnage qui marche & saute
  // -------------------------------------------------------------------------
  function startHeroAnimation(canvasId) {
    if (animIds.hero) cancelAnimationFrame(animIds.hero);
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    var groundY = H - 28;
    var x = 60, vx = 2.1, y = 0, vy = 0, timer = 0;

    function tick() {
      timer++;
      x += vx;
      if (x > W - 50) { x = W - 50; vx = -2.1; }
      if (x < 50) { x = 50; vx = 2.1; }

      if (y === 0 && timer % 68 === 0) {
        vy = 10.5;
      }
      if (y > 0 || vy > 0) {
        y += vy;
        vy -= 0.65;
        if (y <= 0) { y = 0; vy = 0; }
      }

      ctx.clearRect(0, 0, W, H);
      // Ciel
      ctx.fillStyle = "#eff6ff";
      ctx.fillRect(0, 0, W, groundY);
      // Nuages simples
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(90, 28, 14, 0, Math.PI * 2); ctx.arc(108, 25, 17, 0, Math.PI * 2); ctx.arc(124, 29, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(330, 32, 13, 0, Math.PI * 2); ctx.arc(348, 28, 16, 0, Math.PI * 2); ctx.fill();

      // Sol vert
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("Lutin : Sol", 12, groundY + 18);

      // Etiquette touche Espace quand il saute
      if (y > 4) {
        ctx.fillStyle = "#1e3a8a";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText("SAUT ! (gravité = " + Math.round(vy * 10) / 10 + ")", W - 165, 22);
      }

      drawCuteChar(ctx, x, groundY - y, vx, "#2563eb");
      animIds.hero = requestAnimationFrame(tick);
    }
    tick();
  }

  // -------------------------------------------------------------------------
  // 2. Mini-laboratoire interactif de physique du saut (Étape 0)
  // -------------------------------------------------------------------------
  function runLabJump(canvasId, impulse, gravityStep, onStepInfo) {
    if (animIds.lab) cancelAnimationFrame(animIds.lab);
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    var groundY = H - 30;
    var scale = (H - 48) / 260;

    var y = 0;
    var v = Number(impulse);
    var g = Number(gravityStep);
    var trail = [{ x: 70, y: 0 }];
    var px = 70;
    var steps = 0;
    var maxSteps = 150;
    var finished = false;
    var msg = "";

    function drawScene() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#f0f9ff";
      ctx.fillRect(0, 0, W, groundY);

      // Plafond Scratch
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "#ef4444";
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(W, 22); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "11px sans-serif";
      ctx.fillText("Haut de l'écran Scratch", 10, 15);

      // Sol
      ctx.fillStyle = "#16a34a";
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("Sol (y = 0)", 12, groundY + 19);

      // Trajectoire en pointillés
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (var i = 0; i < trail.length; i++) {
        var tx = trail[i].x;
        var ty = Math.max(12, groundY - trail[i].y * scale);
        if (i === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();

      // Personnage
      var charY = Math.max(26, groundY - y * scale);
      drawCuteChar(ctx, px, charY, 1, "#2563eb");

      // Compteurs en direct (style variables Scratch orange !)
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.fillRect(W - 188, 10, 178, 56);
      ctx.strokeRect(W - 188, 10, 178, 56);

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("gravité :", W - 178, 30);
      ctx.fillStyle = "#FF8C1A";
      ctx.fillRect(W - 112, 17, 92, 18);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(String(Math.round(v * 10) / 10), W - 78, 30);

      ctx.fillStyle = "#0f172a";
      ctx.fillText("hauteur y :", W - 178, 54);
      ctx.fillStyle = "#4C97FF";
      ctx.fillRect(W - 112, 41, 92, 18);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(String(Math.round(y)) + " px", W - 92, 54);

      if (msg) {
        ctx.fillStyle = "#1e3a8a";
        ctx.font = "bold 12px sans-serif";
        ctx.fillText(msg, 12, groundY - 8);
      }
    }

    function step() {
      if (!finished) {
        steps++;
        y += v;
        v += g;
        px = Math.min(W - 60, 70 + steps * 3.1);

        if (y <= 0 && steps > 1) {
          y = 0;
          v = 0;
          finished = true;
          msg = "Atterrissage réussi ! gravité redevient 0.";
        } else if (y > 260) {
          finished = true;
          msg = "Le personnage s'envole hors de l'écran ! (gravité trop faible ou 0)";
        } else if (steps >= maxSteps) {
          finished = true;
          msg = "Le personnage flotte trop longtemps !";
        }
        trail.push({ x: px, y: Math.max(0, y) });
        if (onStepInfo) onStepInfo({ y: Math.round(y), v: Math.round(v * 10) / 10, done: finished, msg: msg });
      }

      drawScene();
      if (!finished) {
        animIds.lab = requestAnimationFrame(step);
      }
    }

    step();
  }

  function drawLabIdle(canvasId) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    var groundY = H - 30;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#f0f9ff";
    ctx.fillRect(0, 0, W, groundY);
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("Sol (y = 0)", 12, groundY + 19);
    drawCuteChar(ctx, 70, groundY, 1, "#2563eb");
    ctx.fillStyle = "#334155";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("Choisis les nombres à gauche puis clique sur « Tester le saut ! »", 106, H / 2);
  }

  // -------------------------------------------------------------------------
  // 3. Schémas SVG simples pour les 5 questions de l'Étape 0
  // -------------------------------------------------------------------------
  function renderStep0Visual(kind) {
    if (kind === "axes") {
      return (
        '<svg class="mini-schema" viewBox="0 0 240 110" aria-label="Axes x et y dans Scratch">' +
          '<rect x="2" y="2" width="236" height="106" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>' +
          '<line x1="35" y1="55" x2="205" y2="55" stroke="#64748b" stroke-width="2.5"/>' +
          '<polygon points="208,55 198,50 198,60" fill="#64748b"/>' +
          '<polygon points="32,55 42,50 42,60" fill="#64748b"/>' +
          '<text x="195" y="45" font-size="12" font-weight="800" fill="#475569">+x</text>' +
          '<text x="26" y="45" font-size="12" font-weight="800" fill="#475569">-x</text>' +
          '<line x1="120" y1="14" x2="120" y2="96" stroke="#2563eb" stroke-width="3"/>' +
          '<polygon points="120,10 114,21 126,21" fill="#2563eb"/>' +
          '<polygon points="120,100 114,89 126,89" fill="#2563eb"/>' +
          '<text x="130" y="23" font-size="13" font-weight="900" fill="#1d4ed8">+y (HAUT)</text>' +
          '<text x="130" y="96" font-size="13" font-weight="900" fill="#1d4ed8">-y (BAS)</text>' +
        '</svg>'
      );
    }
    if (kind === "impulse") {
      return (
        '<svg class="mini-schema" viewBox="0 0 240 90">' +
          '<rect x="2" y="2" width="236" height="86" rx="8" fill="#f0f9ff" stroke="#bae6fd"/>' +
          '<rect x="2" y="68" width="236" height="20" rx="0" fill="#16a34a"/>' +
          '<circle cx="70" cy="54" r="12" fill="#2563eb"/>' +
          '<path d="M 70 40 L 70 16" stroke="#ea580c" stroke-width="4"/>' +
          '<polygon points="70,10 62,22 78,22" fill="#ea580c"/>' +
          '<text x="100" y="34" font-size="12" font-weight="800" fill="#9a3412">Début du saut</text>' +
          '<text x="100" y="52" font-size="11.5" font-weight="700" fill="#334155">y doit monter (+)</text>' +
        '</svg>'
      );
    }
    if (kind === "fall") {
      return (
        '<svg class="mini-schema" viewBox="0 0 240 90">' +
          '<rect x="2" y="2" width="236" height="86" rx="8" fill="#f0f9ff" stroke="#bae6fd"/>' +
          '<rect x="2" y="70" width="236" height="18" fill="#16a34a"/>' +
          '<path d="M 35 66 Q 120 -6 205 66" fill="none" stroke="#2563eb" stroke-width="3" stroke-dasharray="5,4"/>' +
          '<text x="34" y="42" font-size="11" font-weight="800" fill="#15803d">+15</text>' +
          '<text x="112" y="22" font-size="11" font-weight="800" fill="#b45309">0</text>' +
          '<text x="184" y="42" font-size="11" font-weight="800" fill="#dc2626">-15</text>' +
        '</svg>'
      );
    }
    if (kind === "land") {
      return (
        '<svg class="mini-schema" viewBox="0 0 240 90">' +
          '<rect x="2" y="2" width="236" height="86" rx="8" fill="#f0f9ff" stroke="#bae6fd"/>' +
          '<rect x="2" y="62" width="236" height="26" fill="#16a34a"/>' +
          '<circle cx="70" cy="49" r="12" fill="#2563eb"/>' +
          '<text x="98" y="38" font-size="12" font-weight="800" fill="#14532d">Pieds sur le Sol !</text>' +
          '<text x="98" y="55" font-size="11.5" font-weight="700" fill="#334155">gravité = ?</text>' +
        '</svg>'
      );
    }
    return (
      '<svg class="mini-schema" viewBox="0 0 240 90">' +
        '<rect x="2" y="2" width="236" height="86" rx="8" fill="#fef2f2" stroke="#fecaca"/>' +
        '<rect x="2" y="70" width="236" height="18" fill="#16a34a"/>' +
        '<circle cx="60" cy="56" r="11" fill="#16a34a"/>' +
        '<text x="45" y="38" font-size="11" font-weight="800" fill="#15803d">OK</text>' +
        '<circle cx="165" cy="24" r="11" fill="#dc2626"/>' +
        '<text x="132" y="52" font-size="11" font-weight="800" fill="#b91c1c">INTERDIT en l\'air !</text>' +
      '</svg>'
    );
  }

  // -------------------------------------------------------------------------
  // 4. Mini-animations visuelles des 2 Bugs (Étape 2 : Chasse au bug)
  // -------------------------------------------------------------------------
  function startBugAnimations() {
    // Bug A : Le personnage s'envole dans le ciel quand on maintient Espace
    if (animIds.bugA) cancelAnimationFrame(animIds.bugA);
    var cA = document.getElementById("bugA-anim-canvas");
    if (cA) {
      var ctxA = cA.getContext("2d");
      var yA = 0, tA = 0;
      function tickA() {
        tA++;
        if (tA % 95 < 65) yA = Math.min(82, (tA % 95) * 1.55);
        else yA = 0;
        ctxA.clearRect(0, 0, cA.width, cA.height);
        ctxA.fillStyle = "#fef2f2";
        ctxA.fillRect(0, 0, cA.width, cA.height - 20);
        ctxA.fillStyle = "#16a34a";
        ctxA.fillRect(0, cA.height - 20, cA.width, 20);
        drawCuteChar(ctxA, 76, cA.height - 20 - yA, 1, "#dc2626");
        ctxA.fillStyle = "#991b1b";
        ctxA.font = "bold 12px sans-serif";
        ctxA.fillText("Espace appuyée -> il vole sans arrêt !", 118, 32);
        ctxA.fillStyle = "#475569";
        ctxA.font = "11px sans-serif";
        ctxA.fillText("(Il saute même dans le vide !)", 118, 52);
        animIds.bugA = requestAnimationFrame(tickA);
      }
      tickA();
    }

    // Bug B : Le personnage traverse le sol après le 1er saut
    if (animIds.bugB) cancelAnimationFrame(animIds.bugB);
    var cB = document.getElementById("bugB-anim-canvas");
    if (cB) {
      var ctxB = cB.getContext("2d");
      var tB = 0;
      function tickB() {
        tB++;
        var p = tB % 105;
        var yB = 0;
        if (p < 35) yB = Math.sin((p / 35) * Math.PI) * 52;
        else if (p < 80) yB = -(p - 35) * 1.1; // S'enfonce SOUS le sol !
        else yB = 0;

        ctxB.clearRect(0, 0, cB.width, cB.height);
        ctxB.fillStyle = "#fef2f2";
        ctxB.fillRect(0, 0, cB.width, cB.height - 34);
        ctxB.fillStyle = "#16a34a";
        ctxB.fillRect(0, cB.height - 34, cB.width, 14);
        ctxB.fillStyle = "#78350f";
        ctxB.fillRect(0, cB.height - 20, cB.width, 20);

        drawCuteChar(ctxB, 76, cB.height - 34 - yB, 1, "#dc2626");
        ctxB.fillStyle = "#991b1b";
        ctxB.font = "bold 12px sans-serif";
        ctxB.fillText("Il traverse le sol et tombe !", 118, 32);
        ctxB.fillStyle = "#475569";
        ctxB.font = "11px sans-serif";
        ctxB.fillText("(gravité reste négative : -15, -16...)", 118, 52);
        animIds.bugB = requestAnimationFrame(tickB);
      }
      tickB();
    }
  }

  return {
    startHeroAnimation: startHeroAnimation,
    runLabJump: runLabJump,
    drawLabIdle: drawLabIdle,
    renderStep0Visual: renderStep0Visual,
    startBugAnimations: startBugAnimations
  };
})();
