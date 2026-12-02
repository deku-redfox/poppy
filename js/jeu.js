// Déroulement du jeu : accueil → caméra → 3, 2, 1 → partie de 60 s → score.
(function () {
  const T = window.TEXTES;
  const DUREE = 60;          // secondes par partie
  const PART_MOUVEMENT = 0.12; // part de la bulle qui doit bouger pour l'éclater

  document.querySelectorAll("[data-texte]").forEach((el) => (el.textContent = T[el.dataset.texte]));

  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  const el = (id) => document.getElementById(id);
  const ecrans = {
    accueil: el("ecran-accueil"),
    chargement: el("ecran-chargement"),
    erreur: el("ecran-erreur"),
    fin: el("ecran-fin"),
  };
  const hud = el("hud"), scoreEl = el("score"), barre = el("temps-barre"), decompteEl = el("decompte");

  let W = 0, H = 0;
  function redimensionner() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", redimensionner);
  redimensionner();

  let etat = "accueil";
  let score = 0, ecoule = 0, prochaine = 0, decompte = 0, chiffre = 0;

  function montrer(nom) {
    for (const k in ecrans) ecrans[k].hidden = k !== nom;
    hud.hidden = !(etat === "jeu" || etat === "decompte");
    decompteEl.hidden = etat !== "decompte";
  }

  function majScore(anime) {
    scoreEl.textContent = score;
    if (anime) {
      scoreEl.classList.remove("plus");
      void scoreEl.offsetWidth;
      scoreEl.classList.add("plus");
    }
  }

  function afficherChiffre(n) {
    decompteEl.textContent = n;
    decompteEl.classList.remove("anime");
    void decompteEl.offsetWidth;
    decompteEl.classList.add("anime");
    Sons.bip(false);
  }

  async function lancer() {
    Sons.activer();
    if (Camera.active()) return commencer();
    etat = "chargement";
    montrer("chargement");
    try {
      await Camera.demarrer();
      commencer();
    } catch (e) {
      erreur((e && e.code) || "autre");
    }
  }

  function erreur(code) {
    etat = "erreur";
    Bulles.vider();
    el("erreur-message").textContent = T.erreurs[code] || T.erreurs.autre;
    montrer("erreur");
  }

  function commencer() {
    score = 0;
    ecoule = 0;
    prochaine = 0;
    Bulles.vider();
    Detection.reinitialiser();
    majScore(false);
    barre.style.width = "100%";
    etat = "decompte";
    decompte = 3;
    chiffre = 3;
    montrer(null);
    afficherChiffre(3);
    garderEcranAllume(true);
  }

  // Sur tablette, l'écran s'éteindrait pendant la partie (on joue sans le toucher).
  let verrou = null;
  async function garderEcranAllume(oui) {
    try {
      if (oui && !verrou && "wakeLock" in navigator) {
        verrou = await navigator.wakeLock.request("screen");
        verrou.addEventListener("release", () => (verrou = null));
      } else if (!oui && verrou) {
        await verrou.release();
      }
    } catch (e) { /* pas grave : l'écran suivra simplement ses réglages */ }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && (etat === "jeu" || etat === "decompte")) garderEcranAllume(true);
  });

  function terminer() {
    etat = "fin";
    garderEcranAllume(false);
    el("score-final").textContent = score;
    Sons.fin();
    montrer("fin");
  }

  Camera.onPerdue = () => {
    if (etat !== "accueil" && etat !== "erreur") erreur("autre");
  };

  // Partie de l'image caméra qui remplit l'écran sans déformation (comme une photo recadrée).
  function recadrage(video) {
    const vw = video.videoWidth, vh = video.videoHeight;
    const echelle = Math.max(W / vw, H / vh);
    const sw = W / echelle, sh = H / echelle;
    return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh };
  }

  function taille() {
    return Math.max(34, Math.min(W, H) * 0.085);
  }

  function percer(i) {
    const hauteur = Bulles.eclater(i);
    Sons.pop(hauteur);
    score++;
    majScore(true);
  }

  let dernier = performance.now();
  function boucle(t) {
    const dt = Math.min(0.05, (t - dernier) / 1000);
    dernier = t;
    ctx.clearRect(0, 0, W, H);

    if (Camera.active()) {
      const video = Camera.video;
      const src = recadrage(video);
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1); // effet miroir
      ctx.drawImage(video, src.sx, src.sy, src.sw, src.sh, 0, 0, W, H);
      ctx.restore();
      if (etat === "jeu") Detection.analyser(video, src, H / W);
    }

    if (etat === "accueil") {
      prochaine -= dt;
      if (prochaine <= 0) {
        Bulles.creer(W, H * 0.1, taille());
        prochaine = 0.9;
      }
    } else if (etat === "decompte") {
      decompte -= dt;
      const n = Math.ceil(decompte);
      if (n !== chiffre && n > 0) {
        chiffre = n;
        afficherChiffre(n);
      }
      if (decompte <= 0) {
        etat = "jeu";
        Sons.bip(true);
        montrer(null);
      }
    } else if (etat === "jeu") {
      ecoule += dt;
      const avance = Math.min(1, ecoule / DUREE);
      prochaine -= dt;
      if (prochaine <= 0) {
        Bulles.creer(W, H * (0.17 + 0.2 * avance), taille());
        prochaine = 1.0 - 0.6 * avance; // de plus en plus de bulles
      }
      const liste = Bulles.liste;
      for (let i = liste.length - 1; i >= 0; i--) {
        const b = liste[i];
        if (b.y < b.r * 0.5) continue; // pas encore entrée dans l'écran
        if (Detection.dansCercle(b.x, b.y, b.r, W, H) >= PART_MOUVEMENT) percer(i);
      }
      barre.style.width = ((1 - avance) * 100).toFixed(2) + "%";
      if (avance >= 1) terminer();
    }

    Bulles.avancer(dt, H);
    Bulles.dessiner(ctx);
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  // La souris ou le doigt (écran tactile) marchent aussi.
  canvas.addEventListener("pointerdown", (e) => {
    if (etat !== "jeu") return;
    const liste = Bulles.liste;
    for (let i = liste.length - 1; i >= 0; i--) {
      const b = liste[i];
      if (Math.hypot(e.clientX - b.x, e.clientY - b.y) <= b.r * 1.1) return percer(i);
    }
  });

  el("btn-jouer").addEventListener("click", lancer);
  el("btn-rejouer").addEventListener("click", lancer);
  el("btn-reessayer").addEventListener("click", lancer);
})();
