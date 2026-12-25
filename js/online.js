window.Warstones = window.Warstones || {};

(function (W) {
  'use strict';

  const PEERJS_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const ROOM_PREFIX = 'warstones-p2p-';
  const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  let peerLoadPromise = null;

  function loadPeerJs() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (peerLoadPromise) return peerLoadPromise;

    peerLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = PEERJS_CDN;
      script.async = true;
      script.onload = () => {
        if (window.Peer) resolve(window.Peer);
        else reject(new Error('PeerJS no se inicializó correctamente.'));
      };
      script.onerror = () => {
        peerLoadPromise = null;
        reject(new Error('No se pudo cargar PeerJS. Comprueba tu conexión a internet.'));
      };
      document.head.appendChild(script);
    });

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
      conn.on('open', () => {
        this.connected = true;
        this.handlers.onStatus('Rival conectado. Sala lista.', 'ok');
        this.handlers.onConnected(this.role);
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
      this.handlers.onStatus('Preparando enlace P2P...', 'wait');
      const PeerCtor = await loadPeerJs();

      const code = generateShortCode();
      const peerId = codeToPeerId(code);
      this.role = 'host';
      this.roomCode = code;

      return new Promise((resolve, reject) => {
        const peer = new PeerCtor(peerId, { debug: 0 });
        this.peer = peer;

        let settled = false;
        peer.on('open', () => {
          settled = true;
          this.handlers.onStatus(`Sala ${code} abierta. Comparte el código con tu rival.`, 'wait');
          resolve(code);
        });

        peer.on('connection', (conn) => {
          if (this.conn && this.connected) {
            conn.close();
            return;
          }
          this.bindConnection(conn);
        });

        peer.on('error', (err) => {
          const msg =
            err.type === 'unavailable-id'
              ? 'Código ocupado, genera otra sala.'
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
        throw new Error('Introduce un código válido (ej. WAR-4821).');
      }

      this.disconnect();
      this.handlers.onStatus(`Conectando con ${code}...`, 'wait');
      const PeerCtor = await loadPeerJs();

      this.role = 'guest';
      this.roomCode = code;
      const targetPeerId = codeToPeerId(code);

      return new Promise((resolve, reject) => {
        const peer = new PeerCtor(undefined, { debug: 0 });
        this.peer = peer;

        let settled = false;
        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            this.disconnect();
            const msg = `No se encontró la sala ${code}. Comprueba que el anfitrión sigue abierto.`;
            this.handlers.onStatus(msg, 'error');
            reject(new Error(msg));
          }
        }, 12000);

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
