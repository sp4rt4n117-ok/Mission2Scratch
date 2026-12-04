/**
 * Extracteur ZIP pur JavaScript pour lire project.json dans un fichier .sb3
 * Zéro dépendance externe, zéro CDN, compatible file:// et pare-feux stricts.
 */
window.M1Zip = (function () {

  function readU16(bytes, off) {
    return bytes[off] | (bytes[off + 1] << 8);
  }

  function readU32(bytes, off) {
    return (
      (bytes[off]) |
      (bytes[off + 1] << 8) |
      (bytes[off + 2] << 16) |
      (bytes[off + 3] << 24)
    ) >>> 0;
  }

  function decodeUtf8(uint8) {
    if (typeof TextDecoder !== "undefined") {
      return new TextDecoder("utf-8").decode(uint8);
    }
    var out = "";
    for (var i = 0; i < uint8.length; i++) {
      out += String.fromCharCode(uint8[i]);
    }
    return decodeURIComponent(escape(out));
  }

  function inflateRawFallback(data) {
    var pos = 0;
    var bitBuf = 0;
    var bitCnt = 0;
    var out = [];

    function bits(n) {
      while (bitCnt < n) {
        if (pos >= data.length) throw new Error("Flux DEFLATE tronqué");
        bitBuf |= data[pos++] << bitCnt;
        bitCnt += 8;
      }
      var val = bitBuf & ((1 << n) - 1);
      bitBuf >>>= n;
      bitCnt -= n;
      return val;
    }

    function buildTable(lengths) {
      var maxLen = 0;
      var i;
      for (i = 0; i < lengths.length; i++) {
        if (lengths[i] > maxLen) maxLen = lengths[i];
      }
      var count = new Int32Array(maxLen + 1);
      for (i = 0; i < lengths.length; i++) {
        if (lengths[i] > 0) count[lengths[i]]++;
      }
      var nextCode = new Int32Array(maxLen + 1);
      var code = 0;
      for (var b = 1; b <= maxLen; b++) {
        code = (code + count[b - 1]) << 1;
        nextCode[b] = code;
      }
      var map = {};
      for (i = 0; i < lengths.length; i++) {
        var len = lengths[i];
        if (len > 0) {
          map[(len << 16) | nextCode[len]++] = i;
        }
      }
      return { map: map, maxLen: maxLen };
    }

    function decodeSym(table) {
      var code = 0;
      for (var len = 1; len <= table.maxLen; len++) {
        code = (code << 1) | bits(1);
        var key = (len << 16) | code;
        if (table.map[key] !== undefined) return table.map[key];
      }
      throw new Error("Code Huffman invalide");
    }

    var lenBase = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
    var lenExtra = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    var distBase = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
    var distExtra = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    var clOrder = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];

    var bfinal = 0;
    while (!bfinal) {
      bfinal = bits(1);
      var btype = bits(2);
      if (btype === 0) {
        while (bitCnt >= 8) { pos--; bitCnt -= 8; }
        bitBuf = 0;
        bitCnt = 0;
        var len = data[pos] | (data[pos + 1] << 8);
        pos += 4;
        for (var i = 0; i < len; i++) out.push(data[pos++]);
      } else if (btype === 1 || btype === 2) {
        var litTable, distTable;
        if (btype === 1) {
          var fl = new Int32Array(288);
          var fd = new Int32Array(32);
          var k;
          for (k = 0; k <= 143; k++) fl[k] = 8;
          for (k = 144; k <= 255; k++) fl[k] = 9;
          for (k = 256; k <= 279; k++) fl[k] = 7;
          for (k = 280; k <= 287; k++) fl[k] = 8;
          for (k = 0; k < 32; k++) fd[k] = 5;
          litTable = buildTable(fl);
          distTable = buildTable(fd);
        } else {
          var hlit = bits(5) + 257;
          var hdist = bits(5) + 1;
          var hclen = bits(4) + 4;
          var clLens = new Int32Array(19);
          for (var c = 0; c < hclen; c++) clLens[clOrder[c]] = bits(3);
          var clTable = buildTable(clLens);
          var allLens = new Int32Array(hlit + hdist);
          var idx = 0;
          while (idx < allLens.length) {
            var s = decodeSym(clTable);
            if (s < 16) {
              allLens[idx++] = s;
            } else if (s === 16) {
              var rep = bits(2) + 3;
              var prev = allLens[idx - 1];
              while (rep-- > 0) allLens[idx++] = prev;
            } else if (s === 17) {
              var rep0 = bits(3) + 3;
              while (rep0-- > 0) allLens[idx++] = 0;
            } else {
              var rep1 = bits(7) + 11;
              while (rep1-- > 0) allLens[idx++] = 0;
            }
          }
          litTable = buildTable(allLens.subarray(0, hlit));
          distTable = buildTable(allLens.subarray(hlit));
        }

        while (true) {
          var sym = decodeSym(litTable);
          if (sym < 256) {
            out.push(sym);
          } else if (sym === 256) {
            break;
          } else {
            var li = sym - 257;
            var length = lenBase[li] + bits(lenExtra[li]);
            var di = decodeSym(distTable);
            var dist = distBase[di] + bits(distExtra[di]);
            for (var m = 0; m < length; m++) {
              out.push(out[out.length - dist]);
            }
          }
        }
      } else {
        throw new Error("Type de bloc DEFLATE non supporté");
      }
    }
    return new Uint8Array(out);
  }

  async function decompressDeflateRaw(compressedBytes) {
    if (typeof DecompressionStream !== "undefined" && typeof Blob !== "undefined" && typeof Response !== "undefined") {
      try {
        var ds = new DecompressionStream("deflate-raw");
        var stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
        var ab = await new Response(stream).arrayBuffer();
        return new Uint8Array(ab);
      } catch (e) {
        return inflateRawFallback(compressedBytes);
      }
    }
    return inflateRawFallback(compressedBytes);
  }

  async function extractProjectJson(arrayBuffer) {
    var bytes = new Uint8Array(arrayBuffer);
    if (bytes.length < 22) {
      throw new Error("Fichier trop petit pour être un projet Scratch (.sb3).");
    }

    var minSearch = Math.max(0, bytes.length - 65557);
    var eocdOffset = -1;
    for (var i = bytes.length - 22; i >= minSearch; i--) {
      if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
        eocdOffset = i;
        break;
      }
    }

    if (eocdOffset === -1) {
      throw new Error("Ce fichier n'est pas une archive Scratch 3.0 (.sb3) valide.");
    }

    var totalEntries = readU16(bytes, eocdOffset + 10);
    var cdOffset = readU32(bytes, eocdOffset + 16);
    var pos = cdOffset;
    var projectEntry = null;
    var fileList = [];

    for (var e = 0; e < totalEntries; e++) {
      if (pos + 46 > bytes.length || readU32(bytes, pos) !== 0x02014b50) break;
      var method = readU16(bytes, pos + 10);
      var compSize = readU32(bytes, pos + 20);
      var uncompSize = readU32(bytes, pos + 24);
      var nameLen = readU16(bytes, pos + 28);
      var extraLen = readU16(bytes, pos + 30);
      var commentLen = readU16(bytes, pos + 32);
      var localHeaderOff = readU32(bytes, pos + 42);

      var nameBytes = bytes.subarray(pos + 46, pos + 46 + nameLen);
      var fileName = decodeUtf8(nameBytes);
      fileList.push(fileName);

      if (fileName === "project.json") {
        projectEntry = { method: method, compSize: compSize, uncompSize: uncompSize, localHeaderOff: localHeaderOff };
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }

    if (!projectEntry) {
      throw new Error("Impossible de trouver project.json dans ce fichier (.sb3).");
    }

    var lh = projectEntry.localHeaderOff;
    if (readU32(bytes, lh) !== 0x04034b50) {
      throw new Error("En-tête interne de project.json corrompu.");
    }

    var localNameLen = readU16(bytes, lh + 26);
    var localExtraLen = readU16(bytes, lh + 28);
    var dataStart = lh + 30 + localNameLen + localExtraLen;
    var compSlice = bytes.subarray(dataStart, dataStart + projectEntry.compSize);

    var rawJsonBytes;
    if (projectEntry.method === 0) rawJsonBytes = compSlice;
    else if (projectEntry.method === 8) rawJsonBytes = await decompressDeflateRaw(compSlice);
    else throw new Error("Méthode ZIP non prise en charge (" + projectEntry.method + ").");

    var projectObj;
    try {
      projectObj = JSON.parse(decodeUtf8(rawJsonBytes));
    } catch (err) {
      throw new Error("Le fichier project.json interne est illisible.");
    }

    return { project: projectObj, assetCount: fileList.length };
  }

  return { extractProjectJson: extractProjectJson, inflateRawFallback: inflateRawFallback };
})();
