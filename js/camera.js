// Allume la caméra et traduit ses erreurs en codes simples (voir textes.js).
window.Camera = (function () {
  const video = document.getElementById("camera");
  let flux = null;
  const api = { video, demarrer, active, onPerdue: null };

  function arreter() {
    if (flux) flux.getTracks().forEach((t) => t.stop());
    flux = null;
  }

  async function demarrer() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { code: "navigateur" };
    arreter();
    try {
      flux = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: false,
      });
    } catch (e) {
      const nom = e && e.name;
      if (nom === "NotAllowedError" || nom === "SecurityError") throw { code: "refusee" };
      if (nom === "NotFoundError" || nom === "OverconstrainedError") throw { code: "absente" };
      if (nom === "NotReadableError" || nom === "AbortError") throw { code: "occupee" };
      throw { code: "autre" };
    }
    video.srcObject = flux;
    if (!video.videoWidth) {
      await new Promise((ok) => video.addEventListener("loadedmetadata", ok, { once: true }));
    }
    await video.play();
    flux.getVideoTracks().forEach((piste) =>
      piste.addEventListener("ended", () => api.onPerdue && api.onPerdue())
    );
  }

  function active() {
    return !!(flux && video.videoWidth && flux.getVideoTracks().some((t) => t.readyState === "live"));
  }

  return api;
})();
