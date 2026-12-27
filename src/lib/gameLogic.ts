import {
  type MissionRuntimeContext,
  type PlayerSnapshot,
  SOC_CONSTANTS,
  type SocMission,
  type VfsNode,
  type VirtualFileSystemLike,
} from '../types/simulator';

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Pure synchronous SHA-256 (FIPS 180-4) for browser & Node compatibility.
 */
export function sha256Hex(input: string): string {
  const utf8Bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const bitLen = utf8Bytes.length * 8;
  const paddedLen = Math.ceil((utf8Bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(utf8Bytes);
  padded[utf8Bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((val) => val.toString(16).padStart(8, '0'))
    .join('');
}

export class VirtualFileSystem implements VirtualFileSystemLike {
  private readonly root: { '/': { [name: string]: VfsNode } };
  private path: string[];

  constructor(
    fileTree: { '/': { [name: string]: VfsNode } },
    startPath: string[] = []
  ) {
    this.root = fileTree;
    this.path = [...startPath];
  }

  get pwd(): string {
    return '/' + this.path.join('/');
  }

  private resolveNode(pathList: string[]): VfsNode | undefined {
    let node: VfsNode = this.root['/'] ?? {};
    for (const part of pathList) {
      if (node && typeof node === 'object' && part in node) {
        node = node[part];
      } else {
        return undefined;
      }
    }
    return node;
  }

  private normalize(target: string): string[] {
    const base = target.startsWith('/') ? [] : [...this.path];
    for (const part of target.split('/')) {
      if (part === '' || part === '.') continue;
      if (part === '..') {
        if (base.length > 0) base.pop();
      } else {
        base.push(part);
      }
    }
    return base;
  }

  absolutePath(target: string): string {
    return '/' + this.normalize(target).join('/');
  }

  listDir(showHidden = false, target: string | null = null): string[] | null {
    const path = target ? this.normalize(target) : this.path;
    const node = this.resolveNode(path);
    if (!node || typeof node !== 'object') return null;

    const result: string[] = [];
    for (const [name, val] of Object.entries(node)) {
      if (!showHidden && name.startsWith('.')) continue;
      result.push(name + (typeof val === 'object' && val !== null ? '/' : ''));
    }
    return result.sort();
  }

  changeDir(target: string): [boolean, string] {
    if (!target || target === '/') {
      this.path = [];
      return [true, this.pwd];
    }
    const candidate = this.normalize(target);
    const node = this.resolveNode(candidate);
    if (node && typeof node === 'object') {
      this.path = candidate;
      return [true, this.pwd];
    }
    return [false, `cd: ${target}: Böyle bir dizin bulunamadı.`];
  }

  readFile(filename: string): [boolean, string] {
    const path = this.normalize(filename);
    if (path.length === 0) {
      return [false, `cat: ${filename}: Bu bir dizindir, dosya değil.`];
    }
    const parent = this.resolveNode(path.slice(0, -1));
    const name = path[path.length - 1];
    if (parent && typeof parent === 'object' && name in parent) {
      const target = parent[name];
      if (typeof target === 'string') {
        return [true, target];
      }
      return [false, `cat: ${filename}: Bu bir dizindir, dosya değil.`];
    }
    return [false, `cat: ${filename}: Dosya bulunamadı.`];
  }

  removeFile(filename: string): boolean {
    const path = this.normalize(filename);
    if (path.length === 0) return false;
    const parent = this.resolveNode(path.slice(0, -1));
    const name = path[path.length - 1];
    if (parent && typeof parent === 'object' && typeof parent[name] === 'string') {
      delete parent[name];
      return true;
    }
    return false;
  }

  find(pattern: string, target: string | null = null): string[] {
    const start = target ? this.normalize(target) : [...this.path];
    const rootNode = this.resolveNode(start);
    if (!rootNode || typeof rootNode !== 'object') return [];

    const results: string[] = [];
    const lower = pattern.toLowerCase();

    const walk = (node: { [name: string]: VfsNode }, prefix: string[]) => {
      for (const name of Object.keys(node).sort()) {
        const full = [...prefix, name];
        if (name.toLowerCase().includes(lower)) {
          results.push('/' + full.join('/'));
        }
        const child = node[name];
        if (child && typeof child === 'object') {
          walk(child, full);
        }
      }
    };

    walk(rootNode, start);
    return results;
  }

  listEntriesForAutocomplete(prefix = ''): string[] {
    const entries = this.listDir(true) ?? [];
    if (!prefix) return entries;
    return entries.filter((e) => e.toLowerCase().startsWith(prefix.toLowerCase()));
  }
}

export function isValidIpv4(value: string): boolean {
  const parts = value.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d+$/.test(part)) return false;
    const num = Number(part);
    return num >= 0 && num <= 255 && String(num) === part;
  });
}

function rot13(text: string): string {
  return text.replace(/[a-zA-Z]/g, (char) => {
    const base = char <= 'Z' ? 65 : 97;
    return String.fromCharCode(((char.charCodeAt(0) - base + 13) % 26) + base);
  });
}

function decodeBase64Strict(raw: string): string | null {
  const cleaned = raw.trim();
  if (!cleaned || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0) {
    return null;
  }
  try {
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function decodeHexStrict(raw: string): string | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned || cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) {
    return null;
  }
  try {
    const bytes = new Uint8Array(cleaned.length / 2);
    for (let i = 0; i < cleaned.length; i += 2) {
      bytes[i / 2] = parseInt(cleaned.slice(i, i + 2), 16);
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function tokenizeSegment(segment: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: string | null = null;
  let escape = false;

  for (let i = 0; i < segment.length; i++) {
    const ch = segment[i];
    if (escape) {
      current += ch;
      escape = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      escape = true;
      continue;
    }
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return tokens;
}

function splitFlags(args: string[]): [string[], string[]] {
  const flags: string[] = [];
  const positional: string[] = [];
  for (const arg of args) {
    if (arg.startsWith('-') && arg.length > 1) {
      flags.push(arg);
    } else {
      positional.push(arg);
    }
  }
  return [flags, positional];
}

function hasFlag(flags: string[], letter: string): boolean {
  return flags.some((f) => f.slice(1).includes(letter));
}

function readInput(
  context: MissionRuntimeContext,
  filename?: string
): [boolean, string] {
  if (filename) {
    return context.vfs.readFile(filename);
  }
  if (context.stdin === null) {
    return [false, 'Girdi yok: bir dosya adı verin veya boru (|) kullanın.'];
  }
  return [true, context.stdin];
}

function textArgument(args: string[], context: MissionRuntimeContext): string | null {
  if (args.length > 0) return args.join(' ');
  return context.stdin;
}

function lineLimit(flags: string[], fallback = 10): number {
  for (const flag of flags) {
    const numPart = flag.slice(1);
    if (/^\d+$/.test(numPart)) {
      return Number(numPart);
    }
  }
  return fallback;
}

function numericKey(line: string): number {
  const trimmed = line.trim();
  if (!trimmed) return 0;
  const firstToken = trimmed.split(/\s+/)[0];
  const parsed = Number(firstToken);
  return Number.isFinite(parsed) ? parsed : 0;
}

export const HELP_TEXT = [
  'Kullanılabilir SOC Terminal Komutları (boru: komut1 | komut2):',
  '  DOSYA SİSTEMİ',
  '  ls [-a] [dizin]               Dizin içeriğini listeler (-a gizli dosyalar)',
  '  cd <dizin>  |  pwd            Dizin değiştirir / bulunduğun dizini gösterir',
  '  cat <dosya>                   Dosya içeriğini yazdırır',
  '  find <desen> [dizin]          Ada göre dosya arar (alt dizinler dahil)',
  '  sha256 <dosya>                Dosyanın SHA-256 özetini hesaplar',
  '  quarantine <dosya>            Dosyayı karantinaya alır',
  '  METİN İŞLEME',
  '  grep [-v] [-c] <kelime> [dosya]    Satır süzer (-v tersi, -c sayar)',
  '  head [-N] | tail [-N] [dosya]      İlk / son N satır',
  '  cut -d<ayraç> -f<alan> [dosya]     Alan çıkarır',
  '  sort [-r] [-n]  |  uniq [-c]  |  wc [-l]   Sırala / tekilleştir / say',
  '  KODLAMA',
  '  decode | hex | rot13 [metin]  Base64 / hex / ROT13 çözer (boru girdisi alır)',
  '  AĞ VE SÜREÇ',
  '  scan <ip>  |  netstat  |  whois <ip>   Port tarama / bağlantılar / IP sahibi',
  '  ps  |  kill <pid>             Süreçleri listeler / sonlandırır',
  '  block <ip>  |  unblock <ip>   Güvenlik duvarı kuralı ekler / kaldırır',
  '  RAPOR',
  '  submit <yanıt>                Bulguyu raporlar',
  '  profile | inventory | status | hint | clear',
].join('\n');

export const AVAILABLE_COMMANDS = [
  'help',
  'ls',
  'pwd',
  'cd',
  'cat',
  'find',
  'grep',
  'head',
  'tail',
  'wc',
  'sort',
  'uniq',
  'cut',
  'scan',
  'decode',
  'hex',
  'rot13',
  'sha256',
  'quarantine',
  'block',
  'unblock',
  'ps',
  'netstat',
  'whois',
  'kill',
  'submit',
  'profile',
  'inventory',
  'status',
  'hint',
  'clear',
];

function executeSingleCommand(
  cmd: string,
  args: string[],
  context: MissionRuntimeContext
): string {
  switch (cmd) {
    case 'help':
      return HELP_TEXT;

    case 'ls': {
      const [flags, positional] = splitFlags(args);
      const target = positional[0] ?? null;
      const items = context.vfs.listDir(hasFlag(flags, 'a'), target);
      if (items === null) {
        return `ls: ${target}: Böyle bir dizin bulunamadı.`;
      }
      return items.length > 0 ? items.join('   ') : '(Dizin boş)';
    }

    case 'pwd':
      return context.vfs.pwd;

    case 'cd': {
      const target = args[0] ?? '/';
      const [, msg] = context.vfs.changeDir(target);
      return msg;
    }

    case 'cat': {
      if (args.length === 0) return 'Kullanım: cat <dosya_adi>';
      const [, msg] = context.vfs.readFile(args[0]);
      return msg;
    }

    case 'find': {
      if (args.length === 0) return 'Kullanım: find <desen> [dizin]';
      const matches = context.vfs.find(args[0], args[1] ?? null);
      if (matches.length > 0) return matches.join('\n');
      return context.inPipeline ? '' : '(Eşleşen dosya bulunamadı)';
    }

    case 'grep': {
      const [flags, positional] = splitFlags(args);
      if (positional.length === 0) {
        return 'Kullanım: grep [-v] [-c] <kelime> [dosya]';
      }
      const [ok, content] = readInput(context, positional[1]);
      if (!ok) return content;
      const invert = hasFlag(flags, 'v');
      const keyword = positional[0].toLowerCase();
      const lines = content ? content.split(/\r?\n/) : [];
      const matched = lines.filter(
        (ln) => ln.toLowerCase().includes(keyword) !== invert
      );
      if (hasFlag(flags, 'c')) return String(matched.length);
      if (matched.length > 0) return matched.join('\n');
      return context.inPipeline ? '' : '(Eşleşen satır bulunamadı)';
    }

    case 'head': {
      const [flags, positional] = splitFlags(args);
      const [ok, content] = readInput(context, positional[0]);
      if (!ok) return content;
      const lines = content ? content.split(/\r?\n/) : [];
      return lines.slice(0, lineLimit(flags)).join('\n');
    }

    case 'tail': {
      const [flags, positional] = splitFlags(args);
      const [ok, content] = readInput(context, positional[0]);
      if (!ok) return content;
      const lines = content ? content.split(/\r?\n/) : [];
      const count = lineLimit(flags);
      return lines.slice(-count).join('\n');
    }

    case 'wc': {
      const [flags, positional] = splitFlags(args);
      const [ok, content] = readInput(context, positional[0]);
      if (!ok) return content;
      const lines = content ? content.split(/\r?\n/).length : 0;
      if (hasFlag(flags, 'l')) return String(lines);
      const words = content.trim() ? content.trim().split(/\s+/).length : 0;
      return `${lines} satır  ${words} sözcük  ${content.length} karakter`;
    }

    case 'sort': {
      const [flags, positional] = splitFlags(args);
      const [ok, content] = readInput(context, positional[0]);
      if (!ok) return content;
      const lines = content ? content.split(/\r?\n/) : [];
      const isNumeric = hasFlag(flags, 'n');
      const isReverse = hasFlag(flags, 'r');
      const sorted = [...lines].sort((a, b) => {
        if (isNumeric) return numericKey(a) - numericKey(b);
        return a < b ? -1 : a > b ? 1 : 0;
      });
      if (isReverse) sorted.reverse();
      return sorted.join('\n');
    }

    case 'uniq': {
      const [flags, positional] = splitFlags(args);
      const [ok, content] = readInput(context, positional[0]);
      if (!ok) return content;
      const lines = content ? content.split(/\r?\n/) : [];
      const groups: Array<[string, number]> = [];
      for (const line of lines) {
        if (groups.length > 0 && groups[groups.length - 1][0] === line) {
          groups[groups.length - 1][1] += 1;
        } else {
          groups.push([line, 1]);
        }
      }
      if (hasFlag(flags, 'c')) {
        return groups
          .map(([line, count]) => `${String(count).padStart(4, ' ')} ${line}`)
          .join('\n');
      }
      return groups.map(([line]) => line).join('\n');
    }

    case 'cut': {
      let delimiter = '\t';
      let spec = '';
      let filename: string | undefined;

      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg.startsWith('-d')) {
          if (arg.length > 2) {
            delimiter = arg.slice(2);
          } else if (i + 1 < args.length) {
            i += 1;
            delimiter = args[i];
          }
        } else if (arg.startsWith('-f')) {
          if (arg.length > 2) {
            spec = arg.slice(2);
          } else if (i + 1 < args.length) {
            i += 1;
            spec = args[i];
          }
        } else {
          filename = arg;
        }
      }

      const fields = spec
        .split(',')
        .map((x) => x.trim())
        .filter((x) => /^\d+$/.test(x) && Number(x) > 0)
        .map(Number);

      if (fields.length === 0) {
        return 'Kullanım: cut -d<ayraç> -f<alan[,alan]> [dosya]';
      }

      const [ok, content] = readInput(context, filename);
      if (!ok) return content;

      const lines = content ? content.split(/\r?\n/) : [];
      return lines
        .map((line) => {
          const parts = line.split(delimiter);
          return fields
            .filter((n) => n <= parts.length)
            .map((n) => parts[n - 1])
            .join(delimiter);
        })
        .join('\n');
    }

    case 'scan': {
      if (args.length === 0) return 'Kullanım: scan <ip_adresi>';
      const ip = args[0];
      const info = context.networkMap[ip];
      if (info) {
        return `[NMAP TARAMA SONUCU - ${ip}]\n${info}`;
      }
      return `Host ${ip} yanıt vermiyor veya açık port bulunamadı.`;
    }

    case 'decode': {
      const raw = textArgument(args, context);
      if (raw === null) return 'Kullanım: decode <base64_metni>';
      const decoded = decodeBase64Strict(raw);
      if (decoded === null) return 'Hata: Geçersiz Base64 şifreli metin formatı.';
      return context.inPipeline
        ? decoded
        : `[DECODE BAŞARILI] Çözülen Veri: ${decoded}`;
    }

    case 'hex': {
      const raw = textArgument(args, context);
      if (raw === null) return 'Kullanım: hex <hex_metni>';
      const decoded = decodeHexStrict(raw);
      if (decoded === null) return 'Hata: Geçersiz hex dizisi.';
      return context.inPipeline
        ? decoded
        : `[HEX ÇÖZÜLDÜ] Çözülen Veri: ${decoded}`;
    }

    case 'rot13': {
      const raw = textArgument(args, context);
      if (raw === null) return 'Kullanım: rot13 <metin>';
      const result = rot13(raw);
      return context.inPipeline ? result : `[ROT13] Sonuç: ${result}`;
    }

    case 'sha256': {
      if (args.length === 0) return 'Kullanım: sha256 <dosya>';
      const [ok, content] = context.vfs.readFile(args[0]);
      if (!ok) return content;
      const digest = sha256Hex(content);
      return `${digest}  ${context.vfs.absolutePath(args[0])}`;
    }

    case 'quarantine': {
      if (args.length === 0) return 'Kullanım: quarantine <dosya>';
      const absPath = context.vfs.absolutePath(args[0]);
      if (!context.vfs.removeFile(args[0])) {
        return `quarantine: ${args[0]}: Dosya bulunamadı.`;
      }
      context.quarantined.add(absPath);
      return `[KARANTİNA] ${absPath} izole edildi.`;
    }

    case 'block': {
      if (args.length === 0) return 'Kullanım: block <ip_adresi>';
      const ip = args[0];
      if (!isValidIpv4(ip)) {
        return `Hata: '${ip}' geçerli bir IP adresi değil.`;
      }
      context.blockedIps.add(ip);
      return `[FIREWALL] ${ip} adresi kara listeye alındı ve bağlantısı kesildi!`;
    }

    case 'unblock': {
      if (args.length === 0) return 'Kullanım: unblock <ip_adresi>';
      const ip = args[0];
      if (!context.blockedIps.has(ip)) {
        return `[FIREWALL] ${ip} zaten kara listede değil.`;
      }
      context.blockedIps.delete(ip);
      return `[FIREWALL] ${ip} kara listeden çıkarıldı.`;
    }

    case 'ps': {
      const pids = Object.keys(context.processes).sort(
        (a, b) => Number(a) - Number(b)
      );
      if (pids.length === 0) return '(Çalışan süreç yok)';
      const lines = ['PID    KULLANICI   KOMUT'];
      for (const pid of pids) {
        const proc = context.processes[pid];
        lines.push(`${pid.padEnd(6, ' ')} ${proc.user.padEnd(11, ' ')} ${proc.cmd}`);
      }
      return lines.join('\n');
    }

    case 'netstat': {
      if (context.connections.length === 0) return '(Aktif bağlantı yok)';
      return [
        'PROTO DURUM        YEREL ADRES        YÖN / UZAK ADRES        SÜREÇ',
        ...context.connections,
      ].join('\n');
    }

    case 'whois': {
      if (args.length === 0) return 'Kullanım: whois <ip_adresi>';
      const record = context.whois[args[0]];
      return record
        ? `[WHOIS ${args[0]}] ${record}`
        : `[WHOIS ${args[0]}] Kayıt bulunamadı.`;
    }

    case 'kill': {
      if (args.length === 0) return 'Kullanım: kill <pid>';
      const pid = args[0];
      const proc = context.processes[pid];
      if (!proc) return `kill: (${pid}): Böyle bir süreç yok.`;
      delete context.processes[pid];
      context.killedPids.add(pid);
      const bin = proc.cmd.split(/\s+/)[0] ?? proc.cmd;
      return `[KILL] PID ${pid} (${bin}) sonlandırıldı.`;
    }

    case 'submit': {
      const answer = args.join(' ').trim();
      if (!answer) return 'Kullanım: submit <yanıt>';
      context.submitted.push(answer.toLowerCase());
      return `[RAPOR] Yanıt kaydedildi: ${answer}`;
    }

    case 'profile': {
      if (!context.player) return 'Aktif analist oturumu bulunamadı.';
      const p = context.player;
      return [
        '[ANALİST PROFİLİ]',
        `  Kullanıcı  : ${p.username} | Rütbe: ${p.rank} (Sv.${p.level})`,
        `  XP / Puan  : ${p.experience} XP | ${p.score} Puan`,
        `  Görevler   : ${p.completedMissions.length}/${SOC_CONSTANTS.TOTAL_MISSIONS} tamamlandı`,
      ].join('\n');
    }

    case 'inventory': {
      if (!context.player) return 'Aktif analist oturumu bulunamadı.';
      if (context.player.inventory.length === 0) {
        return '[ENVANTER] Henüz araç veya sertifika kazanılmadı.';
      }
      return '[ENVANTER]\n  - ' + context.player.inventory.join('\n  - ');
    }

    case 'status': {
      const showSet = (set: Set<string>) =>
        set.size > 0 ? Array.from(set).sort().join(', ') : 'Yok';
      return [
        '[SİSTEM DURUMU]',
        `  Aktif Görev       : ${context.mission.missionName}`,
        `  Sanal Dizin       : ${context.vfs.pwd}`,
        `  Engellenen IP'ler : ${showSet(context.blockedIps)}`,
        `  Sonlandırılan PID : ${showSet(context.killedPids)}`,
        `  Karantinadakiler  : ${showSet(context.quarantined)}`,
      ].join('\n');
    }

    case 'hint':
      return `[İPUCU] ${context.mission.hint}`;

    default:
      return `Tanınmayan komut: '${cmd}'. Komut listesi için 'help' yazın.`;
  }
}

export function buildMissionContext(
  mission: SocMission,
  player: PlayerSnapshot | null
): MissionRuntimeContext {
  const data = mission.scenarioData;
  const vfs = new VirtualFileSystem(
    deepClone(data.fileTree),
    [...(data.startPath ?? [])]
  );
  return {
    mission,
    vfs,
    networkMap: { ...(data.networkMap ?? {}) },
    processes: deepClone(data.processes ?? {}),
    connections: [...(data.connections ?? [])],
    whois: { ...(data.whois ?? {}) },
    blockedIps: new Set<string>(),
    killedPids: new Set<string>(),
    quarantined: new Set<string>(),
    submitted: [],
    inPipeline: false,
    stdin: null,
    player,
  };
}

export function runCommand(
  rawInput: string,
  context: MissionRuntimeContext
): { cmd: string; output: string } {
  const cleaned = rawInput.trim();
  if (!cleaned) return { cmd: '', output: '' };
  if (cleaned.toLowerCase() === 'clear') {
    return { cmd: 'clear', output: '__CLEAR__' };
  }

  const segments = cleaned.split('|').map((s) => s.trim());
  if (segments.some((s) => s.length === 0)) {
    return {
      cmd: 'hata',
      output: 'Hata: Boru (|) işaretinin iki yanında da komut olmalı.',
    };
  }

  context.inPipeline = segments.length > 1;
  let stdin: string | null = null;
  let cmd = '';
  let output = '';

  try {
    for (const segment of segments) {
      const parts = tokenizeSegment(segment);
      if (parts.length === 0) continue;
      cmd = parts[0].toLowerCase();
      const args = parts.slice(1);
      context.stdin = stdin;
      output = executeSingleCommand(cmd, args, context);
      if (output.startsWith('Tanınmayan komut:')) {
        return { cmd, output };
      }
      stdin = output;
    }
  } finally {
    context.stdin = null;
    context.inPipeline = false;
  }

  return { cmd, output };
}

function setsEqual(a: Set<string>, expected?: string[]): boolean {
  const target = new Set(expected ?? []);
  if (a.size !== target.size) return false;
  for (const item of a) {
    if (!target.has(item)) return false;
  }
  return true;
}

function matchesSolution(
  context: MissionRuntimeContext,
  keys: Array<'blocked' | 'killed' | 'quarantined'>
): boolean {
  const solution = context.mission.scenarioData.solution ?? {};
  return keys.every((key) => {
    if (key === 'blocked') return setsEqual(context.blockedIps, solution.blocked);
    if (key === 'killed') return setsEqual(context.killedPids, solution.killed);
    return setsEqual(context.quarantined, solution.quarantined);
  });
}

function hasAnswered(context: MissionRuntimeContext): boolean {
  const expected = context.mission.scenarioData.solution?.answer?.toLowerCase();
  if (!expected) return false;
  return context.submitted.includes(expected);
}

export function validateMissionStep(
  mission: SocMission,
  cmd: string,
  output: string,
  context: MissionRuntimeContext
): boolean {
  switch (mission.missionClass) {
    case 'TerminalBasicsMission':
      return output.includes('SOC-2026');
    case 'HiddenConfigMission':
      return output.includes('KEY_ALPHA_99');
    case 'AuthLogAnalysisMission':
      return cmd === 'grep' && output.includes('185.220.101.45');
    case 'PortDiscoveryMission':
      return cmd === 'scan' && output.toLowerCase().includes('telnet');
    case 'ServiceAuditMission':
      return output.includes('BACKDOOR_CVE_2011');
    case 'PayloadDecodeMission':
      return cmd === 'decode' && output.includes('C2_INDIR_10.0.0.9');
    case 'BruteForceBlockMission':
      return context.blockedIps.has('45.33.22.11');
    case 'MalwareIoCMission':
      return output.includes('Trojan.Linux.Agent.X');
    case 'LateralMovementMission':
      return context.blockedIps.has('172.16.9.9');
    case 'C2TakedownMission':
      return context.blockedIps.has('91.198.174.192');
    case 'TopAttackerMission':
      return matchesSolution(context, ['blocked']);
    case 'ExfiltrationMission':
      return matchesSolution(context, ['killed', 'blocked']);
    case 'LayeredEncodingMission':
      return matchesSolution(context, ['blocked']);
    case 'FileIntegrityMission':
      return matchesSolution(context, ['quarantined']);
    case 'TimelineForensicsMission':
      return hasAnswered(context);
    case 'RansomwareResponseMission':
      return matchesSolution(context, ['killed', 'blocked']);
    case 'SqlInjectionTraceMission':
      return matchesSolution(context, ['blocked']) && hasAnswered(context);
    case 'PersistenceHuntMission':
      return matchesSolution(context, ['quarantined', 'blocked']);
    case 'PivotChainMission':
      return matchesSolution(context, ['blocked']);
    case 'KillChainMission':
      return matchesSolution(context, ['blocked', 'killed', 'quarantined']);
  }
}

export function calculateBaseScore(mission: SocMission): number {
  const base = Math.max(0, mission.rewardScore * mission.difficulty);
  return mission.missionClass === 'KillChainMission' ? base + 500 : base;
}

export function calculateMissionScore(
  mission: SocMission,
  attempts: number
): number {
  const base = calculateBaseScore(mission);
  return attempts <= 4 ? Math.floor(base * 1.25) : base;
}

export function isMissionUnlocked(
  missionOrder: number,
  unlockedOrder: number,
  isCompleted: boolean
): boolean {
  return isCompleted || missionOrder <= unlockedOrder;
}

export function autocompleteInput(
  rawInput: string,
  context: MissionRuntimeContext
): string {
  const trimmedStart = rawInput.trimStart();
  if (!trimmedStart) return rawInput;

  const pipeIdx = trimmedStart.lastIndexOf('|');
  const prefixBeforeSegment =
    pipeIdx >= 0 ? trimmedStart.slice(0, pipeIdx + 1) + ' ' : '';
  const activeSegment =
    pipeIdx >= 0 ? trimmedStart.slice(pipeIdx + 1).trimStart() : trimmedStart;

  const endsWithSpace = /\s$/.test(activeSegment);
  const parts = activeSegment.split(/\s+/).filter(Boolean);

  if (parts.length === 0) return rawInput;

  if (parts.length === 1 && !endsWithSpace) {
    const partial = parts[0].toLowerCase();
    const matches = AVAILABLE_COMMANDS.filter((c) => c.startsWith(partial));
    if (matches.length === 1) {
      return prefixBeforeSegment + matches[0] + ' ';
    }
    return rawInput;
  }

  const cmd = parts[0].toLowerCase();
  const partialArg = endsWithSpace ? '' : parts[parts.length - 1];
  const baseParts = endsWithSpace ? parts : parts.slice(0, -1);

  if (['cat', 'ls', 'cd', 'sha256', 'quarantine', 'grep', 'head', 'tail', 'wc'].includes(cmd)) {
    const matches = context.vfs.listEntriesForAutocomplete(partialArg);
    if (matches.length === 1) {
      return prefixBeforeSegment + [...baseParts, matches[0]].join(' ');
    }
  } else if (['scan', 'whois', 'block', 'unblock'].includes(cmd)) {
    const ipSet = new Set<string>([
      ...Object.keys(context.networkMap),
      ...Object.keys(context.whois),
      ...(context.mission.scenarioData.solution?.blocked ?? []),
      ...Array.from(context.blockedIps),
    ]);
    const matches = Array.from(ipSet).filter((ip) => ip.startsWith(partialArg));
    if (matches.length === 1) {
      return prefixBeforeSegment + [...baseParts, matches[0]].join(' ');
    }
  } else if (cmd === 'kill') {
    const matches = Object.keys(context.processes).filter((pid) =>
      pid.startsWith(partialArg)
    );
    if (matches.length === 1) {
      return prefixBeforeSegment + [...baseParts, matches[0]].join(' ');
    }
  }

  return rawInput;
}
