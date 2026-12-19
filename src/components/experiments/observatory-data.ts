import manifest from '../../../public/observatory/provenance.json';
const totals = [manifest.counts.DESI, manifest.counts.eROSITA];
const endianness = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

async function readLayer(parts: string[], count: number, hash: string, signal: AbortSignal) {
  async function load(packed: boolean) {
    const bytes = new Uint8Array(count * 16);
    const chunks = await Promise.all(parts.map(async part => {
      const response = await fetch('/observatory/' + (packed ? 'packed-v1/' : '') + part, {signal, priority: 'low'});
      if (!response.ok) throw Error('Observatory data unavailable');
      if (!packed) return new Uint8Array(await response.arrayBuffer());
      const body = response.body;
      if (!body) throw Error('Empty observation payload');
      const shuffled = new Uint8Array(await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      if (shuffled.length % 16 || shuffled.length > bytes.length) throw Error('Invalid packed observation size');
      const records = shuffled.length / 16, raw = new Uint8Array(shuffled.length);
      for (let byte = 0; byte < 16; byte++) for (let i = 0; i < records; i++) raw[i * 16 + byte] = shuffled[byte * records + i]!;
      return raw;
    }));
    let offset = 0;
    for (const data of chunks) { bytes.set(data, offset); offset += data.byteLength; }
    if (offset !== bytes.byteLength) throw Error('Unexpected observatory data size');
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if (Array.from(digest, val => val.toString(16).padStart(2, '0')).join('') !== hash) throw Error('Observatory data integrity check failed');
    return bytes;
  }
  let bytes: Uint8Array;
  if (typeof DecompressionStream === 'function') {
    try { bytes = await load(true); }
    catch { signal.throwIfAborted(); bytes = await load(false); }
  } else bytes = await load(false);
  if (endianness) return new Float32Array(bytes.buffer);
  const view = new DataView(bytes.buffer);
  return Float32Array.from({length: count * 4}, (_, i) => view.getFloat32(i * 4, true));
}

export function readSky(signal: AbortSignal) {
  return Promise.all(manifest.parts.map((parts, i) => readLayer(parts, totals[i]!, manifest.payload_sha256[i]!, signal)));
}
