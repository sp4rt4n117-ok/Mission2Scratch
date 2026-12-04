/**
 * Synchronisation sécurisée avec Google Sheets (Code.gs) — Mission 1 v4.0
 * Sans Code Séance, avec Mode Test Local et Code-Copie signé.
 */
window.M1Sheets = (function () {

  function fnv1aHex(str) {
    var hash = 2166136261;
    for (var i = 0; i < str.length; i++) { hash ^= str.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return (hash >>> 0).toString(16).padStart(8, "0").toUpperCase();
  }
  function toBase64Utf8(str) {
    var bytes = new TextEncoder().encode(str), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function fromBase64Utf8(b64) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function buildPayload(state) {
    var scores = window.M1State.getScores();
    var report = state.sb3.lastReport;
    return {
      missionId: window.M1Config.MISSION_ID,
      appVersion: window.M1Config.APP_VERSION,
      timestampClient: new Date().toISOString(),
      classe: state.student.classe,
      nom: (state.student.nom || "").trim().toUpperCase(),
      prenom: (state.student.prenom || "").trim(),
      durationSec: window.M1State.getElapsedSeconds(),
      preex0: { answers: state.preex0.answers, labTested: Boolean(state.preex0.labTested), attempts: state.preex0.attempts },
      preex1: { slots: state.preex1.slots, attempts: state.preex1.attempts },
      preex2: {
        bugA_block: state.preex2.bugA_block, bugA_fix: state.preex2.bugA_fix,
        bugB_block: state.preex2.bugB_block, bugB_fix: state.preex2.bugB_fix,
        attempts: state.preex2.attempts
      },
      sb3: report ? {
        uploaded: true, uploadsCount: state.sb3.uploads, fileName: state.sb3.fileName,
        summary: report.serverSummary, fingerprintHash: report.fingerprint.hash,
        blockCount: report.fingerprint.blockCount, blockIds: report.fingerprint.blockIds
      } : { uploaded: false, uploadsCount: 0, fileName: "", summary: null, fingerprintHash: "", blockCount: 0, blockIds: [] },
      clientPreviewScores: scores
    };
  }

  function generateBackupCode(payload) {
    var compact = {
      c: payload.classe, n: payload.nom, p: payload.prenom, d: payload.durationSec,
      p0: payload.preex0, p1: payload.preex1, p2: payload.preex2,
      s: payload.sb3.uploaded ? { f: payload.sb3.fileName, u: payload.sb3.uploadsCount, sum: payload.sb3.summary, h: payload.sb3.fingerprintHash, bc: payload.sb3.blockCount } : null,
      sc: payload.clientPreviewScores
    };
    var jsonStr = JSON.stringify(compact);
    var sig = fnv1aHex("M1V4_TECHNO_4E|" + jsonStr);
    return "M1-" + payload.classe + "-" + payload.nom.slice(0, 12) + "-" + payload.clientPreviewScores.total + "/20-" + sig + "::" + toBase64Utf8(jsonStr);
  }

  function decodeBackupCode(codeStr) {
    var parts = String(codeStr || "").trim().split("::");
    if (parts.length !== 2) throw new Error("Format de Code-Copie invalide (séparateur '::' manquant).");
    var sigMatch = parts[0].match(/-([0-9A-F]{8})$/i);
    var expectedSig = sigMatch ? sigMatch[1].toUpperCase() : "";
    var jsonStr = fromBase64Utf8(parts[1]);
    return { authentic: expectedSig === fnv1aHex("M1V4_TECHNO_4E|" + jsonStr), data: JSON.parse(jsonStr) };
  }

  function isLocalTestMode() {
    var url = (window.M1Config.SHEETS_WEBAPP_URL || "").trim();
    return !url || url.indexOf("http") !== 0;
  }

  async function submit(state) {
    var payload = buildPayload(state);
    var backupCode = generateBackupCode(payload);
    state.backupCode = backupCode;
    window.M1State.save();

    if (isLocalTestMode()) {
      return {
        ok: true, mode: "local_test",
        message: "Envoi simulé réussi (Mode Test Local actif — colle l'URL /exec de Code.gs dans js/config.js pour l'envoi réel vers Google Sheets).",
        payload: payload, backupCode: backupCode
      };
    }

    var url = window.M1Config.SHEETS_WEBAPP_URL.trim();
    try {
      var resp = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
      if (!resp.ok) throw new Error("Réponse HTTP " + resp.status);
      var data = await resp.json();
      if (data && data.status === "ok") {
        return {
          ok: true, mode: "remote", serverData: data,
          message: "TRAVAIL ENREGISTRÉ ! Note officielle calculée par le professeur : " + data.totalScore + " / 20" + (data.isDuplicate ? " (Copie enregistrée comme mise à jour)" : ""),
          payload: payload, backupCode: backupCode
        };
      }
      return { ok: false, mode: "remote_rejected", message: (data && data.message) ? data.message : "Envoi refusé par le serveur.", payload: payload, backupCode: backupCode };
    } catch (err) {
      return { ok: false, mode: "network_error", message: "Impossible de joindre Google Sheets (" + err.message + "). Copie ton Code-Copie ci-dessous et colle-le dans Google Classroom !", payload: payload, backupCode: backupCode };
    }
  }

  return { buildPayload: buildPayload, generateBackupCode: generateBackupCode, decodeBackupCode: decodeBackupCode, isLocalTestMode: isLocalTestMode, submit: submit };
})();
