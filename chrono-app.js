// Functional area: clock, camera, music, challenge, and ChronoTutor interactions.
(() => {
  const $ = id => document.getElementById(id);

  // Ambient Floating Magic Motes
  (function initMagicMotes() {
    const container = $('magicMotes');
    if (!container) return;
    for (let i = 0; i < 22; i++) {
      const m = document.createElement('span');
      m.className = 'mote';
      const size = (2 + Math.random() * 3).toFixed(1) + 'px';
      m.style.width = size;
      m.style.height = size;
      m.style.left = (Math.random() * 100).toFixed(1) + '%';
      m.style.animationDuration = (12 + Math.random() * 14).toFixed(1) + 's';
      m.style.animationDelay = (-Math.random() * 18).toFixed(1) + 's';
      container.appendChild(m);
    }
  })();

  // =========================================================
  // 1. STATE & CONSTANTS (v4.0 12-TET & Clock Specification)
  // =========================================================
  const ROMAN_NUMS = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  const ROMAN_1_12 = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  const ROMAN_EXPLAIN = {
    1: 'I = 1', 2: 'II = 1 + 1 = 2', 3: 'III = 1 + 1 + 1 = 3',
    4: 'IV = 5 − 1 = 4（減法規則）', 5: 'V = 5', 6: 'VI = 5 + 1 = 6',
    7: 'VII = 5 + 2 = 7', 8: 'VIII = 5 + 3 = 8', 9: 'IX = 10 − 1 = 9（減法規則）',
    10: 'X = 10', 11: 'XI = 10 + 1 = 11', 12: 'XII = 10 + 2 = 12'
  };

  const PITCH_NAMES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const PITCH_SOLFEGE = ['Do','Di','Re','Ri','Mi','Fa','Fi','Sol','Le','La','Te','Ti'];
  const KEY_NAMES   = ['C','C#/Db','D','Eb','E','F','F#/Gb','G','Ab','A','Bb','B'];
  const DUR_BEATS   = [4, 2, 1, 0.5, 0.25];
  const DUR_LABELS  = ['全音符 (4拍)', '二分音符 (2拍)', '四分音符 (1拍)', '八分音符 (0.5拍)', '十六分音符 (0.25拍)'];
  const DUR_SHORT   = ['全', '二', '四', '八', '十六'];

  const CHORD_DEFS = {
    major: [
      null,
      { deg: 'I',      semi: [0, 4, 7],       suffix: '' },
      { deg: 'ii',     semi: [2, 5, 9],       suffix: 'm' },
      { deg: 'iii',    semi: [4, 7, 11],      suffix: 'm' },
      { deg: 'IV',     semi: [5, 9, 12],      suffix: '' },
      { deg: 'V',      semi: [7, 11, 14],     suffix: '' },
      { deg: 'vi',     semi: [9, 12, 16],     suffix: 'm' },
      { deg: 'vii°',   semi: [11, 14, 17],    suffix: 'dim' },
      { deg: 'I(8va)', semi: [12, 16, 19],    suffix: '(8va)' },
      { deg: 'V7',     semi: [7, 11, 14, 17], suffix: '7' },
      { deg: 'Vsus4',  semi: [7, 12, 14],     suffix: 'sus4' },
      { deg: 'iv',     semi: [5, 8, 12],      suffix: 'm' },
      { deg: '休止',   semi: [],              suffix: '' }
    ],
    minor: [
      null,
      { deg: 'i',      semi: [0, 3, 7],       suffix: 'm' },
      { deg: 'ii°',    semi: [2, 5, 8],       suffix: 'dim' },
      { deg: 'III',    semi: [3, 7, 10],      suffix: '' },
      { deg: 'iv',     semi: [5, 8, 12],      suffix: 'm' },
      { deg: 'v',      semi: [7, 10, 14],     suffix: 'm' },
      { deg: 'VI',     semi: [8, 12, 15],     suffix: '' },
      { deg: 'VII',    semi: [10, 14, 17],    suffix: '' },
      { deg: 'i(8va)', semi: [12, 15, 19],    suffix: 'm(8va)' },
      { deg: 'V7',     semi: [7, 11, 14, 17], suffix: '7' },
      { deg: 'Vsus4',  semi: [7, 12, 14],     suffix: 'sus4' },
      { deg: 'IV',     semi: [5, 9, 12],      suffix: '' },
      { deg: '休止',   semi: [],              suffix: '' }
    ]
  };

  let state = {
    page: 'home',          // 'home' | 'clock' | 'music' | 'challenge' | 'sky'
    inputMode: 'mouse',    // 'camera' | 'mouse'
    mainMode: localStorage.getItem('chronoMainMode') === 'roman' ? 'roman' : 'arabic',
    audioMode: 'music',    // 'music' | 'voice'
    uiSfx: true,
    simpleMode: localStorage.getItem('chronoSimpleMode') === 'true',
    pitchDisplayMode: localStorage.getItem('chronoPitchDisplayMode') === 'solfege' ? 'solfege' : 'notes',
    challengeDifficulty: 'standard',
    challengeTimeLimit: 40,
    hour: 3.75,            // 0..12
    minute: 45,            // 0..59.99
    isPM: true,
    clutch: true,
    instrument: 'piano',
    octave: 4,
    scale: 'major',
    bpm: 100,
    sequence: [],
    currentQ: null,
    lastQIndex: -1,
    lastHourSlot: -1,
    lastMinTick: -1
  };

  window.__chronoGetMainMode = () => state.mainMode;

  // =========================================================
  // 2. WEB AUDIO POLYPHONIC SYNTH, ARPEGGIO ENGINE & WAV EXPORT
  // =========================================================
  let audioCtx = null;
  let activeArpGains = [];

  function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  window.__playArcaneUiChime = (type = 'page') => {
    if (!state.uiSfx) return;
    try {
      const ctx = getAudioCtx();
      const now = ctx.currentTime + 0.005;
      const notes = type === 'sweep'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'err'
          ? [330, 246.94]
          : [587.33, 880];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === 'err' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        gain.gain.setValueAtTime(0.0001, now + i * 0.05);
        gain.gain.linearRampToValueAtTime(type === 'err' ? 0.05 : 0.04, now + i * 0.05 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.24);
      });
    } catch (_) {}
  };

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function midiToNoteLabel(midi) {
    const name = PITCH_NAMES[((midi % 12) + 12) % 12];
    const oct = Math.floor(midi / 12) - 1;
    return `${name}${oct}`;
  }

  function scheduleVoice(ctx, dest, freq, startTime, duration, inst, gainScale = 1, trackLive = false) {
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'lowpass';
    if (inst === 'piano') {
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2;
      filter.frequency.setValueAtTime(2400, startTime);
      filter.frequency.exponentialRampToValueAtTime(750, startTime + Math.max(0.25, duration));
    } else if (inst === 'marimba') {
      osc.type = 'sine';
      osc2.type = 'triangle';
      osc2.frequency.value = freq * 4;
      filter.frequency.setValueAtTime(3200, startTime);
    } else {
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc2.frequency.value = freq;
      filter.frequency.setValueAtTime(1600, startTime);
      filter.frequency.exponentialRampToValueAtTime(420, startTime + Math.max(0.2, duration));
    }
    osc.frequency.value = freq;

    const peak = 0.24 * gainScale;
    const dur = Math.max(0.14, duration);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, startTime + Math.min(0.18, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    const g2 = ctx.createGain();
    g2.gain.value = inst === 'marimba' ? 0.12 : 0.22;

    osc.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + dur + 0.03);
    osc2.stop(startTime + dur + 0.03);

    if (trackLive) activeArpGains.push(gain);
  }

  function stopPreviousArpeggio() {
    if (!audioCtx || activeArpGains.length === 0) return;
    const now = audioCtx.currentTime;
    activeArpGains.forEach(g => {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      } catch (_) {}
    });
    activeArpGains = [];
  }

  function playMidis(midis, beats = 1) {
    if (!midis || midis.length === 0) return;
    const ctx = getAudioCtx();
    const secPerBeat = 60 / state.bpm;
    const dur = Math.min(2.2, Math.max(0.16, beats * secPerBeat));
    const scale = 1 / Math.sqrt(midis.length);
    const now = ctx.currentTime + 0.01;
    midis.forEach(m => scheduleVoice(ctx, ctx.destination, midiToFreq(m), now, dur, state.instrument, scale));
  }

  function buildChordArpeggioMidis(baseMidis) {
    if (!baseMidis || baseMidis.length === 0) return [];
    return baseMidis.length === 3 ? [...baseMidis, baseMidis[0] + 12] : [...baseMidis];
  }

  function playChordArpeggio(baseMidis, beats = 1, interruptPrev = true) {
    const arpMidis = buildChordArpeggioMidis(baseMidis);
    if (arpMidis.length === 0) return;
    const ctx = getAudioCtx();
    if (interruptPrev) stopPreviousArpeggio();

    const secPerBeat = 60 / state.bpm;
    const totalDur = Math.min(2.4, Math.max(0.32, beats * secPerBeat));
    const stepSec = Math.min(0.115, Math.max(0.065, (totalDur * 0.55) / arpMidis.length));
    const now = ctx.currentTime + 0.01;

    arpMidis.forEach((m, i) => {
      const startT = now + i * stepSec;
      const noteDur = Math.max(0.24, totalDur - i * stepSec * 0.45);
      scheduleVoice(ctx, ctx.destination, midiToFreq(m), startT, noteDur, state.instrument, 0.85, interruptPrev);
    });
  }

  function getHourSlot1to12() {
    let h = Math.round(state.hour) % 12;
    return h === 0 ? 12 : h;
  }

  function getMusicState() {
    const hSlot = getHourSlot1to12();
    const semiIdx = hSlot - 1;
    const mTick = Math.round(state.minute) % 60;
    const step = mTick % 5;
    const beats = DUR_BEATS[step];

    if (state.mainMode === 'arabic') {
      const midi = (state.octave + 1) * 12 + semiIdx;
      const name = PITCH_NAMES[semiIdx] + state.octave;
      return {
        mode: 'arabic',
        hSlot,
        mTick,
        step,
        beats,
        durLabel: DUR_LABELS[step],
        label: name,
        midis: [midi],
        summary: `${name} · ${DUR_SHORT[step]}分(${beats}拍)`
      };
    } else {
      const numIdx = Math.floor(mTick / 5);
      const chordNum = numIdx === 0 ? 12 : numIdx;
      const def = CHORD_DEFS[state.scale][chordNum];
      const rootBase = 60 + semiIdx;
      const midis = def.semi.map(s => rootBase + s);
      const arpMidis = buildChordArpeggioMidis(midis);
      const arpText = arpMidis.length ? arpMidis.map(midiToNoteLabel).join('→') : '休止';
      const keyLabel = KEY_NAMES[semiIdx] + (state.scale === 'major' ? '大調' : '小調');
      const chordRootName = def.semi.length ? PITCH_NAMES[(semiIdx + def.semi[0]) % 12] + def.suffix : 'Rest';
      return {
        mode: 'roman',
        hSlot,
        mTick,
        chordNum,
        step,
        beats,
        durLabel: DUR_LABELS[step],
        keyLabel,
        deg: def.deg,
        arpText,
        label: `${def.deg} (${chordRootName})`,
        midis,
        summary: `${keyLabel} · ${def.deg} 琵音[${arpText}] · ${DUR_SHORT[step]}分(${beats}拍)`
      };
    }
  }

  async function exportSequenceWav() {
    if (state.sequence.length === 0) {
      $('musicStatusNote').textContent = '目前尚無音符可匯出，請先按「＋ 記譜」收錄樂音。';
      return;
    }
    const secPerBeat = 60 / state.bpm;
    const totalDur = state.sequence.reduce((a, n) => a + n.beats * secPerBeat, 0) + 0.6;
    const sampleRate = 44100;
    const offline = new OfflineAudioContext(1, Math.ceil(totalDur * sampleRate), sampleRate);
    let t = 0.05;
    for (const item of state.sequence) {
      const dur = item.beats * secPerBeat;
      if (item.midis && item.midis.length) {
        if (item.isArpeggio || item.midis.length > 1) {
          const arpMidis = buildChordArpeggioMidis(item.midis);
          const stepSec = Math.min(0.115, Math.max(0.065, (dur * 0.55) / arpMidis.length));
          arpMidis.forEach((m, i) => {
            const startT = t + i * stepSec;
            const noteDur = Math.max(0.22, dur - i * stepSec * 0.45);
            scheduleVoice(offline, offline.destination, midiToFreq(m), startT, noteDur, state.instrument, 0.85);
          });
        } else {
          item.midis.forEach(m => scheduleVoice(offline, offline.destination, midiToFreq(m), t, Math.max(0.14, dur * 0.95), state.instrument, 1));
        }
      }
      t += dur;
    }
    const buf = await offline.startRendering();
    const pcm = buf.getChannelData(0);
    const wavBytes = encodeWav(pcm, sampleRate);
    if (totalDur > 20 && typeof unlockAch === 'function') unlockAch('music_master');
    const blob = new Blob([wavBytes], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ChronoTune_${state.mainMode}_${Date.now()}.wav`;
    a.click();
    $('musicStatusNote').textContent = `✅ 已匯出 WAV 音檔（共 ${state.sequence.length} 個樂音）。`;
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function encodeWav(samples, sampleRate) {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, samples.length * 2, true);
    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      let s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
    return buffer;
  }

  // =========================================================
  // 3. VOICE TIME READOUT (Hour >1s dwell / Minute realtime)
  // =========================================================
  let hourDwellTimer = null;
  let hourDwellRaf = null;
  let hourDwellStart = 0;
  let minDebounceTimer = null;
  let speakDelayTimer = null;
  let speechBubbleTimer = null;
  let lastSpokenMin = -1;
  let lastMinSpeakAt = 0;
  let selectedZhVoice = null;
  let speechUnlocked = false;
  window._currentUtterance = null;

  function loadZhVoices() {
    const statusEl = $('voiceStatusText');
    if (!('speechSynthesis' in window)) {
      if (statusEl) statusEl.textContent = '⚠️ 此瀏覽器不支援語音合成，將以提示音與字幕顯示';
      return;
    }
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) {
      if (statusEl) statusEl.textContent = '語音引擎：使用系統預設中文 (zh-TW)';
      return;
    }
    const preferred = ['HsiaoChen', 'Yating', 'Mei-Jia', 'Google 國語', 'HanHan', 'Zhiwei'];
    selectedZhVoice =
      voices.find(v => /zh[-_]TW/i.test(v.lang) && preferred.some(p => v.name.includes(p))) ||
      voices.find(v => /zh[-_]TW/i.test(v.lang)) ||
      voices.find(v => /^zh/i.test(v.lang)) ||
      null;

    if (statusEl) {
      statusEl.textContent = selectedZhVoice
        ? `✅ 語音：${selectedZhVoice.name}`
        : '⚠️ 未偵測到中文語音包，將以 zh-TW 預設發聲';
    }
  }

  if ('speechSynthesis' in window) {
    loadZhVoices();
    window.speechSynthesis.onvoiceschanged = loadZhVoices;
  }

  function unlockSpeechAndAudio() {
    try { getAudioCtx(); } catch (_) {}
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.resume();
      if (!speechUnlocked) {
        const silent = new SpeechSynthesisUtterance('');
        silent.volume = 0;
        silent.lang = 'zh-TW';
        window.speechSynthesis.speak(silent);
        speechUnlocked = true;
      }
      if (!selectedZhVoice) loadZhVoices();
    } catch (_) {}
  }

  function playSoftChime() {
    try {
      const ctx = getAudioCtx();
      const now = ctx.currentTime + 0.005;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.09);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (_) {}
  }

  function showSpeechBubble(text) {
    const el = $('speechBubble');
    el.textContent = `🗣️ 語音報讀：「${text}」`;
    el.classList.remove('hidden', 'pop');
    void el.offsetWidth;
    el.classList.add('pop');
    clearTimeout(speechBubbleTimer);
    speechBubbleTimer = setTimeout(() => el.classList.remove('pop'), 260);
  }

  function speakZh(text, forceCancel = true) {
    playSoftChime();
    showSpeechBubble(text);
    if (!('speechSynthesis' in window)) return;

    clearTimeout(speakDelayTimer);
    try { window.speechSynthesis.resume(); } catch (_) {}

    const doSpeak = () => {
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'zh-TW';
        if (selectedZhVoice) u.voice = selectedZhVoice;
        u.volume = 1;
        u.rate = 1.05;
        u.pitch = 1;
        window._currentUtterance = u;
        u.onend = () => { if (window._currentUtterance === u) window._currentUtterance = null; };
        u.onerror = () => { if (window._currentUtterance === u) window._currentUtterance = null; };
        window.speechSynthesis.speak(u);
      } catch (_) {}
    };

    if (forceCancel && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
      speakDelayTimer = setTimeout(doSpeak, 65);
    } else {
      doSpeak();
    }
  }

  function clearHourDwell() {
    clearTimeout(hourDwellTimer);
    if (hourDwellRaf) cancelAnimationFrame(hourDwellRaf);
    hourDwellRaf = null;
    $('dwellBadge').classList.remove('show');
    $('dwellBarWrap').classList.add('hidden');
    $('dwellLiveWrap').classList.add('hidden');
    $('dwellBarFill').style.width = '0%';
  }

  function triggerHandAudio(whichHand) {
    const mInfo = getMusicState();

    if (state.audioMode === 'music') {
      if (whichHand === 'hour') {
        if (mInfo.hSlot !== state.lastHourSlot) {
          state.lastHourSlot = mInfo.hSlot;
          if (state.mainMode === 'arabic') {
            playMidis(mInfo.midis, 1);
          } else {
            const rootBase = 60 + (mInfo.hSlot - 1);
            const tonic = CHORD_DEFS[state.scale][1].semi.map(s => rootBase + s);
            playChordArpeggio(tonic, 1.2, true);
          }
        }
      } else if (whichHand === 'minute') {
        if (mInfo.mTick !== state.lastMinTick) {
          state.lastMinTick = mInfo.mTick;
          if (state.mainMode === 'arabic') {
            playMidis(mInfo.midis, mInfo.beats);
          } else {
            playChordArpeggio(mInfo.midis, mInfo.beats, true);
          }
        }
      }
    } else {
      if (whichHand === 'hour') {
        clearHourDwell();
        hourDwellStart = performance.now();
        $('dwellLiveWrap').classList.remove('hidden');
        $('dwellBadge').classList.add('show');
        $('dwellBarWrap').classList.remove('hidden');

        const tickBar = () => {
          const pct = Math.min(100, ((performance.now() - hourDwellStart) / 1000) * 100);
          $('dwellBarFill').style.width = pct + '%';
          if (pct < 100 && state.audioMode === 'voice') {
            hourDwellRaf = requestAnimationFrame(tickBar);
          }
        };
        hourDwellRaf = requestAnimationFrame(tickBar);

        hourDwellTimer = setTimeout(() => {
          clearHourDwell();
          if (state.audioMode !== 'voice') return;
          const h = Math.floor(state.hour) % 12 || 12;
          const period = state.isPM ? '下午' : '上午';
          speakZh(`現在是${period}${h}點`, true);
        }, 1000);
      } else if (whichHand === 'minute') {
        const m = Math.round(state.minute) % 60;
        if (m === lastSpokenMin) return;
        clearTimeout(minDebounceTimer);

        const now = performance.now();
        const isBusy = ('speechSynthesis' in window) && (window.speechSynthesis.speaking || window.speechSynthesis.pending);
        if (!isBusy && now - lastMinSpeakAt > 260) {
          lastSpokenMin = m;
          lastMinSpeakAt = now;
          speakZh(m === 0 ? '整點' : `${m}分`, false);
        } else {
          minDebounceTimer = setTimeout(() => {
            if (state.audioMode !== 'voice') return;
            const curM = Math.round(state.minute) % 60;
            lastSpokenMin = curM;
            lastMinSpeakAt = performance.now();
            speakZh(curM === 0 ? '整點' : `${curM}分`, true);
          }, 180);
        }
      }
    }
  }

  // =========================================================
  // 4. CLOCK SVG STATIC ELEMENTS (Ticks, Numerals, Angle Disc)
  // =========================================================
  function initClockSvg() {
    const ticksG = $('clockTicks');
    const numsG = $('clockNumerals');
    const hintsG = $('clockMusicHints');
    const discTicks = $('angleDiscTicks');
    const discLabels = $('angleDiscLabels');

    for (let i = 0; i < 60; i++) {
      const a = (i * 6 - 90) * Math.PI / 180;
      const isMajor = i % 5 === 0;
      const r1 = isMajor ? 161 : 169;
      const r2 = 176;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', 200 + Math.cos(a) * r1);
      l.setAttribute('y1', 200 + Math.sin(a) * r1);
      l.setAttribute('x2', 200 + Math.cos(a) * r2);
      l.setAttribute('y2', 200 + Math.sin(a) * r2);
      l.setAttribute('stroke', isMajor ? '#102c43' : '#94a3b8');
      l.setAttribute('stroke-width', isMajor ? '2.8' : '1.3');
      ticksG.appendChild(l);

      const dr1 = isMajor ? 49 : 52;
      const dr2 = 55.5;
      const dl = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      dl.setAttribute('x1', 200 + Math.cos(a) * dr1);
      dl.setAttribute('y1', 200 + Math.sin(a) * dr1);
      dl.setAttribute('x2', 200 + Math.cos(a) * dr2);
      dl.setAttribute('y2', 200 + Math.sin(a) * dr2);
      dl.setAttribute('stroke', isMajor ? '#102c43' : '#94a3b8');
      dl.setAttribute('stroke-width', isMajor ? '1.6' : '0.8');
      discTicks.appendChild(dl);
    }

    for (let i = 0; i < 12; i++) {
      const a = (i * 30 - 90) * Math.PI / 180;
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', 200 + Math.cos(a) * 144);
      t.setAttribute('y', 200 + Math.sin(a) * 144 + 6);
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('font-size', '19');
      t.setAttribute('font-weight', '800');
      t.setAttribute('font-family', 'Cinzel, Noto Serif TC, serif');
      t.setAttribute('fill', '#102c43');
      numsG.appendChild(t);

      const h = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      h.setAttribute('x', 200 + Math.cos(a) * 183);
      h.setAttribute('y', 200 + Math.sin(a) * 183 + 3.5);
      h.setAttribute('text-anchor', 'middle');
      h.setAttribute('font-size', '9.5');
      h.setAttribute('font-weight', '800');
      h.setAttribute('fill', '#1d8a86');
      hintsG.appendChild(h);

      const dt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      dt.setAttribute('x', 200 + Math.cos(a) * 39);
      dt.setAttribute('y', 200 + Math.sin(a) * 39 + 3);
      dt.setAttribute('text-anchor', 'middle');
      dt.setAttribute('font-size', '8.2');
      dt.setAttribute('font-weight', '800');
      dt.setAttribute('fill', '#1e3a5f');
      dt.textContent = `${i * 30}°`;
      discLabels.appendChild(dt);
    }
  }

  // Subtle ambient background tone following clock hour (no old 6-scene DOM dependency)
  function updateAmbientBackdrop() {
    const h24 = (state.hour % 12) + (state.isPM ? 12 : 0);
    if (h24 < 4.5 || h24 >= 19.5) {
      document.body.style.background = 'radial-gradient(ellipse at 50% -8%, rgba(207,169,96,0.22), transparent 52%), linear-gradient(155deg, #070b13 0%, #0f1928 52%, #080f1a 100%)';
    } else if (h24 < 6.5) {
      document.body.style.background = 'radial-gradient(ellipse at 50% -8%, rgba(235,168,112,0.24), transparent 52%), linear-gradient(155deg, #13192b 0%, #26253b 52%, #131724 100%)';
    } else if (h24 < 16.5) {
      document.body.style.background = 'radial-gradient(ellipse at 50% -8%, rgba(218,185,112,0.24), transparent 52%), linear-gradient(155deg, #0c1522 0%, #17273b 52%, #0c1522 100%)';
    } else {
      document.body.style.background = 'radial-gradient(ellipse at 50% -8%, rgba(224,132,96,0.24), transparent 52%), linear-gradient(155deg, #121526 0%, #262238 52%, #101422 100%)';
    }
  }

  // =========================================================
  // 5. MAIN RENDER & UI SYNC
  // =========================================================
  function updateAll() {
    const hAngle = (state.hour % 12) * 30;
    const mAngle = (state.minute % 60) * 6;

    $('hourHandGroup').setAttribute('transform', `rotate(${hAngle} 200 200)`);
    $('minuteHandGroup').setAttribute('transform', `rotate(${mAngle} 200 200)`);

    const hr = (hAngle - 90) * Math.PI / 180;
    const mr = (mAngle - 90) * Math.PI / 180;
    $('hourHit').setAttribute('x2', 200 + Math.cos(hr) * 105);
    $('hourHit').setAttribute('y2', 200 + Math.sin(hr) * 105);
    $('minuteHit').setAttribute('x2', 200 + Math.cos(mr) * 150);
    $('minuteHit').setAttribute('y2', 200 + Math.sin(mr) * 150);

    const hFloor = Math.floor(state.hour) % 12;
    const idealHAngle = (hFloor * 30 + (state.minute % 60) * 0.5) % 360;
    const diff = Math.abs(((hAngle - idealHAngle + 540) % 360) - 180);
    if (!state.clutch && diff > 4) {
      const ir = (idealHAngle - 90) * Math.PI / 180;
      $('magneticGuide').setAttribute('x2', 200 + Math.cos(ir) * 98);
      $('magneticGuide').setAttribute('y2', 200 + Math.sin(ir) * 98);
      $('magneticGuide').setAttribute('opacity', '0.9');
    } else {
      $('magneticGuide').setAttribute('opacity', '0');
    }

    updateChallengeAnswerGuide();

    const numNodes = $('clockNumerals').children;
    const hintNodes = $('clockMusicHints').children;
    for (let i = 0; i < 12; i++) {
      numNodes[i].textContent = state.mainMode === 'roman' ? ROMAN_NUMS[i] : (i === 0 ? '12' : String(i));
      const slot = i === 0 ? 12 : i;
      if (state.audioMode === 'music') {
        hintNodes[i].textContent = state.mainMode === 'arabic'
          ? PITCH_NAMES[slot - 1]
          : CHORD_DEFS[state.scale][slot].deg;
        hintNodes[i].setAttribute('opacity', '0.9');
      } else {
        hintNodes[i].setAttribute('opacity', '0');
      }
    }

    const dispH = Math.floor(state.hour) % 12 || 12;
    const dispM = Math.round(state.minute) % 60;
    $('digitalTime').textContent = `${String(dispH).padStart(2,'0')}:${String(dispM).padStart(2,'0')}`;
    $('spokenTime').textContent = `${state.isPM ? '下午' : '上午'}${dispH}點${dispM === 0 ? '整' : dispM + '分'}`;
    $('btnAmPm').textContent = state.isPM ? 'PM 下午' : 'AM 上午';

    const mInfo = getMusicState();
    const pitchLabel = getDisplayPitchLabel(mInfo);
    $('chipHourAngle').textContent = `🔴 時針：${hAngle.toFixed(1)}°`;
    $('chipMinAngle').textContent  = `🔵 分針：${mAngle.toFixed(0)}°`;
    const pitchSummary = getDisplayMusicSummary(mInfo);
    $('chipMusicNow').textContent  = `🎵 ${pitchSummary}`;
    const angleDiff = Math.abs(((hAngle - mAngle + 540) % 360) - 180);
    $('angleReadout').textContent = `${angleDiff.toFixed(0)}°`;
    $('angleReadout').classList.toggle('hidden', !$('toggleAngleDisplay').checked);
    $('liveFeedbackChip').textContent = state.audioMode === 'music'
      ? `🎵 ${pitchSummary}`
      : `🗣️ 語音讀報模式（時針停1秒／分針即時）`;

    if (state.mainMode === 'arabic') {
      $('exploreTitle').textContent = state.simpleMode ? '🔢 時針選聲音・分針選拍長' : '🔢 阿拉伯模式：12-TET 單音旋律 × 5 格拍長';
      $('exploreInfo').textContent = state.simpleMode
        ? `紅色時針選 ${pitchLabel}；藍色分針選 ${mInfo.durLabel}。`
        : `時針指向 ${mInfo.hSlot} → 音高 ${pitchLabel}；分針落在 +${mInfo.step} 格 → ${mInfo.durLabel}。`;
      $('romanLensBox').classList.add('hidden');
      $('octaveWrap').classList.remove('hidden');
      $('scaleWrap').classList.add('hidden');
    } else {
      $('exploreTitle').textContent = state.simpleMode ? '🏛️ 羅馬模式：時針選調・分針選和弦' : '🏛️ 羅馬模式：12-TET 調性 × 順階和弦分散琶音';
      $('exploreInfo').textContent = state.simpleMode
        ? `時針選 ${mInfo.keyLabel}；分針選 ${mInfo.label}，聽聽和弦的聲音。`
        : `時針選調：${mInfo.keyLabel}（${ROMAN_1_12[mInfo.hSlot-1]}）；分針在 ${mInfo.chordNum} (+${mInfo.step}格) → ${mInfo.label} 音階分散琶音 [${mInfo.arpText}]，${mInfo.durLabel}。`;
      $('romanLensBox').classList.remove('hidden');
      $('octaveWrap').classList.add('hidden');
      $('scaleWrap').classList.remove('hidden');
      $('romanLensText').textContent = $('chkRomanLens').checked
        ? `時針目前指向 ${ROMAN_1_12[dispH - 1]}：${ROMAN_EXPLAIN[dispH]}`
        : `時針目前指向 ${ROMAN_1_12[dispH - 1]}`;
    }

    $('btnClutch').textContent = state.clutch ? '🔗 連動開關：分針帶動時針 (12:1)' : '🔓 連動開關：分開自由轉';
    $('brandTagline').textContent = state.simpleMode
      ? '古典魔法星象儀 × 鏡頭教具 × 音樂與節奏'
      : '古典魔法星象儀 × 色彩鏡頭辨識實體教具 × 十二平均律 12-TET';
    $('camSensLabel').textContent = state.simpleMode ? '顏色辨識調整' : '色塊靈敏度';
    updateAmbientBackdrop();
  }

  function updateChallengeAnswerGuide() {
    const group = $('challengeAnswerGuide');
    const question = state.page === 'challenge' && challengeRunning ? state.currentQ : null;
    if (!question) {
      group.classList.add('hidden');
      return;
    }

    const hour = question.type === 'time' ? question.h : question.hSlot;
    const minute = question.type === 'time'
      ? question.m
      : question.type === 'chord'
        ? (question.chordNum % 12) * 5 + question.step
        : question.step;
    const setTarget = (lineId, targetId, angle, radius) => {
      const radians = (angle % 360) * Math.PI / 180;
      const x = 200 + Math.sin(radians) * radius;
      const y = 200 - Math.cos(radians) * radius;
      $(lineId).setAttribute('x2', String(x));
      $(lineId).setAttribute('y2', String(y));
      $(targetId).setAttribute('cx', String(x));
      $(targetId).setAttribute('cy', String(y));
    };

    setTarget('challengeHourGuide', 'challengeHourTarget', (hour % 12) * 30, 92);
    setTarget('challengeMinuteGuide', 'challengeMinuteTarget', minute * 6, 150);
    group.classList.remove('hidden');
  }

  function getDisplayPitchLabel(mInfo) {
    if (state.pitchDisplayMode === 'solfege' && mInfo.mode === 'arabic') {
      return `${PITCH_SOLFEGE[mInfo.hSlot - 1]}${state.octave}／${mInfo.hSlot}`;
    }
    return mInfo.label;
  }

  function getDisplayMusicSummary(mInfo) {
    if (state.pitchDisplayMode === 'solfege' && mInfo.mode === 'arabic') {
      return `${getDisplayPitchLabel(mInfo)} · ${mInfo.durLabel}`;
    }
    return mInfo.summary;
  }

  // =========================================================
  // 6. SVG 5-LINE TREBLE STAFF RENDERER (Music Workshop Only)
  // =========================================================
  function renderStaff(activeIdx = -1) {
    const svg = $('staffSvg');
    const w = Math.max(430, 75 + state.sequence.length * 48);
    svg.setAttribute('width', w);
    svg.setAttribute('viewBox', `0 0 ${w} 122`);

    let html = '';
    for (let i = 0; i < 5; i++) {
      const y = 32 + i * 10;
      html += `<line x1="12" y1="${y}" x2="${w - 12}" y2="${y}" stroke="#64748b" stroke-width="1.2"/>`;
    }
    html += `<text x="18" y="72" font-size="48" fill="#102c43">𝄞</text>`;

    state.sequence.forEach((item, idx) => {
      const x = 76 + idx * 46;
      const isActive = idx === activeIdx;
      const noteColor = isActive ? '#c98a1e' : '#102c43';
      const staffLabel = item.mode === 'arabic'
        ? (state.pitchDisplayMode === 'solfege' ? `${PITCH_SOLFEGE[item.hSlot - 1]}${item.octave}／${item.hSlot}` : item.label)
        : item.label;
      html += `<g class="staff-note-hit" data-note-index="${idx}" tabindex="0" role="button" aria-label="刪除第 ${idx + 1} 個音符：${staffLabel}">`;
      html += `<title>點擊或按 Enter 刪除此音符</title>`;
      html += `<rect x="${x-18}" y="14" width="36" height="106" rx="8" fill="transparent"/>`;
      if (isActive) {
        html += `<rect x="${x-18}" y="14" width="36" height="104" rx="8" fill="rgba(235, 198, 114, 0.28)" stroke="#d4a03e" stroke-width="1.2"/>`;
      }
      const midis = item.midis && item.midis.length ? item.midis : [];
      if (midis.length === 0) {
        html += `<text class="staff-note-visible" x="${x}" y="58" font-size="18" text-anchor="middle" fill="#64748b">𝄽</text>`;
      } else {
        midis.forEach(m => {
          const y = Math.max(18, Math.min(92, 82 - (m - 60) * 2.8));
          const isSharp = [1,3,6,8,10].includes(m % 12);
          const isHollow = item.beats >= 2;
          if (m <= 61) html += `<line x1="${x-9}" y1="82" x2="${x+9}" y2="82" stroke="#64748b" stroke-width="1.2"/>`;
          if (isSharp) html += `<text x="${x-14}" y="${y+4}" font-size="12" font-weight="800" fill="#e53935">#</text>`;
          html += `<ellipse class="staff-note-visible" cx="${x}" cy="${y}" rx="6" ry="4.5" fill="${isHollow ? '#fff' : noteColor}" stroke="${noteColor}" stroke-width="1.8"/>`;
          if (item.beats < 4) {
            html += `<line x1="${x+5.5}" y1="${y}" x2="${x+5.5}" y2="${y-24}" stroke="${noteColor}" stroke-width="1.6"/>`;
          }
        });
      }
      html += `<text x="${x}" y="106" font-size="9.5" font-weight="800" text-anchor="middle" fill="#1d8a86">${staffLabel}</text>`;
      html += `<text x="${x}" y="118" font-size="8.5" text-anchor="middle" fill="#64748b">${item.beats}拍</text>`;
      html += `</g>`;
    });

    svg.innerHTML = html;
    $('noteChips').innerHTML = state.sequence.map((n, i) => {
      const label = n.mode === 'arabic' && state.pitchDisplayMode === 'solfege'
        ? `${PITCH_SOLFEGE[n.hSlot - 1]}${n.octave}／${n.hSlot}`
        : n.label;
      return `<span class="note-pill ${i === activeIdx ? 'playing' : ''}">${i+1}. ${label}${n.isArpeggio ? '琵音' : ''} (${n.beats}拍)</span>`;
    }
    ).join('');
  }

  $('staffSvg').addEventListener('click', event => {
    const note = event.target.closest('[data-note-index]');
    if (note) removeStaffNote(Number(note.dataset.noteIndex));
  });
  $('staffSvg').addEventListener('keydown', event => {
    const note = event.target.closest('[data-note-index]');
    if (note && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      removeStaffNote(Number(note.dataset.noteIndex));
    }
  });
  function removeStaffNote(index) {
    if (!Number.isInteger(index) || index < 0 || index >= state.sequence.length) return;
    clearPlayTimers();
    const [removed] = state.sequence.splice(index, 1);
    renderStaff();
    const removedLabel = removed.mode === 'arabic' && state.pitchDisplayMode === 'solfege'
      ? `${PITCH_SOLFEGE[removed.hSlot - 1]}${removed.octave}／${removed.hSlot}`
      : removed.label;
    $('musicStatusNote').textContent = `已刪除「${removedLabel}」音符。`;
  }

  // =========================================================
  // 7. DRAWER & INPUT MODE CONTROLLERS
  // =========================================================
  function closeAllDrawers() {
    $('toolsDrawer').classList.add('hidden');
    $('musicDrawer').classList.add('hidden');
    $('btnToggleToolsDrawer').setAttribute('aria-expanded', 'false');
    $('btnToggleMusicDrawer').setAttribute('aria-expanded', 'false');
    $('mainWorkspaceGrid').classList.remove('drawer-open');
  }

  function toggleDrawer(id) {
    const target = $(id);
    const willOpen = target.classList.contains('hidden');
    closeAllDrawers();
    if (willOpen) {
      target.classList.remove('hidden');
      $('mainWorkspaceGrid').classList.add('drawer-open');
      if (id === 'toolsDrawer') $('btnToggleToolsDrawer').setAttribute('aria-expanded', 'true');
      if (id === 'musicDrawer') $('btnToggleMusicDrawer').setAttribute('aria-expanded', 'true');
      positionDrawerBelowButton(id);
    }
  }

  function positionDrawerBelowButton(id) {
    const drawer = $(id);
    const button = $(id === 'musicDrawer' ? 'btnToggleMusicDrawer' : 'btnToggleToolsDrawer');
    const workspace = $('mainWorkspaceGrid');
    const workspaceRect = workspace.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const drawerWidth = drawer.getBoundingClientRect().width;
    const rightAlignedLeft = document.documentElement.clientWidth - 12 - workspaceRect.left - drawerWidth;
    const left = Math.max(8, Math.min(
      rightAlignedLeft,
      workspaceRect.width - drawerWidth - 8
    ));
    drawer.style.left = `${left}px`;
    drawer.style.right = 'auto';
    drawer.style.top = `${buttonRect.bottom - workspaceRect.top + 8}px`;
    drawer.style.maxHeight = `${Math.max(120, window.innerHeight - buttonRect.bottom - 16)}px`;
  }

  window.addEventListener('resize', () => {
    const openDrawer = ['toolsDrawer', 'musicDrawer'].find(id => !$(id).classList.contains('hidden'));
    if (openDrawer) positionDrawerBelowButton(openDrawer);
  });

  function setInputMode(mode) {
    state.inputMode = mode;
    const isCam = mode === 'camera';
    $('cameraPanel').classList.toggle('hidden', !isCam);
    $('clockCard').classList.toggle('hidden', isCam);
    $('btnUseCameraMode').setAttribute('aria-pressed', String(isCam));
    $('btnUseMouseMode').setAttribute('aria-pressed', String(!isCam));
    $('btnUseCameraMode').classList.toggle('teal-active', isCam);
    $('btnUseMouseMode').classList.toggle('teal-active', !isCam);
    if (isCam) {
      if ($('toolsDrawer').classList.contains('hidden')) toggleDrawer('toolsDrawer');
      else positionDrawerBelowButton('toolsDrawer');
    }
  }

  // =========================================================
  // 8. CHALLENGE MODE (Start -> 40s Countdown -> Random -> 7-Streak)
  // =========================================================
  const ALL_QUESTIONS = [
    { mode: 'arabic', type: 'time',  h: 4.5,  m: 30, text: '請轉出「下午 4 點 30 分」，並確認下方時間顯示為 04:30。' },
    { mode: 'arabic', type: 'time',  h: 9.25, m: 15, text: '請轉出「9 點 15 分」，注意時針要稍微超過 9 一點點喔！' },
    { mode: 'arabic', type: 'time',  h: 6.0,  m: 0,  text: '請轉出「6 點整」，並確認下方時間顯示為 06:00。' },
    { mode: 'arabic', type: 'time',  h: 3.0,  m: 0,  text: '請轉出「3 點整」，並確認下方時間顯示為 03:00。' },
    { mode: 'arabic', type: 'time',  h: 7.75, m: 45, text: '請轉出「7 點 45 分」，注意時針接近 8 的位置。' },
    { mode: 'arabic', type: 'music', hSlot: 8, step: 2, text: '【12-TET 音樂題】請轉出「G（數字 8）」的「四分音符（1 拍，數字往右 +2 格）」。' },
    { mode: 'arabic', type: 'music', hSlot: 1, step: 0, text: '【12-TET 音樂題】請轉出「C（數字 1）」的「全音符（4 拍，分針指在任一數字正上方）」。' },
    { mode: 'arabic', type: 'music', hSlot: 5, step: 1, text: '【12-TET 音樂題】請轉出「E（數字 5）」的「二分音符（2 拍，數字往右 +1 格）」。' },
    { mode: 'roman',  type: 'time',  h: 9.25, m: 15, explain: 'IX = 10 − 1 = 9', text: '鐘樓時間為「IX 點 15 分」，請用指針轉出正確位置！' },
    { mode: 'roman',  type: 'time',  h: 4.5,  m: 30, explain: 'IV = 5 − 1 = 4',  text: '古董鐘顯示「IV 點 30 分」，請轉出正確的時針與分針位置！' },
    { mode: 'roman',  type: 'time',  h: 11.0, m: 0,  explain: 'XI = 10 + 1 = 11', text: '請轉出「XI 點整」的鐘面位置。' },
    { mode: 'roman',  type: 'chord', hSlot: 3, chordNum: 5, step: 1, text: '【12-TET 琵音題】在「D 大調（時針 III）」轉出「V 級屬和弦（數字 5）」的「二分音符分散琶音（+1 格，2 拍）」。' },
    { mode: 'roman',  type: 'chord', hSlot: 1, chordNum: 4, step: 0, text: '【12-TET 琵音題】在「C 大調（時針 I）」轉出「IV 級下屬和弦（數字 4）」的「全音符分散琶音（+0 格，4 拍）」。' }
  ];
  const BASIC_TIME_QUESTIONS = [
    { h: 1, m: 0 },
    { h: 3.5, m: 30 },
    { h: 6, m: 0 },
    { h: 9.5, m: 30 }
  ];
  const challengeTargetCount = () => state.challengeDifficulty === 'hard' ? 7 : state.challengeDifficulty === 'entry' ? 3 : 5;
  const challengeUsesStreak = () => state.challengeDifficulty === 'hard';

  let challengeRunning = false;
  let challengeStreak = 0;
  let challengeCorrect = 0;
  let challengeAttempts = 0;
  let challengeStartTime = 0;
  let challengeMistakes = {};
  let challengeSeconds = 40;
  let challengeTimerId = null;
  let challengeAnswerLocked = false;
  let challengeAdvanceId = null;

  function stopChallengeAll() {
    if (challengeTimerId) { clearInterval(challengeTimerId); challengeTimerId = null; }
    if (challengeAdvanceId) { clearTimeout(challengeAdvanceId); challengeAdvanceId = null; }
    challengeRunning = false;
    challengeAnswerLocked = false;
    resetSteadyProgress();
    updateChallengeAnswerGuide();
  }

  function challengeScoreText() {
    return challengeUsesStreak()
      ? `連續答對：${challengeStreak} / ${challengeTargetCount()}`
      : `累計答對：${challengeCorrect} / ${challengeTargetCount()}`;
  }

  function challengeMistakeType(q) {
    if (q.mode === 'roman' && q.type === 'time') return '羅馬數字讀時';
    if (q.type === 'time') return '分針刻度與時間';
    if (q.type === 'chord') return '羅馬和弦級數';
    return '音高與拍長';
  }

  function challengeCorrectAnswer(q) {
    if (q.type === 'time') {
      const h = Math.floor(q.h) % 12 || 12;
      const m = Math.round(q.m) % 60;
      return `正確時間是 ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}。${q.explain ? ` ${q.explain}` : ''}`;
    }
    const hand = q.mode === 'roman' ? ROMAN_1_12[q.hSlot - 1] : PITCH_NAMES[q.hSlot - 1];
    const extra = q.type === 'chord' ? `，分針選 ${q.chordNum} 級和弦` : '';
    return `正確設定：時針對準 ${hand}${extra}，分針選 ${DUR_LABELS[q.step]}。`;
  }

  function showChallengeStartScreen(won = false) {
    stopChallengeAll();
    $('challengePlayHud').classList.add('hidden');
    $('challengeStartOverlay').classList.remove('hidden');
    const results = $('challengeResultCard');
    if (won) {
      const target = challengeTargetCount();
      const elapsed = Math.max(0, Math.round((performance.now() - challengeStartTime) / 1000));
      const topMistake = Object.entries(challengeMistakes).sort((a, b) => b[1] - a[1])[0];
      const accuracy = challengeAttempts ? Math.round(challengeCorrect / challengeAttempts * 100) : 100;
      const mistakeText = topMistake ? `${topMistake[0]}（${topMistake[1]} 次）` : '本次沒有答錯，太棒了！';
      results.innerHTML = `<strong>🎉 通關結算</strong><br>作答時間：${Math.floor(elapsed / 60)} 分 ${elapsed % 60} 秒<br>答對率：${accuracy}%（${challengeCorrect} / ${challengeAttempts} 題）<br>最常混淆：${mistakeText}`;
      results.classList.remove('hidden');
      $('challengeStartTitle').textContent = '🎉 挑戰通關！';
      $('challengeStartDesc').textContent = `你已達成${challengeUsesStreak() ? '連續答對' : '累計答對'} ${target} 題，做得很好！`;
      $('btnStartChallenge').textContent = '▶ 再挑戰一次';
    } else {
      results.classList.add('hidden');
      $('challengeStartTitle').textContent = '問題挑戰場';
      $('challengeStartDesc').textContent = '困難：連續答對 7 題；標準：累計答對 5 題；入門：累計答對 3 題。限時可選 40 秒、60 秒或不限時。';
      $('btnStartChallenge').textContent = '▶ 開始答題';
    }
  }

  function updateChallengeTimerVisual() {
    const tEl = $('challengeTimer');
    const fill = $('challengeTimerFill');
    tEl.textContent = String(challengeSeconds);
    fill.style.width = Math.max(0, challengeSeconds / state.challengeTimeLimit * 100) + '%';
    tEl.classList.toggle('warn', challengeSeconds <= Math.min(15, state.challengeTimeLimit * .375) && challengeSeconds > 8);
    tEl.classList.toggle('urgent', challengeSeconds <= 8);
    fill.style.background = challengeSeconds <= 8
      ? 'linear-gradient(90deg, #dc2626, #f97316)'
      : challengeSeconds <= 15
        ? 'linear-gradient(90deg, #d97706, #eab308)'
        : 'linear-gradient(90deg, #2a948f, #d6a64d)';
  }

  function startChallengeTimer() {
    if (challengeTimerId) clearInterval(challengeTimerId);
    challengeTimerId = null;
    const unlimited = state.challengeTimeLimit === 0;
    $('challengePlayHud').classList.toggle('no-timer', unlimited);
    $('challengeTimerLabel').textContent = unlimited ? '⏳ 不限時' : '⏳ 本題剩餘時間';
    if (unlimited) {
      challengeSeconds = 0;
      $('challengeTimer').textContent = '∞';
      return;
    }
    challengeSeconds = state.challengeTimeLimit;
    updateChallengeTimerVisual();
    challengeTimerId = setInterval(() => {
      if (!challengeRunning || challengeAnswerLocked || state.page !== 'challenge') return;
      challengeSeconds--;
      updateChallengeTimerVisual();
      if (challengeSeconds <= 0) {
        clearInterval(challengeTimerId);
        challengeTimerId = null;
        recordChallengeAnswer(false, '⏰ 時間到！', true);
      }
    }, 1000);
  }

  function startChallengeRun() {
    unlockSpeechAndAudio();
    if (challengeAdvanceId) { clearTimeout(challengeAdvanceId); challengeAdvanceId = null; }
    state.challengeTimeLimit = Number($('challengeTimeLimit').value);
    challengeRunning = true;
    challengeStreak = 0;
    challengeCorrect = 0;
    challengeAttempts = 0;
    challengeMistakes = {};
    challengeStartTime = performance.now();
    challengeAnswerLocked = false;
    $('challengeStartOverlay').classList.add('hidden');
    $('challengePlayHud').classList.remove('hidden');
    $('scoreBadge').textContent = challengeScoreText();
    loadNewQuestion();
  }

  function loadNewQuestion() {
    if (!challengeRunning || state.page !== 'challenge') return;
    if (challengeAdvanceId) { clearTimeout(challengeAdvanceId); challengeAdvanceId = null; }

    if (state.challengeDifficulty === 'entry') {
      let idx = Math.floor(Math.random() * BASIC_TIME_QUESTIONS.length);
      if (BASIC_TIME_QUESTIONS.length > 1 && idx === state.lastQIndex) {
        idx = (idx + 1 + Math.floor(Math.random() * (BASIC_TIME_QUESTIONS.length - 1))) % BASIC_TIME_QUESTIONS.length;
      }
      state.lastQIndex = idx;
      const time = BASIC_TIME_QUESTIONS[idx];
      const hourLabel = state.mainMode === 'roman' ? tutorToRoman(Math.floor(time.h)) : String(Math.floor(time.h));
      state.currentQ = {
        ...time,
        mode: state.mainMode,
        type: 'time',
        text: `請撥出「${hourLabel} 點${time.m === 30 ? '半' : '整'}」。`
      };
    } else {
      let idx = Math.floor(Math.random() * ALL_QUESTIONS.length);
      if (ALL_QUESTIONS.length > 1 && idx === state.lastQIndex) {
        idx = (idx + 1 + Math.floor(Math.random() * (ALL_QUESTIONS.length - 1))) % ALL_QUESTIONS.length;
      }
      state.lastQIndex = idx;
      state.currentQ = ALL_QUESTIONS[idx];
    }

    state.mainMode = state.currentQ.mode;
    localStorage.setItem('chronoMainMode', state.mainMode);
    if (state.currentQ.type === 'chord') state.scale = 'major';
    document.querySelectorAll('.main-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.main === state.mainMode));
    if (window.__syncSkyNumeralMode) window.__syncSkyNumeralMode(state.mainMode);
    updateAll();

    $('challengeTitle').textContent = state.mainMode === 'roman' ? '🏆 羅馬模式隨機挑戰' : '🏆 阿拉伯模式隨機挑戰';
    $('questionText').textContent = state.currentQ.text;
    $('challengeFeedback').className = 'feedback-box';
    $('challengeFeedback').textContent = '';
    challengeAnswerLocked = false;
    resetSteadyProgress();
    startChallengeTimer();
  }

  function circularAngleDiff(a, b) {
    return Math.abs(((a - b + 540) % 360) - 180);
  }

  function recordChallengeAnswer(ok, message, timedOut = false) {
    const q = state.currentQ;
    if (!q || !challengeRunning || challengeAnswerLocked) return;
    challengeAnswerLocked = true;
    challengeAttempts++;
    if (challengeTimerId) { clearInterval(challengeTimerId); challengeTimerId = null; }

    if (ok) {
      challengeCorrect++;
      challengeStreak++;
      if (window.__playArcaneUiChime) window.__playArcaneUiChime('sweep');
    } else {
      challengeStreak = 0;
      const type = challengeMistakeType(q);
      challengeMistakes[type] = (challengeMistakes[type] || 0) + 1;
      achData.challengeFails = (achData.challengeFails || 0) + 1;
      achData.challengeRetriesInRun = (achData.challengeRetriesInRun || 0) + 1;
      saveAch();
      if (achData.challengeFails >= 5) unlockAch('persistent');
      if (window.__playArcaneUiChime) window.__playArcaneUiChime('err');
    }

    $('scoreBadge').textContent = challengeScoreText();
    const fb = $('challengeFeedback');
    fb.className = 'feedback-box ' + (ok ? 'ok' : 'err');
    if (ok) {
      fb.textContent = message + (state.challengeTimeLimit ? `（剩餘 ${challengeSeconds} 秒）` : '');
    } else {
      const retained = challengeUsesStreak() ? '連續答對數歸零' : `已答對 ${challengeCorrect} 題，累計保留`;
      fb.innerHTML = `${message} ${challengeCorrectAnswer(q)}<div class="challenge-feedback">${timedOut ? '' : '答錯了。'}${retained}，${timedOut ? '即將換下一題。' : '1.5 秒後換下一題。'}</div>`;
    }

    const currentScore = challengeUsesStreak() ? challengeStreak : challengeCorrect;
    if (currentScore >= challengeTargetCount()) {
      if ((achData.challengeRetriesInRun || 0) <= 1) unlockAch('gifted');
      achData.challengeFails = 0;
      achData.challengeRetriesInRun = 0;
      saveAch();
      challengeAdvanceId = setTimeout(() => showChallengeStartScreen(true), 1100);
      return;
    }
    challengeAdvanceId = setTimeout(loadNewQuestion, ok ? 950 : 1500);
  }

  function verifyChallengeAnswer() {
    const q = state.currentQ;
    if (!q || !challengeRunning || challengeAnswerLocked) return;
    unlockSpeechAndAudio();

    let ok = false;
    let msg = '';

    if (q.type === 'time') {
      const targetH = Math.floor(q.h) % 12 || 12;
      const targetM = Math.round(q.m) % 60;
      const targetTime = `${String(targetH).padStart(2, '0')}:${String(targetM).padStart(2, '0')}`;
      const currentTime = $('digitalTime').textContent;
      const periodMatches = !/下午|上午/.test(q.text)
        || q.text.includes(state.isPM ? '下午' : '上午');
      ok = currentTime === targetTime && periodMatches;
      msg = ok
        ? `🎉 答對了！鐘面顯示 ${currentTime}，和題目相同。${q.explain ? `（${q.explain}）` : ''}`
        : `💡 再調整一下！鐘面目前顯示 ${currentTime}，題目需要 ${targetTime}。`;
    } else if (q.type === 'music') {
      const mInfo = getMusicState();
      ok = mInfo.hSlot === q.hSlot && mInfo.step === q.step;
      if (ok) playMidis(mInfo.midis, mInfo.beats);
      msg = ok
        ? `🎵 答對了！成功奏出 ${getDisplayMusicSummary(mInfo)}。`
        : `💡 目前是 ${getDisplayMusicSummary(mInfo)}，請調整時針音高與分針小格拍長。`;
    } else if (q.type === 'chord') {
      const mInfo = getMusicState();
      ok = mInfo.hSlot === q.hSlot && mInfo.chordNum === q.chordNum && mInfo.step === q.step;
      if (ok) playChordArpeggio(mInfo.midis, mInfo.beats, true);
      msg = ok
        ? `🎼 答對了！完美和聲琶音 ${mInfo.summary}。`
        : `💡 目前是 ${mInfo.summary}，請確認時針調性、分針級數與小格拍長。`;
    }
    recordChallengeAnswer(ok, msg);
  }

  // =========================================================
  // 9. POINTER DRAG & KEYBOARD CONTROLS (RESTORED FROM FILE 1!)
  // =========================================================
  let dragging = null;

  function getPointerClockPos(e) {
    const rect = $('clockWrap').getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    return (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360;
  }

  $('clockWrap').addEventListener('pointerdown', e => {
    unlockSpeechAndAudio();
    const hit = e.target.closest('[data-hand]');
    if (!hit) return;
    dragging = hit.dataset.hand;
    $('clockWrap').setPointerCapture(e.pointerId);
    handleDrag(e);
  });

  $('clockWrap').addEventListener('pointermove', e => {
    if (dragging) handleDrag(e);
  });

  function endDrag() {
    if (dragging === 'minute' && state.audioMode === 'voice') {
      const m = Math.round(state.minute) % 60;
      if (m !== lastSpokenMin) {
        clearTimeout(minDebounceTimer);
        lastSpokenMin = m;
        lastMinSpeakAt = performance.now();
        speakZh(m === 0 ? '整點' : `${m}分`, true);
      }
    }
    dragging = null;
  }

  $('clockWrap').addEventListener('pointerup', endDrag);
  $('clockWrap').addEventListener('pointercancel', endDrag);

  function handleDrag(e) {
    const deg = getPointerClockPos(e);
    if (dragging === 'minute') {
      const newMin = (deg / 6) % 60;
      if (state.clutch) {
        let delta = newMin - state.minute;
        if (delta > 30) delta -= 60;
        if (delta < -30) delta += 60;
        state.hour = (state.hour + delta / 60 + 12) % 12;
      }
      state.minute = newMin;
      updateAll();
      triggerHandAudio('minute');
    } else {
      state.hour = (deg / 30) % 12;
      updateAll();
      triggerHandAudio('hour');
    }
  }

  function stepMinute(delta) {
    unlockSpeechAndAudio();
    state.minute = (state.minute + delta + 60) % 60;
    if (state.clutch) state.hour = (state.hour + delta / 60 + 12) % 12;
    updateAll();
    triggerHandAudio('minute');
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeAllDrawers(); return; }
    if (!['clock', 'music', 'challenge'].includes(state.page)) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
    if (e.key === 'ArrowUp')    { e.preventDefault(); unlockSpeechAndAudio(); state.hour = (state.hour + 0.5) % 12; updateAll(); triggerHandAudio('hour'); }
    if (e.key === 'ArrowDown')  { e.preventDefault(); unlockSpeechAndAudio(); state.hour = (state.hour + 11.5) % 12; updateAll(); triggerHandAudio('hour'); }
    if (e.key === 'ArrowRight') { e.preventDefault(); stepMinute(1); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); stepMinute(-1); }
  });

  // =========================================================
  // 10. PURE LOCAL WEBRTC COLOR CAMERA RECOGNITION (RESTORED VARS!)
  // =========================================================
  let camStream = null;
  let camRaf = null;
  const redHist = [];
  const blueHist = [];
  let lastCameraHourAngle = null;
  let lastCameraMinuteAngle = null;
  let steadyStart = null;
  let steadyRefH = null;
  let steadyRefM = null;
  let steadyLocked = false;
  let cameraAlignedSince = null;
  let cameraAlignedRefH = null;
  let cameraAlignedRefM = null;

  function resetSteadyProgress() {
    steadyStart = null;
    steadyRefH = null;
    steadyRefM = null;
    steadyLocked = false;
    cameraAlignedSince = null;
    cameraAlignedRefH = null;
    cameraAlignedRefM = null;
    $('camStage').classList.remove('aligned');
    $('camAlignmentBadge').classList.add('hidden');
    $('steadyFill').style.width = '0%';
    $('steadyPct').textContent = '0%';
  }

  function rgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }
    const s = max === 0 ? 0 : (d / max) * 255;
    return [h, s, max * 255];
  }

  function smoothAngle(hist, deg) {
    hist.push(deg);
    if (hist.length > 5) hist.shift();
    let sx = 0, sy = 0;
    hist.forEach(a => { sx += Math.cos(a * Math.PI / 180); sy += Math.sin(a * Math.PI / 180); });
    return (Math.atan2(sy, sx) * 180 / Math.PI + 360) % 360;
  }

  async function startCamera() {
    if (camStream) return;
    unlockSpeechAndAudio();
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
      const v = $('camVideo');
      v.srcObject = camStream;
      await v.play();
      $('camPlaceholder').classList.add('hidden');
      $('btnStartCam').classList.add('hidden');
      $('btnStopCam').classList.remove('hidden');
      $('camStatusText').textContent = '狀態：辨識運行中（本地 30 FPS）';
      processCameraFrame();
    } catch (err) {
      $('camStatusText').textContent = '無法存取鏡頭：請確認瀏覽器已允許攝影機權限。';
    }
  }

  function stopCamera() {
    if (camRaf) { cancelAnimationFrame(camRaf); camRaf = null; }
    if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; }
    lastCameraHourAngle = null;
    lastCameraMinuteAngle = null;
    redHist.length = 0;
    blueHist.length = 0;
    $('camStage').classList.remove('aligned');
    $('camAlignmentBadge').classList.add('hidden');
    $('camDetectionWarning').classList.add('hidden');
    $('camVideo').srcObject = null;
    $('camPlaceholder').classList.remove('hidden');
    $('btnStartCam').classList.remove('hidden');
    $('btnStopCam').classList.add('hidden');
    $('camStatusText').textContent = '狀態：已關閉鏡頭';
    $('camMusicReadout').textContent = '即時反饋：已關閉鏡頭';
    resetSteadyProgress();
  }

  function processCameraFrame() {
    if (!camStream) return;
    const v = $('camVideo');
    const c = $('camCanvas');
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const W = c.width, H = c.height;
    const cx = W / 2, cy = H / 2;
    const R = Math.min(W, H) * 0.42;
    const r1Min = R * 0.38, r1Max = R * 0.68;
    const r2Min = R * 0.69, r2Max = R * 0.98;

    ctx.save();
    if ($('chkMirror').checked) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(v, 0, 0, W, H);
    ctx.restore();

    const img = ctx.getImageData(0, 0, W, H).data;
    const satThresh = +$('camSens').value;
    let rSumX = 0, rSumY = 0, rCnt = 0;
    let bSumX = 0, bSumY = 0, bCnt = 0;
    let sampleCount = 0, brightnessSum = 0, glareCount = 0;

    for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(H, Math.ceil(cy + R)); y += 2) {
      for (let x = Math.max(0, Math.floor(cx - R)); x < Math.min(W, Math.ceil(cx + R)); x += 2) {
        const dx = x - cx, dy = y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < r1Min || dist > r2Max) continue;
        const idx = (y * W + x) * 4;
        const [h, s, val] = rgbToHsv(img[idx], img[idx + 1], img[idx + 2]);
        sampleCount++;
        brightnessSum += val;
        if (val > 235 && s < 45) glareCount++;
        if (s < satThresh || val < 60) continue;

        if (dist <= r1Max && (h <= 18 || h >= 342)) {
          rSumX += x; rSumY += y; rCnt++;
        } else if (dist >= r2Min && h >= 190 && h <= 250) {
          bSumX += x; bSumY += y; bCnt++;
        }
      }
    }

    // Alignment Overlay
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(229,57,53,0.75)';
    ctx.beginPath(); ctx.arc(cx, cy, (r1Min + r1Max) / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,100,230,0.75)';
    ctx.beginPath(); ctx.arc(cx, cy, (r2Min + r2Max) / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(cx - 2.5, cy - R - 10, 5, 16);

    let detH = null, detM = null;
    if (rCnt > 16) {
      const rx = rSumX / rCnt, ry = rSumY / rCnt;
      detH = smoothAngle(redHist, (Math.atan2(rx - cx, cy - ry) * 180 / Math.PI + 360) % 360);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(rx, ry, 11, 0, Math.PI * 2); ctx.stroke();
    }
    if (bCnt > 16) {
      const bx = bSumX / bCnt, by = bSumY / bCnt;
      detM = smoothAngle(blueHist, (Math.atan2(bx - cx, cy - by) * 180 / Math.PI + 360) % 360);
      ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.stroke();
    }
    const hasRed = detH !== null;
    const hasBlue = detM !== null;
    const warning = $('camDetectionWarning');
    const alignedBadge = $('camAlignmentBadge');
    if (hasRed && hasBlue) {
      warning.classList.add('hidden');
      const isStable = cameraAlignedRefH !== null
        && circularAngleDiff(detH, cameraAlignedRefH) <= 4
        && circularAngleDiff(detM, cameraAlignedRefM) <= 4;
      if (!isStable) {
        cameraAlignedRefH = detH;
        cameraAlignedRefM = detM;
        cameraAlignedSince = performance.now();
        $('camStage').classList.remove('aligned');
        alignedBadge.textContent = '找到紅、藍色塊，正在確認位置…';
        alignedBadge.classList.remove('hidden');
      } else if (performance.now() - cameraAlignedSince >= 600) {
        $('camStage').classList.add('aligned');
        alignedBadge.textContent = '✅ 紅塊在內圈、藍塊在外圈，位置穩定！';
        alignedBadge.classList.remove('hidden');
      }
    } else {
      cameraAlignedSince = null;
      cameraAlignedRefH = null;
      cameraAlignedRefM = null;
      $('camStage').classList.remove('aligned');
      alignedBadge.classList.add('hidden');
      const averageBrightness = sampleCount ? brightnessSum / sampleCount : 0;
      const glareRatio = sampleCount ? glareCount / sampleCount : 0;
      warning.textContent = averageBrightness < 65
        ? '光線不足，請增加照明並調整鏡頭角度。'
        : glareRatio > 0.6
          ? '畫面反光較強，請避開投影光或調整教具角度。'
          : !hasRed && !hasBlue
            ? '尚未找到紅、藍色塊；請讓鐘面置中並對準白框。'
            : !hasRed
              ? '找不到紅色時針塊，請將紅塊放在內圈（R1）。'
              : '找不到藍色分針塊，請將藍塊放在外圈（R2）。';
      warning.classList.remove('hidden');
    }

    $('camDetectText').textContent = `紅塊：${detH !== null ? detH.toFixed(1)+'°' : '--°'} ｜ 藍塊：${detM !== null ? detM.toFixed(1)+'°' : '--°'}`;

    if (detH !== null || detM !== null) {
      let changed = false;
      if (detH !== null && (lastCameraHourAngle === null || circularAngleDiff(detH, lastCameraHourAngle) >= 2.2)) {
        state.hour = (detH / 30) % 12;
        lastCameraHourAngle = detH;
        triggerHandAudio('hour');
        changed = true;
      }
      if (detM !== null && (lastCameraMinuteAngle === null || circularAngleDiff(detM, lastCameraMinuteAngle) >= 2.2)) {
        state.minute = (detM / 6) % 60;
        lastCameraMinuteAngle = detM;
        triggerHandAudio('minute');
        changed = true;
      }
      if (changed) updateAll();

      const liveMusic = getMusicState();
      const instName = state.instrument === 'piano' ? '鋼琴' : state.instrument === 'marimba' ? '木琴' : '尼龍吉他';
      $('camMusicReadout').textContent = state.audioMode === 'music'
        ? `樂音反饋：${getDisplayMusicSummary(liveMusic)} ｜ ${instName}`
        : `語音反饋：${$('spokenTime').textContent}（時針停1秒／分針即時）`;

      if (state.page === 'challenge' && challengeRunning && !challengeAnswerLocked && detH !== null && detM !== null) {
        if (steadyRefH === null || circularAngleDiff(detH, steadyRefH) > 4 || circularAngleDiff(detM, steadyRefM) > 4) {
          steadyRefH = detH;
          steadyRefM = detM;
          steadyStart = performance.now();
          steadyLocked = false;
        } else if (!steadyLocked) {
          const elapsed = performance.now() - steadyStart;
          const pct = Math.min(100, (elapsed / 2000) * 100);
          $('steadyFill').style.width = pct + '%';
          $('steadyPct').textContent = Math.round(pct) + '%';
          if (elapsed >= 2000) {
            steadyLocked = true;
            verifyChallengeAnswer();
          }
        }
      }
    }

    camRaf = requestAnimationFrame(processCameraFrame);
  }

  // =========================================================
  // 11. MULTI-PAGE ROUTING (Enforces Req 2, 3, 4, 5, 6)
  // =========================================================
  window.__chronoShowPage = (id) => {
    const targetId = id === 'camera' ? 'music' : id;
    const pages = window.__chronoPages;
    if (!pages || !pages[targetId]) return;

    // Always clean up drawers & challenge timer when switching rooms
    closeAllDrawers();
    if (targetId !== 'challenge') stopChallengeAll();

    state.page = targetId;
    window.__chronoCurrentPage = targetId;

    Object.entries(pages).forEach(([key, page]) => page.classList.toggle('active', key === targetId));
    document.body.classList.toggle('is-workspace', ['clock', 'music', 'challenge'].includes(targetId));
    document.body.classList.toggle('is-sky', targetId === 'sky');

    const workspace = $('mainWorkspaceGrid');
    if (['clock', 'music', 'challenge'].includes(targetId)) {
      pages[targetId].appendChild(workspace);
    }

    // Strict per-room visibility (Req 2: NO music notation in Time Exploration Room!)
    const isMusicRoom = targetId === 'music';
    const isChallengeRoom = targetId === 'challenge';

    $('btnToggleMusicDrawer').classList.toggle('hidden', !isMusicRoom);
    $('camMusicActions').classList.toggle('hidden', !isMusicRoom);
    $('challengeStartOverlay').classList.toggle('hidden', !isChallengeRoom);
    $('challengePlayHud').classList.add('hidden');

    if (['clock', 'music', 'sky', 'challenge', 'achievements'].includes(targetId)) openRoomTutor(targetId);

    if (targetId === 'clock') {
      $('cameraPurpose').textContent = '時鐘探索模式：紅色時針塊控制時數，藍色分針塊控制分鐘；辨識後僅提供即時語音讀報與樂音反饋（不含記譜功能）。';
      setInputMode(state.inputMode);
    } else if (targetId === 'music') {
      $('cameraPurpose').textContent = '樂音創作模式：紅色時針塊控制音高／調性，藍色分針塊控制拍長／和弦分散琶音；確認後可在「音樂記譜與樂器」面板收錄五線譜。';
      setInputMode(id === 'camera' ? 'camera' : state.inputMode);
    } else if (targetId === 'challenge') {
      $('cameraPurpose').textContent = '問題挑戰模式：紅色時針塊代表小時／音高，藍色分針塊代表分鐘／拍長。保持實體教具穩定 2 秒即可自動交卷。';
      setInputMode(state.inputMode);
      showChallengeStartScreen(false);
    } else if (targetId === 'sky') {
      if (window.__syncSkyNumeralMode) window.__syncSkyNumeralMode(state.mainMode);
    }

    if (window.__playArcaneUiChime) window.__playArcaneUiChime('page');
    if (targetId === 'achievements' && typeof renderAchievements === 'function') renderAchievements();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };


  // =========================================================
  // 11A. SCRIPTED LEARNING ASSISTANT (offline, grounded in app behavior)
  // =========================================================
  const tutorKnowledge = {
    clock: {
      title: '🕰️ 時鐘探索室｜時間閱讀教學引導',
      intro: '教學建議：先由教師示範整點與半點，接著讓學生預測指針所表示的時間，再拖曳紅色時針與藍色分針驗證。初學者先練整點、半點；熟悉後再練習 5 分鐘間隔與跨時刻判讀。',
      topics: ['整點與半點怎麼教','時針與分針的觀察提問','滑鼠錶盤示範流程','實體教具分組操作'],
      presetAnswers: [
        '先示範整點：長分針指 12；再示範半點：長分針指 6，短時針停在兩個數字中間。請學生先預測再撥鐘。',
        '可以問：「長分針走到哪裡了？」「短時針在哪兩個數字之間？」「你怎麼知道現在是半點？」',
        '先點「滑鼠互動錶盤」，拖藍色分針到目標分鐘，再拖紅色時針到正確小時；最後請學生讀出下方時間。',
        '分組可安排出題、撥鐘、說明、檢查四種角色；鏡頭辨識時讓紅色時針塊在內圈、藍色分針塊在外圈。'
      ]
    },
    music: {
      title: '🎼 音樂創作室｜跨領域教學引導',
      intro: '教學建議：先固定分針、移動時針，請學生聆聽音高或和弦變化；再固定時針、移動分針，觀察拍長或節奏變化。最後安排小組創作短樂句，並請學生說明指針與音樂結果的對應。',
      topics: ['音高變化的示範順序','拍長與節奏的觀察活動','羅馬模式和弦的引導提問','小組創作與分享'],
      presetAnswers: [
        '先固定藍色分針，再轉紅色時針，請學生比較不同位置的音高，並說出哪個聲音較高或較低。',
        '固定紅色時針，只移動藍色分針，聆聽長短變化；可依序比較全音符 4 拍、二分音符 2 拍與四分音符 1 拍。',
        '切換羅馬數字模式後，請學生觀察和弦級數；先聽主和弦，再比較 IV、V 等和弦的不同感受。',
        '請小組選幾個音做短旋律，按「＋ 記譜」保存音符，再播放整首並分享創作想法。'
      ]
    },
    sky: {
      title: '☀️🌙 日月觀測室｜天象觀察教學',
      intro: '教學建議：先請學生預測時間改變後的天色，再由教師拖曳太陽、月亮或時間軸驗證；最後比較清晨、正午、黃昏與午夜。',
      topics: ['一天四個時段的觀察','24 小時制換算','拖曳日月的示範流程','學生預測與驗證活動'],
      presetAnswers: [
        '依序停在清晨、正午、黃昏、午夜，請學生觀察天空顏色、太陽位置與生活活動有什麼不同。',
        '請學生把下午 3 點換成 15:00、晚上 8 點換成 20:00；午夜則是 00:00。',
        '先拖時間軸到指定時刻，再拖動太陽或月亮觀察畫面變化；可按正午、黃昏等快捷時間做比較。',
        '先請學生猜「這時天空會是什麼顏色？」再移動時間軸查看結果，最後說明猜測和觀察是否相同。'
      ]
    },
    challenge: {
      title: '🏆 問題挑戰場｜複習與形成性評量',
      intro: '教學建議：先共同示範一題，再讓學生獨立作答；答題後請學生說明判斷依據，教師依錯誤類型進行補救教學。',
      topics: ['挑戰前如何暖身','如何講評錯誤答案','小組闖關與同儕觀察','形成性評量紀錄'],
      presetAnswers: [
        '暖身時先一起讀題，示範如何依題幹調整時鐘數字；熟悉後再讓學生自己選基礎或標準難度。',
        '先肯定學生已調對的部分，再請他比對下方時間與題目，找出需要修正的數字。',
        '安排小組輪流作答，其他同學先說出預測答案，再一起觀察鐘面是否符合題目。',
        '可記錄讀時、分針位置或數字辨認等錯誤類型，課後依常見困難安排短練習。'
      ]
    },
    achievements: {
      title: '🏅 成就欄｜學習歷程回顧',
      intro: '教學建議：將成就視為練習歷程的回饋，請學生說明達成策略與下一步目標，不以徽章數量取代概念理解。',
      topics: ['課末反思活動','個人練習目標','成就紀錄的使用提醒'],
      presetAnswers: [
        '課末請學生挑一項最有成就感的任務，分享自己做了哪些嘗試、學會了什麼。',
        '請學生設定一個小目標，例如下次獨立完成 3 題整點或半點練習。',
        '成就資料存在目前瀏覽器中；共用裝置可能混合紀錄，建議把它當作全班歷程回饋。'
      ]
    },
    guide: {
      title: '📖 教學指南｜教學引導小助手',
      intro: '可依班級程度選擇功能室，安排示範、操作、討論與回饋。',
      topics: ['課前五分鐘要檢查什麼？','各年級適合哪些活動？','如何安排差異化與課末評量？','有哪些通用教學方法？'],
      presetAnswers: [
        '課前先確認投影、音量與操作按鈕；若使用鏡頭，也先確認相機權限並讓鐘面對準辨識框。',
        '低年級先練整點、半點；熟悉時間後可加入音樂記譜、日月觀測與羅馬數字探索。',
        '可提供滑鼠操作或鏡頭教具兩種方式；課末請學生撥出指定時間並說明判斷理由。',
        '先示範，再帶學生一起操作，最後讓學生自己完成並說明；從具體鐘面逐步連結數字表示。'
      ]
    }
  };
  const userTutorKnowledge = {
    clock: {
      title: '🕰️ 時鐘探索室｜操作小幫手',
      intro: '紅色時針看小時，藍色分針看分鐘。可以拖動指針，也可以問我常見操作問題。',
      topics: ['時鐘黑黑的，怎麼玩？','怎麼讓時鐘唸出時間？','時針為什麼跟著分針跑？','鏡頭抓不到紅藍色塊怎麼辦？'],
      presetAnswers: [
        '現在是滑鼠互動錶盤模式；拖動紅色時針和藍色分針就能開始。沒有實體時鐘也可以玩。',
        '打開「⚙️ 錶盤／鏡頭功能」，選「🗣️ 語音讀報」，按「🔊 測試語音」；指針停住 1 秒就會報時。',
        '開啟連動時，分針會帶動時針；打開設定按連動開關，即可切換成「分開自由轉」。',
        '把鐘面放進白框，12 點對準綠色標記；紅色放內圈、藍色放外圈，必要時調整色塊靈敏度。影像只在本機處理。'
      ]
    },
    music: {
      title: '🎼 音樂創作工坊｜操作小幫手',
      intro: '轉動紅色時針選聲音、藍色分針選拍長；你可以試聽、記譜、播放和下載作品。',
      topics: ['如何用時鐘彈音樂並存起來？','怎麼播放小星星範本？','時針為什麼跟著分針跑？','羅馬數字和弦怎麼看？'],
      presetAnswers: [
        '紅色時針選音高，藍色分針選拍長；按「＋ 記譜」加入樂譜，再按播放或 WAV 下載。',
        '點「🎵 試聽範本曲（小星星）」即可聽範例；試聽不會更改目前樂譜。',
        '連動開關會讓分針帶動時針；想分開調整，請在設定中切換「分開自由轉」。',
        '切換羅馬數字模式，開啟「羅馬數字透視鏡」看加減拆解；音樂面板也會顯示各和弦級數。'
      ]
    },
    sky: {
      title: '☀️🌙 日月觀測台｜操作小幫手',
      intro: '選擇一個場景，再拖曳太陽、月亮或時間軸，觀察一天的天空變化。',
      topics: ['觀測台的 N 是什麼？','怎麼看羅馬數字時間？','怎麼切換回阿拉伯數字？','時鐘黑黑的，怎麼玩？'],
      presetAnswers: [
        '羅馬數字沒有 0，所以觀測台用 N（Nulla，拉丁文的零）表示 0；想看 00:00 可切回阿拉伯數字模式。',
        '上方切換到「🏛️ 羅馬數字模式」，觀測台的時間軸與鐘面就會用羅馬數字顯示。',
        '按上方「🔢 阿拉伯數字模式」，觀測時間會改用 00–23 的數字。',
        '回到時鐘探索室，選「🖱️ 滑鼠互動錶盤」即可拖動指針，不需要開鏡頭。'
      ]
    },
    challenge: {
      title: '🏆 問題挑戰場｜操作小幫手',
      intro: '先選擇入門、標準或困難的過關方式與答題時間，再用錶盤或實體時鐘回答問題。',
      topics: ['挑戰場要答對幾題？','答錯後答對題數會歸零嗎？','如何選不限時練習？','鏡頭作答怎麼判定？'],
      presetAnswers: [
        '困難要連續答對 7 題；標準累計答對 5 題；入門累計答對 3 題。每題可選 40 秒、60 秒或不限時。',
        '困難模式答錯會把連勝歸零；標準和入門會保留已答對題數，並顯示正確答案。',
        '開始前在「每題限時」選「不限時」；選入門模式會練習整點和半點。',
        '鏡頭模式下，指針穩定停留約 2 秒會自動判定；滑鼠模式請按「✅ 確認作答」。'
      ]
    },
    achievements: {
      title: '🏅 成就欄｜操作小幫手',
      intro: '在這裡查看完成的挑戰、音樂作品和觀測紀錄。',
      topics: ['挑戰場通關要答對幾題？','音樂作品怎麼存起來？','觀測台的 N 是什麼？','使用滑鼠時怎麼開始玩？'],
      presetAnswers: [
        '可選困難連勝 7 題、標準累計 5 題或入門累計 3 題；通關後會更新挑戰成就。',
        '在音樂工坊按「⬇️ WAV」下載作品；音符也可先按「＋ 記譜」保留在樂譜上。',
        'N 代表 0，來自拉丁文 Nulla；切回阿拉伯數字模式就會顯示 00:00。',
        '進入時鐘探索室，選「🖱️ 滑鼠互動錶盤」，再用滑鼠或手指拖動指針。'
      ]
    },
    guide: {
      title: '📖 時光樂章｜操作小幫手',
      intro: '我可以幫你找到錶盤、音樂、鏡頭、觀測台和挑戰場的操作方法。',
      topics: ['時鐘黑黑的，怎麼玩？','怎麼讓時鐘唸出時間？','如何用時鐘彈音樂並存起來？','挑戰場要答對幾題？'],
      presetAnswers: [
        '目前預設是滑鼠模式；進入時鐘探索室後，拖動紅色時針或藍色分針就能玩。',
        '在時鐘功能設定切換「🗣️ 語音讀報」，測試後讓時針停 1 秒即可聽到報時。',
        '用時針選音高、分針選拍長，加入樂譜後可播放整首或匯出 WAV。',
        '困難模式連續答對 7 題、標準累計答對 5 題、入門累計答對 3 題；每題可選 40 秒、60 秒或不限時。'
      ]
    }
  };
  const romanPairs = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  function tutorToRoman(value) {
    let n = Math.max(0, Math.floor(Math.abs(value)));
    if (n === 0) return 'N';
    let out = '';
    for (const [v, sym] of romanPairs) while (n >= v) { out += sym; n -= v; }
    return out;
  }
  function tutorRomanToNumber(input) {
    const str = String(input).toUpperCase().replace(/[^IVXLCDMN]/g, '');
    if (!str) return null;
    if (str === 'N') return 0;
    const vals = {I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
    let total = 0;
    for (let i=0;i<str.length;i++) total += (vals[str[i]] < (vals[str[i+1]] || 0) ? -vals[str[i]] : vals[str[i]]);
    return total;
  }
  const getTutorData = room => teacherMode ? (tutorKnowledge[room] || tutorKnowledge.clock) : (userTutorKnowledge[room] || userTutorKnowledge.guide);
  function getTutorPresetAnswer(room, topic) {
    const data = getTutorData(room);
    const answerIndex = data.topics.indexOf(topic);
    const answer = data.presetAnswers[answerIndex];
    if (!answer) throw new Error(`Missing preset tutor answer for ${room}: ${topic}`);
    return answer;
  }
  function renderGuideTutorTopics() {
    const container = document.getElementById('guideTutorTopics');
    if (!container) return;
    container.replaceChildren();
    getTutorData('guide').topics.forEach(question => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.tutorQ = question;
      button.textContent = question;
      container.appendChild(button);
    });
  }
  let teacherMode = localStorage.getItem('chronoTeacherMode') === 'true';
  function setTeacherMode(enabled) {
    teacherMode = !!enabled;
    localStorage.setItem('chronoTeacherMode', String(teacherMode));
    const btn = document.getElementById('btnTeacherMode');
    if (btn) { btn.textContent = teacherMode ? '🎓 教學者模式：開' : '🎓 教學者模式：關'; btn.setAttribute('aria-pressed', String(teacherMode)); }
    document.body.classList.toggle('teacher-mode', teacherMode);
    const title = document.querySelector('#guideChatCard h3');
    const desc = document.querySelector('#guideChatCard p');
    if (title) title.textContent = teacherMode ? '💬 教學引導小助手' : '💬 指南問答小助手';
    if (desc) desc.textContent = teacherMode ? '詢問教學情境、引導提問、示範流程、分組活動與學習評量建議。' : '可詢問各功能室操作方式、數字模式、鏡頭辨識與成就條件。';
    const summary = document.querySelector('.guide-details summary');
    if (summary) summary.textContent = teacherMode ? '📚 展開／收合各功能室教學情境與方法' : '📚 展開／收合功能操作與學習重點';
    const log = document.getElementById('guideTutorLog');
    if (log) { log.replaceChildren(); appendTutorMessage(log, teacherMode ? '教學者模式已開啟。可詢問如何引導學生觀察、操作、討論與評量。' : '指南問答模式已開啟。可詢問功能操作與時間知識。', 'bot'); }
    renderGuideTutorTopics();
    const backdrop = document.getElementById('chronoTutorBackdrop');
    if (backdrop && !backdrop.classList.contains('hidden') && backdrop.dataset.room) openRoomTutor(backdrop.dataset.room);
  }
  document.getElementById('btnTeacherMode')?.addEventListener('click', () => setTeacherMode(!teacherMode));
  setTeacherMode(teacherMode);

  function tutorAnswer(question, room) {
    const q = String(question || '').trim();
    if (!q) return '請輸入想了解的內容。';
    if (teacherMode) {
      if (/(課前|檢查|準備|設備|投影)/.test(q)) return '課前 5 分鐘檢查：\n① 確認網路、喇叭正常，投影畫面清楚。\n② 按一次任一按鈕確認有聲音；語音模式按「測試語音」。\n③ 使用鏡頭時，前鏡頭鏡像預設開啟；若方向相反，切換鏡像設定並撥 3:00 確認讀數。\n④ 將上午／下午設為符合課堂情境（預設下午）。\n⑤ 若要比較成就，先按「重置成就紀錄」。';
      if (/(現況|bug|錯誤|對策|注意|遮住)/.test(q)) return '教學時要留意的網頁現況與對策：\n• 拖時針不會帶動分針 → 示範時先撥分針，再撥時針。\n• 時針差一點沒到整點會顯示前一小時 → 整點題請學生把時針推到數字正中。\n• 挑戰場下方會顯示目前時間 → 投影時可用紙張遮住下方時間膠囊。\n• 五線譜的八分、十六分音符畫成四分音符 → 節奏教學以「拍」數或板書為準。';
      if (/(年級|課綱|一年級|二年級|三年級|四年級)/.test(q)) return '年級建議（參照十二年國教數學領域課綱）：\n• 一年級：時鐘探索室（整點、半點）。\n• 二年級：時鐘探索室、實體教具、挑戰場（幾時幾分）。\n• 三年級：上述加樂音工坊（時間單位、節奏拍長）。\n• 四年級：日月觀測台、中央角度盤、羅馬模式（24 時制、角度、羅馬數字）。';
      if (/(差異化|色覺|精細動作|評量|小評量|學習扶助)/.test(q)) return '差異化與評量：\n• 還分不清兩針 → 只談一根針，用粗短／細長實物比對。\n• 分鐘換算困難 → 教具外圍貼 0、5、10…55 提示紙（避免紅、藍色）。\n• 精細動作較弱 → 用「時針／分針」加減按鈕代替拖曳。\n• 色覺辨認困難 → 一律稱呼「長針、短針」，不只說紅針、藍針。\n• 課末三題小評量：①撥出老師說的時間 ②說出鐘面時間 ③說明短針為何停在該位置。';
      if (/(鏡頭|攝影機|相機|實體教具|四人|角色)/.test(q)) return '實體教具與鏡頭辨識（時鐘任務小隊）：\n• 四人分工：出題官（抽卡唸題）、撥鐘手（撥完手移開）、解說員（先說短針／長針理由）、檢查員（對照螢幕）。\n• 引導順序：先想好位置 → 撥長針再撥短針 → 手拿開數兩秒 → 對照驗證。\n• 排查：讀數相反時切換「前鏡頭鏡像」；亂跳移開紅藍衣物文具；抓不到色塊靈敏度往左；舉不住改放支架。鏡頭僅本機處理，不拍學生臉部。';
      if (/(挑戰|答題|闖關)/.test(q)) return '問題挑戰場（二年級以上，含音樂與羅馬數字題）：\n• 情境：「全班合力闖關，解開時光封印。」\n• 難度：困難連續答對 7 題；標準累計答對 5 題；入門累計答對 3 題。每題可選 40 秒、60 秒或不限時。\n• 答錯：困難模式連勝歸零；標準與入門保留已答對題數，並提示正確答案 1.5 秒。\n• 方法：全班接力一題一組，作答組撥鐘，其他組用手勢表示同意或調整。\n• 投影時若要遮住下方時間膠囊，可使用紙張遮擋。';
      if (/(音樂|音高|拍長|節奏|和弦|小星星|創作)/.test(q)) return '樂音創作工坊（三年級以上；和弦建議四年級）：\n• 操作前先將離合切到「脫開」，學生記住「短針選聲音，長針選長短」。\n• 情境 A 聲音尺：短針指 1(C)，長針放 00、01、02 分感受 4/2/1 拍。\n• 情境 B 《小星星》密碼：短針 1,1,8,8,10,10,8；長針 02,02,02,02,02,02,01。\n• 情境 C 我的 8 個音：限用短針 1、3、5、8、10 創作並下載 WAV。\n• 情境 D 和弦魔法（羅馬模式）：短針固定 C 大調，長針停 05、25、30、20 分得 C-G-Am-F°。';
      if (/(日月|觀測|太陽|月亮|時間軸|天色)/.test(q)) return '日月軌跡觀測台（二至四年級）：\n• 拖曳太陽或時間軸停在 06:00、12:00、18:00、00:00，讓學生演出當時作息。\n• 提問：「天空變成什麼顏色？」「下午 3 點在 24 時制是幾時？」「短針一天繞幾圈？」\n• 科學提醒：這是示意動畫，真實月亮高度不一定與太陽恰好相反。';
      if (/(成就|反思|回饋)/.test(q)) return '解鎖成就欄（全年級）：\n• 設成全班共同目標（例如本週完成一首超過 20 秒的作品），不做個人排行。\n• 提問：「你最想解開哪一個？」「『努力不懈』代表什麼？失敗後我們學到什麼？」\n• 提醒：成就儲存在本機瀏覽器，共用電腦無法區分個人。';
      if (/(時針|分針|鐘面|時間|滑鼠|操作|角度|3:30)/.test(q)) return '時鐘探索室（一至四年級，切至「滑鼠互動錶盤」）：\n• 情境 A 小小報時員（一）：開語音讀報，猜整點／半點。\n• 情境 B 我的一天（二）：撥起床、上學、午餐、睡覺時間，留意是否把 3 讀成 3 分或 2:45 讀成 3:45。\n• 情境 C 偵探找時間（二、三）：切「脫開」故意撥錯（如 2:30 短針正指 2），再切「咬合」轉一圈觀察短針前進一大格。\n• 情境 D 角度探險（四）：觀察 3:30 兩針夾角為何是 75 度（短針走到 3 和 4 中間）而非 90 度。';
      return '教學建議（通用方法）：採「示範—共做—獨做—說明」與「具體到抽象」，並先分後合（NCETM 建議），多給學生練習時針的時間。可輸入：課前檢查、網頁現況、年級建議、差異化評量，或各功能室名稱查詢具體引導話術。';
    }
    if (/開始教學|你好|嗨|哈囉/.test(q)) return getTutorData(room).intro;
    if (/黑黑的|黑畫面|黑畫|時鐘不見|沒畫面|沒有畫面|看不到時鐘/.test(q) || (/^怎麼玩[?？]?$/).test(q)) {
      return state.inputMode === 'camera'
        ? '現在選的是「實體鏡頭辨識」，沒有實體時鐘時畫面可能是黑的。請點上方「🖱️ 滑鼠互動錶盤」，再用滑鼠或手指拖動指針。'
        : '現在是「滑鼠互動錶盤」模式。用滑鼠或手指拖動紅色時針和藍色分針，就可以開始玩。';
    }
    if (/(抓不到|感應不到|辨識不到|色塊|紅色.*藍色|藍色.*紅色)/.test(q) && /(鏡頭|辨識|色塊|感應|抓不到|感應不到)/.test(q)) {
      return '把整個鐘面放進白色圓框，12 點對準上方綠色標記；紅色時針放內圈 R1，藍色分針放外圈 R2。還是抓不到時，調整設定裡的「色塊靈敏度」。影像只在本機辨識，不會上傳。';
    }
    if (/(音樂|彈琴|記譜|五線譜|存起來|下載|wav|小星星)/i.test(q)) {
      return '①紅色時針選音高，②藍色分針每 5 分鐘一圈選拍長，③按「＋ 記譜」加入五線譜，④按「♫ 播放整首」試聽，或按「⬇️ WAV」下載。';
    }
    if (/\bN\b|星星|燈塔|鐘塔|樹屋|0點|零點|奇怪的字/i.test(q)) {
      return '羅馬數字沒有 0，所以觀測台用 N 表示零；N 來自拉丁文 Nulla。想看到 00:00，請切換回「🔢 阿拉伯數字模式」。';
    }
    if (/(羅馬數字|透視鏡|怎麼看|\b(?:IV|IX|III)\b)/i.test(q)) {
      return '切換上方「🏛️ 羅馬數字模式」，再打開設定裡的「🔍 羅馬數字透視鏡」。它會拆解加法（III = 1 + 1 + 1）和減法（IV = 5 − 1、IX = 10 − 1）。';
    }
    if (/(唸出來|念出來|說話|報時|幾點|聲音|語音)/.test(q)) {
      return '打開「⚙️ 錶盤／鏡頭功能」→ 選「🗣️ 語音讀報」→ 按「🔊 測試語音」。使用時針停住 1 秒，就會唸出時間。';
    }
    if (/(跟著.*跑|自己動|離合|咬合|分開轉|連動|分針.*帶動|時針.*跟著)/.test(q)) {
      return state.clutch
        ? '現在開著「連動開關（12:1）」，所以分針轉一圈時會帶動時針前進。打開「⚙️ 錶盤／鏡頭功能」，按連動開關就能改成「分開自由轉」。'
        : '現在是「分開自由轉」，兩根指針可以各自移動。想讓分針帶動時針，打開「⚙️ 錶盤／鏡頭功能」再按連動開關。';
    }
    if (/(挑戰場|挑戰|答錯|歸零|通關|幾題|技巧|作答)/.test(q)) {
      return '困難模式需連續答對 7 題；標準累計答對 5 題；入門累計答對 3 題。每題可選 40 秒、60 秒或不限時。滑鼠模式轉好後按「✅ 確認作答」；鏡頭模式穩定停 2 秒會自動判定。標準與入門答錯會保留已答對數並提示正確答案。';
    }
    if (/^([ivxlcdmn]+)$/i.test(q.trim())) {
      const n = tutorRomanToNumber(q);
      return n === null ? '這個符號我無法辨識。' : `${q.toUpperCase()} 代表 ${n}。例如 IV = 4、IX = 9、XII = 12、XXIV = 24。`;
    }
    if (/(鏡頭|攝影機|相機|實體教具)/.test(q)) return '鏡頭示範：①在時鐘探索室或音樂創作室，點左上方「實體鏡頭辨識」並允許瀏覽器使用相機；②把教具放在畫面中央，讓紅色時針色塊（R1）位於內圈、藍色分針色塊（R2）位於外圈；③保持畫面穩定，系統會讀取色塊位置並更新時間或音樂反饋。若不方便開鏡頭，可切回「滑鼠錶盤」拖曳指針作同樣示範。鏡頭辨識在本機瀏覽器執行。';
    if (/(阿拉伯|羅馬|換算|數字)/.test(q)) return '鐘面常見 12 個位置：阿拉伯數字 1–12，羅馬數字依序為 I、II、III、IV、V、VI、VII、VIII、IX、X、XI、XII。常見易混符號：IV=4（5 前少 1）、IX=9（10 前少 1）、XL=40、XC=90。日月觀測台使用 24 小時數值，會延伸到 XXIII=23；時間軸終點 24 顯示 XXIV。此專案以 N 表示 0。';
    if (/(12.?小時|24.?小時|上午|下午|午夜|中午)/.test(q)) return '12 小時制把一天分成上午／下午兩輪：凌晨 12 點是 00:00，上午 9 點是 09:00，中午 12 點是 12:00，下午 3 點是 15:00，晚上 11 點是 23:00。換算：上午 1–11 點通常保留小時；下午 1–11 點加 12；12 AM → 00:xx，12 PM → 12:xx。24 小時制不需要 AM/PM，從 00:00 到 23:59。';
    if (/(時針|分針|錶盤|滑鼠|操作|拖曳)/.test(q)) return '操作方式：在滿版錶盤上拖曳紅色時針調整小時、拖曳藍色分針調整分鐘；也可展開上方「⚙️ 錶盤／鏡頭功能」按鈕下方的設定面板，用加減按鈕微調。啟用 12:1 連動時，分針走一圈會帶動時針前進一小時；切換「分開自由轉」則可分開調整。觀察下方即時時間與語音／樂音回饋。';
    if (/(拍長|節奏|音高|半音|音符|音樂|和弦|琶音|五線譜|記譜|樂器)/.test(q) || room === 'music') return '音樂室的對應規則：\n• 阿拉伯模式：時針落在 1–12 的位置，依序選出 C、C♯、D、D♯、E、F、F♯、G、G♯、A、A♯、B 共 12 個半音；分針每分鐘位置的個位數（0–4）決定時值：0=全音符 4 拍、1=二分音符 2 拍、2=四分音符 1 拍、3=八分音符 0.5 拍、4=十六分音符 0.25 拍。\n• 羅馬模式：時針位置決定根音／調性（可在面板選大調或自然小調）；分針每 5 分鐘為一個和弦區段，依序對應：0–4 分=休止、5–9 分=I／i、10–14 分=ii／ii°、15–19 分=iii／III、20–24 分=IV／iv、25–29 分=V／v、30–34 分=vi／VI、35–39 分=vii°／VII、40–44 分=高八度主和弦、45–49 分=V7、50–54 分=Vsus4、55–59 分=iv／IV；大寫／小寫與和弦內容依大調或自然小調而異。系統將和弦音依序展開成琶音。\n• 展開上方「🎼 音樂記譜與樂器」按鈕下方的面板，可選鋼琴、木琴或尼龍吉他、試聽、加入五線譜、播放整首及匯出 WAV。';
    if (/(日月|觀測|太陽|月亮|場景|時間軸)/.test(q) || room === 'sky') return '日月觀測台以 24 小時制模擬一天。阿拉伯模式顯示 00–23；羅馬模式將小時與分鐘各自轉成羅馬數字，例如 15:30 → XV:XXX（15=XV、30=XXX），00:00 → N:N。拖曳太陽或月亮、拉動時間軸、使用播放／暫停與倍速按鈕，都能觀察破曉、正午、黃昏和午夜的變化。';
    if (/(成就|解鎖|努力|天賦|天文同好)/.test(q)) return '目前共有 5 項成就：音樂創作達人（播放整首超過 20 秒或下載超過 20 秒 WAV）、努力不懈（挑戰連續重來失敗 5 次）、天賦異稟（重來 1 次內通關）、天文同好（燈塔與湖畔鐘樓各看完 24 小時）、學而不怠（時鐘探索操作累計超過 1 小時）。進度保存在本機瀏覽器。';
    if (/(小星星|密碼)/.test(q)) return '《小星星》時鐘密碼：先將離合切到「脫開」。短針依序撥 1、1、8、8、10、10、8；對應長針（分）為 02、02、02、02、02、02、01。每撥一次按「+記譜」，最後按播放整首！';
    if (/(角度|夾角|3:30|直角)/.test(q)) return '時鐘夾角小知識：3:00 與 9:00 是直角 90°，6:00 是平角 180°。但 3:30 不是直角，因為分針走了半圈，時針也走到 3 和 4 的正中間，兩針夾角是 75°。';
    if (/(挑戰|答題|通關)/.test(q)) return '問題挑戰場可選每題 40 秒、60 秒或不限時；困難連續答對 7 題、標準累計答對 5 題、入門累計答對 3 題。滑鼠操作後按「✅ 確認作答」，鏡頭穩定 2 秒會自動判定。';
    if (/(你好|嗨|哈囉|開始)/.test(q)) return '你好！你可以直接問我「IV 是幾？」「下午 3:25 換成 24 小時制」「分針在 6 代表什麼？」或「如何開啟鏡頭辨識」。';
    return '我目前能回答本網站已設定的功能與教學內容。你可以試著問：時鐘指針怎麼操作、羅馬數字怎麼換算、12／24 小時制差異、音樂室時針與分針代表什麼、日月觀測台怎麼讀時間，或實體鏡頭如何使用。若問題涉及網站尚未實作的功能，我會明確告訴你。';
  }
  function speakTutorReply(text, button) {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      if (button) { button.textContent = '目前瀏覽器不支援語音'; button.disabled = true; }
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text || ''));
    utterance.lang = 'zh-TW';
    utterance.rate = 0.92;
    utterance.pitch = 1;
    if (button) {
      button.textContent = '⏹ 停止播報';
      utterance.onend = utterance.onerror = () => { button.textContent = '🔊 語音播報'; };
    }
    window.speechSynthesis.speak(utterance);
  }
  function appendTutorMessage(log, text, who) {
    if (!log) return;
    const bubble = document.createElement('div');
    bubble.className = 'chrono-msg ' + (who === 'user' ? 'user' : 'bot');
    const body = document.createElement('span');
    body.className = 'chrono-msg-body';
    body.textContent = text;
    bubble.appendChild(body);
    if (who !== 'user') {
      const speak = document.createElement('button');
      speak.type = 'button';
      speak.className = 'chrono-speak-btn';
      speak.textContent = '🔊 語音播報';
      speak.setAttribute('aria-label', '語音播報這則教學回答');
      speak.addEventListener('click', () => {
        if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
          speak.textContent = '🔊 語音播報';
        } else speakTutorReply(text, speak);
      });
      bubble.appendChild(speak);
    }
    log.appendChild(bubble);
    log.scrollTop = log.scrollHeight;
  }
  function bindTutor(formId, inputId, logId, roomGetter) {
    const form = document.getElementById(formId), input = document.getElementById(inputId), log = document.getElementById(logId);
    if (!form || !input || !log) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      appendTutorMessage(log, q, 'user');
      appendTutorMessage(log, tutorAnswer(q, roomGetter()), 'bot');
      input.value = '';
      input.focus();
    });
  }
  function openRoomTutor(room) {
    const data = getTutorData(room), backdrop = $('chronoTutorBackdrop');
    if (!data || !backdrop) return;
    $('chronoTutorTitle').textContent = data.title;
    $('chronoTutorSubtitle').textContent = teacherMode
      ? '依教學情境提供活動引導｜可隨時關閉並再次開啟'
      : '可點選常見問題，或輸入想知道的操作方法';
    $('chronoTutorIntro').textContent = data.intro;
    const topics = $('chronoTutorTopics'); topics.replaceChildren();
    data.topics.forEach(topic => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = topic;
      b.onclick = () => { appendTutorMessage($('chronoTutorLog'), topic, 'user'); appendTutorMessage($('chronoTutorLog'), getTutorPresetAnswer(room, topic), 'bot'); };
      topics.appendChild(b);
    });
    const log = $('chronoTutorLog'); log.replaceChildren();
    appendTutorMessage(log, tutorAnswer('開始教學', room), 'bot');
    backdrop.classList.remove('hidden');
    backdrop.dataset.room = room;
  }
  // 每個教學功能室都保留獨立的重新開啟入口；關閉浮窗後仍可隨時呼叫。
  const roomTutorLabels = { clock: '🕰️ 重新開啟教學引導', music: '🎼 重新開啟教學引導', sky: '☀️ 重新開啟教學引導', challenge: '🏆 重新開啟教學引導', achievements: '🏅 重新開啟教學引導' };
  Object.entries(roomTutorLabels).forEach(([room, label]) => {
    const page = window.__chronoPages?.[room];
    if (!page || page.querySelector('.chrono-reopen-tutor')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chrono-reopen-tutor';
    button.textContent = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => openRoomTutor(room));
    page.appendChild(button);
  });

  $('chronoTutorClose').addEventListener('click', () => $('chronoTutorBackdrop').classList.add('hidden'));
  $('chronoTutorBackdrop').addEventListener('click', e => { if (e.target === $('chronoTutorBackdrop')) $('chronoTutorBackdrop').classList.add('hidden'); });
  $('btnTutorTextSize').addEventListener('click', () => {
    const tutor = document.querySelector('.chrono-tutor');
    const isLarge = tutor.classList.toggle('large-text');
    $('btnTutorTextSize').setAttribute('aria-pressed', String(isLarge));
    $('btnTutorTextSize').textContent = isLarge ? '標準字' : '🔎 大字';
  });
  bindTutor('chronoTutorForm','chronoTutorInput','chronoTutorLog',()=>$('chronoTutorBackdrop').dataset.room || 'clock');
  bindTutor('guideTutorForm','guideTutorInput','guideTutorLog',()=>'guide');
  $('guideTutorLog') && appendTutorMessage($('guideTutorLog'),'你好！我是時光樂章指南助手。請輸入你遇到的操作問題，或點選上方常見問題。','bot');
  $('guideTutorTopics')?.addEventListener('click', e => {
    const b = e.target.closest('[data-tutor-q]'); if (!b) return;
    const q = b.dataset.tutorQ;
    appendTutorMessage($('guideTutorLog'), q, 'user');
    appendTutorMessage($('guideTutorLog'), getTutorPresetAnswer('guide', q), 'bot');
  });


  // =========================================================
  // 12. EVENT BINDINGS
  // =========================================================
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('clickable-hero')) { e.preventDefault(); window.__chronoShowPage('guide'); } });
  document.addEventListener('click', event => {
    const goTarget = event.target.closest('[data-go]');
    if (goTarget) window.__chronoShowPage(goTarget.dataset.go);
    const closeTarget = event.target.closest('[data-close-drawer]');
    if (closeTarget) closeAllDrawers();
  });

  $('globalHomeButton').onclick = () => window.__chronoShowPage('home');
  $('btnUseCameraMode').onclick = () => setInputMode('camera');
  $('btnUseMouseMode').onclick = () => setInputMode('mouse');
  $('btnToggleToolsDrawer').onclick = () => toggleDrawer('toolsDrawer');
  $('btnToggleMusicDrawer').onclick = () => toggleDrawer('musicDrawer');
  let classroomClearMode = localStorage.getItem('chronoClassroomClearMode') === 'true';
  function syncPresentationButtons() {
    const clearLabel = `📽️ 課堂清晰模式：${classroomClearMode ? '開' : '關'}`;
    document.body.classList.toggle('classroom-clear-mode', classroomClearMode);
    $('btnClassroomClearMode').setAttribute('aria-pressed', String(classroomClearMode));
    $('btnClassroomClearMode').textContent = clearLabel;
    const teacherClearToggle = $('tsToggleClassroomClear');
    if (teacherClearToggle) {
      teacherClearToggle.setAttribute('aria-pressed', String(classroomClearMode));
      teacherClearToggle.textContent = clearLabel;
    }
    if (window.__syncSkyDisplayModes) window.__syncSkyDisplayModes(classroomClearMode);
  }
  window.__setClassroomClearMode = enabled => {
    classroomClearMode = Boolean(enabled);
    localStorage.setItem('chronoClassroomClearMode', String(classroomClearMode));
    syncPresentationButtons();
  };
  $('btnClassroomClearMode').onclick = () => window.__setClassroomClearMode(!classroomClearMode);
  syncPresentationButtons();
  $('btnSimpleMode').setAttribute('aria-pressed', String(state.simpleMode));
  $('btnSimpleMode').textContent = state.simpleMode ? '🎈 低年級簡易模式：開' : '🎈 低年級簡易模式：關';
  document.body.classList.toggle('simple-mode', state.simpleMode);
  $('btnSimpleMode').onclick = () => {
    state.simpleMode = !state.simpleMode;
    localStorage.setItem('chronoSimpleMode', String(state.simpleMode));
    document.body.classList.toggle('simple-mode', state.simpleMode);
    $('btnSimpleMode').setAttribute('aria-pressed', String(state.simpleMode));
    $('btnSimpleMode').textContent = state.simpleMode ? '🎈 低年級簡易模式：開' : '🎈 低年級簡易模式：關';
    updateAll();
  };
  $('toggleAngleDisplay').onchange = updateAll;

  document.querySelectorAll('.main-mode-btn').forEach(btn => {
    btn.onclick = () => {
      state.mainMode = btn.dataset.main;
      localStorage.setItem('chronoMainMode', state.mainMode);
      document.querySelectorAll('.main-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
      if (window.__syncSkyNumeralMode) window.__syncSkyNumeralMode(state.mainMode);
      if (window.__playArcaneUiChime) window.__playArcaneUiChime('page');
      updateAll();
    };
  });

  function setPitchDisplayMode(mode) {
    state.pitchDisplayMode = mode;
    localStorage.setItem('chronoPitchDisplayMode', mode);
    $('btnPitchDisplayNotes').classList.toggle('active', mode === 'notes');
    $('btnPitchDisplayNotes').setAttribute('aria-pressed', String(mode === 'notes'));
    $('btnPitchDisplaySolfege').classList.toggle('active', mode === 'solfege');
    $('btnPitchDisplaySolfege').setAttribute('aria-pressed', String(mode === 'solfege'));
    updateAll();
    renderStaff();
  }
  $('btnPitchDisplayNotes').onclick = () => setPitchDisplayMode('notes');
  $('btnPitchDisplaySolfege').onclick = () => setPitchDisplayMode('solfege');
  $('btnPitchDisplayNotes').classList.toggle('active', state.pitchDisplayMode === 'notes');
  $('btnPitchDisplayNotes').setAttribute('aria-pressed', String(state.pitchDisplayMode === 'notes'));
  $('btnPitchDisplaySolfege').classList.toggle('active', state.pitchDisplayMode === 'solfege');
  $('btnPitchDisplaySolfege').setAttribute('aria-pressed', String(state.pitchDisplayMode === 'solfege'));

  $('btnToggleSfx').onclick = () => {
    state.uiSfx = !state.uiSfx;
    $('btnToggleSfx').textContent = state.uiSfx ? '✨ 音效：開' : '🔇 音效：關';
    if (state.uiSfx && window.__playArcaneUiChime) window.__playArcaneUiChime('page');
  };

  document.querySelectorAll('.seg-btn[data-audio]').forEach(btn => {
    btn.onclick = () => {
      unlockSpeechAndAudio();
      state.audioMode = btn.dataset.audio;
      document.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b === btn));
      clearHourDwell();
      clearTimeout(minDebounceTimer);
      const isVoice = state.audioMode === 'voice';
      $('voiceToolbar').classList.toggle('hidden', !isVoice);
      $('speechBubble').classList.toggle('hidden', !isVoice);
      if (isVoice) {
        loadZhVoices();
        const h = Math.floor(state.hour) % 12 || 12;
        const m = Math.round(state.minute) % 60;
        lastSpokenMin = m;
        speakZh(`已切換語音讀報，現在是${state.isPM ? '下午' : '上午'}${h}點${m === 0 ? '整' : m + '分'}`, true);
      }
      updateAll();
    };
  });

  $('btnTestVoice').onclick = () => {
    unlockSpeechAndAudio();
    loadZhVoices();
    const h = Math.floor(state.hour) % 12 || 12;
    const m = Math.round(state.minute) % 60;
    speakZh(`測試成功，現在是${state.isPM ? '下午' : '上午'}${h}點${m === 0 ? '整' : m + '分'}`, true);
  };

  // Clock quick controls
  $('btnAmPm').onclick = () => { state.isPM = !state.isPM; updateAll(); };
  $('btnMinusH').onclick = () => { unlockSpeechAndAudio(); state.hour = (state.hour + 11) % 12; updateAll(); triggerHandAudio('hour'); };
  $('btnPlusH').onclick  = () => { unlockSpeechAndAudio(); state.hour = (state.hour + 1) % 12; updateAll(); triggerHandAudio('hour'); };
  $('btnMinusM').onclick = () => stepMinute(-5);
  $('btnPlusM').onclick  = () => stepMinute(5);
  $('btnClutch').onclick = () => { state.clutch = !state.clutch; updateAll(); };
  $('btnReset12').onclick = () => { state.hour = 0; state.minute = 0; updateAll(); };
  $('chkRomanLens').onchange = updateAll;

  // Music Workshop controls
  $('instSelect').onchange = e => { state.instrument = e.target.value; updateAll(); };
  $('octaveSelect').onchange = e => { state.octave = +e.target.value; updateAll(); };
  $('scaleSelect').onchange = e => { state.scale = e.target.value; updateAll(); };
  $('bpmInput').onchange = e => { state.bpm = Math.max(40, Math.min(180, +e.target.value || 100)); };

  $('btnPreviewSound').onclick = () => {
    const m = getMusicState();
    if (m.mode === 'roman') playChordArpeggio(m.midis, m.beats, true);
    else playMidis(m.midis, m.beats);
  };
  $('btnRecordNote').onclick = () => {
    const m = getMusicState();
    const isArp = m.mode === 'roman';
    state.sequence.push({
      label: m.label, mode: m.mode, hSlot: m.hSlot, octave: state.octave,
      beats: m.beats, midis: m.midis, isArpeggio: isArp
    });
    if (isArp) playChordArpeggio(m.midis, m.beats, true);
    else playMidis(m.midis, m.beats);
    renderStaff();
    $('musicStatusNote').textContent = `已收錄：${m.label}${isArp ? ' 琵音' : ''}（${m.beats}拍），目前共 ${state.sequence.length} 個樂音。`;
  };
  $('btnCamRecordNote').onclick = () => $('btnRecordNote').click();

  let playTimers = [];
  function clearPlayTimers() {
    playTimers.forEach(t => clearTimeout(t));
    playTimers = [];
  }
  $('btnPlayTwinkleSample').onclick = () => {
    clearPlayTimers();
    const melody = [
      [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2],
      [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]
    ];
    const beatMs = 60000 / state.bpm;
    let delay = 0;
    melody.forEach(([midi, beats]) => {
      playTimers.push(setTimeout(() => playMidis([midi], beats), delay));
      delay += beatMs * beats;
    });
    $('musicStatusNote').textContent = '正在播放《小星星》範本；這段試聽不會改動目前五線譜。';
  };
  $('btnPlaySeq').onclick = () => {
    if (!state.sequence.length) {
      $('musicStatusNote').textContent = '目前樂譜是空的，請先按「＋ 記譜」加入音符。';
      return;
    }
    clearPlayTimers();
    const ctx = getAudioCtx();
    const secPerBeat = 60 / state.bpm;
    let t = ctx.currentTime + 0.05;
    let delayMs = 50;

    state.sequence.forEach((item, idx) => {
      const dur = item.beats * secPerBeat;
      if (item.midis && item.midis.length) {
        if (item.isArpeggio || item.midis.length > 1) {
          const arpMidis = buildChordArpeggioMidis(item.midis);
          const stepSec = Math.min(0.115, Math.max(0.065, (dur * 0.55) / arpMidis.length));
          arpMidis.forEach((m, i) => {
            const startT = t + i * stepSec;
            const noteDur = Math.max(0.22, dur - i * stepSec * 0.45);
            scheduleVoice(ctx, ctx.destination, midiToFreq(m), startT, noteDur, state.instrument, 0.85);
          });
        } else {
          item.midis.forEach(m => scheduleVoice(ctx, ctx.destination, midiToFreq(m), t, Math.max(0.14, dur * 0.92), state.instrument, 1));
        }
      }
      playTimers.push(setTimeout(() => renderStaff(idx), delayMs));
      t += dur;
      delayMs += dur * 1000;
    });
    if ((delayMs / 1000) > 20 && typeof unlockAch === 'function') unlockAch('music_master');
    playTimers.push(setTimeout(() => renderStaff(-1), delayMs + 80));
  };
  $('btnUndoNote').onclick = () => { clearPlayTimers(); state.sequence.pop(); renderStaff(); };
  $('btnClearSeq').onclick = () => { clearPlayTimers(); state.sequence = []; renderStaff(); $('musicStatusNote').textContent = '已清除五線譜。'; };
  $('btnExportWav').onclick = exportSequenceWav;

  // Challenge controls (single clean handler!)
  $('btnStartChallenge').onclick = startChallengeRun;
  $('challengeDifficulty').addEventListener('change', event => {
    state.challengeDifficulty = event.target.value;
    state.lastQIndex = -1;
    showChallengeStartScreen(false);
  });
  $('challengeTimeLimit').addEventListener('change', event => {
    state.challengeTimeLimit = Number(event.target.value);
    showChallengeStartScreen(false);
  });
  $('btnCheckAnswer').onclick = verifyChallengeAnswer;
  $('btnRestartChallenge').onclick = () => { achData.challengeFails = (achData.challengeFails || 0) + 1; achData.challengeRetriesInRun = (achData.challengeRetriesInRun || 0) + 1; saveAch(); if (achData.challengeFails >= 5) unlockAch('persistent'); showChallengeStartScreen(false); };
  $('btnOpenCamFromChallenge').onclick = () => {
    setInputMode('camera');
    if (!camStream) startCamera();
  };

  // Camera controls
  $('btnStartCam').onclick = startCamera;
  $('btnStartCamHero').onclick = startCamera;
  $('btnStopCam').onclick = stopCamera;
  $('camSens').addEventListener('input', () => {
    document.querySelectorAll('[data-camera-sensitivity]').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.cameraSensitivity) === Number($('camSens').value)));
    });
  });
  document.querySelectorAll('[data-camera-sensitivity]').forEach(button => {
    button.addEventListener('click', () => {
      $('camSens').value = button.dataset.cameraSensitivity;
      $('camSens').dispatchEvent(new Event('input', { bubbles: true }));
    });
  });


  // =========================================================
  // 13. ACHIEVEMENT SYSTEM (localStorage persistent)
  // =========================================================
  const ACH_STORAGE_KEY = 'chronotune_achievements_v1';
  const ACH_DEFS = [
    { id: 'music_master', icon: '🎵', title: '音樂創作達人', desc: '在音樂創作工坊下載一首長度大於 20 秒的 WAV 音檔，或播放整首的時間超過 20 秒。' },
    { id: 'persistent',   icon: '🔥', title: '努力不懈',     desc: '在問題挑戰場答題連續重來 5 次都未能達到通關條件。' },
    { id: 'gifted',       icon: '⚡', title: '天賦異稟',     desc: '在問題挑戰場答題重來 1 次以內即成功通關。' },
    { id: 'astronomer',   icon: '🔭', title: '天文同好',     desc: '將所有日月軌跡觀測台的場景（海邊燈塔、湖畔鐘樓）24 小時的變化都看完。' },
    { id: 'diligent',     icon: '⏳', title: '學而不怠',     desc: '在時鐘探索室操作錶盤時間累計超過 1 小時（3600 秒）。' }
  ];

  function defaultAchData() {
    return {
      unlocked: {},
      challengeFails: 0,
      challengeRetriesInRun: 0,
      skyHours: { lighthouse: [], lake: [] },
      clockActiveSec: 0,
      lastClockInteractTs: 0
    };
  }

  let achData = defaultAchData();
  try {
    const saved = JSON.parse(localStorage.getItem(ACH_STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      achData = Object.assign(defaultAchData(), saved);
      if (!achData.skyHours) achData.skyHours = { lighthouse: [], lake: [] };
      if (!Array.isArray(achData.skyHours.lighthouse)) achData.skyHours.lighthouse = [];
      if (!Array.isArray(achData.skyHours.lake)) achData.skyHours.lake = [];
    }
  } catch (_) {}

  function saveAch() {
    try { localStorage.setItem(ACH_STORAGE_KEY, JSON.stringify(achData)); } catch (_) {}
  }

  let achToastTimer = null;
  function showAchToast(title, icon) {
    const t = $('achToast');
    if (!t) return;
    t.innerHTML = `<span style="font-size:26px">${icon}</span><div><div style="font-size:11px;color:#ebd091;letter-spacing:1px">成就解鎖！</div><div>${title}</div></div>`;
    t.classList.add('show');
    clearTimeout(achToastTimer);
    achToastTimer = setTimeout(() => t.classList.remove('show'), 4000);
  }

  function unlockAch(id) {
    if (achData.unlocked[id]) return;
    achData.unlocked[id] = Date.now();
    saveAch();
    const def = ACH_DEFS.find(a => a.id === id);
    if (def) {
      if (window.__playArcaneUiChime) window.__playArcaneUiChime('sweep');
      showAchToast(def.title, def.icon);
    }
    renderAchievements();
  }

  function renderAchievements() {
    const unlockedCount = ACH_DEFS.filter(a => !!achData.unlocked[a.id]).length;
    const totalEl = $('achTotalUnlocked');
    if (totalEl) totalEl.textContent = String(unlockedCount);
    const homeCount = $('homeAchCount');
    if (homeCount) homeCount.textContent = `VIEW ACHIEVEMENTS (${unlockedCount} / ${ACH_DEFS.length}) →`;

    const grid = $('achGrid');
    if (!grid) return;

    const getProg = (id) => {
      if (id === 'music_master') return achData.unlocked[id] ? { pct: 100, label: '已達成 (>20秒)' } : { pct: 0, label: '尚未達成' };
      if (id === 'persistent') {
        const v = Math.min(5, achData.challengeFails || 0);
        return { pct: (v / 5) * 100, label: `連續失敗重來：${v} / 5` };
      }
      if (id === 'gifted') return achData.unlocked[id] ? { pct: 100, label: '已達成' } : { pct: 0, label: `本次重來次數：${achData.challengeRetriesInRun || 0}` };
      if (id === 'astronomer') {
        const lh = new Set(achData.skyHours.lighthouse || []).size;
        const lk = new Set(achData.skyHours.lake || []).size;
        return { pct: ((lh + lk) / 48) * 100, label: `燈塔 ${lh}/24h・鐘樓 ${lk}/24h` };
      }
      if (id === 'diligent') {
        const sec = Math.min(3600, Math.floor(achData.clockActiveSec || 0));
        const mm = Math.floor(sec / 60), ss = sec % 60;
        return { pct: (sec / 3600) * 100, label: `累計 ${mm}分${ss}秒 / 60分` };
      }
      return { pct: 0, label: '' };
    };

    grid.innerHTML = ACH_DEFS.map(a => {
      const done = !!achData.unlocked[a.id];
      const p = getProg(a.id);
      return `
        <article class="ach-card ${done ? 'unlocked' : ''}">
          <div class="ach-head">
            <span class="ach-icon">${a.icon}</span>
            <span class="ach-badge">${done ? '✓ 已解鎖' : '未解鎖'}</span>
          </div>
          <h3 class="ach-title">${a.title}</h3>
          <p class="ach-desc">${a.desc}</p>
          <div class="ach-prog-track"><div class="ach-prog-fill" style="width:${done ? 100 : p.pct}%"></div></div>
          <div class="ach-prog-text"><span>進度</span><span>${p.label}</span></div>
        </article>
      `;
    }).join('');
  }

  // Track clock exploration room active operation time (1 hour = 3600s)
  function recordClockActivity() {
    if (state.page !== 'clock') return;
    const now = Date.now();
    if (achData.lastClockInteractTs > 0) {
      const dtSec = Math.min(15, (now - achData.lastClockInteractTs) / 1000);
      if (dtSec > 0) achData.clockActiveSec = (achData.clockActiveSec || 0) + dtSec;
    }
    achData.lastClockInteractTs = now;
    if (achData.clockActiveSec >= 3600) unlockAch('diligent');
    saveAch();
  }

  $('clockWrap').addEventListener('pointermove', () => { if (dragging) recordClockActivity(); });
  $('clockWrap').addEventListener('pointerdown', recordClockActivity);
  ['btnMinusH', 'btnPlusH', 'btnMinusM', 'btnPlusM', 'btnAmPm', 'btnReset12'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('click', recordClockActivity);
  });

  // Listen to sky observatory 24h messages
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || d.type !== 'chrono-sky-hour') return;
    if (d.scene !== 'lighthouse' && d.scene !== 'lake') return;
    const hr = Number(d.hour);
    if (Number.isNaN(hr) || hr < 0 || hr > 23) return;
    const arr = achData.skyHours[d.scene] || (achData.skyHours[d.scene] = []);
    if (!arr.includes(hr)) {
      arr.push(hr);
      saveAch();
      const lhCount = new Set(achData.skyHours.lighthouse).size;
      const lkCount = new Set(achData.skyHours.lake).size;
      if (lhCount >= 24 && lkCount >= 24) unlockAch('astronomer');
      if (state.page === 'achievements') renderAchievements();
    }
  });

  // Reset achievements button
  const btnResetAch = $('btnResetAch');
  if (btnResetAch) {
    btnResetAch.onclick = () => {
      if (confirm('確定要重置所有成就進度嗎？')) {
        achData = defaultAchData();
        saveAch();
        renderAchievements();
      }
    };
  }

  renderAchievements();

  // Initialize
  initClockSvg();
  document.body.classList.toggle('simple-mode', state.simpleMode);
  document.querySelectorAll('.main-mode-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.main === state.mainMode));
  window.__syncSkyNumeralMode(state.mainMode);
  updateAll();
  renderStaff();
  setInputMode('mouse');
})();
