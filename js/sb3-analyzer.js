/**
 * Analyseur structurel & simulateur physique pour fichiers Scratch 3.0 (.sb3)
 * Mission 1 (4e) : Déplacement G/D + Animation + Gravité + Saut sécurisé + Calibration visuelle
 */
window.M1Sb3Analyzer = (function () {

  var RIGHT_KEYS = ["right arrow", "d"];
  var LEFT_KEYS = ["left arrow", "q", "a"];
  var JUMP_KEYS = ["space", "up arrow", "w", "z", "any"];

  function isBlockObj(b) {
    return b && typeof b === "object" && !Array.isArray(b) && typeof b.opcode === "string";
  }

  function normalizeStr(s) {
    return String(s || "").trim().toLowerCase();
  }

  function parseScratchNumber(raw) {
    if (typeof raw === "number" && !isNaN(raw)) {
      return { valid: true, value: raw, commaWarning: false };
    }
    var s = String(raw === undefined || raw === null ? "" : raw).trim();
    if (s === "") return { valid: false, value: NaN, commaWarning: false };
    if (/^-?\d+,\d+$/.test(s)) {
      var fixed = Number(s.replace(",", "."));
      return { valid: true, value: fixed, commaWarning: true, raw: s };
    }
    var n = Number(s);
    if (!isNaN(n)) return { valid: true, value: n, commaWarning: false };
    return { valid: false, value: NaN, commaWarning: false, raw: s };
  }

  function inspectInput(blocks, block, inputName) {
    if (!block || !block.inputs || !block.inputs[inputName]) return { kind: "empty" };
    var inp = block.inputs[inputName];
    var val = inp[1];

    if (Array.isArray(val) && val[0] === 12) {
      return { kind: "variable", varName: val[1], varId: val[2] };
    }
    if (Array.isArray(val) && val.length >= 2) {
      var parsed = parseScratchNumber(val[1]);
      return { kind: "literal", raw: val[1], num: parsed.value, validNum: parsed.valid, commaWarning: parsed.commaWarning };
    }
    if (typeof val === "string" && isBlockObj(blocks[val])) {
      var child = blocks[val];
      if (child.opcode === "data_variable" && child.fields && child.fields.VARIABLE) {
        return { kind: "variable", varName: child.fields.VARIABLE[0], varId: child.fields.VARIABLE[1] };
      }
      if (child.opcode === "operator_subtract" || child.opcode === "operator_add" || child.opcode === "operator_multiply") {
        var n1 = inspectInput(blocks, child, "NUM1");
        var n2 = inspectInput(blocks, child, "NUM2");
        if (n1.kind === "literal" && n1.validNum && n2.kind === "literal" && n2.validNum) {
          var res = child.opcode === "operator_subtract" ? n1.num - n2.num
            : child.opcode === "operator_add" ? n1.num + n2.num
            : n1.num * n2.num;
          return { kind: "literal", raw: String(res), num: res, validNum: true, commaWarning: false };
        }
        if (child.opcode === "operator_subtract" && n1.kind === "variable" && n2.kind === "literal" && n2.validNum) {
          return { kind: "var_delta", varId: n1.varId, varName: n1.varName, delta: -n2.num };
        }
        if (child.opcode === "operator_add" && n1.kind === "variable" && n2.kind === "literal" && n2.validNum) {
          return { kind: "var_delta", varId: n1.varId, varName: n1.varName, delta: n2.num };
        }
      }
      return { kind: "block", blockId: val, opcode: child.opcode, block: child };
    }
    return { kind: "unknown" };
  }

  function getTargetVar(block) {
    if (!block || !block.fields || !block.fields.VARIABLE) return null;
    return { varName: block.fields.VARIABLE[0], varId: block.fields.VARIABLE[1] };
  }

  function analyzeCondition(blocks, condBlockId, negated) {
    var res = { keys: [], groundPositive: false, groundNegative: false, groundTargetName: null, usesAnd: false, usesNot: false };
    if (!condBlockId || !isBlockObj(blocks[condBlockId])) return res;

    var b = blocks[condBlockId];
    var op = b.opcode;

    if (op === "operator_not") {
      res.usesNot = true;
      var innerId = b.inputs && b.inputs.OPERAND ? b.inputs.OPERAND[1] : null;
      var sub = analyzeCondition(blocks, innerId, !negated);
      res.keys = res.keys.concat(sub.keys);
      res.groundPositive = res.groundPositive || sub.groundPositive;
      res.groundNegative = res.groundNegative || sub.groundNegative;
      res.groundTargetName = res.groundTargetName || sub.groundTargetName;
      res.usesAnd = res.usesAnd || sub.usesAnd;
      return res;
    }

    if (op === "operator_and" || op === "operator_or") {
      if (op === "operator_and") res.usesAnd = true;
      var id1 = b.inputs && b.inputs.OPERAND1 ? b.inputs.OPERAND1[1] : null;
      var id2 = b.inputs && b.inputs.OPERAND2 ? b.inputs.OPERAND2[1] : null;
      var s1 = analyzeCondition(blocks, id1, negated);
      var s2 = analyzeCondition(blocks, id2, negated);
      res.keys = res.keys.concat(s1.keys, s2.keys);
      res.groundPositive = s1.groundPositive || s2.groundPositive;
      res.groundNegative = s1.groundNegative || s2.groundNegative;
      res.groundTargetName = s1.groundTargetName || s2.groundTargetName;
      res.usesAnd = res.usesAnd || s1.usesAnd || s2.usesAnd;
      res.usesNot = res.usesNot || s1.usesNot || s2.usesNot;
      return res;
    }

    if (op === "sensing_keypressed") {
      var menuId = b.inputs && b.inputs.KEY_OPTION ? b.inputs.KEY_OPTION[1] : null;
      var keyVal = "";
      if (typeof menuId === "string" && isBlockObj(blocks[menuId]) && blocks[menuId].fields && blocks[menuId].fields.KEY_OPTION) {
        keyVal = normalizeStr(blocks[menuId].fields.KEY_OPTION[0]);
      } else if (Array.isArray(menuId) && menuId.length >= 2) {
        keyVal = normalizeStr(menuId[1]);
      }
      if (keyVal && !negated) res.keys.push(keyVal);
      return res;
    }

    if (op === "sensing_touchingobject") {
      var objMenuId = b.inputs && b.inputs.TOUCHINGOBJECTMENU ? b.inputs.TOUCHINGOBJECTMENU[1] : null;
      var targetName = "";
      if (typeof objMenuId === "string" && isBlockObj(blocks[objMenuId]) && blocks[objMenuId].fields && blocks[objMenuId].fields.TOUCHINGOBJECTMENU) {
        targetName = String(blocks[objMenuId].fields.TOUCHINGOBJECTMENU[0] || "");
      } else if (Array.isArray(objMenuId) && objMenuId.length >= 2) {
        targetName = String(objMenuId[1] || "");
      }
      if (targetName && targetName !== "_mouse_" && targetName !== "_edge_") {
        if (negated) res.groundNegative = true;
        else res.groundPositive = true;
        res.groundTargetName = targetName;
      }
      return res;
    }

    if (op === "sensing_touchingcolor" || op === "sensing_coloristouchingcolor") {
      if (negated) res.groundNegative = true;
      else res.groundPositive = true;
      res.groundTargetName = "Couleur sol";
      return res;
    }

    return res;
  }

  function collectReachable(blocks, startId, visited) {
    if (!startId || typeof startId !== "string" || visited[startId]) return;
    var b = blocks[startId];
    if (!isBlockObj(b)) return;
    visited[startId] = true;
    if (b.inputs) {
      var keys = Object.keys(b.inputs);
      for (var i = 0; i < keys.length; i++) {
        var arr = b.inputs[keys[i]];
        if (Array.isArray(arr)) {
          if (typeof arr[1] === "string") collectReachable(blocks, arr[1], visited);
          if (typeof arr[2] === "string") collectReachable(blocks, arr[2], visited);
        }
      }
    }
    if (b.next) collectReachable(blocks, b.next, visited);
  }

  function simulateJump(impulse, gravityStep, waitSec) {
    var cfg = window.M1Config.JUMP_VISUAL;
    if (!(impulse > 0) || !(gravityStep < 0)) {
      return { valid: false, maxHeight: 0, airTimeSec: 0, ticks: 0, reason: "Paramètres de saut incomplets ou non physiques.", trajectory: [] };
    }

    var y = 0;
    var v = impulse;
    var maxHeight = 0;
    var ticks = 0;
    var maxTicks = 240;
    var trajectory = [{ t: 0, y: 0 }];
    var stepTicks = waitSec && waitSec > 0 ? Math.max(1, Math.round(waitSec * 30)) : 1;

    while (ticks < maxTicks) {
      ticks++;
      y += v;
      if (y > maxHeight) maxHeight = y;
      if (ticks % stepTicks === 0) v += gravityStep;
      if (y <= 0 && ticks > 1) {
        trajectory.push({ t: ticks / 30, y: 0 });
        break;
      }
      trajectory.push({ t: ticks / 30, y: Math.max(0, Math.round(y * 10) / 10) });
    }

    var landed = ticks < maxTicks;
    var airTimeSec = Math.round((ticks / 30) * 100) / 100;
    maxHeight = Math.round(maxHeight * 10) / 10;

    var status = "ok";
    var reason = "Trajectoire réaliste et bien visible (hauteur ≈ " + maxHeight + " px, durée ≈ " + airTimeSec + " s).";

    if (!landed || airTimeSec > cfg.MAX_AIR_TIME_SEC) {
      status = "too_long";
      reason = "Le personnage flotte trop longtemps en l'air (" + airTimeSec + " s). Augmente la force de gravité (valeur plus négative).";
    } else if (maxHeight > cfg.MAX_HEIGHT_PX) {
      status = "too_high";
      reason = "Le saut est trop puissant (hauteur ≈ " + maxHeight + " px) : risque de cogner le haut de l'écran (360 px). Diminue l'impulsion ou renforce la gravité.";
    } else if (maxHeight < cfg.MIN_HEIGHT_PX) {
      status = "too_low";
      reason = "Le saut est trop petit (hauteur ≈ " + maxHeight + " px) pour être bien visible à l'œil nu.";
    } else if (airTimeSec < cfg.MIN_AIR_TIME_SEC) {
      status = "too_fast";
      reason = "La chute est trop rapide (" + airTimeSec + " s) pour être bien visible à l'œil nu.";
    }

    return { valid: status === "ok", status: status, maxHeight: maxHeight, airTimeSec: airTimeSec, ticks: ticks, reason: reason, trajectory: trajectory };
  }

  function buildFingerprint(blocks, reachableMap) {
    var ids = [];
    var allKeys = Object.keys(blocks);
    for (var i = 0; i < allKeys.length; i++) {
      var id = allKeys[i];
      var b = blocks[id];
      if (!reachableMap[id] || !isBlockObj(b) || b.shadow) continue;
      ids.push(id);
    }
    ids.sort();
    var hash = 2166136261;
    var joined = ids.join("|");
    for (var j = 0; j < joined.length; j++) {
      hash ^= joined.charCodeAt(j);
      hash = Math.imul(hash, 16777619);
    }
    return { hash: (hash >>> 0).toString(16).padStart(8, "0"), blockCount: ids.length, blockIds: ids.slice(0, 80) };
  }

  function selectPlayerSprite(targets) {
    var best = null;
    var bestScore = -1;
    var sprites = [];

    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (t.isStage) continue;
      sprites.push(t);
      var blocks = t.blocks || {};
      var keys = Object.keys(blocks);
      var score = 0;
      for (var k = 0; k < keys.length; k++) {
        var b = blocks[keys[k]];
        if (!isBlockObj(b) || b.shadow) continue;
        score += 1;
        if (
          b.opcode === "motion_changexby" || b.opcode === "motion_changeyby" ||
          b.opcode === "motion_movesteps" || b.opcode === "sensing_keypressed" ||
          b.opcode === "event_whenkeypressed" || b.opcode === "data_setvariableto" ||
          b.opcode === "data_changevariableby"
        ) score += 5;
      }
      if (score > bestScore) { bestScore = score; best = t; }
    }
    return { player: best, spriteCount: sprites.length, spriteNames: sprites.map(function (s) { return s.name; }) };
  }

  function analyzeProject(projectObj) {
    if (!projectObj || !Array.isArray(projectObj.targets)) {
      throw new Error("Structure project.json invalide (liste targets manquante).");
    }
    var sel = selectPlayerSprite(projectObj.targets);
    if (!sel.player) throw new Error("Aucun lutin trouvé dans le projet Scratch.");

    var player = sel.player;
    var blocks = player.blocks || {};
    var blockKeys = Object.keys(blocks);

    var hats = [];
    var reachable = {};
    for (var i = 0; i < blockKeys.length; i++) {
      var id = blockKeys[i];
      var b = blocks[id];
      if (!isBlockObj(b)) continue;
      if (b.opcode === "event_whenflagclicked" || b.opcode === "event_whenkeypressed" ||
          b.opcode === "event_whenbroadcastreceived" || b.opcode === "control_start_as_clone") {
        hats.push(id);
        collectReachable(blocks, id, reachable);
      }
    }

    var disconnectedCount = 0;
    for (var d = 0; d < blockKeys.length; d++) {
      var db = blocks[blockKeys[d]];
      if (isBlockObj(db) && !db.shadow && !reachable[blockKeys[d]]) disconnectedCount++;
    }

    var obs = {
      hasFlagHat: false, hasPosInitOutsideLoop: false, hasRotationStyleLR: false,
      hasDirRight: false, hasDirLeft: false, hasCostumeChangeInMove: false, hasAnyCostumeChange: false,
      moveRightForever: false, moveLeftForever: false, moveRightKeyHat: false, moveLeftKeyHat: false,
      invertedMoveDetected: false, yVarRefs: {}, varInitZeroOutside: {}, varInitZeroInsideLoop: {},
      jumpTriggers: [], fallActions: [], landingResets: [], commaWarnings: [], groundTargetName: null
    };

    function findBranchDir(startId) {
      var c = startId;
      var s = 0;
      while (c && isBlockObj(blocks[c]) && s++ < 40) {
        if (blocks[c].opcode === "motion_pointindirection") {
          var di = inspectInput(blocks, blocks[c], "DIRECTION");
          if (di.kind === "literal" && di.validNum) {
            var a = ((di.num % 360) + 360) % 360;
            if (a === 90) return 90;
            if (a === 270) return -90;
          }
        }
        c = blocks[c].next;
      }
      return null;
    }

    function findWaitInImmediateSubstack(blks, startId) {
      var c = startId;
      var s = 0;
      var totalWait = 0;
      while (c && isBlockObj(blks[c]) && s++ < 40) {
        if (blks[c].opcode === "control_wait") {
          var w = inspectInput(blks, blks[c], "DURATION");
          if (w.kind === "literal" && w.validNum && w.num > 0) totalWait += w.num;
        }
        c = blks[c].next;
      }
      return totalWait;
    }

    function walkChain(startId, ctx) {
      var branchDir = findBranchDir(startId);
      if (branchDir !== null) ctx = Object.assign({}, ctx, { currentDir: branchDir });
      var curId = startId;
      var safety = 0;
      var lastWasRepeatUntilGround = false;

      while (curId && isBlockObj(blocks[curId]) && safety++ < 400) {
        var b = blocks[curId];
        var op = b.opcode;

        if (op === "motion_gotoxy" || op === "motion_setx" || op === "motion_sety") {
          if (ctx.hatOpcode === "event_whenflagclicked" && !ctx.inForever) obs.hasPosInitOutsideLoop = true;
        }
        if (op === "motion_setrotationstyle") {
          var styleVal = b.fields && b.fields.STYLE ? normalizeStr(b.fields.STYLE[0]) : "";
          if (styleVal === "left-right") obs.hasRotationStyleLR = true;
        }
        if (op === "motion_pointindirection") {
          var dirInp = inspectInput(blocks, b, "DIRECTION");
          if (dirInp.kind === "literal" && dirInp.validNum) {
            var angle = ((dirInp.num % 360) + 360) % 360;
            if (angle === 90) { ctx.currentDir = 90; obs.hasDirRight = true; }
            else if (angle === 270) { ctx.currentDir = -90; obs.hasDirLeft = true; }
          }
        }
        if (op === "looks_nextcostume" || op === "looks_switchcostumeto") {
          obs.hasAnyCostumeChange = true;
          if (ctx.activeKeys.some(function (k) { return RIGHT_KEYS.indexOf(k) !== -1 || LEFT_KEYS.indexOf(k) !== -1; })) {
            obs.hasCostumeChangeInMove = true;
          }
        }
        if (op === "motion_changexby" || op === "motion_movesteps") {
          var moveInp = inspectInput(blocks, b, op === "motion_changexby" ? "DX" : "STEPS");
          var effDx = 0;
          if (moveInp.kind === "literal" && moveInp.validNum) {
            effDx = op === "motion_changexby" ? moveInp.num : (ctx.currentDir === -90 ? -moveInp.num : moveInp.num);
          }
          var hasRightKey = ctx.activeKeys.some(function (k) { return RIGHT_KEYS.indexOf(k) !== -1; });
          var hasLeftKey = ctx.activeKeys.some(function (k) { return LEFT_KEYS.indexOf(k) !== -1; });
          if (hasRightKey) {
            if (effDx > 0) {
              if (ctx.inForever) obs.moveRightForever = true;
              else if (ctx.hatOpcode === "event_whenkeypressed") obs.moveRightKeyHat = true;
            } else if (effDx < 0) obs.invertedMoveDetected = true;
          }
          if (hasLeftKey) {
            if (effDx < 0) {
              if (ctx.inForever) obs.moveLeftForever = true;
              else if (ctx.hatOpcode === "event_whenkeypressed") obs.moveLeftKeyHat = true;
            } else if (effDx > 0) obs.invertedMoveDetected = true;
          }
        }
        if (op === "motion_changeyby") {
          var dyInp = inspectInput(blocks, b, "DY");
          if (dyInp.kind === "variable") {
            var vid = dyInp.varId || dyInp.varName;
            if (!obs.yVarRefs[vid]) obs.yVarRefs[vid] = { varId: vid, varName: dyInp.varName, inForever: false };
            if (ctx.inForever) obs.yVarRefs[vid].inForever = true;
          }
        }
        if (op === "data_setvariableto") {
          var tv = getTargetVar(b);
          var valInp = inspectInput(blocks, b, "VALUE");
          if (tv) {
            var tvId = tv.varId || tv.varName;
            if (valInp.commaWarning) obs.commaWarnings.push(valInp.raw);
            if (valInp.kind === "literal" && valInp.validNum) {
              if (valInp.num === 0) {
                if (ctx.hatOpcode === "event_whenflagclicked" && !ctx.inForever) {
                  obs.varInitZeroOutside[tvId] = true;
                } else if (lastWasRepeatUntilGround || ctx.groundPositive) {
                  obs.landingResets.push({ varId: tvId, varName: tv.varName, afterRepeatUntil: lastWasRepeatUntilGround, inGroundBranch: ctx.groundPositive });
                } else if (ctx.inForever && !ctx.groundNegative && ctx.activeKeys.length === 0) {
                  obs.varInitZeroInsideLoop[tvId] = true;
                }
              } else if (valInp.num > 0) {
                var hasJumpKey = ctx.activeKeys.some(function (k) { return JUMP_KEYS.indexOf(k) !== -1; });
                obs.jumpTriggers.push({ varId: tvId, varName: tv.varName, impulse: valInp.num, hasJumpKey: hasJumpKey, hasGroundCheck: ctx.groundPositive, commaWarning: valInp.commaWarning });
              }
            } else if (valInp.kind === "var_delta" && valInp.delta < 0) {
              obs.fallActions.push({ varId: tvId, varName: tv.varName, step: valInp.delta, hasAirCondition: ctx.groundNegative || ctx.inRepeatUntilGround, inRepeatUntil: ctx.inRepeatUntilGround, waitSec: ctx.loopWaitSec || 0, commaWarning: false });
            }
          }
        }
        if (op === "data_changevariableby") {
          var cv = getTargetVar(b);
          var chInp = inspectInput(blocks, b, "VALUE");
          if (cv && chInp.kind === "literal" && chInp.validNum) {
            var cvId = cv.varId || cv.varName;
            if (chInp.commaWarning) obs.commaWarnings.push(chInp.raw);
            if (chInp.num < 0) {
              obs.fallActions.push({ varId: cvId, varName: cv.varName, step: chInp.num, hasAirCondition: ctx.groundNegative || ctx.inRepeatUntilGround, inRepeatUntil: ctx.inRepeatUntilGround, waitSec: ctx.loopWaitSec || 0, commaWarning: chInp.commaWarning });
            } else if (chInp.num > 0) {
              var hasJK = ctx.activeKeys.some(function (k) { return JUMP_KEYS.indexOf(k) !== -1; });
              if (hasJK) obs.jumpTriggers.push({ varId: cvId, varName: cv.varName, impulse: chInp.num, hasJumpKey: true, hasGroundCheck: ctx.groundPositive, commaWarning: chInp.commaWarning });
            }
          }
        }

        lastWasRepeatUntilGround = false;

        if (op === "control_forever") {
          walkChain(b.inputs && b.inputs.SUBSTACK ? b.inputs.SUBSTACK[1] : null, Object.assign({}, ctx, { inForever: true }));
        } else if (op === "control_repeat") {
          walkChain(b.inputs && b.inputs.SUBSTACK ? b.inputs.SUBSTACK[1] : null, Object.assign({}, ctx));
        } else if (op === "control_repeat_until") {
          var ruCond = analyzeCondition(blocks, b.inputs && b.inputs.CONDITION ? b.inputs.CONDITION[1] : null, false);
          if (ruCond.groundTargetName) obs.groundTargetName = obs.groundTargetName || ruCond.groundTargetName;
          var subRU = b.inputs && b.inputs.SUBSTACK ? b.inputs.SUBSTACK[1] : null;
          var ruWait = findWaitInImmediateSubstack(blocks, subRU);
          walkChain(subRU, Object.assign({}, ctx, { inRepeatUntilGround: ctx.inRepeatUntilGround || ruCond.groundPositive, loopWaitSec: ruWait }));
          if (ruCond.groundPositive) lastWasRepeatUntilGround = true;
        } else if (op === "control_if" || op === "control_if_else") {
          var ifCond = analyzeCondition(blocks, b.inputs && b.inputs.CONDITION ? b.inputs.CONDITION[1] : null, false);
          if (ifCond.groundTargetName) obs.groundTargetName = obs.groundTargetName || ifCond.groundTargetName;
          walkChain(b.inputs && b.inputs.SUBSTACK ? b.inputs.SUBSTACK[1] : null, Object.assign({}, ctx, {
            activeKeys: ctx.activeKeys.concat(ifCond.keys),
            groundPositive: ctx.groundPositive || ifCond.groundPositive,
            groundNegative: ctx.groundNegative || ifCond.groundNegative
          }));
          if (op === "control_if_else") {
            walkChain(b.inputs && b.inputs.SUBSTACK2 ? b.inputs.SUBSTACK2[1] : null, Object.assign({}, ctx, {
              groundPositive: ctx.groundPositive || ifCond.groundNegative,
              groundNegative: ctx.groundNegative || ifCond.groundPositive
            }));
          }
        }
        curId = b.next;
      }
    }

    for (var h = 0; h < hats.length; h++) {
      var hatBlock = blocks[hats[h]];
      var hatCtx = { hatOpcode: hatBlock.opcode, inForever: false, inRepeatUntilGround: false, activeKeys: [], groundPositive: false, groundNegative: false, currentDir: 90, loopWaitSec: 0 };
      if (hatBlock.opcode === "event_whenflagclicked") obs.hasFlagHat = true;
      else if (hatBlock.opcode === "event_whenkeypressed" && hatBlock.fields && hatBlock.fields.KEY_OPTION) {
        hatCtx.activeKeys.push(normalizeStr(hatBlock.fields.KEY_OPTION[0]));
      }
      walkChain(hatBlock.next, hatCtx);
    }

    var yVarIds = Object.keys(obs.yVarRefs);
    var gravityVar = null;
    for (var yv = 0; yv < yVarIds.length; yv++) {
      if (obs.yVarRefs[yVarIds[yv]].inForever) { gravityVar = obs.yVarRefs[yVarIds[yv]]; break; }
    }
    if (!gravityVar && yVarIds.length > 0) gravityVar = obs.yVarRefs[yVarIds[0]];

    function matchesGravityVar(item) {
      if (!gravityVar) return true;
      return item.varId === gravityVar.varId || item.varName === gravityVar.varName;
    }

    var jumpCandidates = obs.jumpTriggers.filter(function (j) { return j.hasJumpKey && matchesGravityVar(j); });
    var bestJump = jumpCandidates.find(function (j) { return j.hasGroundCheck; }) || jumpCandidates[0] || null;
    var fallCandidates = obs.fallActions.filter(matchesGravityVar);
    var bestFall = fallCandidates.find(function (f) { return f.hasAirCondition; }) || fallCandidates[0] || null;
    var hasLandingReset = obs.landingResets.filter(matchesGravityVar).length > 0;

    var sim = simulateJump(bestJump ? bestJump.impulse : 0, bestFall ? bestFall.step : 0, bestFall ? bestFall.waitSec : 0);

    var criteria = [];
    var score = 0;

    var c1Pos = obs.hasFlagHat && obs.hasPosInitOutsideLoop;
    var c1Var = gravityVar ? Boolean(obs.varInitZeroOutside[gravityVar.varId]) : Object.keys(obs.varInitZeroOutside).length > 0;
    var c1Pts = (c1Pos ? 0.5 : 0) + (c1Var ? 0.5 : 0);
    score += c1Pts;
    criteria.push({
      id: "C1", title: "Initialisation au drapeau vert", points: c1Pts, maxPoints: 1.0,
      status: c1Pts === 1.0 ? "ok" : (c1Pts > 0 ? "warn" : "fail"),
      message: c1Pts === 1.0 ? "Position de départ et variable verticale initialisées à 0 hors boucle."
        : (!c1Pos && !c1Var ? "Ajoute « quand drapeau vert cliqué » avec une position de départ (aller à x/y) et ta variable de gravité mise à 0 avant la boucle."
          : (!c1Pos ? "Variable bien initialisée, mais il manque la position de départ (aller à x/y) au drapeau vert."
            : "Position de départ OK, mais pense à mettre ta variable de gravité à 0 au drapeau vert (hors boucle)."))
    });

    var moveRightOk = obs.moveRightForever || obs.moveRightKeyHat;
    var moveLeftOk = obs.moveLeftForever || obs.moveLeftKeyHat;
    var bothForever = obs.moveRightForever && obs.moveLeftForever;
    var c2Pts = 0, c2Status = "fail", c2Msg = "", moveMethod = "none";
    if (moveRightOk && moveLeftOk) {
      if (bothForever) {
        c2Pts = 2.0; c2Status = "ok"; moveMethod = "forever";
        c2Msg = "Déplacement fluide gauche/droite détecté dans une boucle « répéter indéfiniment ».";
      } else {
        c2Pts = Math.round((2.0 - window.M1Config.SCORING.KEYPRESSED_PENALTY) * 100) / 100;
        c2Status = "warn"; moveMethod = "whenkeypressed";
        c2Msg = "Déplacement gauche/droite fonctionnel via « quand la touche est pressée » (-0,1 pt : la boucle « répéter indéfiniment » + « si touche pressée » rend le mouvement plus fluide).";
      }
    } else if (moveRightOk || moveLeftOk) {
      c2Pts = 1.0; c2Status = "warn"; moveMethod = "partial";
      c2Msg = moveRightOk ? "Droite OK, mais il manque le déplacement vers la gauche." : "Gauche OK, mais il manque le déplacement vers la droite.";
    } else {
      c2Msg = obs.invertedMoveDetected ? "Attention : gauche et droite semblent inversés (droite = +x, gauche = -x)." : "Aucun déplacement gauche/droite fonctionnel détecté.";
    }
    score += c2Pts;
    criteria.push({ id: "C2", title: "Déplacement Gauche / Droite", points: c2Pts, maxPoints: 2.0, status: c2Status, message: c2Msg });

    var orientOk = obs.hasRotationStyleLR || (obs.hasDirRight && obs.hasDirLeft);
    var costumeOk = obs.hasCostumeChangeInMove || obs.hasAnyCostumeChange;
    var c3Pts = (orientOk ? 0.5 : 0) + (costumeOk ? 0.5 : 0);
    score += c3Pts;
    criteria.push({
      id: "C3", title: "Orientation & Changement de costume", points: c3Pts, maxPoints: 1.0,
      status: c3Pts === 1.0 ? "ok" : (c3Pts > 0 ? "warn" : "fail"),
      message: c3Pts === 1.0 ? "Sens de rotation gauche-droite et animation de costume bien intégrés."
        : (!orientOk && !costumeOk ? "Ajoute « fixer le sens de rotation gauche-droite » et « costume suivant » lors du déplacement."
          : (!orientOk ? "Costume OK, mais ajoute « fixer le sens de rotation gauche-droite » (et s'orienter à 90 / -90)."
            : "Orientation OK, mais il manque « costume suivant » pendant la marche."))
    });

    var c4Pts = (gravityVar && gravityVar.inForever) ? 1.0 : (gravityVar ? 0.5 : 0);
    score += c4Pts;
    criteria.push({
      id: "C4", title: "Variable verticale connectée à l'axe Y", points: c4Pts, maxPoints: 1.0,
      status: c4Pts === 1.0 ? "ok" : (c4Pts > 0 ? "warn" : "fail"),
      message: c4Pts === 1.0 ? "Variable « " + gravityVar.varName + " » appliquée en continu à y dans une boucle infinie."
        : (gravityVar ? "Place « ajouter [" + gravityVar.varName + "] à y » dans une boucle « répéter indéfiniment »."
          : "Il manque le moteur vertical : crée une variable (ex. gravité) et mets « ajouter [gravité] à y » dans un « répéter indéfiniment ».")
    });

    var c5Pts = 0, c5Msg = "";
    if (bestJump && bestJump.hasGroundCheck) {
      c5Pts = 1.0; c5Msg = "Saut déclenché par touche avec vérification du contact sol (" + (obs.groundTargetName || "Sol") + ") : anti-vol OK !";
    } else if (bestJump) {
      c5Pts = 0.5; c5Msg = "Attention : ton personnage peut sauter à l'infini dans les airs ! Il manque la condition « ET <touche le Sol ?> ».";
    } else {
      c5Msg = "Déclenchement du saut non détecté : sur touche Espace (ou Haut) + contact sol, donne une impulsion positive à ta variable.";
    }
    score += c5Pts;
    criteria.push({ id: "C5", title: "Déclenchement du saut sécurisé (anti-vol)", points: c5Pts, maxPoints: 1.0, status: c5Pts === 1.0 ? "ok" : (c5Pts > 0 ? "warn" : "fail"), message: c5Msg });

    var fallOk = Boolean(bestFall && bestFall.hasAirCondition);
    var c6Pts = (fallOk ? 0.5 : 0) + (hasLandingReset ? 0.5 : 0);
    score += c6Pts;
    var c6Msg = (fallOk && hasLandingReset) ? "Chute progressive (" + bestFall.step + " par image) et remise à 0 à l'atterrissage bien gérées."
      : (fallOk ? "La chute fonctionne, mais la variable n'est pas remise à 0 à l'atterrissage : le personnage risque de s'enfoncer dans le sol !"
        : (hasLandingReset ? "Remise à 0 détectée, mais il manque la décrémentation négative (ex. ajouter -1) tant que le lutin ne touche pas le sol."
          : "Mécanique de retombée incomplète : tant que le lutin ne touche pas le sol, retire une valeur négative à ta variable, puis remets-la à 0 au sol."));
    criteria.push({ id: "C6", title: "Chute progressive & Atterrissage", points: c6Pts, maxPoints: 1.0, status: c6Pts === 1.0 ? "ok" : (c6Pts > 0 ? "warn" : "fail"), message: c6Msg });

    var c7Pts = 0, c7Status = "fail", c7Msg = "";
    if (bestJump && bestFall && c4Pts === 1.0) {
      if (sim.valid) { c7Pts = 1.0; c7Status = "ok"; c7Msg = sim.reason; }
      else { c7Pts = 0.25; c7Status = "warn"; c7Msg = sim.reason; }
    } else {
      c7Msg = "Impossible de simuler un saut complet tant que le moteur vertical, l'impulsion et la chute ne sont pas tous reliés.";
    }
    score += c7Pts;
    criteria.push({ id: "C7", title: "Rendu visuel du saut (Simulation physique)", points: c7Pts, maxPoints: 1.0, status: c7Status, message: c7Msg });

    score = Math.round(score * 100) / 100;

    var warnings = [];
    if (disconnectedCount > 0) warnings.push(disconnectedCount + " bloc(s) flottant(s) ne sont reliés à aucun chapeau.");
    if (obs.commaWarnings.length > 0) warnings.push("Virgule détectée (" + obs.commaWarnings.join(", ") + ") : dans Scratch, utilise toujours un POINT décimal (ex. -1.5) !");
    if (sel.spriteCount < 2 && obs.groundTargetName !== "Couleur sol") warnings.push("Un seul lutin détecté : pense à créer un lutin Sol (ou à tester la couleur du sol).");

    return {
      score: score, maxScore: window.M1Config.SCORING.SB3_MAX,
      playerSpriteName: player.name, spriteCount: sel.spriteCount,
      groundTargetName: obs.groundTargetName || "Non détecté",
      gravityVarName: gravityVar ? gravityVar.varName : "Aucune",
      moveMethod: moveMethod, jumpImpulse: bestJump ? bestJump.impulse : null, gravityStep: bestFall ? bestFall.step : null,
      simulation: sim, criteria: criteria, warnings: warnings, disconnectedCount: disconnectedCount,
      fingerprint: buildFingerprint(blocks, reachable),
      serverSummary: {
        c1Pos: c1Pos, c1Var: c1Var,
        moveRightForever: obs.moveRightForever, moveLeftForever: obs.moveLeftForever,
        moveRightKeyHat: obs.moveRightKeyHat, moveLeftKeyHat: obs.moveLeftKeyHat,
        orientOk: orientOk, costumeOk: costumeOk,
        gravityConnectedForever: Boolean(gravityVar && gravityVar.inForever),
        gravityConnectedPartial: Boolean(gravityVar && !gravityVar.inForever),
        hasJumpTrigger: Boolean(bestJump), hasJumpGroundCheck: Boolean(bestJump && bestJump.hasGroundCheck),
        hasFallAir: fallOk, hasLandingReset: hasLandingReset,
        jumpImpulse: bestJump ? bestJump.impulse : 0, gravityStep: bestFall ? bestFall.step : 0, waitSec: bestFall ? bestFall.waitSec : 0,
        playerSprite: player.name, disconnectedCount: disconnectedCount
      }
    };
  }

  return { analyzeProject: analyzeProject, simulateJump: simulateJump };
})();
