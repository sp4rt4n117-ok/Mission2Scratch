/**
 * Évaluation des 3 activités préparatoires Mission 1 v4.0 :
 * - Étape 0 (Comprendre le saut + Labo = 3 pts)
 * - Étape 1 (Algorigramme = 6 pts)
 * - Étape 2 (Chasse au bug = 3 pts)
 */
window.M1PreEx = (function () {

  function computeRetryPenalty(attempts) {
    var sc = window.M1Config.SCORING;
    if (attempts <= sc.FREE_ATTEMPTS_PREEX) return 0;
    var extra = attempts - sc.FREE_ATTEMPTS_PREEX;
    return Math.min(sc.MAX_RETRY_PENALTY, Math.round(extra * sc.RETRY_PENALTY * 100) / 100);
  }

  function evaluatePreEx0(answers, labTested, attempts) {
    var qs = window.M1Config.PREEX0_QUESTIONS;
    var rawScore = labTested ? 0.5 : 0;
    var details = [];
    for (var i = 0; i < qs.length; i++) {
      var q = qs[i];
      var ok = (answers[q.id] || "") === q.expected;
      if (ok) rawScore += 0.5;
      details.push({ id: q.id, title: q.title, ok: ok, feedback: ok ? "Bravo, c'est juste ! (+0,5 pt)" : q.hint });
    }
    rawScore = Math.round(rawScore * 100) / 100;
    var penalty = computeRetryPenalty(attempts);
    var finalScore = Math.max(0, Math.round((rawScore - penalty) * 100) / 100);
    return {
      rawScore: rawScore, penalty: penalty, finalScore: finalScore,
      maxScore: window.M1Config.SCORING.PREEX0_MAX,
      labTested: Boolean(labTested), allCorrect: rawScore === window.M1Config.SCORING.PREEX0_MAX, details: details
    };
  }

  function evaluatePreEx1(slotValues, attempts) {
    var slotsCfg = window.M1Config.PREEX1_SLOTS;
    var details = [], rawScore = 0;
    for (var i = 0; i < slotsCfg.length; i++) {
      var s = slotsCfg[i];
      var given = (slotValues[s.id] || "").trim();
      var ok = given === s.expected;
      if (ok) rawScore += 1.0;
      details.push({ id: s.id, label: s.label, given: given, ok: ok, feedback: ok ? "Bravo, c'est juste !" : (given ? s.hint : "Case vide — " + s.hint) });
    }
    var penalty = computeRetryPenalty(attempts);
    var finalScore = Math.max(0, Math.round((rawScore - penalty) * 100) / 100);
    return {
      rawScore: rawScore, penalty: penalty, finalScore: finalScore,
      maxScore: window.M1Config.SCORING.PREEX1_MAX, allCorrect: rawScore === slotsCfg.length, details: details
    };
  }

  function evaluatePreEx2(answers, attempts) {
    var cfg = window.M1Config.PREEX2_BUGS;
    var rawScore = 0;
    var bugA_blockOk = answers.bugA_block === cfg.bugA.expectedBlockId;
    var bugA_fixOk = answers.bugA_fix === cfg.bugA.expectedFixId;
    var bugB_blockOk = answers.bugB_block === cfg.bugB.expectedBlockId;
    var bugB_fixOk = answers.bugB_fix === cfg.bugB.expectedFixId;
    if (bugA_blockOk) rawScore += 0.5;
    if (bugA_fixOk) rawScore += 1.0;
    if (bugB_blockOk) rawScore += 0.5;
    if (bugB_fixOk) rawScore += 1.0;
    rawScore = Math.round(rawScore * 100) / 100;
    var penalty = computeRetryPenalty(attempts);
    var finalScore = Math.max(0, Math.round((rawScore - penalty) * 100) / 100);

    var feedbackA = [
      bugA_blockOk ? "Bloc bien repéré (+0,5 pt)." : "Regarde le bloc orange « si ... alors » : il manque une condition dedans.",
      bugA_fixOk ? "Bonne réparation choisie (+1 pt)." : "Il faut autoriser le saut SEULEMENT quand le personnage touche le Sol."
    ];
    var feedbackB = [
      bugB_blockOk ? "Emplacement bien repéré (+0,5 pt)." : "Regarde les 3 emplacements (+) : à quel moment le personnage vient-il de toucher le sol ?",
      bugB_fixOk ? "Bonne réparation choisie (+1 pt)." : "Dès que le sol est touché, la variable gravité doit redevenir 0."
    ];
    return {
      rawScore: rawScore, penalty: penalty, finalScore: finalScore,
      maxScore: window.M1Config.SCORING.PREEX2_MAX,
      allCorrect: bugA_blockOk && bugA_fixOk && bugB_blockOk && bugB_fixOk,
      feedbackA: feedbackA, feedbackB: feedbackB
    };
  }

  return { evaluatePreEx0: evaluatePreEx0, evaluatePreEx1: evaluatePreEx1, evaluatePreEx2: evaluatePreEx2, computeRetryPenalty: computeRetryPenalty };
})();
