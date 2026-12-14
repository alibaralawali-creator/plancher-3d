/* Web Worker : l'optimisation tourne ici pour ne pas bloquer l'interface. */
importScripts('core/gb.js', 'core/rc.js', 'types/ribbed1.js', 'optimizer.js');
self.onmessage = e => {
  const { cmd, inp, ranges } = e.data;
  if (cmd !== 'optimize') return;
  const t0 = Date.now();
  try {
    const res = self.PL.optimize(inp, ranges, (done, total) => self.postMessage({ type: 'progress', done, total }));
    self.postMessage({ type: 'done', total: res.total, rows: res.rows, rejected: res.rejected, ms: Date.now() - t0 });
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.message || err) });
  }
};
