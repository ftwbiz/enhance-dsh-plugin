// SPDX-License-Identifier: MIT
// Enhance captions — client plugin for DeepSeek Harness.
// Renders the caption overlay and uses the system speech synthesizer. No network calls.
window.__ModuleLoader__.load({
  id: '@local/enhance-voice',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    let ReactDOM = null;
    try { ReactDOM = require('react-dom'); } catch (e) {}

    const NS = 'enhance-voice';
    const DICTS = {
      en: { speak: 'Enhance', stop: 'Stop', title: 'ENHANCE', toggleOn: 'Enhance on', toggleOff: 'Enhance off' },
      zh: { speak: '朗读', stop: '停止', title: 'ENHANCE', toggleOn: 'Enhance 已开', toggleOff: 'Enhance 已关' },
    };

    // ---- caption state ----
    const ctrl = {
      state: { id: null, sentence: '', index: 0, total: 0, visible: false, paused: false, highlight: -1 },
      listeners: new Set(),
      set(patch) {
        this.state = Object.assign({}, this.state, patch);
        this.listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
      },
      subscribe(fn) {
        this.listeners.add(fn);
        var self = this;
        return function () { self.listeners.delete(fn); };
      },
    };
    function subscribeCap(fn) { return ctrl.subscribe(fn); }
    function getCap() { return ctrl.state; }

    // ---- shared selected voice ----
    function voiceKey(v) {
      if (!v) return '';
      try { return v.voiceURI || v.name || ''; } catch (e) { return v.name || ''; }
    }
    function voiceRef(v) {
      if (!v) return null;
      return {
        uri: v.voiceURI || null,
        name: v.name || null,
        lang: v.lang || null,
      };
    }
    function normVoice(s) { return String(s || '').toLowerCase(); }
    function findVoice(vs, stored) {
      if (!vs || !vs.length || !stored) return null;
      var i;
      if (stored.uri) {
        for (i = 0; i < vs.length; i++) if (vs[i].voiceURI === stored.uri) return vs[i];
        for (i = 0; i < vs.length; i++) if (normVoice(vs[i].voiceURI) === normVoice(stored.uri)) return vs[i];
      }
      if (stored.name) {
        for (i = 0; i < vs.length; i++) if (vs[i].name === stored.name) return vs[i];
        for (i = 0; i < vs.length; i++) if (normVoice(vs[i].name) === normVoice(stored.name)) return vs[i];
        var sn = normVoice(stored.name);
        for (i = 0; i < vs.length; i++) {
          var vn = normVoice(vs[i].name);
          if (stored.lang && vs[i].lang && normVoice(vs[i].lang) !== normVoice(stored.lang)) continue;
          if (vn && (vn.indexOf(sn + ' ') === 0 || vn.indexOf(sn + '(') === 0 || vn.indexOf(sn + '-') === 0)) return vs[i];
        }
      }
      return null;
    }
    function readStoredVoice() {
      try {
        var raw = localStorage.getItem('enhance-voice-v2');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && (parsed.uri || parsed.name)) {
            return { uri: parsed.uri || null, name: parsed.name || null, lang: parsed.lang || null };
          }
        }
      } catch (e) {}
      try {
        var legacy = localStorage.getItem('enhance-voice-name');
        if (legacy) return { uri: null, name: legacy, lang: null };
      } catch (e) {}
      return null;
    }
    function persistVoice(voice) {
      try {
        if (voice) {
          localStorage.setItem('enhance-voice-v2', JSON.stringify(voice));
          if (voice.name) localStorage.setItem('enhance-voice-name', voice.name);
        } else {
          localStorage.removeItem('enhance-voice-v2');
          localStorage.removeItem('enhance-voice-name');
        }
      } catch (e) {}
    }
    var voiceStore = {
      voice: null,
      voiceObj: null,
      listeners: new Set(),
      set: function (voice, voiceObj) {
        this.voice = voice || null;
        this.voiceObj = voiceObj || null;
        persistVoice(this.voice);
        this.listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
      },
      sync: function (voice) {
        this.voice = voice || null;
        this.voiceObj = null;
        this.listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
      },
      subscribe: function (fn) {
        this.listeners.add(fn);
        var self = this;
        return function () { self.listeners.delete(fn); };
      },
    };
    voiceStore.voice = readStoredVoice();
    function subscribeVoice(fn) { return voiceStore.subscribe(fn); }
    function getVoiceSnapshot() { return voiceStore.voice; }
    try {
      window.addEventListener('storage', function (e) {
        if (e.key === 'enhance-voice-v2' || e.key === 'enhance-voice-name') {
          voiceStore.sync(readStoredVoice());
        }
      });
    } catch (e) {}

    // Warm the voice list so every caption can use the saved voice immediately.
    var voicesCache = [];
    function refreshVoices() {
      try {
        if (!window.speechSynthesis) return voicesCache;
        var got = speechSynthesis.getVoices();
        if (got && got.length) {
          voicesCache = Array.prototype.slice.call(got);
          if (voiceStore.voice && !voiceStore.voiceObj) {
            var found = findVoice(voicesCache, voiceStore.voice);
            if (found) voiceStore.voiceObj = found;
          }
        }
      } catch (e) {}
      return voicesCache;
    }
    try {
      if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    } catch (e) {}
    refreshVoices();

    var enabledStore = {
      state: true,
      listeners: new Set(),
      set: function (v) {
        this.state = !!v;
        this.listeners.forEach(function (fn) { try { fn(); } catch (e) {} });
      },
      subscribe: function (fn) {
        this.listeners.add(fn);
        var self = this;
        return function () { self.listeners.delete(fn); };
      },
    };
    try { if (localStorage.getItem('enhance-enabled') === '0') enabledStore.state = false; } catch (e) {}
    function subscribeEnabled(fn) { return enabledStore.subscribe(fn); }
    function getEnabledSnapshot() { return enabledStore.state; }

    let token = 0;
    let timer = 0;
    let hlTimer = 0;
    let sentences = [];
    let currentIndex = 0;
    let paused = false;

    function clearTimer() {
      if (timer) { clearTimeout(timer); timer = 0; }
    }
    function cancelSpeech() {
      try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    }

    function pickVoice() {
      try {
        var vs = refreshVoices();
        if (voiceStore.voice) {
          var chosen = findVoice(vs, voiceStore.voice);
          if (chosen) return chosen;
          if (voiceStore.voiceObj) return voiceStore.voiceObj;
        }
        if (!vs || !vs.length) return null;
        var prefs = ['Google UK English Female', 'Serena', 'Kate', 'Sonia', 'Libby', 'Maisie', 'Martha', 'Hazel', 'Alice', 'Ava', 'Zoe'];
        for (var p = 0; p < prefs.length; p++) {
          for (var i = 0; i < vs.length; i++) {
            if (vs[i].name && vs[i].name.toLowerCase().indexOf(prefs[p].toLowerCase()) !== -1) return vs[i];
          }
        }
        for (var j = 0; j < vs.length; j++) {
          if (vs[j].lang && vs[j].lang.indexOf('en-GB') === 0) return vs[j];
        }
      } catch (e) {}
      return null;
    }

    function chosenVoiceLoaded() {
      if (!voiceStore.voice) return true;
      if (voiceStore.voiceObj) return true;
      var vs = refreshVoices();
      if (findVoice(vs, voiceStore.voice)) return true;
      return false;
    }

    function waitForVoices(myToken, go) {
      if (chosenVoiceLoaded()) { go(); return; }
      var dead = false;
      var timerId = 0;
      function cleanup() {
        dead = true;
        if (timerId) { clearTimeout(timerId); timerId = 0; }
        try { speechSynthesis.removeEventListener('voiceschanged', onChanged); } catch (e) {}
      }
      function finish() {
        if (dead) return;
        cleanup();
        if (myToken === token) go();
      }
      function onChanged() {
        if (dead) return;
        if (myToken !== token) { cleanup(); return; }
        refreshVoices();
        if (chosenVoiceLoaded()) finish();
      }
      try { speechSynthesis.addEventListener('voiceschanged', onChanged); } catch (e) {}
      timerId = setTimeout(finish, 1200);
      if (chosenVoiceLoaded()) finish();
    }

    function restartCurrentSentence() {
      if (!ctrl.state.visible || paused) return;
      token++;
      clearTimer();
      if (hlTimer) { clearInterval(hlTimer); hlTimer = 0; }
      cancelSpeech();
      speakCurrent();
    }

    function plainText(md) {
      return String(md || '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/[*_~>]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function speechText(s) {
      return String(s || '')
        .replace(/[’‘]/g, "'")
        .replace(/[^\p{L}\p{N}\s']/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }

    function splitSentences(text) {
      var parts = text.split(/(?<=[.!?…])\s+/);
      var out = [];
      parts.forEach(function (p) {
        p = p.trim();
        while (p.length > 280) {
          var cut = p.lastIndexOf(' ', 250);
          if (cut < 90) cut = 250;
          out.push(p.slice(0, cut));
          p = p.slice(cut).trim();
        }
        if (p) out.push(p);
      });
      return out;
    }

    function stopShow() {
      clearTimer();
      token++;
      paused = false;
      sentences = [];
      currentIndex = 0;
      if (hlTimer) { clearInterval(hlTimer); hlTimer = 0; }
      cancelSpeech();
      ctrl.set({ visible: false, id: null, sentence: '', index: 0, total: 0, paused: false, highlight: -1 });
    }

    function speakCurrent() {
      if (!ctrl.state.visible) return;
      var myToken = token;
      var sentence = sentences[currentIndex];
      var speech = speechText(sentence);
      var words = speech.trim() ? speech.trim().split(/\s+/).length : 0;
      ctrl.set({ sentence: sentence, index: currentIndex, paused: false, highlight: -1 });
      var finished = false;
      if (hlTimer) { clearInterval(hlTimer); hlTimer = 0; }
      var boundarySeen = false;
      hlTimer = setInterval(function () {
        if (myToken !== token || finished) { clearInterval(hlTimer); hlTimer = 0; return; }
        if (!boundarySeen) {
          var next = ctrl.state.highlight + 1;
          if (next < words) ctrl.set({ highlight: next });
        }
      }, 250);
      timer = setTimeout(function () { done(); }, Math.max(2600, Math.max(1, words) * 380 + 1400));
      function done() {
        if (finished || myToken !== token) return;
        finished = true;
        clearTimer();
        if (hlTimer) { clearInterval(hlTimer); hlTimer = 0; }
        if (currentIndex + 1 >= sentences.length) { stopShow(); return; }
        currentIndex++;
        token++;
        speakCurrent();
      }
      try {
        if (window.speechSynthesis) {
          speechSynthesis.cancel();
          var u = new SpeechSynthesisUtterance(speech);
          u.lang = 'en-GB';
          u.rate = 1.05;
          u.pitch = 1.0;
          var v = pickVoice();
          if (v) {
            u.voice = v;
            if (v.lang) u.lang = v.lang;
          }
          u.onboundary = function (ev) {
            if (myToken !== token || finished) return;
            if (!ev || typeof ev.charIndex !== 'number') return;
            boundarySeen = true;
            var before = speech.slice(0, ev.charIndex);
            var idx = before.split(/\s+/).filter(function (x) { return x; }).length;
            if (idx >= words) idx = words - 1;
            if (idx < 0) idx = 0;
            ctrl.set({ highlight: idx });
          };
          u.onend = function () { done(); };
          speechSynthesis.speak(u);
        }
      } catch (e) {}
    }

    function startShow(messageId, text) {
      clearTimer();
      token++;
      cancelSpeech();
      paused = false;
      sentences = splitSentences(plainText(text));
      currentIndex = 0;
      if (!sentences.length) { stopShow(); return; }
      var myToken = token;
      ctrl.set({ id: messageId, visible: true, sentence: sentences[0], index: 0, total: sentences.length, paused: false, highlight: -1 });
      waitForVoices(myToken, function () {
        if (myToken === token) speakCurrent();
      });
    }

    function togglePause() {
      if (!ctrl.state.visible) return;
      if (paused) {
        paused = false;
        token++;
        clearTimer();
        ctrl.set({ paused: false });
        speakCurrent();
      } else {
        paused = true;
        token++;
        clearTimer();
        cancelSpeech();
        ctrl.set({ paused: true });
      }
    }

    function nextSentence() {
      if (!ctrl.state.visible) return;
      if (currentIndex + 1 >= sentences.length) { stopShow(); return; }
      currentIndex++;
      token++;
      clearTimer();
      cancelSpeech();
      paused = false;
      speakCurrent();
    }

    function prevSentence() {
      if (!ctrl.state.visible) return;
      if (currentIndex > 0) currentIndex--;
      token++;
      clearTimer();
      cancelSpeech();
      paused = false;
      speakCurrent();
    }

    function blocksToText(blocks) {
      if (!blocks) return '';
      var out = [];
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        if (b && b.kind === 'text' && b.text) out.push(b.text);
      }
      return out.join('\n').trim();
    }

    function findText(snapshot, messageId) {
      if (!snapshot || !snapshot.nodes) return '';
      var vals = [];
      try {
        if (typeof snapshot.nodes.values === 'function') vals = snapshot.nodes.values();
        else if (snapshot.order) vals = snapshot.order.map(function (k) { return snapshot.nodes.get(k); }).filter(Boolean);
      } catch (e) { return ''; }
      for (var i = 0; i < vals.length; i++) {
        var n = vals[i];
        if (!n || !n.data) continue;
        if (n.kind === 'turn-tail' && n.data.closing && n.data.closing.finalNode && n.data.closing.finalNode.messageId === messageId) {
          return blocksToText(n.data.closing.finalNode.blocks || n.data.closing.blocks);
        }
        if (n.kind === 'assistant-step' && n.data.finalNode && n.data.finalNode.messageId === messageId) {
          var t = blocksToText(n.data.finalNode.blocks || n.data.blocks);
          if (t) return t;
        }
      }
      return '';
    }

    function latestId(snapshot) {
      if (!snapshot || !snapshot.nodes) return null;
      var vals = [];
      try {
        if (typeof snapshot.nodes.values === 'function') vals = snapshot.nodes.values();
      } catch (e) { return null; }
      var latest = null;
      for (var i = 0; i < vals.length; i++) {
        var n = vals[i];
        if (!n || !n.data) continue;
        var id = null;
        if (n.kind === 'turn-tail' && n.data.closing && n.data.closing.finalNode) id = n.data.closing.finalNode.messageId || null;
        else if (n.kind === 'assistant-step' && n.data.finalNode) id = n.data.finalNode.messageId || null;
        if (id) latest = id;
      }
      return latest;
    }

    var autoBoot = new Set();
    var autoLast = new Map();

    function VoiceSelect() {
      var vstate = React.useState(function () { return refreshVoices().slice(); });
      var voices = vstate[0], setVoices = vstate[1];
      var selected = React.useSyncExternalStore(subscribeVoice, getVoiceSnapshot);
      React.useEffect(function () {
        function load() {
          setVoices(refreshVoices().slice());
        }
        load();
        try { speechSynthesis.addEventListener('voiceschanged', load); } catch (e) {}
        return function () { try { speechSynthesis.removeEventListener('voiceschanged', load); } catch (e) {} };
      }, []);
      function onChange(e) {
        var val = e.target.value;
        var picked = null;
        for (var i = 0; i < voices.length; i++) {
          if (voiceKey(voices[i]) === val) { picked = voices[i]; break; }
        }
        if (!picked && val) return;
        voiceStore.set(picked ? voiceRef(picked) : null, picked);
        if (ctrl.state.visible) restartCurrentSentence();
      }
      var matched = findVoice(voices, selected);
      var value = matched ? voiceKey(matched) : (selected ? (selected.uri || selected.name || '') : '');
      var opts = [h('option', { key: '__default', value: '' }, 'Default (British female)')];
      for (var i = 0; i < voices.length; i++) {
        var v = voices[i];
        opts.push(h('option', { key: 'v' + i, value: voiceKey(v) }, v.name + ' (' + (v.lang || '?') + ')'));
      }
      if (selected && voices.length > 0 && !matched) {
        opts.push(h('option', { key: '__missing', value: selected.uri || selected.name || '__missing', disabled: true }, (selected.name || selected.uri || 'Voice') + ' (unavailable)'));
      }
      return h('select', {
        value: value,
        onChange: onChange,
        title: selected && voices.length > 0 && !matched ? 'Voice unavailable' : 'Voice',
        'aria-label': 'Voice',
        style: {
          pointerEvents: 'auto', cursor: 'pointer', maxWidth: '190px',
          background: '#151a22', color: '#c8d3e0', border: '1px solid rgba(255,255,255,.16)',
          borderRadius: '6px', padding: '2px 6px', font: '500 11px/1.2 ui-sans-serif,system-ui,sans-serif',
          letterSpacing: '0', textTransform: 'none',
        },
      }, opts);
    }

    function renderSentence(sentence, hi) {
      var out = [];
      var re = /\S+/g;
      var m;
      var last = 0;
      var idx = 0;
      while ((m = re.exec(sentence))) {
        if (m.index > last) out.push(sentence.slice(last, m.index));
        out.push(h('span', {
          key: 'w' + idx,
          style: idx === hi ? {
            color: '#ffb347',
            textDecoration: 'underline',
            textDecorationThickness: '4px',
            textUnderlineOffset: '6px',
          } : undefined,
        }, m[0]));
        last = m.index + m[0].length;
        idx++;
      }
      if (last < sentence.length) out.push(sentence.slice(last));
      return out;
    }

    var BTN_STYLE = {
      pointerEvents: 'auto', cursor: 'pointer',
      background: '#151a22', color: '#c8d3e0', border: '1px solid rgba(255,255,255,.16)',
      borderRadius: '6px', padding: '3px 7px',
      font: '600 11px/1.2 ui-sans-serif,system-ui,sans-serif', letterSpacing: '0',
    };

    function Overlay(props) {
      var st = React.useSyncExternalStore(subscribeCap, getCap);
      React.useEffect(function () {
        if (!st.visible || st.id !== props.messageId) return;
        function onKey(e) {
          var t = e.target;
          var tag = t && t.tagName;
          var typing = tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable);
          if (e.key === 'Escape') { e.preventDefault(); stopShow(); return; }
          if (typing) return;
          if (e.key === 'ArrowRight') { e.preventDefault(); nextSentence(); }
          else if (e.key === 'ArrowLeft') { e.preventDefault(); prevSentence(); }
          else if (e.key === ' ') { e.preventDefault(); togglePause(); }
        }
        window.addEventListener('keydown', onKey, true);
        return function () { window.removeEventListener('keydown', onKey, true); };
      }, [st.visible, st.id, props.messageId]);
      if (!st.visible || st.id !== props.messageId || !st.sentence) return null;
      var box = h('div', {
        style: {
          position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
          width: 'min(640px, 90vw)', minHeight: '420px', zIndex: 2147483647, pointerEvents: 'none',
          display: 'flex', flexDirection: 'column',
          background: 'rgba(9,11,15,.97)', color: '#f2f6fa',
          border: '1px solid rgba(255,255,255,.16)', borderRadius: '18px',
          padding: '20px 30px 26px', boxShadow: '0 24px 80px rgba(0,0,0,.65)',
          font: '600 32px/1.35 ui-sans-serif,-apple-system,"Segoe UI",Roboto,Arial,sans-serif',
        },
      },
        h('div', {
          style: {
            display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px',
            font: '700 10px/1 ui-sans-serif,sans-serif', letterSpacing: '.14em', color: '#94a1b2',
          },
        },
          h('span', { style: { width: '6px', height: '6px', borderRadius: '50%', background: '#ff9b2f', flex: 'none' } }),
          h('span', null, props.title || 'ENHANCE'),
          h('span', { style: { marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px' } },
            h(VoiceSelect),
            h('button', { type: 'button', title: 'Previous (Left arrow)', style: BTN_STYLE, onClick: prevSentence }, 'Prev'),
            h('button', { type: 'button', title: st.paused ? 'Resume (Space)' : 'Pause (Space)', style: BTN_STYLE, onClick: togglePause }, st.paused ? 'Play' : 'Pause'),
            h('button', { type: 'button', title: 'Next (Right arrow)', style: BTN_STYLE, onClick: nextSentence }, 'Next'),
            h('button', { type: 'button', title: 'Exit (Esc)', style: BTN_STYLE, onClick: stopShow }, 'Exit')
          ),
          h('span', { style: { marginLeft: '8px', color: '#6f7b8b', letterSpacing: '.08em' } }, (st.index + 1) + ' / ' + st.total)
        ),
        h('div', { style: { flex: '1', display: 'flex', alignItems: 'center' } },
          h('div', null, renderSentence(st.sentence, st.highlight))
        ),
        h('a', {
          href: 'https://x.com/ftwbiz',
          target: '_blank',
          rel: 'noreferrer',
          title: '@ftwbiz on X',
          style: {
            position: 'absolute', right: '18px', bottom: '8px',
            color: '#dfe7f0', font: '800 16px/1 ui-sans-serif,sans-serif',
            letterSpacing: '.16em', opacity: 0.45, textDecoration: 'none',
            pointerEvents: 'auto', cursor: 'pointer',
          },
        }, '@ftwbiz')
      );
      var dim = h('div', {
        style: { position: 'fixed', inset: 0, background: 'rgba(3,5,8,.55)', zIndex: 2147483646, pointerEvents: 'none' },
      });
      var frag = h(React.Fragment, null, dim, box);
      if (ReactDOM && ReactDOM.createPortal) return ReactDOM.createPortal(frag, document.body);
      return frag;
    }

    function EnhanceButton(props) {
      var messageId = props.messageId;
      var chatHook = props.useChat;
      var text = typeof chatHook === 'function' ? chatHook(function (snapshot) { return findText(snapshot, messageId); }) : '';
      var isLatest = typeof chatHook === 'function' ? chatHook(function (snapshot) { return latestId(snapshot) === messageId; }) : false;
      var st = React.useSyncExternalStore(subscribeCap, getCap);
      var enabled = React.useSyncExternalStore(subscribeEnabled, getEnabledSnapshot);
      var sessionId = props.sessionId;
      var t = typeof props.t === 'function' ? props.t : function (k) { return k; };

      React.useEffect(function () {
        if (!enabled) stopShow();
      }, [enabled]);

      React.useEffect(function () {
        if (!enabled || !isLatest || !text || !sessionId) return;
        var last = autoLast.get(sessionId);
        if (last === messageId) return;
        if (!autoBoot.has(sessionId)) {
          autoBoot.add(sessionId);
          autoLast.set(sessionId, messageId);
          return;
        }
        autoLast.set(sessionId, messageId);
        startShow(messageId, text);
      }, [enabled, isLatest, text, sessionId, messageId]);

      if (!enabled) return null;

      var active = st.visible && st.id === messageId;
      var label = active ? (t('stop') || 'Stop') : (t('speak') || 'Enhance');
      var title = t('title') || 'ENHANCE';

      return h(React.Fragment, null,
        h('button', {
          type: 'button',
          title: label,
          'aria-label': label,
          onClick: function () {
            if (active) stopShow();
            else if (text) startShow(messageId, text);
          },
          style: {
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer',
            padding: '2px 6px', font: '600 11px/1 ui-sans-serif,system-ui,sans-serif',
            letterSpacing: '.05em', opacity: active ? 1 : 0.75,
          },
        },
          h('svg', { viewBox: '0 0 24 24', width: 15, height: 15, 'aria-hidden': true, style: { display: 'block' } },
            h('path', { fill: 'currentColor', d: 'M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z' })
          ),
          h('span', null, label)
        ),
        h(Overlay, { messageId: messageId, title: title })
      );
    }


    function EnhanceToggle(props) {
      var enabled = React.useSyncExternalStore(subscribeEnabled, getEnabledSnapshot);
      var t = typeof props.t === 'function' ? props.t : function (k) { return k; };
      var label = enabled ? (t('toggleOn') || 'Enhance on') : (t('toggleOff') || 'Enhance off');
      return h('button', {
        type: 'button',
        title: 'Toggle Enhance',
        'aria-pressed': enabled ? 'true' : 'false',
        onClick: function () { enabledStore.set(!enabled); },
        style: {
          display: 'inline-flex', alignItems: 'center', gap: '6px',
          background: 'transparent', border: '1px solid rgba(255,255,255,.16)',
          borderRadius: '8px', padding: '4px 9px', color: 'inherit',
          cursor: 'pointer', font: '600 11px/1 ui-sans-serif,system-ui,sans-serif',
          letterSpacing: '.04em', opacity: enabled ? 1 : 0.7,
          pointerEvents: 'auto',
        },
      },
        h('span', { style: { width: '6px', height: '6px', borderRadius: '50%', background: enabled ? '#ff9b2f' : '#6f7b8b' } }),
        h('span', null, label)
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(function () { return ctx.locale.register(NS, DICTS); }, 'enhance-voice: dictionaries');
        ctx.slots.inject('conversation.chat.assistant-actions', function () {
          return ctx.slots.register({
            name: 'conversation.chat.assistant-actions',
            id: 'enhance-voice',
            order: 20,
            locale: NS,
          }, EnhanceButton);
        });
        ctx.slots.inject('conversation.composer.dock', function () {
          return ctx.slots.register({
            name: 'conversation.composer.dock',
            id: 'enhance-toggle',
            order: 20,
            locale: NS,
          }, EnhanceToggle);
        });
      },
    };
  },
});
