"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const DEGREE_NAMES = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si"];
const KEY_ROWS = { low: "zxcvbnm", mid: "asdfghj", high: "qwertyu" };
const OCTAVE_LABELS = { low: "低音", mid: "中音", high: "高音" };
const OCTAVE_SHORT = { low: "低", mid: "中", high: "高" };
const OCTAVE_MIDI = { low: 48, mid: 60, high: 72 };
const SCALE_STEPS = [0, 2, 4, 5, 7, 9, 11];
const KEY_LOOKUP = new Map();
Object.entries(KEY_ROWS).forEach(([octave, keys]) => [...keys].forEach((key, index) => KEY_LOOKUP.set(key, { octave, degree: index + 1, id: `${octave}-${index + 1}` })));

const N = (octave, degree, beats = 1) => ({ octave, degree, beats, id: `${octave}-${degree}` });
const phrase = (octave, values) => values.map((value) => Array.isArray(value) ? N(octave, value[0], value[1]) : N(octave, value));
const SONGS = {
  twinkle: {
    title: "小星星", subtitle: "经典童谣", bpm: 90,
    notes: [
      ...phrase("mid", [1,1,5,5,6,6,[5,2]]), ...phrase("mid", [4,4,3,3,2,2,[1,2]]),
      ...phrase("mid", [5,5,4,4,3,3,[2,2]]), ...phrase("mid", [5,5,4,4,3,3,[2,2]]),
      ...phrase("mid", [1,1,5,5,6,6,[5,2]]), ...phrase("mid", [4,4,3,3,2,2,[1,2]])
    ]
  },
  tigers: {
    title: "两只老虎", subtitle: "经典童谣", bpm: 108,
    notes: [
      ...phrase("mid", [1,2,3,1,1,2,3,1]), ...phrase("mid", [3,4,[5,2],3,4,[5,2]]),
      ...phrase("mid", [[5,.5],[6,.5],[5,.5],[4,.5],3,1,[5,2],[6,.5],[5,.5],[4,.5],3,1,[5,2]]),
      ...phrase("mid", [1]), ...phrase("low", [5]), ...phrase("mid", [[1,2],1]), ...phrase("low", [5]), ...phrase("mid", [[1,2]])
    ]
  },
  birthday: {
    title: "生日快乐歌", subtitle: "庆祝旋律", bpm: 92,
    notes: [
      ...phrase("mid", [[5,.5],[5,.5],6,[5,2]]), ...phrase("high", [1]), ...phrase("mid", [[7,2]]),
      ...phrase("mid", [[5,.5],[5,.5],6,[5,2]]), ...phrase("high", [2,[1,2]]),
      ...phrase("mid", [[5,.5],[5,.5]]), ...phrase("high", [5,[3,2],1]), ...phrase("mid", [7,6]),
      ...phrase("high", [[4,.5],[4,.5],3,1,2,[1,3]])
    ]
  },
  always: {
    title: "いつも何度でも", subtitle: "指定简谱版", bpm: 84,
    notes: [
      ...phrase("mid", [3,3,5,5,6,5,3,2,2,3,5,3,[1,4]]),
      ...phrase("mid", [3,3,5,5,6,5,3,2,2,3,2,1]), ...phrase("low", [[6,4]]),
      ...phrase("low", [6]), ...phrase("mid", [1,2,2,3,5,5,5,6]), ...phrase("high", [1,1]), ...phrase("mid", [7,6,[5,2]]),
      ...phrase("mid", [3,5,6,6]), ...phrase("high", [1,1]), ...phrase("mid", [7,6,5,3,5,2,3,[3,4]]),
      ...phrase("mid", [3,3,5,5,6,5,3,2,2,3,5,3,[1,4]]),
      ...phrase("mid", [3,3,5,5,6,5,3,2,2,3,2,1]), ...phrase("low", [[6,4]]),
      ...phrase("low", [6]), ...phrase("mid", [1,2,2,3,5,5,5,6]), ...phrase("high", [1,1]), ...phrase("mid", [7,6,[5,2]]),
      ...phrase("mid", [3,5,6,6]), ...phrase("high", [1,1]), ...phrase("mid", [7,6,5,3,5,2,1]), ...phrase("low", [[6,4]])
    ]
  },
  mooncloud: {
    title: "月光の雲海", subtitle: "指定简谱版", bpm: 76,
    notes: [
      ...phrase("low", [6]), ...phrase("mid", [1,2,3,5,3]), ...phrase("low", [6]), ...phrase("mid", [1,2,3,2]),
      ...phrase("low", [6]), ...phrase("mid", [1,2,3,5,3,2,1]), ...phrase("low", [6,6]),
      ...phrase("mid", [3,5,6]), ...phrase("high", [1,2,1]), ...phrase("low", [6]), ...phrase("mid", [1,2,3,5]),
      ...phrase("low", [6]), ...phrase("mid", [1,2,3,5,3,2,1]), ...phrase("low", [6,6]),
      ...phrase("low", [6]), ...phrase("mid", [1,2,3,5,6]), ...phrase("high", [1]), ...phrase("mid", [6,5,3,5]),
      ...phrase("low", [6]), ...phrase("mid", [1,2,3,2,1]), ...phrase("low", [6]),
      ...phrase("low", [6]), ...phrase("mid", [1,2,3,5,6]), ...phrase("high", [1]), ...phrase("mid", [6,5,3,2,1]),
      ...phrase("low", [6,6])
    ]
  }
};

const els = {
  home: $("#homeScreen"), play: $("#playScreen"), canvas: $("#fxCanvas"),
  songChoices: $$('[data-song]'), modeChoices: $$('[data-mode]'), speed: $("#speedSelect"), volume: $("#volumeInput"), volumeValue: $("#volumeValue"),
  metronome: $("#metronomeToggle"), mute: $("#muteButton"), mutePlay: $("#mutePlayButton"), start: $("#startButton"),
  homeButton: $("#homeButton"), pause: $("#pauseButton"), restart: $("#restartButton"), modeLabel: $("#modeLabel"), songTitle: $("#songTitle"), tempoLabel: $("#tempoLabel"),
  score: $("#scoreValue"), combo: $("#comboValue"), best: $("#bestValue"), instruction: $("#instruction"), judgment: $("#judgment"), timer: $("#timer"),
  progress: $("#progressBar"), notation: $("#notation"), keyboard: $("#keyboard"), gate: $("#audioGate"), countdown: $("#countdown"),
  pauseOverlay: $("#pauseOverlay"), resume: $("#resumeButton"), pauseRestart: $("#pauseRestartButton"), pauseHome: $("#pauseHomeButton"),
  result: $("#resultOverlay"), grade: $("#grade"), resultTitle: $("#resultTitle"), resultStats: $("#resultStats"), replay: $("#replayButton"), resultHome: $("#resultHomeButton"), milestone: $("#milestone")
};

const state = {
  songId: "twinkle", mode: "practice", speed: 1, active: false, gated: true, unlocking: false, paused: false, muted: false,
  noteIndex: 0, correct: 0, mistakes: 0, perfect: 0, good: 0, miss: 0, score: 0, combo: 0, best: 0,
  startedAt: 0, songStart: 0, pauseElapsed: 0, timeline: [], resolved: new Map(), frame: 0, countdownToken: 0, sessionToken: 0,
  particles: [], reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches
};

class EasyPiano {
  constructor(){ this.ctx = null; this.master = null; this.compressor = null; this.voices = new Set(); this.timers = new Set(); }
  async init(){
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -12; this.compressor.knee.value = 16; this.compressor.ratio.value = 8;
      this.compressor.attack.value = .003; this.compressor.release.value = .22;
      this.master.connect(this.compressor).connect(this.ctx.destination); this.updateVolume();
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }
  updateVolume(){ if (this.master) this.master.gain.setTargetAtTime(state.muted ? 0 : Number(els.volume.value) / 100, this.ctx.currentTime, .025); }
  play(note, strength = 1, duration = .9){
    if (!this.ctx || this.voices.size > 38) return;
    const midi = OCTAVE_MIDI[note.octave] + SCALE_STEPS[note.degree - 1];
    const frequency = 440 * Math.pow(2, (midi - 69) / 12);
    const now = this.ctx.currentTime;
    const output = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const pan = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    filter.type = "lowpass";
    filter.Q.value = .65;
    filter.frequency.setValueAtTime(Math.min(7200, 3200 + frequency * 4.2), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(900, 1200 + frequency), now + Math.min(duration, .75));
    output.gain.setValueAtTime(.0001, now);
    output.gain.exponentialRampToValueAtTime(.16 * strength, now + .008);
    output.gain.exponentialRampToValueAtTime(.07 * strength, now + .09);
    output.gain.exponentialRampToValueAtTime(.0001, now + duration);
    if (pan) { pan.pan.value = clamp((midi - 60) / 30, -.42, .42); output.connect(pan).connect(this.master); }
    else output.connect(this.master);
    const partials = [
      { ratio: 1, gain: .72, type: "triangle", detune: -1.5 },
      { ratio: 2.003, gain: .22, type: "sine", detune: 1 },
      { ratio: 3.008, gain: .08, type: "sine", detune: -2 },
      { ratio: .501, gain: note.octave === "low" ? .12 : .04, type: "triangle", detune: 0 }
    ];
    const oscillators = partials.map((partial) => {
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
      osc.type = partial.type; osc.frequency.value = frequency * partial.ratio; osc.detune.value = partial.detune;
      gain.gain.value = partial.gain; osc.connect(gain).connect(filter); osc.start(now); osc.stop(now + duration + .04); return osc;
    });
    filter.connect(output);
    const voice = { oscillators, output, filter, pan };
    this.voices.add(voice);
    oscillators[0].onended = () => { this.voices.delete(voice); try { filter.disconnect(); output.disconnect(); if (pan) pan.disconnect(); } catch {} };
  }
  click(accent = false){
    if (!this.ctx) return;
    const now = this.ctx.currentTime, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = "sine"; osc.frequency.value = accent ? 1250 : 900; gain.gain.setValueAtTime(.035, now); gain.gain.exponentialRampToValueAtTime(.0001, now + .055);
    osc.connect(gain).connect(this.master); osc.start(now); osc.stop(now + .06);
  }
  success(){
    this.play(N("high",1),.55,.45);
    [ [90,N("high",3),.55,.55], [180,N("high",5),.6,.8] ].forEach(([delay,note,strength,duration]) => { const timer=setTimeout(() => { this.timers.delete(timer); this.play(note,strength,duration); },delay); this.timers.add(timer); });
  }
  stop(){ this.timers.forEach(clearTimeout); this.timers.clear(); this.voices.forEach((voice) => { voice.oscillators.forEach((osc) => { try { osc.stop(); } catch {} }); }); this.voices.clear(); }
}
const audio = new EasyPiano();

function currentSong(){ return SONGS[state.songId]; }
function beatMs(){ return 60000 / (currentSong().bpm * state.speed); }
function currentTempo(){ return Math.round(currentSong().bpm * state.speed); }
function noteLabel(note){ return `${OCTAVE_LABELS[note.octave]} ${note.degree}`; }
function keyFor(note){ return KEY_ROWS[note.octave][note.degree - 1].toUpperCase(); }
function formatTime(ms){ const seconds = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`; }

function savePrefs(){ localStorage.setItem("easytap-prefs", JSON.stringify({ songId: state.songId, mode: state.mode, speed: els.speed.value, volume: els.volume.value, metronome: els.metronome.checked })); }
function loadPrefs(){
  try {
    const prefs = JSON.parse(localStorage.getItem("easytap-prefs")); if (!prefs) return;
    if (SONGS[prefs.songId]) state.songId = prefs.songId;
    if (["practice","performance","auto"].includes(prefs.mode)) state.mode = prefs.mode;
    if (prefs.speed) els.speed.value = prefs.speed;
    if (prefs.volume !== undefined) els.volume.value = prefs.volume;
    if (prefs.metronome !== undefined) els.metronome.checked = prefs.metronome;
  } catch {}
}
function syncChoices(){
  els.songChoices.forEach((button) => { const on = button.dataset.song === state.songId; button.classList.toggle("selected", on); button.setAttribute("aria-pressed", on); });
  els.modeChoices.forEach((button) => { const on = button.dataset.mode === state.mode; button.classList.toggle("selected", on); button.setAttribute("aria-pressed", on); });
  const startLabels = { practice: "开始练习", performance: "开始演奏", auto: "开始 Auto Play" };
  els.start.innerHTML = `${startLabels[state.mode]} <span>→</span>`;
  els.metronome.closest("label").classList.toggle("hidden", state.mode === "practice");
}
function setMuted(muted){ state.muted = muted; els.mute.textContent = muted ? "声音关闭" : "声音开启"; els.mute.setAttribute("aria-pressed", muted); els.mutePlay.textContent = muted ? "×" : "♪"; els.mutePlay.setAttribute("aria-pressed", muted); audio.updateVolume(); }

function setupKeyboard(){
  els.keyboard.innerHTML = "";
  ["high","mid","low"].forEach((octave, rowIndex) => {
    for (let degree = 1; degree <= 7; degree++) {
      const note = N(octave, degree), button = document.createElement("button");
      button.type = "button"; button.className = "piano-key"; button.dataset.id = note.id; button.dataset.octave = octave;
      button.style.gridColumn = degree; button.style.gridRow = rowIndex + 1;
      button.setAttribute("aria-label", `${noteLabel(note)}，按键 ${keyFor(note)}`);
      button.innerHTML = `<kbd>${keyFor(note)}</kbd><strong>${degree}</strong><small>${DEGREE_NAMES[degree-1]} · ${OCTAVE_SHORT[octave]}</small>`;
      button.addEventListener("pointerdown", (event) => { event.preventDefault(); handleNote(note, button); });
      els.keyboard.append(button);
    }
  });
}
function keyElement(note){ return $(`.piano-key[data-id="${note.id}"]`); }
function flashKey(note, kind = "pressed"){
  const button = keyElement(note); if (!button) return;
  button.classList.add(kind); setTimeout(() => button.classList.remove(kind), 170);
}

function buildTimeline(){
  let beat = 1;
  state.timeline = currentSong().notes.map((note, index) => { const item = { ...note, index, time: beat * beatMs() }; beat += note.beats; return item; });
}
function resetState(showGate = true){
  cancelAnimationFrame(state.frame); state.countdownToken++; state.sessionToken++; clearTimeout(setJudgment.timer); audio.stop();
  Object.assign(state, { active: true, gated: showGate, unlocking: false, paused: false, noteIndex: 0, correct: 0, mistakes: 0, perfect: 0, good: 0, miss: 0, score: 0, combo: 0, best: 0, startedAt: 0, songStart: 0, pauseElapsed: 0 });
  state.resolved.clear(); state.particles.length = 0; buildTimeline();
  els.gate.classList.toggle("hidden", !showGate); els.result.classList.add("hidden"); els.pauseOverlay.classList.add("hidden"); els.countdown.classList.add("hidden");
  els.score.textContent = "0"; els.combo.textContent = "0"; els.best.textContent = "0"; els.timer.textContent = "00:00"; clearJudgment(); renderSong();
}
function startGame(){
  state.speed = Number(els.speed.value); savePrefs();
  els.home.classList.remove("active"); els.play.classList.add("active"); els.play.classList.toggle("auto-mode", state.mode === "auto");
  const modeLabels = { practice: "练习模式", performance: "演奏模式", auto: "AUTO PLAY" };
  els.songTitle.textContent = currentSong().title; els.modeLabel.textContent = modeLabels[state.mode]; els.tempoLabel.textContent = `${currentTempo()} BPM`;
  setupKeyboard(); resetState(true);
}
async function unlockAudio(){
  if (!state.gated || state.unlocking) return;
  const session = state.sessionToken; state.unlocking = true;
  try { await audio.init(); } catch { state.unlocking = false; setJudgment("无法启用声音", "miss"); return; }
  if (session !== state.sessionToken || !state.active) return;
  state.unlocking = false; state.gated = false; els.gate.classList.add("hidden");
  if (state.mode === "performance" || state.mode === "auto") runCountdown(beginTimedMode); else { state.startedAt = performance.now(); renderSong(); }
}
function goHome(){ cancelAnimationFrame(state.frame); state.countdownToken++; state.sessionToken++; clearTimeout(setJudgment.timer); audio.stop(); state.active = false; state.unlocking = false; els.play.classList.remove("active"); els.home.classList.add("active"); els.result.classList.add("hidden"); els.pauseOverlay.classList.add("hidden"); }

function renderSong(){
  const notes = currentSong().notes, current = notes[state.noteIndex];
  els.progress.style.width = `${(state.noteIndex / notes.length) * 100}%`;
  $$(".piano-key").forEach((button) => button.classList.toggle("target", Boolean(current) && button.dataset.id === current.id));
  els.instruction.textContent = current ? `${state.mode === "auto" ? "正在播放" : "下一个"}：${noteLabel(current)} · ${keyFor(current)}` : "曲目完成";
  const start = clamp(state.noteIndex - 3, 0, Math.max(0, notes.length - 9)), end = Math.min(notes.length, start + 9);
  els.notation.innerHTML = "";
  notes.slice(start, end).forEach((note, localIndex) => {
    const index = start + localIndex, token = document.createElement("span"), result = state.resolved.get(index);
    token.className = `note-token${index < state.noteIndex ? " past" : ""}${index === state.noteIndex ? " current" : ""}${index === state.noteIndex + 1 ? " next" : ""}${result === "miss" ? " missed" : ""}`;
    const dot = note.octave === "high" ? '<i class="octave-dot high">•</i>' : note.octave === "low" ? '<i class="octave-dot low">•</i>' : "";
    const duration = note.beats > 1 ? ` · ${note.beats}拍` : note.beats < 1 ? " · ½拍" : "";
    token.innerHTML = `${dot}<strong>${note.degree}</strong><small>${keyFor(note)}${duration}</small>`; els.notation.append(token);
  });
}
function setJudgment(text, kind){ els.judgment.textContent = text; els.judgment.className = kind || ""; clearTimeout(setJudgment.timer); setJudgment.timer = setTimeout(clearJudgment, 650); }
function clearJudgment(){ els.judgment.textContent = ""; els.judgment.className = ""; }
function updateCombo(hit){
  state.combo = hit ? state.combo + 1 : 0; state.best = Math.max(state.best, state.combo); els.combo.textContent = state.combo; els.best.textContent = state.best;
  if (hit && state.combo > 0 && state.combo % 10 === 0) showMilestone(`${state.combo} COMBO`);
}
function showMilestone(text){ els.milestone.textContent = text; els.milestone.classList.remove("show"); void els.milestone.offsetWidth; els.milestone.classList.add("show"); }
function addScore(points){ state.score += points + Math.min(50, Math.floor(state.combo / 10) * 5); els.score.textContent = state.score; }

function handleNote(note, button = keyElement(note)){
  if (!state.active || state.paused) return;
  if (state.gated) { unlockAudio(); return; }
  if (state.mode === "auto") return;
  const target = currentSong().notes[state.noteIndex];
  const duration = target?.id === note.id ? clamp(target.beats * beatMs() / 1000 * .88, .4, 2.8) : .85;
  audio.play(note, 1, duration); flashKey(note); burstFor(button, note.octave);
  if (state.noteIndex >= currentSong().notes.length) return;
  if (state.mode === "practice") practiceInput(note); else performanceInput(note);
}
function practiceInput(note){
  const expected = currentSong().notes[state.noteIndex];
  if (note.id === expected.id) {
    state.correct++; state.resolved.set(state.noteIndex, "correct"); updateCombo(true); addScore(100); flashKey(note, "hit"); setJudgment("正确", "correct"); state.noteIndex++;
    if (state.noteIndex >= currentSong().notes.length) finishSong(); else renderSong();
  } else {
    state.mistakes++; updateCombo(false); flashKey(note, "wrong"); setJudgment("再试一次", "miss");
  }
}
function performanceInput(note){
  const elapsed = performance.now() - state.songStart;
  let candidate = null, difference = Infinity;
  state.timeline.forEach((item) => {
    if (state.resolved.has(item.index)) return;
    const diff = Math.abs(elapsed - item.time);
    if (diff < difference) { candidate = item; difference = diff; }
  });
  const goodWindow = Math.min(330, beatMs() * .42), perfectWindow = Math.min(145, beatMs() * .19);
  if (!candidate || difference > goodWindow || candidate.id !== note.id) {
    state.mistakes++; updateCombo(false); flashKey(note, "wrong"); setJudgment("Miss", "miss"); return;
  }
  state.resolved.set(candidate.index, difference <= perfectWindow ? "perfect" : "good"); state.correct++;
  if (difference <= perfectWindow) { state.perfect++; updateCombo(true); addScore(100); setJudgment("Perfect", "perfect"); }
  else { state.good++; updateCombo(true); addScore(60); setJudgment("Good", "good"); }
  state.noteIndex = nextUnresolvedIndex(); renderSong();
}
function nextUnresolvedIndex(){ const index = state.timeline.findIndex((item) => !state.resolved.has(item.index)); return index < 0 ? state.timeline.length : index; }

function runCountdown(callback){
  const token = ++state.countdownToken; state.paused = true; els.countdown.classList.remove("hidden"); let count = 3; els.countdown.querySelector("strong").textContent = count; audio.click(true);
  const tick = () => {
    if (token !== state.countdownToken || !state.active) { els.countdown.classList.add("hidden"); return; }
    if (document.hidden) { state.countdownToken++; state.paused = true; els.countdown.classList.add("hidden"); els.pauseOverlay.classList.remove("hidden"); return; }
    count--;
    if (count > 0) { els.countdown.querySelector("strong").textContent = count; audio.click(count === 1); setTimeout(tick, 650); }
    else { els.countdown.querySelector("strong").textContent = "GO"; audio.click(true); setTimeout(() => { if (token !== state.countdownToken || !state.active) return; if (document.hidden) { state.countdownToken++; state.paused = true; els.countdown.classList.add("hidden"); els.pauseOverlay.classList.remove("hidden"); return; } els.countdown.classList.add("hidden"); state.paused = false; callback(); }, 420); }
  };
  setTimeout(tick, 650);
}
function beginTimedMode(){ state.songStart = performance.now(); state.startedAt = state.songStart; timedLoop.lastBeat = -1; timedLoop(); }
function timedLoop(){
  if (!state.active || state.paused || !["performance","auto"].includes(state.mode)) return;
  const elapsed = performance.now() - state.songStart, missWindow = Math.min(330, beatMs() * .42);
  if (state.mode === "auto") {
    state.timeline.forEach((item) => {
      if (!state.resolved.has(item.index) && elapsed >= item.time) {
        state.resolved.set(item.index, "auto"); state.correct++; state.noteIndex = Math.min(item.index + 1, state.timeline.length);
        audio.play(item, .92, clamp(item.beats * beatMs() / 1000 * .88, .28, 2.2)); flashKey(item, "hit"); burstFor(keyElement(item), item.octave); setJudgment(noteLabel(item), "correct"); renderSong();
      }
    });
  } else {
    state.timeline.forEach((item) => {
      if (!state.resolved.has(item.index) && elapsed > item.time + missWindow) { state.resolved.set(item.index, "miss"); state.miss++; updateCombo(false); setJudgment("Miss", "miss"); }
    });
    const newIndex = nextUnresolvedIndex(); if (newIndex !== state.noteIndex) { state.noteIndex = newIndex; renderSong(); }
  }
  const beat = Math.floor(elapsed / beatMs());
  if (els.metronome.checked && beat !== timedLoop.lastBeat) { audio.click(beat % 4 === 0); timedLoop.lastBeat = beat; }
  const last = state.timeline.at(-1), endTime = last.time + last.beats * beatMs();
  if (elapsed >= endTime + 350) { finishSong(); return; }
  state.frame = requestAnimationFrame(timedLoop);
}

function finishSong(){
  if (!state.active) return;
  state.active = false; cancelAnimationFrame(state.frame); audio.stop(); els.progress.style.width = "100%"; $$(".piano-key").forEach((button) => button.classList.remove("target"));
  const elapsed = state.mode === "practice" ? performance.now() - state.startedAt : performance.now() - state.songStart;
  const total = currentSong().notes.length, accuracy = state.mode === "practice" ? Math.round(total / Math.max(total + state.mistakes, 1) * 100) : state.mode === "auto" ? 100 : Math.round((state.perfect + state.good) / Math.max(total + state.mistakes, 1) * 100);
  let grade = state.mode === "auto" ? "♪" : accuracy >= 95 ? "S" : accuracy >= 85 ? "A" : accuracy >= 70 ? "B" : accuracy >= 55 ? "C" : "D";
  els.grade.textContent = grade; els.resultTitle.textContent = state.mode === "auto" ? "自动播放完成" : state.mode === "performance" && state.miss === 0 && state.mistakes === 0 ? "Full Combo!" : state.mode === "practice" ? "练习完成" : "演奏完成";
  const stats = state.mode === "practice"
    ? [["得分",state.score],["用时",formatTime(elapsed)],["正确",state.correct],["错误尝试",state.mistakes],["准确率",`${accuracy}%`],["最高 Combo",state.best]]
    : state.mode === "auto" ? [["曲目",currentSong().title],["用时",formatTime(elapsed)],["音符",total],["速度",`${currentTempo()} BPM`]]
    : [["得分",state.score],["Perfect",state.perfect],["Good",state.good],["Miss",state.miss + state.mistakes],["准确率",`${accuracy}%`],["最高 Combo",state.best]];
  els.resultStats.innerHTML = stats.map(([label,value]) => `<div>${label}<b>${value}</b></div>`).join(""); els.result.classList.remove("hidden"); showMilestone("COMPLETE"); audio.success();
}
function togglePause(){
  if (!state.active || state.gated || state.paused) return;
  state.paused = true; state.pauseElapsed = state.mode === "practice" ? performance.now() - state.startedAt : performance.now() - state.songStart; cancelAnimationFrame(state.frame); audio.stop(); els.pauseOverlay.classList.remove("hidden");
}
function resumeGame(){
  els.pauseOverlay.classList.add("hidden");
  if (state.mode === "performance" || state.mode === "auto") runCountdown(() => { state.songStart = performance.now() - state.pauseElapsed; state.startedAt = state.songStart; timedLoop.lastBeat = Math.floor(state.pauseElapsed / beatMs()) - 1; timedLoop(); });
  else { state.startedAt = performance.now() - state.pauseElapsed; state.paused = false; }
}

function resizeCanvas(){ const dpr = Math.min(devicePixelRatio || 1, 2); els.canvas.width = innerWidth * dpr; els.canvas.height = innerHeight * dpr; els.canvas.style.width = `${innerWidth}px`; els.canvas.style.height = `${innerHeight}px`; els.canvas.getContext("2d").setTransform(dpr,0,0,dpr,0,0); }
function burstFor(element, octave){
  if (!element) return; const rect = element.getBoundingClientRect(), colors = { low:"#66d9c8",mid:"#b39cff",high:"#ff9fc7" }, count = state.reducedMotion ? 3 : 10;
  for (let i=0;i<count && state.particles.length<100;i++){ const angle=Math.random()*Math.PI*2,speed=1+Math.random()*3; state.particles.push({x:rect.left+rect.width/2,y:rect.top+rect.height/2,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-1,life:32+Math.random()*22,max:54,size:2+Math.random()*4,color:colors[octave]}); }
}
function drawEffects(){
  const ctx=els.canvas.getContext("2d"); ctx.clearRect(0,0,innerWidth,innerHeight); ctx.globalCompositeOperation="screen";
  state.particles=state.particles.filter((particle)=>{ particle.life--;particle.x+=particle.vx;particle.y+=particle.vy;particle.vy+=.025;particle.vx*=.98;ctx.globalAlpha=Math.max(0,particle.life/particle.max);ctx.fillStyle=particle.color;ctx.beginPath();ctx.arc(particle.x,particle.y,particle.size,0,Math.PI*2);ctx.fill();return particle.life>0; });
  ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";requestAnimationFrame(drawEffects);
}

els.songChoices.forEach((button) => button.addEventListener("click", () => { state.songId = button.dataset.song; syncChoices(); savePrefs(); }));
els.modeChoices.forEach((button) => button.addEventListener("click", () => { state.mode = button.dataset.mode; syncChoices(); savePrefs(); }));
els.speed.addEventListener("change", savePrefs); els.metronome.addEventListener("change", savePrefs);
els.volume.addEventListener("input", () => { els.volumeValue.value = `${els.volume.value}%`; audio.updateVolume(); savePrefs(); });
els.mute.addEventListener("click", () => setMuted(!state.muted)); els.mutePlay.addEventListener("click", () => setMuted(!state.muted));
els.start.addEventListener("click", startGame); els.homeButton.addEventListener("click", goHome); els.pauseHome.addEventListener("click", goHome); els.resultHome.addEventListener("click", goHome);
els.restart.addEventListener("click", () => resetState(true)); els.pauseRestart.addEventListener("click", () => resetState(true)); els.replay.addEventListener("click", () => resetState(true)); els.pause.addEventListener("click", togglePause); els.resume.addEventListener("click", resumeGame);
els.gate.addEventListener("pointerdown", (event) => { event.preventDefault(); unlockAudio(); });
window.addEventListener("keydown", (event) => {
  if (event.repeat || ["INPUT","SELECT","TEXTAREA"].includes(document.activeElement?.tagName)) return;
  const note = KEY_LOOKUP.get(event.key.toLowerCase()); if (!note || !els.play.classList.contains("active")) return;
  event.preventDefault(); handleNote(note);
});
window.addEventListener("resize", resizeCanvas);
document.addEventListener("visibilitychange", () => { if (document.hidden && state.active && !state.paused && !state.gated) togglePause(); });
setInterval(() => { if (!state.active || state.gated || state.paused || !state.startedAt) return; const elapsed = state.mode === "practice" ? performance.now() - state.startedAt : performance.now() - state.songStart; els.timer.textContent = formatTime(elapsed); }, 250);

loadPrefs(); state.speed = Number(els.speed.value); els.volumeValue.value = `${els.volume.value}%`; syncChoices(); setupKeyboard(); resizeCanvas(); drawEffects();
