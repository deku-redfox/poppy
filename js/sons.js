// Sons générés par le navigateur (aucun fichier à charger).
window.Sons = (function () {
  let ctx = null;

  // À appeler lors d'un clic : les navigateurs bloquent le son avant.
  function activer() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
  }

  function note(freqDebut, freqFin, duree, volume, type, decalage) {
    if (!ctx) return;
    const t = ctx.currentTime + (decalage || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freqDebut, t);
    osc.frequency.exponentialRampToValueAtTime(freqFin, t + duree);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duree + 0.02);
  }

  // hauteur : 0 (grave) à 1 (aigu), varie selon la couleur de la bulle.
  function pop(hauteur) {
    const f = 450 + hauteur * 650;
    note(f * 1.8, f * 0.5, 0.13, 0.45, "sine");
  }

  function bip(aigu) {
    note(aigu ? 880 : 520, aigu ? 880 : 520, 0.18, 0.25, "triangle");
  }

  function fin() {
    [523, 659, 784, 1047].forEach((f, i) => note(f, f, 0.22, 0.25, "triangle", i * 0.12));
  }

  return { activer, pop, bip, fin };
})();
