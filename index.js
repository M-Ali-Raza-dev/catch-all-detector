import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { readFileSync, writeFileSync } from 'fs';
import { resolveMx } from 'dns/promises';
import net from 'net';

async function probe(domain) {
  try {
    const mx = (await resolveMx(domain)).sort((a,b) => a.priority - b.priority);
    if (!mx.length) return 'no-mx';
    const host = mx[0].exchange;
    return await new Promise((res) => {
      const s = net.createConnection(25, host);
      let step = 0;
      const random = `probe-${Math.random().toString(36).slice(2,12)}@${domain}`;
      const send = (cmd) => s.write(cmd + '\r\n');
      const timer = setTimeout(() => { try { s.destroy(); } catch{}; res('timeout'); }, 9000);
      s.on('data', (d) => {
        const code = d.toString().slice(0,3);
        if (step === 0 && code === '220') { send('HELO probe.local'); step++; }
        else if (step === 1 && code === '250') { send('MAIL FROM:<probe@probe.local>'); step++; }
        else if (step === 2 && code === '250') { send(`RCPT TO:<${random}>`); step++; }
        else if (step === 3) { clearTimeout(timer); try { s.end('QUIT\r\n'); } catch{}; res(code === '250' ? 'catch-all' : 'no'); }
      });
      s.on('error', () => { clearTimeout(timer); res('error'); });
    });
  } catch { return 'error'; }
}

const [input='input.csv', output='output.csv', col='email'] = process.argv.slice(2);
const rows = parse(readFileSync(input), { columns: true, skip_empty_lines: true });
const cache = {};
for (const r of rows) {
  const d = ((r[col]||'').split('@')[1]||'').trim().toLowerCase();
  if (!d) { r.catch_all = ''; continue; }
  if (!(d in cache)) cache[d] = await probe(d);
  r.catch_all = cache[d];
  console.log(`${d}: ${cache[d]}`);
}
writeFileSync(output, stringify(rows, { header: true }));
console.log(`OK probed ${Object.keys(cache).length} unique domains`);