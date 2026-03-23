// ════════════════════════════════════════════════════════
//  VOICE ASSISTANT — Web Speech API
//  Page par jo bhi likha hai wohi bolta hai.
//  Kuch bhi change karo HTML mein — voice bhi wahi bolegi.
// ════════════════════════════════════════════════════════

// ── State ─────────────────────────────────────────────────
var synth         = window.speechSynthesis;
var selectedVoice = null;
var activeBtn     = null;   // currently playing button id
var paused        = false;
var utt           = null;

// ── Voice presets (matched to browser voices) ─────────────
var PRESETS = [
  { icon: '🇮🇳', name: 'Riya',     lang: 'hi-IN', match: null },
  { icon: '🇮🇳', name: 'Aryan',    lang: 'en-IN', match: null },
  { icon: '🇺🇸', name: 'Samantha', lang: 'en-US', match: 'Samantha' },
  { icon: '🇺🇸', name: 'Zira',     lang: 'en-US', match: 'Zira' },
  { icon: '🇬🇧', name: 'George',   lang: 'en-GB', match: 'UK English Male' },
  { icon: '🇬🇧', name: 'Serena',   lang: 'en-GB', match: 'UK English Female' },
 
];

// ── Section text — reads directly from the page ───────────
//    Jo bhi HTML mein change karo, voice wahi bolegi
function getText(sec) {
  var el = document.getElementById(sec + '-text');
  return el ? el.innerText.trim() : '';
}

// ── Build voice selector cards ────────────────────────────
function buildVoices() {
  var all  = synth.getVoices();
  var list = document.getElementById('voiceList');
  if (!list) return;
  list.innerHTML = '';

  var added = 0;

  PRESETS.forEach(function(p) {
    // Find browser voice by match string or language
    var v = null;
    if (p.match) {
      v = all.find(function(x) {
        return x.name.toLowerCase().indexOf(p.match.toLowerCase()) >= 0;
      });
    }
    if (!v) {
      v = all.find(function(x) { return x.lang === p.lang; });
    }
    if (!v) return; // not available in this browser

    var card = document.createElement('div');
    card.className = 'v-card' + (added === 0 ? ' on' : '');
    card.innerHTML =
      '<span class="vi">' + p.icon + '</span>' +
      '<div>' +
        '<div class="vn">' + p.name + '</div>' +
        '<div class="vd">' + v.lang + '</div>' +
      '</div>';

    // On click — select this voice
    (function(voice, preset) {
      card.addEventListener('click', function() {
        synth.cancel();
        resetAll();
        document.querySelectorAll('.v-card').forEach(function(c) { c.classList.remove('on'); });
        card.classList.add('on');
        selectedVoice = voice;
        setStatus('about', '"' + preset.name + '" voice select hua — Play dabao', '');
      });
    })(v, p);

    // Auto-select first card
    if (added === 0) {
      selectedVoice = v;
      setStatus('about', '"' + p.name + '" voice select hua — Play dabao', '');
    }

    list.appendChild(card);
    added++;
  });

  // Fallback — show all voices if no preset matched
  if (added === 0) {
    all.slice(0, 8).forEach(function(v, i) {
      var card = document.createElement('div');
      card.className = 'v-card' + (i === 0 ? ' on' : '');
      var shortName = v.name.split(' ').slice(0, 2).join(' ');
      card.innerHTML =
        '<span class="vi">🔊</span>' +
        '<div>' +
          '<div class="vn">' + shortName + '</div>' +
          '<div class="vd">' + v.lang + '</div>' +
        '</div>';

      (function(voice, sn) {
        card.addEventListener('click', function() {
          synth.cancel();
          resetAll();
          document.querySelectorAll('.v-card').forEach(function(c) { c.classList.remove('on'); });
          card.classList.add('on');
          selectedVoice = voice;
          setStatus('about', '"' + sn + '" voice select hua — Play dabao', '');
        });
      })(v, shortName);

      if (i === 0) {
        selectedVoice = v;
        setStatus('about', '"' + shortName + '" voice select hua — Play dabao', '');
      }

      list.appendChild(card);
    });
  }
}

// ── Play / Pause / Resume toggle ──────────────────────────
function play(sec) {
  var btnId = 'btn-' + sec;

  // Same section — pause or resume
  if (activeBtn === btnId) {
    if (!paused) {
      synth.pause();
      paused = true;
      setBtnState(btnId, 'paused');
      setStatus(sec, '⏸ Paused — dobara dabao resume ke liye', '');
    } else {
      synth.resume();
      paused = false;
      setBtnState(btnId, 'playing');
      setStatus(sec, '🔊 Playing...', 'ok');
    }
    return;
  }

  // Different section — stop current, start new
  synth.cancel();
  resetAll();

  var text = getText(sec);
  if (!text) {
    setStatus(sec, '⚠️ Koi text nahi mila', 'err');
    return;
  }

  utt = new SpeechSynthesisUtterance(text);

  // Set selected voice
  if (selectedVoice) utt.voice = selectedVoice;
  utt.lang   = selectedVoice ? selectedVoice.lang : 'en-IN';
  utt.rate   = 0.92;
  utt.pitch  = 1.0;
  utt.volume = 1.0;

  utt.onstart = function() {
    activeBtn = btnId;
    paused    = false;
    setBtnState(btnId, 'playing');
    setStatus(sec, '🔊 Playing...', 'ok');
  };

  utt.onend = function() {
    setBtnState(btnId, 'idle');
    setStatus(sec, '✅ Done! Phir se sunne ke liye Play dabao', 'ok');
    activeBtn = null;
    paused    = false;
  };

  utt.onerror = function(e) {
    resetAll();
    setStatus(sec, '❌ Error aaya: ' + e.error, 'err');
  };

  synth.speak(utt);
}

// ── Reset all buttons to idle ─────────────────────────────
function resetAll() {
  ['about', 'skills', 'contact'].forEach(function(s) {
    setBtnState('btn-' + s, 'idle');
  });
  activeBtn = null;
  paused    = false;
}

// ── Set button visual state ───────────────────────────────
function setBtnState(btnId, state) {
  var btn  = document.getElementById(btnId);
  if (!btn) return;
  var text = btn.querySelector('.p-text');
  var orig = { 'btn-about': 'Play with AI Voice', 'btn-skills': 'Listen to My Skills', 'btn-contact': 'Listen to Contact Info' };

  if (state === 'playing') {
    btn.classList.add('playing');
    if (text) text.textContent = 'Playing — click to pause';
  } else if (state === 'paused') {
    btn.classList.remove('playing');
    if (text) text.textContent = 'Resume';
  } else {
    btn.classList.remove('playing');
    if (text) text.textContent = orig[btnId] || 'Play';
  }
}

// ── Set status message ────────────────────────────────────
function setStatus(sec, msg, type) {
  var el = document.getElementById('status-' + sec);
  if (!el) return;
  el.textContent = msg;
  el.className   = 'p-status' + (type ? ' ' + type : '');
}

// ── Init — Chrome loads voices async ─────────────────────
synth.onvoiceschanged = buildVoices;
setTimeout(buildVoices, 300);