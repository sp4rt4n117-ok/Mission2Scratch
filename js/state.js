/**
 * Gestion de l'état de session — Mission 1 v4.0
 * Zéro limite de points pour débloquer Scratch ; alertes d'envoi uniquement quand
 * les 3 activités guidées (0, 1, 2) sont faites ET que le .sb3 a été déposé.
 */
window.M1State = (function () {
  var STORAGE_KEY = "m1_scratch_4e_state_v4";

  function createEmptyState() {
    return {
      student: { nom: "", prenom: "", classe: "", started: false },
      startedAt: null,
      activeTab: "preex0",
      preex0: {
        answers: { d1: "", d2: "", d3: "", d4: "", d5: "" },
        labTested: false,
        attempts: 0,
        checked: false,
        rawScore: 0,
        penalty: 0,
        finalScore: 0
      },
      preex1: {
        slots: { slot1: "", slot2: "", slot3: "", slot4: "", slot5: "", slot6: "" },
        slotStatus: {},
        attempts: 0,
        checked: false,
        rawScore: 0,
        penalty: 0,
        finalScore: 0
      },
      preex2: {
        bugA_block: "",
        bugA_fix: "",
        bugB_block: "",
        bugB_fix: "",
        attempts: 0,
        checked: false,
        rawScore: 0,
        penalty: 0,
        finalScore: 0
      },
      sb3: { uploads: 0, fileName: "", lastReport: null },
      submitted: false,
      submittedAt: null,
      officialServerScore: null,
      lastSubmissionMode: null,
      backupCode: ""
    };
  }

  var state = createEmptyState();

  function load() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.student && parsed.preex0 && parsed.preex1 && parsed.preex2) {
          var base = createEmptyState();
          state = Object.assign(base, parsed);
          state.preex0 = Object.assign(base.preex0, parsed.preex0);
          state.preex1 = Object.assign(base.preex1, parsed.preex1);
          state.preex2 = Object.assign(base.preex2, parsed.preex2);
        }
      }
    } catch (e) {}
    return state;
  }

  function save() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function reset() {
    state = createEmptyState();
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    return state;
  }

  function get() { return state; }

  function markDirty() {
    if (state.submitted) {
      state.submitted = false;
      state.officialServerScore = null;
    }
  }

  function getElapsedSeconds() {
    if (!state.startedAt) return 0;
    return Math.max(0, Math.round((Date.now() - state.startedAt) / 1000));
  }

  function getScores() {
    var p0 = Number(state.preex0.finalScore || 0);
    var p1 = Number(state.preex1.finalScore || 0);
    var p2 = Number(state.preex2.finalScore || 0);
    var preexTotal = Math.round((p0 + p1 + p2) * 100) / 100;
    var sb3Total = state.sb3.lastReport ? Number(state.sb3.lastReport.score || 0) : 0;
    var total = Math.round((preexTotal + sb3Total) * 100) / 100;
    return { preex0: p0, preex1: p1, preex2: p2, preexTotal: preexTotal, sb3Total: sb3Total, total: Math.min(20, Math.max(0, total)) };
  }

  function isScratchUnlocked() {
    return Boolean(state.preex0.checked && state.preex1.checked && state.preex2.checked);
  }

  function isReadyToSubmit() {
    return Boolean(isScratchUnlocked() && state.sb3.lastReport);
  }

  return {
    load: load, save: save, reset: reset, get: get, markDirty: markDirty,
    getElapsedSeconds: getElapsedSeconds, getScores: getScores,
    isScratchUnlocked: isScratchUnlocked, isReadyToSubmit: isReadyToSubmit
  };
})();
