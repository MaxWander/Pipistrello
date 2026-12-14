// Reproduzierbare Serienprüfung der Minimum-Regel. Ein USB-Test arbeitet
// ausschließlich mit der beim Start gewählten Sitzung. Der virtuelle Partner
// bleibt davon vollständig getrennt und meldet niemals USB-Laufzeiten.
class HilRig {
  constructor(link) {
    this.link = link;
    this.running = false;
    this.token = null;
  }

  stop() {
    if (!this.running) return;
    const token = this.token;
    token.stopped = true;
    token.cancelDelay?.();
    this.link.release(token);
  }

  static prepare(runs, short) {
    const frames = [];
    for (const {scene, samples} of runs) {
      for (let i = 0; i < samples.length; i += short ? 10 : 1) {
        const {time, v, ref} = samples[i];
        if (!Array.isArray(v) || v.length !== 5 ||
            !v.every(n => Number.isInteger(n) && (n === -1 || (n >= 1 && n <= 400))))
          throw new Error('Der Prüfstand benötigt fünf ganzzahlige Abstände von 1 bis 400 cm oder −1.');
        if (!ref || !Number.isInteger(ref.id) || !Number.isInteger(ref.dist) ||
            ref.id < 0 || ref.id > 5 || !Number.isFinite(time))
          throw new Error('Ungültige Referenzdaten.');
        frames.push({scene, time, distances: v.slice(), expectedId: ref.id, expectedDist: ref.dist});
      }
    }
    if (!frames.length) throw new Error('Keine Prüfdaten vorhanden.');
    return frames;
  }

  // Unabhängige Nachbildung des seriellen Empfängers. Der Algorithmus
  // verarbeitet ausschließlich die fünf Eingangswerte, ohne Zugriff auf ref.
  static async virtual(token, seq, distances, inject) {
    await new Promise(resolve => {
      const timer = setTimeout(resolve, 12);
      token.cancelDelay = () => { clearTimeout(timer); resolve(); };
    });
    token.cancelDelay = null;
    if (token.stopped) return {status: 'cancelled'};
    const request = ['S', seq, ...distances].join(',') + '\n';
    const [, sequence, ...values] = request.trim().split(',');
    const echo = values.map(Number).filter(n => n > 0);
    let distance = echo.length ? Math.min(...echo) : -1;
    let id = distance === -1 ? 0 : values.indexOf(String(distance)) + 1;
    // Ein plausibles, aber absichtlich abweichendes Telegramm zum Testen
    // der Diagnose, auch wenn am fünften Schritt gar kein Echo vorliegt.
    if (inject) {
      id = id === 0 ? 1 : 0;
      distance = id ? 100 : -1;
    }
    const response = ['R', sequence, id, distance].join(',') + '\n';
    const [, counter, selected, cm] = response.trim().split(',').map(Number);
    return {seq: counter, id: selected, dist: cm, ms: null};
  }

  async start(runs, {mode = 'virtual', short = false, inject = false, onFrame = () => {}} = {}) {
    const virtual = mode === 'virtual';
    const summary = {
      mode, short: !!short, inject: virtual && !!inject, status: 'running', message: '',
      total: 0, done: 0, passed: 0, failed: 0, timeouts: 0, meanMs: null, maxMs: null, rows: []
    };
    const token = {stopped: false};
    try {
      if (this.running) throw new Error('Ein Prüflauf ist bereits aktiv.');
      if (!virtual && mode !== 'usb') throw new Error('Unbekannter Prüfmodus.');
      const frames = HilRig.prepare(runs, short);
      summary.total = frames.length;
      const session = this.link.session;
      if (!virtual && (!session || this.link.state !== 'ready'))
        throw new Error('ESP32 verbinden und eine gültige Live-Antwort abwarten.');
      this.link.reserve(token);
      this.running = true;
      this.token = token;
      let consecutive = 0, sumMs = 0, answers = 0;
      for (const frame of frames) {
        const injected = summary.inject && summary.done === 4;
        const result = virtual
          ? await HilRig.virtual(token, summary.done & 65535, frame.distances, injected)
          : await this.link.request(token, session, frame.distances);
        if (token.stopped || result.status === 'cancelled') break;
        if (result.status === 'disconnected') throw new Error('USB-Verbindung unterbrochen.');
        const timeout = result.status === 'timeout';
        const match = !timeout && result.id === frame.expectedId && result.dist === frame.expectedDist;
        const row = {
          ...frame, seq: result.seq, injected, id: result.id ?? null, dist: result.dist ?? null,
          ms: result.ms ?? null, match, status: timeout ? 'timeout' : match ? 'pass' : 'mismatch'
        };
        consecutive = timeout ? consecutive + 1 : 0;
        summary.done++;
        if (timeout) summary.timeouts++;
        else if (match) summary.passed++;
        else summary.failed++;
        if (row.ms !== null) {
          sumMs += row.ms;
          summary.meanMs = sumMs / ++answers;
          summary.maxMs = Math.max(row.ms, summary.maxMs ?? 0);
        }
        summary.rows.push(row);
        onFrame(row, summary);
        if (token.stopped) break;
        if (consecutive >= 3) throw new Error('Drei Zeitüberschreitungen in Folge. USB und Sketch prüfen.');
      }
      summary.status = token.stopped ? 'stopped' : 'completed';
      summary.message = (virtual ? 'Virtueller Prüflauf' : 'USB-Prüflauf') +
        (token.stopped ? ' abgebrochen.' : ' abgeschlossen.');
    } catch (error) {
      summary.status = 'error';
      summary.message = error.message || 'Fehler im Prüflauf.';
    } finally {
      if (this.token === token) {
        this.link.release(token);
        this.token = null;
        this.running = false;
      }
    }
    return summary;
  }

  static csv(summary) {
    const decimal = (n, digits) => n === null ? '' : n.toFixed(digits).replace('.', ',');
    return {
      head: 'modus;serie;laufstatus;schritt;szene;zeit_s;seq;s1_cm;s2_cm;s3_cm;s4_cm;s5_cm;soll_id;soll_cm;ist_id;ist_cm;ergebnis;injiziert;usb_ms',
      rows: summary.rows.map((r, i) => [
        summary.mode, summary.short ? 'kurz' : 'voll', summary.status, i + 1,
        r.scene, decimal(r.time, 1), r.seq, ...r.distances, r.expectedId, r.expectedDist,
        r.id ?? '', r.dist ?? '', r.status, Number(r.injected), decimal(r.ms, 3)
      ])
    };
  }
}
