// Optionaler USB-Vergleich mit PipistrelloHIL. Keine automatische Portwahl.
class HilLink {
  constructor(onStatus, onResult) {
    this.onStatus = onStatus;
    this.onResult = onResult;
    this.state = 'idle';
    this.seq = 0;
    this.session = null;
    this.suite = null;
  }

  status(state, message) {
    if (this.state === state && this.message === message) return;
    this.state = state;
    this.message = message;
    this.onStatus(state, message);
  }

  async toggle() {
    if (this.state === 'connecting') return;
    if (this.session) return this.close(this.session);
    if (!navigator.serial) {
      this.status('error', 'Web Serial fehlt. Chrome oder Edge auf localhost öffnen.');
      return;
    }

    this.status('connecting', 'Port auswählen …');
    let port;
    try {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate: 115200 });
    } catch (e) {
      if (e.name === 'NotFoundError') this.status('idle', 'Keine Verbindung');
      else this.status('error', 'Port nicht verfügbar. Seriellen Monitor schließen.');
      return;
    }

    const s = this.session = { port, pending: new Map(), writing: 0, lastReply: 0 };
    try {
      s.reader = port.readable.getReader();
      s.writer = port.writable.getWriter();
      s.timer = setInterval(() => this.expire(s), 250);
      this.status('waiting', 'Warte auf ESP32 …');
      this.receive(s);
    } catch {
      await this.close(s, 'Serieller Port nicht lesbar oder beschreibbar.');
    }
  }

  // Bei langsamer USB-Verbindung keine veralteten Messzyklen aufstauen.
  send(distances) {
    const s = this.session;
    if (this.suite || !s || s.writing || !distances || distances.length !== 5) return;
    const values = Array.from(distances);
    if (!values.every(x => Number.isInteger(x) && (x === -1 || (x >= 1 && x <= 400)))) return;
    this.transmit(s, values);
  }

  // Für die Serie wird der Livebetrieb exklusiv ausgesetzt. Die virtuelle
  // Prüfung reserviert ebenfalls den Sender, schreibt aber keinerlei USB-Daten.
  reserve(token) {
    if (this.suite) throw new Error('Ein Prüflauf ist bereits aktiv.');
    this.suite = token;
    this.session?.pending.clear();
  }

  release(token) {
    if (this.suite !== token) return;
    const s = this.session;
    if (s) for (const [seq, sample] of s.pending) {
      if (sample.resolve) this.finish(s, seq, { status: 'cancelled' });
    }
    this.suite = null;
  }

  // Nur eine offene Prüfanforderung pro Serie. Die Antwort gehört zur
  // ursprünglichen Sitzung, auch wenn zwischenzeitlich der Port wechselt.
  request(token, session, distances) {
    if (!session || session !== this.session || this.suite !== token)
      throw new Error('USB-Verbindung unterbrochen.');
    if (session.pending.size || session.writing > 1)
      throw new Error('USB-Ausgabe blockiert. Verbindung prüfen.');
    return new Promise(resolve => this.transmit(session, distances, resolve));
  }

  transmit(s, values, resolve) {
    const seq = this.seq;
    this.seq = (seq + 1) & 65535;
    const frame = new TextEncoder().encode(['S', seq, ...values].join(',') + '\n');
    const sample = { values, time: performance.now(), resolve };
    s.pending.set(seq, sample);
    if (resolve) sample.timer = setTimeout(() => this.timeout(s, seq), 1500);
    s.writing++;
    s.writer.write(frame).then(() => { s.writing--; },
      () => this.close(s, 'USB-Schreibfehler. Verbindung prüfen.'));
  }

  finish(s, seq, result) {
    const sample = s.pending.get(seq);
    if (!sample) return;
    s.pending.delete(seq);
    if (sample.resolve) {
      clearTimeout(sample.timer);
      sample.resolve({ seq, ...result });
    } else if (result.id !== undefined) this.onResult(result);
  }

  timeout(s, seq) {
    const sample = s.pending.get(seq);
    if (!sample) return;
    this.finish(s, seq, { status: 'timeout' });
    if (sample.time >= s.lastReply) this.status('waiting', 'Keine Antwort. Sketch und USB-Port prüfen.');
  }

  expire(s) {
    if (s !== this.session) return;
    for (const [seq, sample] of s.pending) {
      if (performance.now() - sample.time <= 1500) break;
      this.timeout(s, seq);
    }
  }

  async receive(s) {
    const decoder = new TextDecoder();
    let line = '';
    try {
      while (s === this.session) {
        const { value, done } = await s.reader.read();
        if (done || s !== this.session) break;
        // Verwirft zu lange Zeilen vollständig, auch bei fragmentiertem Empfang.
        for (const ch of decoder.decode(value, { stream: true })) {
          if (ch === '\n') {
            if (line !== null) this.reply(s, line.replace(/\r$/, ''));
            line = '';
          } else if (line !== null) line = line.length < 32 ? line + ch : null;
        }
      }
    } catch { /* Auch abgezogene USB-Geräte geben die Streams unten frei. */ }
    await this.close(s, 'USB-Verbindung unterbrochen.');
  }

  reply(s, line) {
    const parts = /^R,(\d{1,5}),([0-5]),(-1|[1-9]\d{0,2})$/.exec(line);
    if (!parts || this.session !== s) return;
    const [, seq, id, dist] = parts.map(Number);
    const sample = s.pending.get(seq);
    if (!sample || (id === 0) !== (dist === -1) || dist > 400) return;
    const now = performance.now(), ms = now - sample.time;
    if (ms > 1500) return this.timeout(s, seq);
    s.lastReply = now;
    // Verglichen wird mit demselben Messzyklus, auch wenn der Helm schon weiter ist.
    const distances = sample.values;
    let expectedId = 0, expectedDist = -1;
    distances.forEach((v, i) => {
      if (v !== -1 && (!expectedId || v < expectedDist)) {
        expectedId = i + 1;
        expectedDist = v;
      }
    });
    this.status('ready', 'ESP32 verbunden');
    this.finish(s, seq, { seq, id, dist, expectedId, expectedDist, ms,
      match: id === expectedId && dist === expectedDist, distances });
  }

  async close(s, error) {
    if (!s || s !== this.session) return;
    this.session = null;
    this.status('connecting', 'Verbindung trennen …');
    clearInterval(s.timer);
    for (const seq of s.pending.keys()) this.finish(s, seq, { status: 'disconnected' });
    const release = async (stream, method) => {
      if (!stream) return;
      try { await stream[method](); } catch { /* Gerät entfernt */ }
      try { stream.releaseLock(); } catch { /* Port geschlossen */ }
    };
    await Promise.all([release(s.reader, 'cancel'), release(s.writer, 'abort')]);
    try { await s.port.close(); } catch { /* Gerät entfernt */ }
    if (error) this.status('error', error);
    else this.status('idle', 'Keine Verbindung');
  }
}
