// Repère ce qui bouge devant la caméra en comparant deux images successives,
// sur une version minuscule de l'image (64 cases de large) pour aller vite.
window.Detection = (function () {
  const LARGEUR = 64;
  const SEUIL = 28; // différence de luminosité (0-255) pour qu'une case « bouge »

  const toile = document.createElement("canvas");
  const ctx = toile.getContext("2d", { willReadFrequently: true });
  let L = LARGEUR, H = 36;
  let precedente = null;
  let mouvement = new Uint8Array(L * H);
  let dernierTemps = -1;

  // src : la partie de l'image caméra affichée à l'écran ; ratio : hauteur / largeur de l'écran.
  function analyser(video, src, ratio) {
    if (video.currentTime === dernierTemps) return; // pas de nouvelle image : on garde la carte actuelle
    dernierTemps = video.currentTime;

    const h = Math.max(16, Math.min(128, Math.round(LARGEUR * ratio)));
    if (h !== H || toile.width !== L) {
      H = h;
      toile.width = L;
      toile.height = H;
      precedente = null;
      mouvement = new Uint8Array(L * H);
    }

    // Même recadrage et même effet miroir que l'image affichée.
    ctx.save();
    ctx.translate(L, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, src.sx, src.sy, src.sw, src.sh, 0, 0, L, H);
    ctx.restore();

    const d = ctx.getImageData(0, 0, L, H).data;
    const gris = new Uint8Array(L * H);
    for (let i = 0, p = 0; i < gris.length; i++, p += 4) {
      gris[i] = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8;
    }

    let total = 0;
    if (precedente) {
      for (let i = 0; i < gris.length; i++) {
        const m = Math.abs(gris[i] - precedente[i]) > SEUIL ? 1 : 0;
        mouvement[i] = m;
        total += m;
      }
    } else {
      mouvement.fill(0);
    }
    precedente = gris;

    // Toute l'image change d'un coup (lumière, réglage auto de la caméra) : on ignore.
    if (total > gris.length * 0.6) mouvement.fill(0);
  }

  // Part des cases qui bougent dans un cercle donné en pixels d'écran (0 à 1).
  function dansCercle(x, y, r, largeurEcran, hauteurEcran) {
    const cx = (x / largeurEcran) * L;
    const cy = (y / hauteurEcran) * H;
    const cr = (r / largeurEcran) * L;
    let n = 0, m = 0;
    const j0 = Math.max(0, Math.floor(cy - cr)), j1 = Math.min(H - 1, Math.ceil(cy + cr));
    const i0 = Math.max(0, Math.floor(cx - cr)), i1 = Math.min(L - 1, Math.ceil(cx + cr));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = i + 0.5 - cx, dy = j + 0.5 - cy;
        if (dx * dx + dy * dy <= cr * cr) {
          n++;
          m += mouvement[j * L + i];
        }
      }
    }
    return n ? m / n : 0;
  }

  function reinitialiser() {
    precedente = null;
    mouvement.fill(0);
    dernierTemps = -1;
  }

  return { analyser, dansCercle, reinitialiser };
})();
