// debugger-f12.js — F12 Console ಕಲಿಕೆಗಾಗಿ ಡೀಬಗ್ ಟೂಲ್

const TAG = "%c[NY-DEBUG]";
const STYLE = "background:#7928ca;color:#fff;padding:2px 6px;border-radius:4px;font-weight:bold;";

const log = (label, data) => {
  if (data !== undefined) {
    console.groupCollapsed(`${TAG} ${label}`, STYLE);
    console.log(data);
    console.groupEnd();
  } else {
    console.log(`${TAG} ${label}`, STYLE);
  }
};

export function attachAppDebugger({ auth, db, adminConfig, state = {} }) {
  const startedAt = performance.now();

  log("Boot ಆರಂಭ", {
    url: location.href,
    online: navigator.onLine,
    viewport: `${innerWidth}x${innerHeight}`,
    savedName: localStorage.getItem("ny-name") || "(ಖಾಲಿ)",
    megaLibLoaded: Boolean(window.mega?.File),
  });

  // 1. Global errors
  window.addEventListener("error", (e) => {
    console.error(`${TAG} Window Error`, STYLE, {
      message: e.message,
      file: e.filename,
      line: e.lineno,
      col: e.colno,
    });
  });

  window.addEventListener("unhandledrejection", (e) => {
    console.error(`${TAG} Unhandled Promise Rejection`, STYLE, e.reason);
  });

  // 2. Page load timing
  window.addEventListener("load", () => {
    const nav = performance.getEntriesByType("navigation")[0];
    const imgs = [...document.images];
    console.table({
      scriptBootMs: Math.round(performance.now() - startedAt),
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      fullLoadMs: nav ? Math.round(nav.loadEventEnd) : null,
      totalImages: imgs.length,
      brokenImages: imgs.filter((i) => !i.complete || i.naturalWidth === 0).length,
      stars: document.querySelectorAll(".star").length,
      balloons: document.querySelectorAll(".balloon").length,
    });
  });

  // 3. Auth state changes
  if (auth && adminConfig) {
    auth.onAuthStateChanged((user) => {
      const matchUid = user?.uid === adminConfig.uid;
      const matchEmail = user?.email === adminConfig.email;
      log("Auth State ಬದಲಾವಣೆ", {
        loggedIn: Boolean(user),
        uid: user?.uid || null,
        email: user?.email || null,
        matchUid,
        matchEmail,
        isAdmin: Boolean(user && matchUid && matchEmail),
        panelHidden: document.getElementById("adminPanel")?.hidden ?? null,
      });
    });
  }

  // 4. Helper hooks for app events
  const hooks = {
    megaLoaded(meta) {
      log("MEGA Photo ಲೋಡ್ ಆಯಿತು", meta);
    },
    megaError(err) {
      console.error(`${TAG} MEGA Photo Error`, STYLE, err);
    },
    messagesSnapshot(snap, currentUserName) {
      const rows = snap.docs.map((d, i) => {
        const m = d.data();
        return {
          "#": i + 1,
          id: d.id,
          name: m.name || "ಅತಿಥಿ",
          mine: m.name === currentUserName,
          chars: (m.text || "").length,
          hasServerTime: Boolean(m.createdAt?.toDate),
        };
      });
      console.groupCollapsed(`${TAG} Messages Snapshot (${snap.size})`, STYLE);
      console.table(rows);
      console.groupEnd();
    },
    messageSent(payload) {
      log("ಹೊಸ ಸಂದೇಶ ಸೇವ್ ಆಯಿತು", payload);
    },
    musicToggle(playing) {
      log("Music State", { playing });
    },
  };

  // 5. Console shortcuts: nyDebug.stats(), nyDebug.mega(), nyDebug.clear()
  window.nyDebug = {
    stats() {
      const msgs = [...document.querySelectorAll("#messages .msg")];
      console.table({
        renderedMessages: msgs.length,
        myMessages: msgs.filter((m) => m.classList.contains("me")).length,
        isAdmin: Boolean(state.isAdmin),
        currentUser: auth?.currentUser?.email || null,
        projectId: db?.app?.options?.projectId || null,
      });
    },
    async mega() {
      if (!db) return;
      const { doc, getDoc } = await import(
        "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"
      );
      const snap = await getDoc(doc(db, "newyear_settings", "cornerPhoto"));
      log("Firestore cornerPhoto", snap.exists() ? snap.data() : "(doc ಇಲ್ಲ)");
    },
    clear() {
      console.clear();
      log("Console clear ಆಯಿತು");
    },
  };

  return hooks;
}
