(() => {
// config
let codespaceEdition = true;
let cftunnelEdition = false;
window.addEventListener('beforeunload', (e) => e.preventDefault());
if (window.location.hostname === "sfc.mathvariables.xyz") cftunnelEdition = true;
const CODESPACE_WS_HOST = "didactic-halibut-qvvwxw6rj4jwc4q7-3000.app.github.dev";
setTimeout( () => {let erudascript = document.createElement('script');
erudascript.src = 'https://cdn.jsdelivr.net/npm/eruda';
document.body.appendChild(erudascript);
erudascript.onload = () => {
  window.eruda.init();
}}, 1000);

function workerSocketBootstrap(edition, codespaceWsHost) {
  const NativeWebSocket = self.WebSocket;
  const socketHost = edition === "cftunnel"
    ? "sfcws.mathvariables.xyz"
    : edition === "codespace"
      ? codespaceWsHost
      : "localhost:3000";
  const socketProtocol = edition === "local" ? "ws:" : "wss:";

  class EggPatchedWebSocket extends NativeWebSocket {
    constructor(url, protocols) {
      let target = String(url);
      const socketUrl = new URL(target, self.location.href);

      const regionHost = socketUrl.searchParams.get("egs_region") ||
        (socketUrl.hostname.match(/^(egs-static-live-[^.]+)/i) || [])[1];

      if (regionHost) {
        const query = new URLSearchParams(socketUrl.search);
        query.delete("egs_region");
        query.set("egs_region", regionHost);
        target = `${socketProtocol}//${socketHost}${socketUrl.pathname || "/"}?${query.toString()}`;
        console.log("[EggPatcher] Worker EGS region:", regionHost);
      }

      if (socketUrl.pathname.includes("services")) {
        target = `${socketProtocol}//${socketHost}/services/`;
      } else if (socketUrl.pathname.includes("matchmaker")) {
        target = `${socketProtocol}//${socketHost}/matchmaker/`;
      }

      if (protocols !== undefined) {
        super(target, protocols);
      } else {
        super(target);
      }

      this.addEventListener("open", () => {
        console.log(`[WS Open] Successfully connected to ${this.url}`);
      });
      this.addEventListener("error", (error) => {
        console.error(`[WS Error] Connection failed to ${this.url}`, error);
      });
    }
  }

  EggPatchedWebSocket.CONNECTING = NativeWebSocket.CONNECTING;
  EggPatchedWebSocket.OPEN = NativeWebSocket.OPEN;
  EggPatchedWebSocket.CLOSING = NativeWebSocket.CLOSING;
  EggPatchedWebSocket.CLOSED = NativeWebSocket.CLOSED;
  self.WebSocket = EggPatchedWebSocket;
}

function installWorkerSocketPatch(edition) {
  const NativeWorker = window.Worker;

  window.Worker = class PatchedWorker extends NativeWorker {
    constructor(scriptURL, options) {
      const resolvedScriptURL = new URL(scriptURL, document.baseURI).href;
      const workerPatch = `(${workerSocketBootstrap.toString()})(${JSON.stringify(edition)},${JSON.stringify(CODESPACE_WS_HOST)});`;
      const isModuleWorker = options?.type === "module";
      const workerScript = isModuleWorker
        ? `${workerPatch}\nawait import(${JSON.stringify(resolvedScriptURL)});`
        : `${workerPatch}\nimportScripts(${JSON.stringify(resolvedScriptURL)});`;
      const blob = new Blob([workerScript], { type: "application/javascript" });
      super(URL.createObjectURL(blob), options);
    }
  };
}

installWorkerSocketPatch(cftunnelEdition ? "cftunnel" : codespaceEdition ? "codespace" : "local");
// logic
if (cftunnelEdition) {
  console.log("%c[EggPatcher] %cWebSocket patcher initialized", "color: magenta; font-weight: bold", "color: white");

  (() => {
    const NativeWebSocket = window.WebSocket;
    class EggPatchedWebSocket extends NativeWebSocket {
      constructor(url, protocols) {
        let t = String(url);

        const c = window.origin.split("/")[2];

        // Original local-origin replacement
        if (t.includes(c)) {
          t = t.replace(c, window.location.host);
        }

        // region ws
        //
        // local:
        //   ws://egs-static-live-useast-1u265wed.localhost/game/
        //
        // JSON Kapalka (egg):
        //   wss://egs-static-live-useast-1u265wed.shellshockers.xyz/game/

        const egsMatch = t.match(/^wss?:\/\/(?:(egs-static-live-[^.]+)|sfc)\.mathvariables\.xyz(\/.*)?$/i);

        if (egsMatch && t.includes("egs-static-live")) {
          const urlObj = new URL(t);
          const regionHost = urlObj.searchParams.get("egs_region") ||
            (egsMatch[1] && egsMatch[1] !== "sfc" ? egsMatch[1] : "egs-static-live-useast");
          const path = urlObj.pathname || "/";
          const query = new URLSearchParams(urlObj.search);
          query.delete("egs_region");
          const pathWithQuery = `${path}${query.toString() ? `?${query.toString()}` : ""}`;
          const separator = pathWithQuery.includes("?") ? "&" : "?";

          t = `wss://sfcws.mathvariables.xyz${pathWithQuery}${separator}egs_region=${encodeURIComponent(regionHost)}`;

          console.log(`%c[EggPatcher] %cEGS region:`, "color: magenta; font-weight: bold", "color: white", regionHost);

          console.log(`%c[EggPatcher] %cConnecting through:`, "color: magenta; font-weight: bold", "color: white", t);
        }

        // services
        if (t.includes("ser")) {
          t = "wss://sfcws.mathvariables.xyz/services/";
        }

        // matchmaker
        if (t.includes("matchmaker")) {
          t = "wss://sfcws.mathvariables.xyz/matchmaker/";
        }

        console.log(`%c[WS Connect] %cConnecting to: ${t}`, "color: cyan; font-weight: bold", "color: white");

        if (protocols !== undefined) {
          super(t, protocols);
        } else {
          super(t);
        }

        this.addEventListener("open", () => {
          console.log(`%c[WS Open] %cSuccessfully connected to ${this.url}`, "color: green; font-weight: bold", "color: white");
        });

        this.addEventListener("error", (err) => {
          console.error(`[WS Error] Connection failed to ${this.url}`, err);
        });
      }
    }

    // Preserve WebSocket constants, useless tho
    EggPatchedWebSocket.CONNECTING = NativeWebSocket.CONNECTING;
    EggPatchedWebSocket.OPEN = NativeWebSocket.OPEN;
    EggPatchedWebSocket.CLOSING = NativeWebSocket.CLOSING;
    EggPatchedWebSocket.CLOSED = NativeWebSocket.CLOSED;

    window.WebSocket = EggPatchedWebSocket;

    Object.defineProperty(window, "WebSocket", {
      configurable: true,
      enumerable: true,
      writable: true,
      value: EggPatchedWebSocket,
    });
  })();
}
else if (codespaceEdition) {
  (() => {
    const NativeWebSocket = window.WebSocket;

    class EggPatchedWebSocket extends NativeWebSocket {
      constructor(url, protocols) {
        console.log('reached');
        let t = String(url);

        const c = window.origin.split("/")[2];

        if (t.includes(c)) {
          t = t.replace(c, window.location.host);
        }

        // region ws
        // local:
        //   ws://egs-static-live-useast-1u265wed.localhost/game/
        // JSON Kapalka (egg):
        //   wss://egs-static-live-useast-1u265wed.shellshockers.xyz/game/

        const egsMatch = t.match(/^wss?:\/\/(egs-static-live-[^.]+)\.github\.dev(\/.*)?$/i);

        if (egsMatch) {
          const regionHost = egsMatch[1];
          const path = egsMatch[2] || "/";

          const separator = path.includes("?") ? "&" : "?";

          t = `wss://${CODESPACE_WS_HOST}${path}` + `${separator}egs_region=${encodeURIComponent(regionHost)}`;

          console.log("[EggPatcher] EGS region:", regionHost);
          console.log("[EggPatcher] Connecting through:", t);
        }

        // 2nd filter
        if (t.includes("egs-static-live")) {
          const urlObj = new URL(t);
          const regionHost = urlObj.searchParams.get("egs_region") || "egs-static-live-useast";
          const path = urlObj.pathname || "/";
          const query = new URLSearchParams(urlObj.search);
          query.delete("egs_region");
          const pathWithQuery = `${path}${query.toString() ? `?${query.toString()}` : ""}`;
          const separator = pathWithQuery.includes("?") ? "&" : "?";

          t = `wss://${CODESPACE_WS_HOST}${pathWithQuery}${separator}egs_region=${encodeURIComponent(regionHost)}`;

          console.log("[EggPatcher] EGS region:", regionHost);
          console.log("[EggPatcher] Connecting through:", t);
        }
        // services
        if (t.includes("ser")) {
          t = `wss://${CODESPACE_WS_HOST}/services/`;
        }

        // matchmaker
        if (t.includes("matchmaker")) {
          t = `wss://${CODESPACE_WS_HOST}/matchmaker/`;
        }

        console.log(`%c[WS Connect] %cConnecting to: ${t}`, "color: cyan; font-weight: bold", "color: white");

        if (protocols !== undefined) {
          super(t, protocols);
        } else {
          super(t);
        }

        this.addEventListener("open", () => {
          console.log(`%c[WS Open] %cSuccessfully connected to ${this.url}`, "color: green; font-weight: bold", "color: white");
        });

        this.addEventListener("error", (err) => {
          console.error(`[WS Error] Connection failed to ${this.url}`, err);
        });
      }
    }

    // Preserve WebSocket constants, useless tho
    EggPatchedWebSocket.CONNECTING = NativeWebSocket.CONNECTING;
    EggPatchedWebSocket.OPEN = NativeWebSocket.OPEN;
    EggPatchedWebSocket.CLOSING = NativeWebSocket.CLOSING;
    EggPatchedWebSocket.CLOSED = NativeWebSocket.CLOSED;

    window.WebSocket = EggPatchedWebSocket;

    Object.defineProperty(window, "WebSocket", {
      configurable: true,
      enumerable: true,
      writable: true,
      value: EggPatchedWebSocket,
    });
  })();
} else {
  console.log("%c[EggPatcher] %cWebSocket patcher initialized", "color: magenta; font-weight: bold", "color: white");

  (() => {
    const NativeWebSocket = window.WebSocket;

    class EggPatchedWebSocket extends NativeWebSocket {
      constructor(url, protocols) {
        let t = String(url);

        const c = window.origin.split("/")[2];

        // Original local-origin replacement
        if (t.includes(c)) {
          t = t.replace(c, window.location.host);
        }

        // region ws
        //
        // local:
        //   ws://egs-static-live-useast-1u265wed.localhost/game/
        //
        // JSON Kapalka (egg):
        //   wss://egs-static-live-useast-1u265wed.shellshockers.xyz/game/

        const egsMatch = t.match(/^ws:\/\/(egs-static-live-[^.]+)\.localhost(\/.*)?$/i);

        if (egsMatch) {
          const regionHost = egsMatch[1];
          const path = egsMatch[2] || "/";

          const separator = path.includes("?") ? "&" : "?";

          t = `ws://localhost:3000${path}${separator}egs_region=${encodeURIComponent(regionHost)}`;

          console.log(`%c[EggPatcher] %cEGS region:`, "color: magenta; font-weight: bold", "color: white", regionHost);

          console.log(`%c[EggPatcher] %cConnecting through:`, "color: magenta; font-weight: bold", "color: white", t);
        }

        // services
        if (t.includes("ser")) {
          t = "ws://localhost:3000/services/";
        }

        // matchmaker
        if (t.includes("matchmaker")) {
          t = "ws://localhost:3000/matchmaker/";
        }

        console.log(`%c[WS Connect] %cConnecting to: ${t}`, "color: cyan; font-weight: bold", "color: white");

        if (protocols !== undefined) {
          super(t, protocols);
        } else {
          super(t);
        }

        this.addEventListener("open", () => {
          console.log(`%c[WS Open] %cSuccessfully connected to ${this.url}`, "color: green; font-weight: bold", "color: white");
        });

        this.addEventListener("error", (err) => {
          console.error(`[WS Error] Connection failed to ${this.url}`, err);
        });
      }
    }

    // Preserve WebSocket constants, useless tho
    EggPatchedWebSocket.CONNECTING = NativeWebSocket.CONNECTING;
    EggPatchedWebSocket.OPEN = NativeWebSocket.OPEN;
    EggPatchedWebSocket.CLOSING = NativeWebSocket.CLOSING;
    EggPatchedWebSocket.CLOSED = NativeWebSocket.CLOSED;

    window.WebSocket = EggPatchedWebSocket;

    Object.defineProperty(window, "WebSocket", {
      configurable: true,
      enumerable: true,
      writable: true,
      value: EggPatchedWebSocket,
    });
  })();
}
})();



