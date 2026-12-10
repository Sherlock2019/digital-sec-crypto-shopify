// "Jarvis" voice guide: a British woman's browser voice (speechSynthesis), same picker as CreditpappraisalFlowise.
// Never a male voice: if no woman's English voice exists, it stays silent and says so in the button tooltip.
(function () {
  const FEMALE = ['Microsoft Sonia Online', 'Microsoft Libby Online', 'Microsoft Maisie Online', 'Google UK English Female', 'Microsoft Hazel',
    'Serena', 'Fiona', 'Susan', 'Libby', 'Sonia', 'Hazel', 'Kate', 'Stephanie',
    // non-British women as a last resort
    'Microsoft Aria Online', 'Microsoft Jenny Online', 'Google US English', 'Samantha', 'Karen', 'Moira', 'Tessa', 'Microsoft Zira'];
  const MALE = /david|mark|george|ryan|daniel|arthur|oliver|guy|thomas|james|alex\b|fred|rishi|aaron|male/i;
  const KEY = 'ss-voice-1';
  const synth = window.speechSynthesis;
  let current = null, pending = null;

  function pick() {
    if (!synth) return null;
    const voices = synth.getVoices();
    for (const n of FEMALE) {
      const v = voices.find((x) => x.name.toLowerCase().includes(n.toLowerCase()) && !MALE.test(x.name.replace(/female/i, '')));
      if (v) return v;
    }
    return voices.find((v) => /^en/i.test(v.lang) && /female/i.test(v.name)) || null;
  }
  function voicesReady() {
    return new Promise((ok) => {
      if (!synth || synth.getVoices().length) return ok();
      synth.addEventListener('voiceschanged', ok, { once: true });
      setTimeout(ok, 1500);
    });
  }
  const Voice = {
    on: () => localStorage.getItem(KEY) !== 'off', // ON by default; browsers still wait for the first click
    set(v) { localStorage.setItem(KEY, v ? 'on' : 'off'); if (!v) Voice.stop(); document.dispatchEvent(new Event('voice-change')); },
    stop() { if (synth) synth.cancel(); document.dispatchEvent(new CustomEvent('voice-talk', { detail: false })); },
    name() { const v = pick(); return v ? v.name : null; },
    async say(text) {
      if (!synth || !Voice.on() || !text) return;
      pending = text;
      await voicesReady();
      if (pending !== text) return; // a newer line arrived
      const v = pick();
      if (!v) { console.info('[voice] no female English voice found: staying silent'); return; }
      if (synth.speaking || synth.pending) { synth.cancel(); await new Promise((r) => setTimeout(r, 120)); }
      const u = new SpeechSynthesisUtterance(text.replace(/\$([\d,.]+)M/g, '$1 million dollars'));
      u.voice = v; u.lang = v.lang; u.rate = 1.0; u.pitch = 1.15; u.volume = 0.9;
      u.onstart = () => document.dispatchEvent(new CustomEvent('voice-talk', { detail: true }));
      u.onend = u.onerror = () => document.dispatchEvent(new CustomEvent('voice-talk', { detail: false }));
      current = u; // keep a reference (Chrome garbage-collects utterances)
      synth.speak(u);
    },
  };
  window.Voice = Voice;
})();
