// Les bulles, leurs éclats quand elles éclatent, et leur dessin.
window.Bulles = (function () {
  const COULEURS = ["#ff6b6b", "#ffb627", "#2ec4b6", "#9b5de5"];
  const liste = [];
  const eclats = [];
  const anneaux = [];

  function creer(largeur, vitesse, taille) {
    const r = taille * (0.8 + Math.random() * 0.5);
    const couleur = Math.floor(Math.random() * COULEURS.length);
    const x0 = r + Math.random() * Math.max(1, largeur - 2 * r);
    liste.push({
      x: x0, x0, y: -r, r,
      vy: vitesse * (0.8 + Math.random() * 0.4),
      phase: Math.random() * Math.PI * 2,
      ampl: r * (0.15 + Math.random() * 0.35),
      couleur,
    });
  }

  function avancer(dt, hauteur) {
    for (let i = liste.length - 1; i >= 0; i--) {
      const b = liste[i];
      b.y += b.vy * dt;
      b.phase += dt * 2;
      b.x = b.x0 + Math.sin(b.phase) * b.ampl;
      if (b.y - b.r > hauteur) liste.splice(i, 1);
    }
    for (let i = eclats.length - 1; i >= 0; i--) {
      const e = eclats[i];
      e.vie -= dt * 2.2;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += 900 * dt;
      if (e.vie <= 0) eclats.splice(i, 1);
    }
    for (let i = anneaux.length - 1; i >= 0; i--) {
      anneaux[i].vie -= dt * 4;
      if (anneaux[i].vie <= 0) anneaux.splice(i, 1);
    }
  }

  // Fait éclater la bulle n° i et renvoie une hauteur de son (0 à 1) selon sa couleur.
  function eclater(i) {
    const b = liste[i];
    liste.splice(i, 1);
    const couleur = COULEURS[b.couleur];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + Math.random() * 0.4;
      const v = b.r * (3 + Math.random() * 4);
      eclats.push({
        x: b.x + Math.cos(a) * b.r * 0.7,
        y: b.y + Math.sin(a) * b.r * 0.7,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - b.r * 2,
        r: b.r * (0.08 + Math.random() * 0.1),
        vie: 1,
        couleur,
      });
    }
    anneaux.push({ x: b.x, y: b.y, r: b.r, vie: 1 });
    return b.couleur / (COULEURS.length - 1);
  }

  function dessinerBulle(ctx, b) {
    const couleur = COULEURS[b.couleur];
    const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.05, b.x, b.y, b.r);
    g.addColorStop(0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.3, couleur + "dd");
    g.addColorStop(1, couleur + "aa");
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(2, b.r * 0.07);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.stroke();
    // Reflet
    ctx.beginPath();
    ctx.ellipse(b.x + b.r * 0.38, b.y + b.r * 0.38, b.r * 0.16, b.r * 0.08, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fill();
  }

  function dessiner(ctx) {
    for (const b of liste) dessinerBulle(ctx, b);
    for (const a of anneaux) {
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r * (1 + (1 - a.vie) * 0.6), 0, Math.PI * 2);
      ctx.lineWidth = Math.max(2, a.r * 0.12 * a.vie);
      ctx.strokeStyle = "rgba(255,255,255," + a.vie.toFixed(2) + ")";
      ctx.stroke();
    }
    for (const e of eclats) {
      ctx.globalAlpha = Math.max(0, e.vie);
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fillStyle = e.couleur;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function vider() {
    liste.length = 0;
    eclats.length = 0;
    anneaux.length = 0;
  }

  return { liste, creer, avancer, eclater, dessiner, vider };
})();
