/* SHA3-256 (FIPS 202): Keccak-f[1600], 1088-bit rate, 0x06 domain suffix. */
function sha3_256(bytes) {
  const mask = (1n << 64n) - 1n;
  const offsets = [0,1,62,28,27,36,44,6,55,20,3,10,43,25,39,41,45,15,21,8,18,2,61,56,14];
  const constants = [0x1n,0x8082n,0x800000000000808an,0x8000000080008000n,0x808bn,0x80000001n,0x8000000080008081n,0x8000000000008009n,0x8an,0x88n,0x80008009n,0x8000000an,0x8000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,0x8000000000008002n,0x8000000000000080n,0x800an,0x800000008000000an,0x8000000080008081n,0x8000000000008080n,0x80000001n,0x8000000080008008n];
  const state = Array(25).fill(0n);
  const rotate = (value, count) => count === 0 ? value : ((value << BigInt(count)) | (value >> BigInt(64 - count))) & mask;
  const padded = new Uint8Array(Math.ceil((bytes.length + 1) / 136) * 136);
  padded.set(bytes);
  padded[bytes.length] = 0x06;
  padded[padded.length - 1] |= 0x80;
  for (let block = 0; block < padded.length; block += 136) {
    for (let i = 0; i < 136; i++) state[i >> 3] ^= BigInt(padded[block + i]) << BigInt((i % 8) * 8);
    for (const constant of constants) {
      const columns = Array.from({length:5}, (_, x) => state[x] ^ state[x+5] ^ state[x+10] ^ state[x+15] ^ state[x+20]);
      const deltas = columns.map((_, x) => columns[(x+4)%5] ^ rotate(columns[(x+1)%5], 1));
      const lanes = Array(25).fill(0n);
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
        const index = x + 5*y;
        lanes[y + 5*((2*x+3*y)%5)] = rotate(state[index] ^ deltas[x], offsets[index]);
      }
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) state[x+5*y] = lanes[x+5*y] ^ ((~lanes[(x+1)%5+5*y]) & lanes[(x+2)%5+5*y]);
      state[0] ^= constant;
    }
  }
  return Array.from({length:32}, (_, i) => Number((state[i >> 3] >> BigInt((i%8)*8)) & 255n).toString(16).padStart(2,'0')).join('');
}

// Download controller: fetch once, hash the exact bytes, save both artifacts.
(() => {
  const source = 'https://raw.githubusercontent.com/michele-tn/skillbridge/main/sync_and_verify_skills.py';
  const filename = 'sync_and_verify_skills.py';
  const panel = document.querySelector('#auto-download');
  const status = document.querySelector('#download-status');
  const scriptLink = document.querySelector('#save-script');
  const checksumLink = document.querySelector('#save-checksum');
  const retry = document.querySelector('#retry-download');
  let busy = false;
  let objectUrls = [];
  const release = () => { objectUrls.forEach(url => URL.revokeObjectURL(url)); objectUrls = []; };
  async function downloadBundle() {
    if (busy) return;
    busy = true;
    panel.hidden = false;
    status.textContent = 'Fetching the Python script from GitHub and calculating SHA3-256…';
    scriptLink.hidden = true;
    checksumLink.hidden = true;
    retry.hidden = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(source, {cache:'no-store', signal:controller.signal});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!bytes.length) throw new Error('Empty script');
      const digest = sha3_256(bytes);
      release();
      const files = [
        {link:scriptLink, blob:new Blob([bytes], {type:'text/x-python;charset=utf-8'}), name:filename},
        {link:checksumLink, blob:new Blob([`${digest}  ${filename}\n`], {type:'text/plain;charset=us-ascii'}), name:`${filename}.sha3-256`}
      ];
      for (const file of files) {
        file.link.href = URL.createObjectURL(file.blob);
        objectUrls.push(file.link.href);
        file.link.download = file.name;
        file.link.hidden = false;
      }
      scriptLink.click();
      await new Promise(resolve => setTimeout(resolve, 300));
      checksumLink.click();
      status.textContent = 'Two downloads requested: Python script and SHA3-256 checksum. If either is blocked, save it using the links below.';
      panel.dataset.downloadState = 'ready';
    } catch (error) {
      status.textContent = 'The repository download is unavailable. Try again, or open the source file on GitHub.';
      retry.hidden = false;
      panel.dataset.downloadState = 'error';
    } finally {
      clearTimeout(timeout);
      busy = false;
    }
  }
  document.querySelectorAll('[data-download-bundle]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); downloadBundle(); }));
  retry.addEventListener('click', downloadBundle);
  addEventListener('pagehide', release);
  if (new URLSearchParams(location.search).get('download') === '1') downloadBundle();
})();
