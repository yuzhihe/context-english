#!/usr/bin/env node
/**
 * Sync IPA phonetics (data/phonetics.json + optional CMUdict lookup) and Piper MP3 audio
 * (audio/<sha256_16>.mp3) for all <span class="vocab"> elements in articles/<NN>/index.html.
 *
 * Usage:
 *   node scripts/sync-pronunciation.mjs [--articles 24,25] [--check]
 *     [--piper <path>] [--model <path>] [--ffmpeg <path>] [--cmudict <path>]
 */

import { existsSync, readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { basename, dirname, join, resolve, sep } from "node:path";
import { homedir, tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ARTICLES_DIR = join(REPO_ROOT, "articles");
const AUDIO_DIR = join(REPO_ROOT, "audio");
const PHONETICS_PATH = join(REPO_ROOT, "data", "phonetics.json");

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

const CHECK_ONLY = hasFlag("--check");
const TARGET_ARTICLES = option("--articles")
  ? new Set(option("--articles").split(",").map((s) => s.trim().padStart(2, "0")))
  : null;

function firstExisting(candidates) {
  for (const p of candidates) {
    if (p && existsSync(p)) return p;
  }
  return undefined;
}

const home = homedir();
const PIPER_BIN = option("--piper") || firstExisting([
  join(home, ".local", "piper", "piper", process.platform === "win32" ? "piper.exe" : "piper"),
  process.platform === "win32" ? "piper.exe" : "piper",
]);
const PIPER_MODEL = option("--model") || firstExisting([
  join(home, ".local", "piper", "models", "en_US-ljspeech-medium.onnx"),
]);
const CMUDICT_PATH = option("--cmudict") || firstExisting([
  join(home, ".local", "piper", "cmudict.dict"),
]);
const FFMPEG_BIN = option("--ffmpeg") || "ffmpeg";

// Initialisms that Piper should spell letter-by-letter rather than pronounce as a word.
const TTS_OVERRIDES = {
  YOY: "Y O Y",
  RLHF: "R L H F",
};

const AUDIO_KEY = (term) =>
  createHash("sha256").update(term.trim().toLowerCase()).digest("hex").slice(0, 16);

const escapeHtml = (v = "") =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const decodeHtml = (v = "") =>
  String(v)
    .replaceAll("&quot;", '"')
    .replaceAll("&#039;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

function learnerIpa(ipa) {
  return ipa
    .replaceAll("ɝ", "ɜːr")
    .replaceAll("ɚ", "ər")
    .replaceAll("ɹ", "r")
    .replaceAll("ɛ", "e")
    .replaceAll("ɡ", "g");
}

function loadCmuDict(dictPath) {
  if (!dictPath || !existsSync(dictPath)) return null;
  const map = new Map();
  for (const line of readFileSync(dictPath, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith(";;;")) continue;
    const m = line.match(/^([^\s(]+)(?:\(\d+\))?\s+(.+)$/);
    if (m && !map.has(m[1])) map.set(m[1], m[2].split(/\s+/));
  }
  return map;
}

const VOWELS = new Set(["AA", "AE", "AH", "AO", "AW", "AY", "EH", "ER", "EY", "IH", "IY", "OW", "OY", "UH", "UW"]);
const LEGAL_ONSETS = new Set([
  "p", "t", "k", "b", "d", "g", "f", "v", "θ", "ð", "s", "z", "ʃ", "ʒ", "h", "m", "n", "l", "r", "w", "j", "tʃ", "dʒ",
  "pl", "pr", "bl", "br", "tr", "dr", "kl", "kr", "gl", "gr", "fl", "fr", "θr", "ʃr",
  "sp", "st", "sk", "sm", "sn", "sl", "sw", "tw", "dw", "kw", "gw",
  "pj", "bj", "tj", "dj", "kj", "gj", "mj", "nj", "fj", "vj", "hj", "lj", "sj", "θw", "ʃm", "ʃn", "ʃl", "ʃw",
  "spl", "spr", "str", "skr", "skw", "spj", "stj", "skj",
]);

function phoneToIpa(p) {
  const base = p.replace(/[012]$/, "");
  const stress = p.match(/[012]$/)?.[0] || "";
  if (base === "ER") return { ipa: stress === "0" ? "ər" : "ɜːr", isVowel: true, stress };
  if (base === "AH") return { ipa: stress === "0" ? "ə" : "ʌ", isVowel: true, stress };
  const map = {
    AA: "ɑ", AE: "æ", AO: "ɔ", AW: "aʊ", AY: "aɪ",
    EH: "e", EY: "eɪ", IH: "ɪ", IY: "i", OW: "oʊ", OY: "ɔɪ", UH: "ʊ", UW: "u",
    B: "b", CH: "tʃ", D: "d", DH: "ð", F: "f", G: "g", HH: "h", JH: "dʒ",
    K: "k", L: "l", M: "m", N: "n", NG: "ŋ", P: "p", R: "r", S: "s",
    SH: "ʃ", T: "t", TH: "θ", V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ",
  };
  return { ipa: map[base], isVowel: VOWELS.has(base), stress };
}

function cmuToIpa(phones) {
  const tokens = phones.map(phoneToIpa);
  const vowelIdxs = [];
  tokens.forEach((t, i) => { if (t.isVowel) vowelIdxs.push(i); });
  const stressInsert = new Map();
  for (let vi = 0; vi < vowelIdxs.length; vi++) {
    const idx = vowelIdxs[vi];
    const st = tokens[idx].stress;
    if (st !== "1" && st !== "2") continue;
    const mark = st === "1" ? "ˈ" : "ˌ";
    const prevVowel = vi > 0 ? vowelIdxs[vi - 1] : -1;
    let start = idx;
    for (let cand = idx - 1; cand > prevVowel; cand--) {
      const cluster = tokens.slice(cand, idx).map((x) => x.ipa).join("");
      if (LEGAL_ONSETS.has(cluster)) start = cand;
      else break;
    }
    stressInsert.set(start, mark);
  }
  let out = "";
  tokens.forEach((t, i) => {
    if (stressInsert.has(i)) out += stressInsert.get(i);
    out += t.ipa;
  });
  return out;
}

const WEAK_WORDS = { a: "ə", of: "əv", to: "tə", as: "əz", the: "ðə" };

function lookupIpa(term, phonetics, cmu) {
  if (phonetics[term]) return learnerIpa(phonetics[term]);
  if (phonetics[term.toLowerCase()]) return learnerIpa(phonetics[term.toLowerCase()]);
  if (!cmu || /^[A-Z]{2,6}\.?$/u.test(term)) return "";

  const words = term.replace(/[".?!,;:()]/g, "").split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const isPhrase = words.length > 1;
  const parts = [];
  for (const w of words) {
    const low = w.toLowerCase();
    if (isPhrase && WEAK_WORDS[low]) {
      parts.push(WEAK_WORDS[low]);
      continue;
    }
    const entry = cmu.get(low);
    if (!entry) return "";
    parts.push(cmuToIpa(entry));
  }
  const derived = parts.join(" ");
  phonetics[term] = derived;
  return derived;
}

function pronunciationLabelFor(term) {
  if (term === "Ethereum") return "英语读音";
  return /\s/u.test(term) ? "美式逐词读音" : "美音";
}

function ttsTextFor(term) {
  if (TTS_OVERRIDES[term]) return TTS_OVERRIDES[term];
  return term;
}

function runCommand(command, commandArgs, input = "") {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(command, commandArgs, { windowsHide: true, stdio: ["pipe", "ignore", "pipe"] });
    let errors = "";
    child.stderr.on("data", (chunk) => { errors = (errors + chunk).slice(-2400); });
    child.on("error", rejectRun);
    child.on("close", (code) => {
      if (code === 0) resolveRun();
      else rejectRun(new Error(`${basename(command)} exited ${code}: ${errors}`));
    });
    child.stdin.end(input);
  });
}

async function synthesizeAudio(pending) {
  if (!pending.length) return;
  if (!PIPER_BIN || !existsSync(PIPER_BIN)) {
    throw new Error(`Piper executable not found (checked ${PIPER_BIN || "PATH"}). Pass --piper <path>.`);
  }
  if (!PIPER_MODEL || !existsSync(PIPER_MODEL)) {
    throw new Error(`Piper model not found (checked ${PIPER_MODEL || "none"}). Pass --model <en_US-ljspeech-medium.onnx>.`);
  }
  mkdirSync(AUDIO_DIR, { recursive: true });
  const workDir = mkdtempSync(join(tmpdir(), "context-english-audio-"));
  try {
    const input = pending
      .map(({ key, term }) => JSON.stringify({ text: ttsTextFor(term), output_file: join(workDir, `${key}.wav`) }))
      .join("\n") + "\n";
    await runCommand(PIPER_BIN, ["--model", PIPER_MODEL, "--json-input"], input);

    let next = 0;
    const workers = Array.from({ length: Math.min(4, pending.length) }, async () => {
      while (next < pending.length) {
        const { key } = pending[next++];
        const wav = join(workDir, `${key}.wav`);
        if (!existsSync(wav) || statSync(wav).size < 100) {
          throw new Error(`Empty Piper wav output: ${wav}`);
        }
        await runCommand(FFMPEG_BIN, [
          "-v", "error", "-y", "-i", wav,
          "-ac", "1", "-ar", "22050", "-codec:a", "libmp3lame", "-b:a", "64k",
          join(AUDIO_DIR, `${key}.mp3`),
        ]);
      }
    });
    await Promise.all(workers);
  } finally {
    const safeRoot = resolve(tmpdir()) + sep;
    if (resolve(workDir).startsWith(safeRoot) && basename(workDir).startsWith("context-english-audio-")) {
      rmSync(workDir, { recursive: true, force: true });
    }
  }
}

function patchVocabTag(tag, { ipa, label, audioFile }) {
  const termMatch = tag.match(/data-term="([^"]*)"/);
  const defMatch = tag.match(/data-definition="([^"]*)"/);
  if (!termMatch || !defMatch) return tag;

  const term = decodeHtml(termMatch[1]);
  const def = decodeHtml(defMatch[1]);
  const tooltip = ipa ? `${label} /${ipa}/　${def}` : def;
  const aria = ipa ? `${term}，${label} ${ipa}：${def}` : `${term}：${def}`;

  const attrs = [
    `class="vocab"`,
    `role="button"`,
    `tabindex="0"`,
    `data-term="${escapeHtml(term)}"`,
    `data-definition="${escapeHtml(def)}"`,
    `data-tooltip="${escapeHtml(tooltip)}"`,
  ];
  if (ipa) {
    attrs.push(`data-pronunciation="${escapeHtml(ipa)}"`);
    attrs.push(`data-pronunciation-label="${escapeHtml(label)}"`);
  }
  if (audioFile) {
    attrs.push(`data-audio="${escapeHtml(audioFile)}"`);
  }
  attrs.push(`aria-label="${escapeHtml(aria)}"`);
  return `<span ${attrs.join(" ")}>`;
}

async function main() {
  const phonetics = existsSync(PHONETICS_PATH) ? JSON.parse(readFileSync(PHONETICS_PATH, "utf8")) : {};
  const phoneticsBefore = Object.keys(phonetics).length;
  const cmu = CHECK_ONLY ? null : loadCmuDict(CMUDICT_PATH);

  const actDirs = readdirSync(ARTICLES_DIR)
    .filter((d) => /^\d{2}$/.test(d) && (!TARGET_ARTICLES || TARGET_ARTICLES.has(d)))
    .sort();

  const missingAudio = new Map();
  const missingIpa = [];
  const missingAudioAttr = [];
  const articleFiles = [];

  for (const act of actDirs) {
    const htmlPath = join(ARTICLES_DIR, act, "index.html");
    const html = readFileSync(htmlPath, "utf8");
    const spans = [...html.matchAll(/<span class="vocab"[^>]*>/g)];
    articleFiles.push({ act, htmlPath, html, spans });

    for (const m of spans) {
      const tag = m[0];
      const termMatch = tag.match(/data-term="([^"]*)"/);
      if (!termMatch) continue;
      const term = decodeHtml(termMatch[1]);
      const attrAudio = tag.match(/data-audio="([^"]*)"/)?.[1] || "";
      const key = AUDIO_KEY(term);
      const targetMp3 = attrAudio || `${key}.mp3`;
      const mp3Path = join(AUDIO_DIR, targetMp3);
      const hasMp3 = existsSync(mp3Path) && statSync(mp3Path).size > 0;
      const hasAudioAttr = Boolean(attrAudio);
      const existingPron = tag.match(/data-pronunciation="([^"]*)"/)?.[1] || "";

      if (!hasMp3) missingAudio.set(key, term);
      if (!hasAudioAttr) missingAudioAttr.push({ act, term, key });

      if (CHECK_ONLY) {
        if (!existingPron) missingIpa.push({ act, term });
      } else {
        const ipa = existingPron || lookupIpa(term, phonetics, cmu);
        if (!ipa) missingIpa.push({ act, term });
      }
    }
  }

  if (CHECK_ONLY) {
    const uniqMp3 = missingAudio.size;
    const uniqAttr = new Set(missingAudioAttr.map((x) => `${x.act}:${x.term}`)).size;
    const uniqIpa = new Set(missingIpa.map((x) => `${x.act}:${x.term}`)).size;
    console.log(`Checked ${actDirs.length} articles: missing_mp3=${uniqMp3}, missing_data_audio=${uniqAttr}, missing_ipa=${uniqIpa}`);
    if (uniqMp3 || uniqAttr || uniqIpa) {
      if (uniqMp3) console.error("Missing MP3 terms:", [...missingAudio.values()]);
      if (uniqAttr) console.error("Missing data-audio:", [...new Set(missingAudioAttr.map((x) => `${x.act}:${x.term}`))]);
      if (uniqIpa) console.error("Missing IPA:", [...new Set(missingIpa.map((x) => `${x.act}:${x.term}`))]);
      process.exitCode = 1;
    }
    return;
  }

  // Synthesize missing MP3s
  const pendingAudio = [...missingAudio.entries()].map(([key, term]) => ({ key, term }));
  if (pendingAudio.length) {
    console.log(`Synthesizing ${pendingAudio.length} missing MP3 clip(s) with Piper...`);
    await synthesizeAudio(pendingAudio);
    console.log(`Generated ${pendingAudio.length} MP3 clip(s) in audio/`);
  } else {
    console.log("All target MP3 clips already exist.");
  }

  // Save phonetics.json if CMUdict resolved new entries
  if (Object.keys(phonetics).length > phoneticsBefore) {
    mkdirSync(dirname(PHONETICS_PATH), { recursive: true });
    writeFileSync(PHONETICS_PATH, JSON.stringify(phonetics, null, 2) + "\n", "utf8");
    console.log(`Updated data/phonetics.json (+${Object.keys(phonetics).length - phoneticsBefore} entries)`);
  }

  // Patch HTML files
  let filesUpdated = 0;
  for (const { act, htmlPath, html } of articleFiles) {
    const updated = html.replace(/<span class="vocab"[^>]*>/g, (tag) => {
      const termMatch = tag.match(/data-term="([^"]*)"/);
      if (!termMatch) return tag;
      const term = decodeHtml(termMatch[1]);
      const key = AUDIO_KEY(term);
      const mp3File = `${key}.mp3`;
      const hasMp3 = existsSync(join(AUDIO_DIR, mp3File)) && statSync(join(AUDIO_DIR, mp3File)).size > 0;
      const existingPron = tag.match(/data-pronunciation="([^"]*)"/)?.[1];
      const existingLabel = tag.match(/data-pronunciation-label="([^"]*)"/)?.[1];
      const ipa = existingPron || lookupIpa(term, phonetics, cmu);
      const label = existingLabel || pronunciationLabelFor(term);
      return patchVocabTag(tag, { ipa, label, audioFile: hasMp3 ? mp3File : "" });
    });
    if (updated !== html) {
      writeFileSync(htmlPath, updated, "utf8");
      filesUpdated++;
      console.log(`Updated articles/${act}/index.html`);
    }
  }

  if (missingIpa.length) {
    const uniq = [...new Set(missingIpa.map((x) => `${x.act}:${x.term}`))];
    console.warn(`WARNING: ${uniq.length} term(s) still lack IPA (add manually to data/phonetics.json):`, uniq);
    process.exitCode = 1;
  } else {
    console.log(`Done. Updated ${filesUpdated} file(s); 100% IPA and audio verified.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
