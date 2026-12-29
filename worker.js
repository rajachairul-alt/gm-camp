importScripts('engine.js');
onmessage = e => {
  const { id, fen, history, opts } = e.data;
  const c = new Chess(fen);
  if (history) for (const u of history) c.move(u);
  postMessage({ id, result: c.search(opts) });
};
