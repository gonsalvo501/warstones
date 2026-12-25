window.Warstones = window.Warstones || {};

(function (W) {
  'use strict';

  const PEERJS_CDNS = [
    'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
    'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
  ];
  const ROOM_PREFIX = 'warstones-p2p-';
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  const ICE_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
  };

  let peerLoadPromise = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => {
        if (window.Peer) resolve(window.Peer);
        else reject(new Error('PeerJS no se inicializó.'));
      };
      script.onerror = () => reject(new Error(`Error cargando ${src}`));
      document.head.appendChild(script);
    });
  }

  async function loadPeerJs() {
    if (window.Peer) return window.Peer;
    if (peerLoadPromise) return peerLoadPromise;

    peerLoadPromise = (async () => {
      let lastErr = null;
      for (const url of PEERJS_CDNS) {
        try {
          return await loadScript(url);
        } catch (err) {
          lastErr = err;
        }
      }
      peerLoadPromise = null;
      throw lastErr || new Error('No se pudo cargar el módulo P2P. Comprueba tu conexión.');
    })();

    return peerLoadPromise;
  }

  function generateShortCode() {
    let part = '';
    for (let i = 0; i < 4; i++) {
      part += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    return `WAR-${part}`;
  }

  function normalizeCode(raw) {
    const clean = String(raw || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (!clean) return '';
    if (clean.startsWith('WAR') && clean.length >= 7) {
      return `WAR-${clean.slice(3, 7)}`;
    }
    if (clean.length === 4) {
      return `WAR-${clean}`;
    }
    return clean;
  }

  function codeToPeerId(code) {
    return `${ROOM_PREFIX}${normalizeCode(code).replace(/[^A-Z0-9]/g, '').toLowerCase()}`;
  }

  class OnlineSession {
    constructor() {
      this.peer = null;
      this.conn = null;
      this.role = null; // 'host' | 'guest'
      this.roomCode = '';
      this.connected = false;
      this.handlers = {
        onStatus: () => {},
        onMessage: () => {},
        onConnected: () => {},
        onDisconnected: () => {},
      };

      // Al volver desde WhatsApp/otra app en móvil, reconecta el servidor de señalización si se suspendió
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.peer && !this.peer.destroyed && this.peer.disconnected) {
          try {
            this.peer.reconnect();
          } catch (_) {}
        }
      });
    }

    setHandlers(handlers) {
      this.handlers = { ...this.handlers, ...handlers };
    }

    disconnect() {
      this.connected = false;
      if (this.conn) {
        try {
          this.conn.close();
        } catch (_) {}
        this.conn = null;
      }
      if (this.peer) {
        try {
          this.peer.destroy();
        } catch (_) {}
        this.peer = null;
      }
      this.role = null;
      this.roomCode = '';
    }

    isActive() {
      return Boolean(this.conn && this.connected);
    }

    getInviteUrl() {
      if (!this.roomCode) return '';
      const base = `${window.location.origin}${window.location.pathname}`;
      return `${base}?sala=${encodeURIComponent(this.roomCode)}`;
    }

    send(payload) {
      if (!this.conn || !this.connected) return false;
      try {
        this.conn.send(payload);
        return true;
      } catch (err) {
        console.warn('Error enviando mensaje P2P:', err);
        return false;
      }
    }

    bindConnection(conn) {
      this.conn = conn;
      let opened = false;
      const markOpen = () => {
        if (opened) return;
        opened = true;
        this.connected = true;
        this.handlers.onStatus('Rival conectado. Pulsa el botón de abajo para elegir escuadrón y marcar Listo.', 'ok');
        this.handlers.onConnected(this.role);
      };

      if (conn.open) {
        markOpen();
      } else {
        conn.on('open', markOpen);
      }

      conn.on('iceStateChanged', (iceState) => {
        if (iceState === 'failed') {
          this.handlers.onStatus(
            'La red móvil/Wi-Fi bloqueó el enlace directo P2P. Probad con el mismo Wi-Fi o cambiando de red.',
            'error'
          );
        }
      });

      conn.on('data', (data) => {
        if (data && typeof data === 'object') {
          this.handlers.onMessage(data);
        }
      });

      conn.on('close', () => {
        const wasConnected = this.connected;
        this.connected = false;
        this.conn = null;
        if (wasConnected) {
          this.handlers.onStatus('El rival se ha desconectado de la sala.', 'error');
          this.handlers.onDisconnected();
        }
      });

      conn.on('error', (err) => {
        this.handlers.onStatus(`Error de conexión: ${err.message || err.type || 'red'}`, 'error');
      });
    }

    async createRoom() {
      this.disconnect();
      this.handlers.onStatus('Abriendo sala P2P...', 'wait');
      const PeerCtor = await loadPeerJs();

      const code = generateShortCode();
      const peerId = codeToPeerId(code);
      this.role = 'host';
      this.roomCode = code;

      return new Promise((resolve, reject) => {
        const peer = new PeerCtor(peerId, { debug: 0, config: ICE_CONFIG });
        this.peer = peer;

        let settled = false;
        const openTimeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            this.disconnect();
            const msg = 'Tiempo agotado al abrir la sala. Comprueba tu conexión e inténtalo de nuevo.';
            this.handlers.onStatus(msg, 'error');
            reject(new Error(msg));
          }
        }, 12000);

        peer.on('open', () => {
          clearTimeout(openTimeout);
          if (!settled) {
            settled = true;
            this.handlers.onStatus(`Sala ${code} abierta. Comparte el código o el enlace con tu rival.`, 'wait');
            resolve(code);
          }
        });

        peer.on('disconnected', () => {
          if (peer && !peer.destroyed) {
            setTimeout(() => {
              if (peer && !peer.destroyed && peer.disconnected) {
                try {
                  peer.reconnect();
                } catch (_) {}
              }
            }, 800);
          }
        });

        peer.on('connection', (conn) => {
          if (this.conn && this.connected) {
            conn.close();
            return;
          }
          this.bindConnection(conn);
        });

        peer.on('error', (err) => {
          clearTimeout(openTimeout);
          const msg =
            err.type === 'unavailable-id'
              ? 'Código ocupado, pulsa de nuevo para generar otra sala.'
              : `No se pudo abrir la sala (${err.type || 'error de red'}).`;
          this.handlers.onStatus(msg, 'error');
          if (!settled) {
            settled = true;
            reject(new Error(msg));
          }
        });
      });
    }

    async joinRoom(rawCode) {
      const code = normalizeCode(rawCode);
      if (!code || code.length < 7) {
        throw new Error('Introduce un código válido (ej. WAR-4821 o solo las 4 letras).');
      }

      this.disconnect();
      this.handlers.onStatus(`Conectando con la sala ${code}...`, 'wait');
      const PeerCtor = await loadPeerJs();

      this.role = 'guest';
      this.roomCode = code;
      const targetPeerId = codeToPeerId(code);

      return new Promise((resolve, reject) => {
        const peer = new PeerCtor(undefined, { debug: 0, config: ICE_CONFIG });
        this.peer = peer;

        let settled = false;
        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            this.disconnect();
            const msg = `No se pudo conectar con ${code}. Comprueba que el anfitrión tiene la sala abierta.`;
            this.handlers.onStatus(msg, 'error');
            reject(new Error(msg));
          }
        }, 14000);

        peer.on('open', () => {
          const conn = peer.connect(targetPeerId, { reliable: true });
          this.bindConnection(conn);
          conn.on('open', () => {
            clearTimeout(timeout);
            if (!settled) {
              settled = true;
              resolve(code);
            }
          });
        });

        peer.on('error', (err) => {
          clearTimeout(timeout);
          const msg =
            err.type === 'peer-unavailable'
              ? `La sala ${code} no existe o ya se cerró.`
              : `No se pudo conectar (${err.type || 'error de red'}).`;
          this.handlers.onStatus(msg, 'error');
          if (!settled) {
            settled = true;
            reject(new Error(msg));
          }
        });
      });
    }
  }

  W.online = new OnlineSession();
  W.normalizeRoomCode = normalizeCode;
})(window.Warstones);
