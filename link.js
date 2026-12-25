/* Crokinole outside Claude: the live connection between two phones, without accounts.

   Both phones talk to public relay servers ("MQTT brokers") over a secure WebSocket. A relay only passes messages on:
   whoever sends to a topic reaches everyone listening on it. The topic contains the room code from the link, so only
   the two phones that have the link meet there. Nothing personal is sent: only a random name for the phone, where the
   disc sits, the shots, and the state of the match.

   - Several relays are used at once and each message goes through all of them; the first copy to arrive counts. If one
     relay is down or slow, the game does not notice.
   - Every phone repeats its whole state every few seconds and at once when it changes or when someone new appears.
     So a phone that joins late, reloads or comes back from sleep is up to date within moments, and a phone that falls
     silent is taken off the list.

   - Direct line: once the two phones have met, they try to open a line of their own (WebRTC data channel). It skips the
     detour through the relays and is several times quicker, above all in the same Wi-Fi. The relays then only introduce the
     phones to each other and stay in use as a second way; if the direct line cannot be had (some mobile networks) or
     breaks, the game goes on over them without a pause. To open it, each phone has to tell the other its network
     address. Relays are public, so that is sent encrypted, with a key the two phones agree on for this visit only. A
     phone learns its own address from the STUN services below, which see nothing of the game.
   - Clocks: the phones measure how far their clocks are apart, so that the game can tell how long ago something happened
     over there (uhr()).

   join() returns an object with the same few calls the game uses for the room inside Claude (presence, onPeers,
   connected, onConnection), so the game itself does not care which of the two carries its messages. */
(function () {
  'use strict';
  /* The first two answer on the ordinary web port (443), which every network lets through; the others use ports of
     their own, which some company and hotel networks block. */
  var RELAYS = window.__CROK_BROKERS || ['wss://mqtt.eclipseprojects.io/mqtt', 'wss://public.cloud.shiftr.io', 'wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
  var LOGIN = { 'public.cloud.shiftr.io': ['public', 'public'] };      // that relay's open guest login, as its documentation gives it
  var STUN = window.__CROK_STUN || ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'];
  var FAST = 33, SPARE = 500, OPENING = 12000, MUTE = 7000, MAX_LINES = 3, SAMPLES = 10;      // ms: shortest pause on the direct line; pause on the relays while it stands; time to open it; silence after which it counts as broken; direct lines at once; clock measurements kept
  function options(url, o) { var h = url.replace(/^wss?:\/\//, '').replace(/[:/].*$/, ''); if (LOGIN[h]) { o.username = LOGIN[h][0]; o.password = LOGIN[h][1]; } return o; }
  var BEAT = 2500, SILENT = 9000, GAP = 60, GRACE = 3500, DEAD = 9000, MAX_PEERS = 8, MAX_TEXT = 20000;      // ms: repeat state; drop a silent phone; shortest pause between two sends; time a goodbye may be contradicted; a line that has not carried even our own beat for so long is dead; more phones or longer messages than any match needs are ignored
  function join(code, cid) {
    var topic = 'crokinole-zz/v1/' + code + '/', mine = {}, n = 0, peers = Object.create(null), onPeers = [], onConn = [], clients = [], lastSend = 0, timer = null, wasUp = false;
    var lines = Object.create(null), clocks = Object.create(null), pair = null, key = '', fastTimer = null, lastFast = 0, gone = false;
    function list() {
      var out = [];
      for (var k in peers) out.push({ peer: k, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: true, presence: peers[k].p, updatedAt: peers[k].seen });
      return out;
    }
    function fire() { var ps = list(); onPeers.forEach(function (h) { h({ peers: ps, joined: [], left: [], updated: [] }); }); }
    function up() { return clients.some(function (c) { return c.connected; }); }
    function connChanged() { var u = up(); if (u === wasUp) return; wasUp = u; onConn.forEach(function (h) { h(u); }); }
    function pack() {
      n = Math.max(n + 1, Date.now());          // always rising, also after this page was reloaded
      var m = { c: cid, n: n, p: mine }; if (key) m.k = key;
      return JSON.stringify(m);
    }
    function relay(msg) { clients.forEach(function (c) { if (c.connected) c.publish(topic + cid, msg, { qos: 0 }); }); }
    function direct(msg) { for (var k in lines) say(lines[k], msg); }
    function say(l, msg) { if (l.open && l.ch.readyState === 'open' && l.ch.bufferedAmount < 65536) try { l.ch.send(msg); } catch (e) { /* breaks off by itself */ } }
    function allDirect() { var some = false; for (var k in peers) { if (!lines[k] || !lines[k].open) return false; some = true; } return some; }
    function send() {                           // everything, everywhere, now
      clearTimeout(timer); clearTimeout(fastTimer); timer = fastTimer = null;
      var msg = pack(); relay(msg); direct(msg);
      lastSend = lastFast = Date.now();
    }
    function sendFast() { fastTimer = null; direct(pack()); lastFast = Date.now(); }
    function soon() {
      var now = Date.now(), any = false;
      for (var k in lines) if (lines[k].open) any = true;
      if (any && fastTimer === null) fastTimer = setTimeout(sendFast, Math.max(0, FAST - (now - lastFast)));
      if (timer === null) timer = setTimeout(send, Math.max(0, (allDirect() ? SPARE : GAP) - (now - lastSend)));
    }

    /* ---- clocks: a question goes out with this phone's time, the answer brings the other one's; the quickest of the
       last few round trips tells the difference best ---- */
    function ask(c) { var q = JSON.stringify({ c: cid, to: c, q: Date.now() }), l = lines[c]; if (l && l.open) say(l, q); else relay(q); }
    function clock(c) { return clocks[c] || (clocks[c] = { asked: 0, heard: 0, s: [] }); }
    function asked(m, l) {
      var k = clock(m.c); if (m.q === k.asked) return;               // the same question by another relay
      k.asked = m.q; var a = JSON.stringify({ c: cid, to: m.c, a: [m.q, Date.now()] }); if (l) say(l, a); else relay(a);
    }
    function answered(m) {
      var k = clock(m.c), now = Date.now(), t = m.a[0];
      if (!Number.isFinite(m.a[1]) || !(t > k.heard) || t > now || now - t > 5000) return;
      k.heard = t; k.s.push([now - t, m.a[1] - (t + now) / 2]); if (k.s.length > SAMPLES) k.s.shift();
    }

    /* ---- the direct line. The phone with the smaller name offers, the other answers; each says everything in one message ---- */
    var CAN = !!(window.RTCPeerConnection && window.crypto && window.crypto.subtle);
    function b64(u) { var t = ''; for (var i = 0; i < u.length; i++) t += String.fromCharCode(u[i]); return btoa(t); }
    function un64(t) { var q = atob(t), u = new Uint8Array(q.length); for (var i = 0; i < u.length; i++) u[i] = q.charCodeAt(i); return u; }
    if (CAN) window.crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']).then(function (kp) {
      return window.crypto.subtle.exportKey('raw', kp.publicKey).then(function (raw) { pair = kp; key = b64(new Uint8Array(raw)); if (!gone) { soon(); tend(); } });
    }).catch(function () { /* no direct line then */ });
    function line(c) {
      var k = peers[c] && peers[c].key, l = lines[c];
      if (l && l.key !== k) { cut(l); delete lines[c]; l = null; }     // that page was opened anew
      if (!l && k && pair) l = lines[c] = { c: c, key: k, pc: null, ch: null, open: false, sid: '', at: 0, seen: 0, next: 0, tries: 0,
        secret: window.crypto.subtle.importKey('raw', un64(k), { name: 'ECDH', namedCurve: 'P-256' }, false, []).then(function (pub) {
          return window.crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, pair.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }) };
      if (l) l.secret.catch(function () { /* a key that is none: no direct line */ });
      return l || null;
    }
    function cut(l) {
      var pc = l.pc, was = l.open;
      l.pc = l.ch = null; l.open = false; l.sid = '';
      l.next = Date.now() + Math.min(60000, 1500 * Math.pow(2, l.tries++));
      if (pc) try { pc.close(); } catch (e) { /* closed already */ }
      if (was && !gone) send();                 // whatever was still under way goes by the relays
    }
    function whisper(l, what) {
      l.secret.then(function (s) {
        var iv = window.crypto.getRandomValues(new Uint8Array(12));
        return window.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, s, new TextEncoder().encode(JSON.stringify(what))).then(function (x) {
          var all = new Uint8Array(12 + x.byteLength); all.set(iv); all.set(new Uint8Array(x), 12);
          relay(JSON.stringify({ c: cid, to: l.c, e: b64(all) }));
        });
      }).catch(function () { /* next try */ });
    }
    function gathered(pc) {                     // all ways this phone can be reached, or those found within a moment
      return new Promise(function (go) {
        if (pc.iceGatheringState === 'complete') return go();
        setTimeout(go, 1500);
        pc.addEventListener('icegatheringstatechange', function () { if (pc.iceGatheringState === 'complete') go(); });
      });
    }
    function open(l, sid) {
      var pc = l.pc = new RTCPeerConnection({ iceServers: STUN.length ? [{ urls: STUN }] : [] });
      l.sid = sid; l.at = Date.now();
      pc.addEventListener('connectionstatechange', function () { if (l.pc === pc && (pc.connectionState === 'failed' || pc.connectionState === 'closed')) cut(l); });
      return pc;
    }
    function use(l, pc, ch) {
      l.ch = ch;
      ch.onopen = function () { if (l.pc !== pc) return; l.open = true; l.tries = 0; l.seen = Date.now(); send(); [0, 250, 500, 1000].forEach(function (t) { setTimeout(function () { if (!gone && l.open) ask(l.c); }, t); }); };
      ch.onclose = function () { if (l.pc === pc) cut(l); };
      ch.onmessage = function (e) { if (l.pc !== pc || typeof e.data !== 'string') return; l.seen = Date.now(); heard(e.data, l); };
    }
    function offer(l) {
      var sid = Math.random().toString(36).slice(2, 10), pc;
      try { pc = open(l, sid); use(l, pc, pc.createDataChannel('crok', { ordered: false })); } catch (e) { return cut(l); }      // unordered: every message carries the whole state, a lost one must not hold up the next
      pc.createOffer().then(function (d) { return pc.setLocalDescription(d); }).then(function () { return gathered(pc); })
        .then(function () { if (l.pc === pc) whisper(l, { sid: sid, sdp: pc.localDescription.sdp }); }).catch(function () { if (l.pc === pc) cut(l); });
    }
    function whispered(m) {
      var l = line(m.c); if (!l) return;
      l.secret.then(function (s) { var u = un64(m.e); return window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, s, u.subarray(12)); }).then(function (x) {
        var q = JSON.parse(new TextDecoder().decode(x)), pc = l.pc;
        if (gone || lines[m.c] !== l || typeof q.sid !== 'string' || typeof q.sdp !== 'string') return;
        if (cid < m.c) { if (pc && q.sid === l.sid && pc.signalingState === 'have-local-offer') return pc.setRemoteDescription({ type: 'answer', sdp: q.sdp }); return; }
        if (q.sid === l.last) return;           // the same offer by another relay
        l.last = q.sid; if (pc) cut(l);
        pc = open(l, q.sid);
        pc.ondatachannel = function (e) { if (l.pc === pc) use(l, pc, e.channel); };
        return pc.setRemoteDescription({ type: 'offer', sdp: q.sdp }).then(function () { return pc.createAnswer(); }).then(function (d) { return pc.setLocalDescription(d); }).then(function () { return gathered(pc); })
          .then(function () { if (l.pc === pc) whisper(l, { sid: q.sid, sdp: pc.localDescription.sdp }); });
      }).catch(function () { /* the other side tries again */ });
    }
    function tend() {                           // now and then: drop what is broken, try again what is missing
      var now = Date.now(), k, l, busy = 0;
      for (k in lines) { l = lines[k]; if (!peers[k]) { delete lines[k]; cut(l); continue; } if (l.pc && !l.open && now - l.at > OPENING) cut(l); if (l.open && now - l.seen > MUTE) cut(l); if (l.pc) busy++; }
      if (!pair || document.hidden) return;
      for (k in peers) { if (!(cid < k) || busy >= MAX_LINES) continue; l = line(k); if (l && !l.pc && now >= l.next) { busy++; offer(l); } }
    }

    function heard(text, l) {
      var m;
      if (text.length > MAX_TEXT) return;
      try { m = JSON.parse(text); } catch (e) { return; }
      if (!m || typeof m.c !== 'string' || m.c === cid || m.c.length > 24) return;
      if (l && m.c !== l.c) return;
      if (m.to !== undefined) {                 // between two phones: clock and direct line
        if (m.to !== cid || !peers[m.c]) return;
        if (typeof m.q === 'number') asked(m, l); else if (Array.isArray(m.a) && m.a.length === 2) answered(m); else if (typeof m.e === 'string' && pair) whispered(m);
        return;
      }
      var p = peers[m.c];
      /* A goodbye comes from the page itself when it closes, but also from a relay that has lost its line to a phone
         which is still there through another relay. So a goodbye only shortens the patience: if the phone is heard
         again within a few seconds it stays, otherwise it goes at the next check. */
      if (m.bye) { if (p) p.seen = Math.min(p.seen, Date.now() - SILENT + GRACE); return; }
      if (typeof m.n !== 'number' || !m.p || typeof m.p !== 'object') return;
      if (p && m.n <= p.n) { if (m.n === p.n) p.seen = Date.now(); return; }        // an older copy, or the same one by another relay
      if (!p && Object.keys(peers).length >= MAX_PEERS) return;
      var raw = JSON.stringify(m.p), changed = !p || p.raw !== raw;
      peers[m.c] = { n: m.n, p: m.p, raw: raw, seen: Date.now(), key: CAN && typeof m.k === 'string' && m.k.length < 120 ? m.k : '' };
      if (!p) { soon(); [100, 500, 1000].forEach(function (t) { setTimeout(function () { if (!gone && peers[m.c]) ask(m.c); }, t); }); }      // someone new: tell them at once where things stand
      if ((p ? p.key : '') !== peers[m.c].key) tend();
      if (changed) fire();
    }
    RELAYS.forEach(function (url, i) {
      var c;
      try {
        c = window.mqtt.connect(url, options(url, { clientId: 'crok_' + cid + '_' + i + '_' + Math.random().toString(36).slice(2, 8), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 9000,
          will: { topic: topic + cid, payload: JSON.stringify({ c: cid, bye: 1 }), qos: 0, retain: false } }));
      } catch (e) { return; }
      c.on('connect', function () { c.crokIn = Date.now(); c.subscribe(topic + '+', { qos: 0 }); connChanged(); soon(); });
      c.on('close', connChanged); c.on('offline', connChanged); c.on('error', function () {});
      c.on('message', function (t, buf) { c.crokIn = Date.now(); heard(buf.toString(), null); });
      clients.push(c);
    });
    var beat = setInterval(function () {
      send();
      var now = Date.now(), lost = false;
      for (var k in peers) if (now - peers[k].seen > SILENT) { delete peers[k]; lost = true; }
      if (lost) fire();
      for (k in clocks) if (!peers[k]) delete clocks[k];
      for (k in peers) ask(k);
      tend();
      /* Every relay also sends our own beat back to us. A line that still counts as open but brings nothing back is dead, as
         happens when a phone changes its network or wakes from sleep. It is cut here, and the library dials again; by
         itself it would notice only after half a minute. */
      if (!document.hidden) clients.forEach(function (c) { if (c.connected && now - c.crokIn > DEAD) { c.crokIn = now; try { c.stream.destroy(); } catch (e) { /* it closes by itself later */ } } });
      connChanged();
    }, BEAT);
    function bye() { var msg = JSON.stringify({ c: cid, bye: 1 }); clients.forEach(function (c) { if (c.connected) c.publish(topic + cid, msg, { qos: 0 }); }); direct(msg); }
    window.addEventListener('pagehide', bye);
    function back() { if (document.hidden) return; var t = Date.now() - DEAD + 3500; clients.forEach(function (c) { c.crokIn = Math.max(c.crokIn || 0, t); }); for (var k in lines) { lines[k].seen = Math.max(lines[k].seen, t); lines[k].next = 0; lines[k].tries = 0; } send(); }      // awake again: each line gets a few seconds to prove itself
    document.addEventListener('visibilitychange', back);
    return {
      presence: function (patch, urgent) {      // urgent: now, and once more a moment later in case it gets lost
        for (var k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; } if (urgent) send(); soon(); return Promise.resolve(); },
      onPeers: function (h) { onPeers.push(h); Promise.resolve().then(fire); return function () {}; },
      peers: list, connected: up,
      onConnection: function (h) { onConn.push(h); Promise.resolve().then(function () { h(up()); }); return function () {}; },
      uhr: function (c) { var k = clocks[c], b = null; if (k) k.s.forEach(function (q) { if (!b || q[0] < b[0]) b = q; }); return b ? { weg: b[0], vor: b[1] } : null; },      // ms: there and back; how far that phone's clock is ahead
      leitung: function (c) { var u = this.uhr(c); return { direkt: !!(lines[c] && lines[c].open), weg: u ? u.weg : null }; },
      relays: function () { return clients.map(function (c) { return c.connected; }); },
      leave: function () { gone = true; clearInterval(beat); clearTimeout(timer); clearTimeout(fastTimer); window.removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', back); bye(); for (var k in lines) cut(lines[k]); clients.forEach(function (c) { c.end(true); }); }
    };
  }
  window.CrokLink = { join: join, relays: RELAYS, options: options };
})();
