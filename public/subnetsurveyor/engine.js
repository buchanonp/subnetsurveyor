// Subnet Surveyor engine: IPv4 maths, question makers, answer checking. No DOM in here.
// A question is plain JSON:
// {stop, skill, kind:'choice'|'text'|'bits', q, code?, ans, opts?, accept?, hint?, why:[...]}
(function (root) {
'use strict';

/* ---------- IPv4 maths (every address is an unsigned 32-bit number) ---------- */
const ip = s => s.split('.').reduce((a, o) => a * 256 + +o, 0);
const f = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255].join('.');
const mask = p => p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
const wild = p => (~mask(p)) >>> 0;
const net = (a, p) => (a & mask(p)) >>> 0;
const size = p => 2 ** (32 - p);
const bcast = (a, p) => net(a, p) + size(p) - 1;
const usable = p => p === 32 ? 1 : p === 31 ? 2 : size(p) - 2;
const inNet = (a, n, p) => net(a, p) === net(n, p);
const prefixForHosts = h => { let p = 30; while (usable(p) < h) p--; return p; };
const bitsFor = n => Math.ceil(Math.log2(n));
const bin8 = n => n.toString(2).padStart(8, '0');
const bin = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255].map(bin8).join('.');
const isIp = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s) && s.split('.').every(o => +o < 256);
const summary = (lo, hi) => { let p = 32; while (p > 0 && net(lo, p) !== net(hi, p)) p--; return { n: net(lo, p), p }; };
const num = n => n.toLocaleString('en-US');

/* ---------- small helpers ---------- */
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[R(0, a.length - 1)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const c = s => `<code>${s}</code>`;
const plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;

const privBlocks = [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16]];
function privIp(maxPrefix) {           // a random private address whose block can hold a /maxPrefix
  const [n, p] = pick(maxPrefix == null ? privBlocks : privBlocks.filter(b => b[1] <= maxPrefix));
  return ip(n) + R(0, size(p) - 1);
}
function hostIn(n, p) { return p >= 31 ? n + R(0, size(p) - 1) : n + R(1, size(p) - 2); }

function choice(stop, skill, q, ans, wrong, why, extra) {
  const seen = new Set([String(ans)]), opts = [];
  for (const w of wrong) { const s = String(w); if (!seen.has(s) && opts.length < 3) { seen.add(s); opts.push(s); } }
  return Object.assign({ stop, skill, kind: 'choice', q, ans: String(ans), opts: shuffle([String(ans), ...opts]), why }, extra);
}
const text = (stop, skill, q, ans, why, extra) => Object.assign({ stop, skill, kind: 'text', q, ans: String(ans), why }, extra);

const clean = s => String(s).trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, ' ');
function check(q, given) {
  if (q.kind === 'choice') return given === q.ans;
  if (q.kind === 'bits') return clean(given) === clean(q.ans);
  const g = clean(given).replace(/^\/\s*/, '').replace(/\s*\/\s*/, '/');
  return [q.ans, ...(q.accept || [])].some(a => {
    a = clean(a).replace(/^\//, '');
    if (/^\d+$/.test(a)) return /^\d+$/.test(g) && +g === +a;
    return g.split('.').map(o => /^\d+$/.test(o) ? String(+o) : o).join('.') === a;
  });
}

/* ---------- explanations ---------- */
const ORD = ['first', 'second', 'third', 'fourth'];
function block(p) {                    // which octet the boundary falls in, and the jump there
  const i = Math.floor((p - 1) / 8), m = 256 - 2 ** (8 * (i + 1) - p);
  return { i, m, step: 256 - m };
}
function whyNet(a, p) {
  const { i, m, step } = block(p), o = a >>> (24 - 8 * i) & 255, base = o - o % step;
  const s = [`/${p} is ${c(f(mask(p)))}. The mask stops being 255 in the ${ORD[i]} octet, so that is the only octet to work on.`];
  if (step === 1) s[0] = `/${p} is ${c(f(mask(p)))}. The mask ends exactly on an octet line, so the first ${plural(i + 1, 'octet')} belong to the network and the rest are host.`;
  else {
    s.push(`Block size: 256 − ${m} = <b>${step}</b>. Networks start at 0, ${[1, 2, 3].map(k => k * step).filter(x => x < 256).join(', ')}${step * 4 < 256 ? '…' : '.'}`);
    s.push(`${o} falls between ${base} and ${base + step}, so the network is ${c(f(net(a, p)))}.`);
  }
  return s;
}
const whyEnds = (a, p) => [
  `Network ${c(f(net(a, p)))}. Next network ${c(f(net(a, p) + size(p) > 0xffffffff ? 0 : net(a, p) + size(p)))}.`,
  `Broadcast is one below the next network: ${c(f(bcast(a, p)))}. First host ${c(f(net(a, p) + 1))}, last host ${c(f(bcast(a, p) - 1))}.`];
const whyHosts = p => `/${p} leaves 32 − ${p} = ${32 - p} host bits. 2<sup>${32 - p}</sup> − 2 = ${num(size(p) - 2)} usable.`;

/* ---------- wrong answers that look right ---------- */
function nearIps(right, p) {
  const st = size(p);
  return shuffle([right - st, right + st, right - 1, right + 1, right + st / 2, right - st / 2, right + 2 * st, right - 2 * st]
    .filter(x => x >= 0 && x <= 0xffffffff && Number.isInteger(x) && x !== right)).map(f);
}
const nearPrefix = p => shuffle([p - 1, p + 1, p - 2, p + 2, p + 3, p - 3].filter(x => x > 7 && x < 33));

/* ---------- question makers, one list per stop ---------- */
const M = {};
const OCT = [128, 192, 224, 240, 248, 252, 254, 255];

M[1] = {
  dec2bin() { const n = pick([R(1, 254), pick(OCT), R(100, 254)]);
    let left = n; const parts = []; for (const v of [128, 64, 32, 16, 8, 4, 2, 1]) if (left >= v) { parts.push(v); left -= v; }
    return { kind: 'bits', q: `Switch on the bits that make <b>${n}</b>.`, ans: bin8(n),
      why: [`Take the biggest value that fits, subtract, repeat: ${n} = ${parts.join(' + ')}.`, `That gives ${c(bin8(n))}.`] }; },
  bin2dec() { const n = pick([R(1, 254), pick(OCT)]), b = bin8(n);
    return text(1, 'Binary', `What is ${c(b)} in decimal?`, n, [`Add the place values under each 1: ${[...b].map((x, i) => x === '1' ? 128 >> i : 0).filter(Boolean).join(' + ')} = <b>${n}</b>.`]); },
  place() { const i = R(1, 8), v = 2 ** (8 - i);
    return choice(1, 'Binary', `Counting from the left, what is bit ${i} of an octet worth?`, v, shuffle([128, 64, 32, 16, 8, 4, 2, 1].filter(x => x !== v)), [`Place values run 128, 64, 32, 16, 8, 4, 2, 1 from left to right. Number ${i} is <b>${v}</b>.`]); },
  odd() { const n = R(20, 250);
    return choice(1, 'Binary', `Without converting it all: which bit tells you whether ${n} is odd or even?`, 'The last bit (value 1)', ['The first bit (value 128)', 'The number of 1s', 'The first and last together'], [`Every place value except 1 is even, so only the last bit can make a number odd. ${n} is ${n % 2 ? 'odd, so it ends in 1' : 'even, so it ends in 0'}.`]); },
  powers() { const b = R(2, 10);
    return text(1, 'Binary', `How many different values can ${b} bits hold?`, 2 ** b, [`Each bit has 2 choices, and you multiply them: ${Array(b).fill(2).join(' × ')} = <b>${num(2 ** b)}</b>, or 2<sup>${b}</sup>.`, ...(b > 2 ? [`Adding would give ${2 * b}, but a value is the whole pattern of ${b} bits, so the choices multiply.`] : [])]); },
  dotted() { const a = privIp(), i = R(0, 3), o = a >>> (24 - 8 * i) & 255;
    const parts = bin(a).split('.');
    return text(1, 'Binary', `This address is in binary: ${c(bin(a))}. What is the ${ORD[i]} octet in decimal?`, o, [`The ${ORD[i]} octet is ${c(parts[i])}, which is <b>${o}</b>. The full address is ${c(f(a))}.`]); },
};

M[2] = {
  p2mask() { const p = R(8, 30), i = block(p).i, on = p - 8 * i;
    return text(2, 'Masks and prefixes', `Write /${p} as a dotted decimal mask.`, f(mask(p)), [`${p} ones is ${plural(i, 'full octet')} of 255 (${8 * i} bits) plus ${on} more.`, `${on} ones from the left is ${c(bin8(256 - 2 ** (8 - on)))} = ${256 - 2 ** (8 - on)}, so the mask is ${c(f(mask(p)))}.`], { hint: 'like 255.255.0.0' }); },
  mask2p() { const p = R(9, 30);
    return text(2, 'Masks and prefixes', `What prefix length is ${c(f(mask(p)))}?`, p, [`Each 255 is 8 ones. ${c(bin(mask(p)))} has <b>${p}</b> ones.`], { hint: 'like /16' }); },
  valid() { const good = shuffle(OCT).slice(0, 3).map(o => `255.255.${o}.0`);
    const bad = pick(['255.255.250.0', '255.255.225.0', '255.255.242.0', '255.0.255.0', '255.255.244.0', '255.255.253.0', '255.255.208.0']);
    return choice(2, 'Masks and prefixes', 'Which of these is <b>not</b> a valid subnet mask?', bad, good, [`In a mask the ones must be unbroken from the left. ${c(bin(ip(bad)))} has a 0 before a 1.`, 'The only octets you will ever see in a mask are 0, 128, 192, 224, 240, 248, 252, 254 and 255.']); },
  octet() { const k = R(1, 8), v = OCT[k - 1];
    return choice(2, 'Masks and prefixes', `A mask octet has ${plural(k, 'one')} from the left, then zeros. What is its value?`, v, shuffle(OCT.filter(x => x !== v)), [`${c(bin8(v))} = <b>${v}</b>. Learn the run: 128, 192, 224, 240, 248, 252, 254, 255.`]); },
  part() { const p = pick([8, 16, 24]), a = privIp(), o = f(a).split('.'), k = p / 8;
    const cut = n => o.slice(0, n).join('.');
    return choice(2, 'Masks and prefixes', `In ${c(f(a) + '/' + p)}, which part is the network?`, cut(k), [1, 2, 3, 4].filter(x => x !== k).map(cut), [`/${p} covers the first ${p} bits, which is ${plural(k, 'whole octet')}: ${c(cut(k))}. The rest identifies the host.`]); },
  hostbits() { const p = R(9, 30);
    return text(2, 'Masks and prefixes', `How many host bits does a /${p} leave?`, 32 - p, [`An address is 32 bits. 32 − ${p} = <b>${32 - p}</b>.`]); },
};

const KINDS = [
  ['private (RFC 1918)', () => f(privIp())],
  ['loopback', () => `127.${R(0, 255)}.${R(0, 255)}.${R(1, 254)}`],
  ['link-local (APIPA)', () => `169.254.${R(1, 254)}.${R(1, 254)}`],
  ['multicast', () => `${R(224, 239)}.${R(0, 255)}.${R(0, 255)}.${R(1, 254)}`],
  ['public', () => pubIp()],
];
function pubIp() { for (;;) { const a = R(ip('1.0.0.0'), ip('223.255.255.255')), o = a >>> 24;
  if (o === 10 || o === 127 || o === 0 || inNet(a, ip('172.16.0.0'), 12) || inNet(a, ip('192.168.0.0'), 16) || inNet(a, ip('169.254.0.0'), 16) || inNet(a, ip('100.64.0.0'), 10) || inNet(a, ip('192.0.0.0'), 16) || inNet(a, ip('198.18.0.0'), 15) || inNet(a, ip('198.51.100.0'), 24) || inNet(a, ip('203.0.113.0'), 24) || (a & 255) === 0 || (a & 255) === 255) continue;
  return f(a); } }
const WHYKIND = ['Private space is 10.0.0.0/8, 172.16.0.0/12 (172.16 to 172.31) and 192.168.0.0/16.', 'Loopback is 127.0.0.0/8, link-local is 169.254.0.0/16, multicast is 224.0.0.0/4 (224 to 239).'];
const CLS = [['A', 1, 126, 8], ['B', 128, 191, 16], ['C', 192, 223, 24]];
M[3] = {
  kind() { const k = pick(KINDS), a = k[1](); return choice(3, 'Address types', `What kind of address is ${c(a)}?`, k[0], shuffle(KINDS.filter(x => x !== k).map(x => x[0])), WHYKIND); },
  findPrivate() { const good = pick([`172.${R(16, 31)}.${R(0, 255)}.${R(1, 254)}`, `10.${R(0, 255)}.${R(0, 255)}.${R(1, 254)}`, `192.168.${R(0, 255)}.${R(1, 254)}`]);
    const bad = [`172.${pick([15, 32, 33, 48])}.${R(0, 255)}.${R(1, 254)}`, `192.${pick([167, 169, 186])}.${R(1, 255)}.${R(1, 254)}`, `11.${R(0, 255)}.${R(0, 255)}.${R(1, 254)}`];
    return choice(3, 'Address types', 'Which address is private (RFC 1918)?', good, bad, WHYKIND.slice(0, 1).concat('172.32.x.x and 192.169.x.x are public. They are favourite exam traps.')); },
  findPublic() { const bad = [`172.${pick([15, 32])}.${R(0, 255)}.${R(1, 254)}`][0];
    return choice(3, 'Address types', 'Which address can be routed on the public internet?', bad, shuffle([`172.${pick([16, 31])}.${R(0, 255)}.${R(1, 254)}`, `192.168.${R(0, 255)}.${R(1, 254)}`, `10.${R(0, 255)}.4.${R(1, 254)}`, `169.254.${R(1, 254)}.${R(1, 254)}`]), ['The 172 private range is only 172.16.0.0 to 172.31.255.255, which is a /12.', `${c(bad)} is outside it, so it is public.`]); },
  cls() { const [k, lo, hi] = pick([['Class A', 1, 126], ['Class B', 128, 191], ['Class C', 192, 223], ['Class D', 224, 239]]), o = pick([lo, hi, R(lo, hi)]);
    return choice(3, 'Address types', `By the old classful rules, what class is ${c(`${o}.${R(0, 255)}.${R(0, 255)}.${R(1, 254)}`)}?`, k, shuffle(['Class A', 'Class B', 'Class C', 'Class D'].filter(x => x !== k)), ['First octet: A is 1 to 126, B is 128 to 191, C is 192 to 223, D (multicast) is 224 to 239. 127 is loopback.', 'Default masks are /8, /16 and /24 for A, B and C. Modern networks ignore classes, but exams still use the words.']); },
  clsMask() { const [k, lo, hi, p] = pick(CLS), as = `${R(lo, hi)}.${R(0, 255)}.${R(0, 255)}.${R(1, 254)}`;
    return choice(3, 'Address types', `What is the default (classful) mask for ${c(as)}?`, f(mask(p)), ['255.0.0.0', '255.255.0.0', '255.255.255.0', '255.255.255.255'], [`The first octet is ${as.split('.')[0]}, which is Class ${k} (${lo} to ${hi}).`, `Class ${k} defaults to /${p}, or ${c(f(mask(p)))}. A takes one octet, B takes two, C takes three.`]); },
  clsBits() { const [k, b, r] = pick([['Class A', '0', '0 to 127'], ['Class B', '10', '128 to 191'], ['Class C', '110', '192 to 223'], ['Class D', '1110', '224 to 239']]);
    return choice(3, 'Address types', `An address starts with the bits ${c(b)}. Which class is it?`, k, shuffle(['Class A', 'Class B', 'Class C', 'Class D'].filter(x => x !== k)), ['Count the ones before the first zero: none is A, one is B, two is C, three is D.', `Starting with ${c(b)} puts the first octet in ${r}.`]); },
  clsSplit() { const [k, lo, hi, p] = pick(CLS), n = p + R(1, 6), o = R(lo, hi), nw = [o, p > 8 ? R(0, 255) : 0, p > 16 ? R(0, 255) : 0, 0].join('.');
    return text(3, 'Address types', `The Class ${k} network ${c(nw)} is divided with mask ${c(f(mask(n)))}. How many usable subnets does that make on a current router?`, 2 ** (n - p), [`Class ${k} starts at /${p}. The new mask is /${n}, so ${n - p === 1 ? '1 bit was' : `${n - p} bits were`} borrowed.`, `2<sup>${n - p}</sup> = <b>${2 ** (n - p)}</b> subnets, and all of them are usable.`, `Only hosts lose 2. Old material also dropped the first and last subnets, which would give ${2 ** (n - p) - 2}, but that rule is long gone.`]); },
  range() { const [q, a, w] = pick([
      ['10.0.0.0/8', '10.0.0.0 to 10.255.255.255', ['10.0.0.0 to 10.0.255.255', '10.0.0.0 to 10.0.0.255', '10.0.0.0 to 11.255.255.255']],
      ['172.16.0.0/12', '172.16.0.0 to 172.31.255.255', ['172.16.0.0 to 172.16.255.255', '172.16.0.0 to 172.32.255.255', '172.0.0.0 to 172.31.255.255']],
      ['192.168.0.0/16', '192.168.0.0 to 192.168.255.255', ['192.168.0.0 to 192.168.0.255', '192.0.0.0 to 192.168.255.255', '192.168.0.0 to 192.169.255.255']]]);
    return choice(3, 'Address types', `What range does the private block ${c(q)} cover?`, a, w, ['Fix the bits the prefix covers and let the rest run from all zeros to all ones.', `${c(q)} is ${a}.`]); },
  fact() { const [q, a, w, y] = pick([
      ['A laptop shows <code>169.254.18.7</code>. What most likely happened?', 'It could not reach a DHCP server', ['It was given a public address', 'Its DNS server is down', 'It has a duplicate MAC address'], '169.254.0.0/16 is what a host gives itself when DHCP does not answer (APIPA). Check the DHCP server, the relay and the VLAN.'],
      ['What lets hosts with private addresses reach the internet?', 'NAT or PAT at the edge', ['A default gateway in the same subnet, with no translation', 'DNS', 'A /32 mask'], 'Internet routers drop private addresses, so the edge device swaps the source for a public one. PAT lets many hosts share one public address by using port numbers.'],
      ['What does <code>255.255.255.255</code> mean as a destination?', 'Every host on this local network', ['Every host on the internet', 'The default gateway', 'The loopback interface'], 'It is the limited broadcast. Routers do not forward it. DHCP Discover uses it.'],
      ['A ping to <code>127.0.0.1</code> works but a ping to the gateway fails. What has been proved?', 'Only that the TCP/IP stack on this host works', ['The cable and switch port are good', 'The gateway is up', 'DHCP is working'], '127.0.0.0/8 never leaves the host, so it proves nothing about the network.'],
      ['What is <code>100.64.0.0/10</code> set aside for?', 'Carrier-grade NAT inside providers', ['Multicast', 'Loopback', 'Home LANs, like 192.168.0.0/16'], 'It is shared address space (RFC 6598) for providers. It is not one of the three RFC 1918 blocks.']]);
    return choice(3, 'Address types', q, a, w, [y]); },
};

M[4] = {
  hosts() { const p = R(20, 30); return text(4, 'Counting hosts and subnets', `How many usable hosts fit in a /${p}?`, usable(p), [whyHosts(p), 'The two you lose are the network address and the broadcast address.']); },
  hostsBig() { const p = R(16, 23); return choice(4, 'Counting hosts and subnets', `How many usable hosts fit in a /${p}?`, num(usable(p)), [num(size(p)), num(usable(p + 1)), num(usable(p - 1))], [whyHosts(p)]); },
  hostsMask() { const p = R(22, 30); return text(4, 'Counting hosts and subnets', `A subnet uses mask ${c(f(mask(p)))}. How many usable hosts?`, usable(p), [`That mask is /${p}.`, whyHosts(p)]); },
  subnets() { const a = pick([8, 16, 20, 22, 24]), b = a + R(1, Math.min(6, 30 - a)); return text(4, 'Counting hosts and subnets', `You split a /${a} into /${b} subnets. How many usable subnets do you get on a current router?`, 2 ** (b - a), [`You borrowed ${b} − ${a} = ${b - a} bits. 2<sup>${b - a}</sup> = <b>${2 ** (b - a)}</b> subnets.`, 'All of them are usable, first and last included. You only subtract 2 when counting hosts.']); },
  small() { const [q, a, w, y] = pick([
      ['Which prefix gives exactly 2 usable addresses with none wasted, for a point-to-point link?', '/31', ['/30', '/32', '/29'], 'A /31 has two addresses and, on point-to-point links, both are usable (RFC 3021). A /30 also gives 2 usable but spends 4 addresses.'],
      ['Which prefix describes a single host, as in a loopback or a host route?', '/32', ['/31', '/30', '/0'], 'All 32 bits are network, so it matches exactly one address.'],
      ['Which is the smallest ordinary subnet, with network and broadcast addresses, that fits 2 hosts?', '/30', ['/31', '/29', '/32'], 'A /30 has 4 addresses: network, two hosts, broadcast.'],
      ['Why do you subtract 2 when counting hosts?', 'The network and broadcast addresses cannot be given to hosts', ['The gateway and DNS server use them', 'Two are kept for DHCP', 'The first and last subnets are unusable'], 'All host bits 0 is the network address. All host bits 1 is the broadcast. The gateway does use a host address, but it comes out of the usable count.'],
      ['Can the very first subnet (subnet zero) be used?', 'Yes, on any current router', ['No, it is reserved', 'Only with a /30', 'Only on private ranges'], '<code>ip subnet-zero</code> has been the default on Cisco routers since IOS 12.0, so use all 2<sup>n</sup> subnets.']]);
    return choice(4, 'Counting hosts and subnets', q, a, w, [y]); },
  both() { const a = pick([16, 24]), b = a + R(2, 5); return choice(4, 'Counting hosts and subnets', `A /${a} network is divided with mask ${c(f(mask(b)))}. How many subnets, and how many usable hosts in each?`, `${2 ** (b - a)} subnets, ${num(usable(b))} hosts`, [`${2 ** (b - a) - 2} subnets, ${num(usable(b))} hosts`, `${2 ** (b - a)} subnets, ${num(size(b))} hosts`, `${2 ** (b - a - 1)} subnets, ${num(usable(b - 1))} hosts`], [`/${a} to /${b} borrows ${b - a} bits: 2<sup>${b - a}</sup> = ${2 ** (b - a)} subnets.`, whyHosts(b)]); },
};

function netQ(stop, skill, lo, hi) {
  return {
    network() { const p = R(lo, hi), a = hostIn(net(privIp(p), p), p); return text(stop, skill, `What network is ${c(f(a) + '/' + p)} in?`, f(net(a, p)), whyNet(a, p), { hint: 'network address', accept: [f(net(a, p)) + '/' + p] }); },
    networkMask() { const p = R(lo, hi), a = hostIn(net(privIp(p), p), p); return choice(stop, skill, `A host has ${c(f(a))} with mask ${c(f(mask(p)))}. What is its network address?`, f(net(a, p)), nearIps(net(a, p), p), whyNet(a, p)); },
    step() { let p = R(lo, hi); if (p === 16) p = 17; const b = block(p); return text(stop, skill, `What is the block size for ${c(f(mask(p)))}, counted in the octet where the mask stops being 255?`, b.step, [`256 − ${b.m} = <b>${b.step}</b>. Networks start at every multiple of ${b.step} in the ${ORD[b.i]} octet.`]); },
    isNet() { const p = R(Math.max(lo, 10), hi), n = net(privIp(p), p), st = size(p);
      return choice(stop, skill, `Which of these is a real network address for a /${p}?`, f(n), [n + st / 2, n + st / 4, n - st / 2, n - st / 4].filter(x => x > 0 && Number.isInteger(x)).map(f), [`The block size is ${block(p).step} in the ${ORD[block(p).i]} octet, and every bit after the prefix must be 0.`, `Only ${c(f(n))} lands on a block boundary.`]); },
  };
}
function endsQ(stop, skill, lo, hi) {
  const mk = () => { const p = R(lo, hi); return [p, hostIn(net(privIp(p), p), p)]; };
  return {
    broadcast() { const [p, a] = mk(); return text(stop, skill, `What is the broadcast address for ${c(f(a) + '/' + p)}?`, f(bcast(a, p)), [...whyNet(a, p), ...whyEnds(a, p)], { hint: 'broadcast address' }); },
    last() { const [p, a] = mk(); return text(stop, skill, `What is the last usable host address in ${c(f(net(a, p)) + '/' + p)}?`, f(bcast(a, p) - 1), whyEnds(a, p), { hint: 'last host' }); },
    first() { const [p, a] = mk(); return text(stop, skill, `What is the first usable host address in the subnet that holds ${c(f(a) + '/' + p)}?`, f(net(a, p) + 1), [...whyNet(a, p), ...whyEnds(a, p)], { hint: 'first host' }); },
    range() { const [p, a] = mk(), n = net(a, p), b = bcast(a, p), s = size(p); const t = (x, y) => `${f(x)} to ${f(y)}`;
      return choice(stop, skill, `What is the usable host range for ${c(f(a) + '/' + p)}?`, t(n + 1, b - 1), shuffle([t(n, b), t(n + 1, b), t(n + 1, n + s / 2 - 2 > n + 1 ? n + s / 2 - 2 : b + 1), n >= s ? t(n - s + 1, b - s - 1) : t(n + s + 1, b + s - 1)]), [...whyNet(a, p), ...whyEnds(a, p)]); },
    next() { const [p, a] = mk(), n = net(a, p); return text(stop, skill, `Which network comes straight after ${c(f(n) + '/' + p)}, using the same mask?`, f(n + size(p)), [`Add the block size of ${block(p).step} in the ${ORD[block(p).i]} octet. If an octet reaches 256, it rolls to 0 and carries one to the left.`, `Next network: ${c(f(n + size(p)))}.`], { hint: 'network address', accept: [f(n + size(p)) + '/' + p] }); },
    canAssign() { const [p, a] = mk(), n = net(a, p), b = bcast(a, p); return choice(stop, skill, `Which address can you give to a PC in ${c(f(n) + '/' + p)}?`, f(hostIn(n, p)), shuffle([n, b, b + 1, b + 2]).map(f), [`Anything from ${c(f(n + 1))} to ${c(f(b - 1))} is fine. ${c(f(n))} is the network and ${c(f(b))} is the broadcast.`]); },
  };
}
M[5] = Object.assign(netQ(5, 'Block size', 25, 30), {
  list() { const p = R(25, 28), base = net(privIp(24), 24), s = size(p); const good = [0, 1, 2, 3].map(k => k * s).filter(x => x < 256);
    const say = st => good.map((_, k) => '.' + k * st).join(', ');
    return choice(5, 'Block size', `${c(f(base) + '/24')} is cut into /${p} subnets. What do the first networks end in?`, say(s), good.length > 1 ? [say(s / 2), say(s / 4), say(s - 2), good.map((_, k) => '.' + (k * s + 1)).join(', ')] : [], [`/${p} has block size ${s}, so the networks start at ${say(s)}.`]); },
});
M[6] = endsQ(6, 'Broadcast and host range', 25, 30);
{ const a = netQ(7, 'Other octets', 9, 23), b = endsQ(7, 'Other octets', 10, 23); M[7] = { network: a.network, networkMask: a.networkMask, step: a.step, broadcast: b.broadcast, last: b.last, range: b.range, next: b.next,
  odd255() { const p = R(18, 22), n = net(privIp(p), p), a = n + 256 * R(1, size(p) / 256 - 1);
    return choice(7, 'Other octets', `Can a host use ${c(f(a))} with a /${p} mask?`, 'Yes, it is an ordinary host address', ['No, it is a network address', 'No, it is a broadcast address', 'No, hosts can never end in .0'], [`The /${p} network here runs from ${c(f(n))} to ${c(f(bcast(n, p)))}.`, 'An address ending in .0 or .255 is only special when it sits at the edge of the block. Exams love this one.']); } }; }

M[8] = {
  forHosts() { const h = pick([R(3, 6), R(7, 14), R(15, 30), R(31, 62), R(63, 126), R(127, 254), R(255, 510), R(511, 1022)]), p = prefixForHosts(h);
    return text(8, 'Designing subnets', `What is the longest prefix (smallest subnet) that fits ${h} hosts?`, p, [`You need 2<sup>h</sup> − 2 ≥ ${h}. ${32 - p} host bits gives ${num(usable(p))}, and ${31 - p} bits gives only ${num(usable(p + 1))}.`, `32 − ${32 - p} = <b>/${p}</b>.`], { hint: 'like /24' }); },
  forHostsMask() { const h = pick([R(3, 6), R(7, 14), R(15, 30), R(31, 62), R(63, 126), R(127, 254), R(255, 510)]), p = prefixForHosts(h);
    return choice(8, 'Designing subnets', `A site needs ${h} host addresses. Which mask wastes the fewest?`, f(mask(p)), nearPrefix(p).map(x => f(mask(x))), [`${num(usable(p))} usable is the first size that fits ${h}. That is /${p}, or ${c(f(mask(p)))}.`]); },
  forSubnets() { const a = pick([16, 20, 24]), n = R(3, a === 24 ? 30 : 60), b = bitsFor(n);
    return text(8, 'Designing subnets', `You have a /${a} and need at least ${n} equal subnets, each as large as possible. What prefix do you use?`, a + b, [`2<sup>${b}</sup> = ${2 ** b} is the first power of two that reaches ${n}, so borrow ${b} bits.`, `/${a} + ${b} = <b>/${a + b}</b>, giving ${plural(2 ** b, 'subnet')} of ${num(usable(a + b))} hosts.`], { hint: 'like /27' }); },
  nth() { const base = pick([24, 16]), p = base + R(2, 5), n = net(privIp(base), base), k = R(2, Math.min(8, 2 ** (p - base)));
    const ans = n + (k - 1) * size(p), sfx = k === 2 ? 'nd' : k === 3 ? 'rd' : 'th';
    return text(8, 'Designing subnets', `${c(f(n) + '/' + base)} is split into /${p} subnets. What is the ${k}${sfx} subnet, counting the first as number 1?`, f(ans), [`The first subnet is ${c(f(n))} and the jump is ${block(p).step} in the ${ORD[block(p).i]} octet.`, `Make ${k - 1} ${k === 2 ? 'jump' : 'jumps'} to reach ${c(f(ans))}.`], { hint: 'network address', accept: [f(ans) + '/' + p] }); },
  both() { for (;;) { const s = R(3, 14), b = bitsFor(s), p = 24 + b, h = R(Math.floor(usable(p + 1)) + 1, usable(p)); if (h < 2) continue;
    return choice(8, 'Designing subnets', `From ${c('192.168.' + R(0, 255) + '.0/24')} you need ${s} subnets with at least ${h} hosts each. Which prefix works?`, '/' + p, [p - 1, p + 1, p + 2, p - 2].filter(x => x > 23 && x < 31).map(x => '/' + x).concat('/31', '/23'), [`${s} subnets needs ${b} borrowed bits (2<sup>${b}</sup> = ${2 ** b}), so at least /${p}.`, `/${p} leaves ${usable(p)} hosts, which covers ${h}. A longer prefix would leave only ${usable(p + 1)}.`]); } },
  growth() { const h = pick([25, 50, 100, 200]), g = h * 2, p = prefixForHosts(g);
    return choice(8, 'Designing subnets', `A branch has ${h} hosts today and expects to double. Which prefix should you plan for?`, '/' + p, [p + 1, p + 2, p - 1].map(x => '/' + x), [`Plan for ${g}. /${p + 1} holds ${usable(p + 1)}, which is too few. /${p} holds ${usable(p)}.`]); },
};

M[9] = {
  second() { const n = net(privIp(24), 24), h1 = R(63, 126), h2 = R(31, 62);
    return text(9, 'VLSM', `You carve ${c(f(n) + '/24')} with VLSM, largest first. Sales needs ${h1} hosts and gets the first block. Support needs ${h2}. What is Support's network, with its prefix?`, f(n + 128) + '/26', [`Sales: ${h1} hosts needs /25, so it takes .0 to .127.`, `Support: ${h2} hosts needs /26, and the next free address is .128. Answer: ${c(f(n + 128) + '/26')}.`], { hint: 'like 10.0.0.0/24' }); },
  third() { const n = net(privIp(24), 24), hs = [R(31, 62), R(15, 30), R(7, 14)];
    return text(9, 'VLSM', `From ${c(f(n) + '/24')}, largest first, you place LANs of ${hs[0]}, ${hs[1]} and ${hs[2]} hosts back to back. What network and prefix does the ${hs[2]}-host LAN get?`, f(n + 96) + '/28', [`${hs[0]} hosts takes a /26 (.0 to .63). ${hs[1]} hosts takes a /27 (.64 to .95).`, `${hs[2]} hosts needs a /28, starting at .96.`], { hint: 'like 10.0.0.0/24' }); },
  order() { const hs = shuffle([R(80, 120), R(35, 60), R(16, 28), R(8, 13)]), s = a => a.join(', then '); const good = hs.slice().sort((a, b) => b - a);
    return choice(9, 'VLSM', 'In which order should you place these LANs, by hosts needed?', s(good), [s(good.slice().reverse()), s([good[1], good[0], good[3], good[2]]), s([good[2], good[3], good[0], good[1]])], ['Largest first. Big blocks need big aligned boundaries, so placing small ones first leaves gaps you cannot use.']); },
  overlap() { const n = net(privIp(24), 24), k = R(0, 2) * 64, good = f(n + k + 32) + '/27';
    return choice(9, 'VLSM', `${c(f(n + k) + '/26')} is already in use. Which new subnet would overlap it?`, good, [f(n + k + 64) + '/27', f(n + k + 96) + '/27', f(n + k + 64) + '/28', f(n + k + 80) + '/28'], [`The /26 covers .${k} to .${k + 63}.`, `${c(good)} covers .${k + 32} to .${k + 63}, which is inside it.`]); },
  waste() { const links = R(4, 12); return choice(9, 'VLSM', `You have ${links} router-to-router links. Which prefix wastes the fewest addresses if every router supports only ordinary subnets?`, '/30', ['/29', '/28', '/24'], ['Each link needs 2 addresses. A /30 has exactly 2 usable. (Where /31 is supported on point-to-point links, it is tighter still.)']); },
  support() { return choice(9, 'VLSM', pick(['Which routing protocol cannot carry VLSM networks?', 'Which of these does not send the subnet mask in its updates, so it breaks VLSM?']), 'RIPv1', ['OSPFv2', 'EIGRP', 'RIPv2'], ['VLSM needs a classless protocol that sends the mask with each route. RIPv1 is classful and does not.']); },
  fits() { const hs = [R(63, 100), R(20, 30), R(20, 30), R(7, 14)], n = net(privIp(24), 24), tot = hs.reduce((s, h) => s + size(prefixForHosts(h)), 0);
    return text(9, 'VLSM', `LANs of ${hs.join(', ')} hosts each get their best-fit subnet from ${c(f(n) + '/24')}. How many of the 256 addresses are left over?`, 256 - tot, [`Block sizes: ${hs.map(h => size(prefixForHosts(h))).join(' + ')} = ${tot}.`, `256 − ${tot} = <b>${256 - tot}</b> left for growth.`]); },
};

M[10] = {
  same() { const p = R(20, 29), yes = Math.random() < .5, n = net(privIp(p), p), st = size(p);
    const a = hostIn(n, p); let b = yes ? hostIn(n, p) : hostIn(n >= st && inNet(n - st, n, 12) ? n - st : n + st, p); while (b === a) b = hostIn(n, p);
    return choice(10, 'Troubleshooting', `Can ${c(f(a))} and ${c(f(b))} talk without a router if both use /${p}?`, yes ? 'Yes, they share a subnet' : 'No, they are in different subnets', [yes ? 'No, they are in different subnets' : 'Yes, they share a subnet'], [`${c(f(a))} is in ${c(f(net(a, p)))}.`, `${c(f(b))} is in ${c(f(net(b, p)))}.`]); },
  config() { const p = R(25, 28), n = net(privIp(p), p), kind = R(0, 3), st = size(p); let host = n + R(3, st - 3), gw = n + 1;
    const O = ['The default gateway is outside the subnet', 'The host is using the network address', 'The host is using the broadcast address', 'Nothing is wrong with the addressing'];
    if (kind === 0) gw = n + st + 1 <= 0xffffffff ? n + st + 1 : n - 1; if (kind === 1) host = n; if (kind === 2) host = n + st - 1;
    return choice(10, 'Troubleshooting', 'This PC cannot reach other networks. What does its addressing tell you?', O[kind], O.filter((_, i) => i !== kind), [`/${p} puts the usable range at ${c(f(n + 1))} to ${c(f(n + st - 2))}.`, [`The gateway ${c(f(gw))} is not in that range, so the PC can never reach it.`, `${c(f(host))} is the network address itself.`, `${c(f(host))} is the broadcast address.`, 'Host and gateway are both inside it, so look elsewhere: cable, VLAN, routing or an ACL.'][kind]], { code: `IPv4 Address. . . : ${f(host)}\nSubnet Mask . . . : ${f(mask(p))}\nDefault Gateway . : ${f(gw)}` }); },
  wrongMask() { const n = net(privIp(24), 24);
    return choice(10, 'Troubleshooting', `The LAN is ${c(f(n) + '/24')}. A PC at ${c(f(n + R(130, 200)))} was set to mask ${c('255.255.255.128')} with gateway ${c(f(n + 1))}. What happens?`, 'It sees the gateway as off its subnet and cannot leave', ['It works normally', 'It can reach the internet but not the LAN', 'It takes the broadcast address'], [`With /25 the PC believes its network is ${c(f(n + 128))} to ${c(f(n + 255))}. The gateway at .1 is outside that.`, 'Every device on a segment needs the same mask.']); },
  dhcp() { const v = pick([10, 20, 30, 40]), n = ip(`10.1.${v}.0`), kind = R(0, 2);
    const O = ['The default-router is not in the pool\'s subnet', 'The subnet is too small for the number of clients', 'The router\'s own address is not excluded from the pool'];
    const cfg = [`ip dhcp excluded-address 10.1.${v}.1 10.1.${v}.10\nip dhcp pool LAN\n network 10.1.${v}.0 255.255.255.0\n default-router 10.1.${v + 1}.1`,
      `ip dhcp excluded-address 10.1.${v}.1 10.1.${v}.10\nip dhcp pool LAN\n network 10.1.${v}.0 255.255.255.224\n default-router 10.1.${v}.1`,
      `ip dhcp pool LAN\n network 10.1.${v}.0 255.255.255.0\n default-router 10.1.${v}.1`][kind];
    return choice(10, 'Troubleshooting', `This DHCP pool serves 60 PCs on VLAN ${v}. The router's interface there is ${c(f(n + 1))}. What is wrong?`, O[kind], O.filter((_, i) => i !== kind).concat('The network statement needs a wildcard mask'), [[`Clients would get a gateway of 10.1.${v + 1}.1, which is outside 10.1.${v}.0/24, so they could not leave the LAN.`, 'A /27 has 30 usable addresses. Sixty clients need at least a /26.', 'Without an excluded-address line, DHCP could hand out .1 or other fixed addresses and cause a conflict.'][kind], 'The IOS DHCP network statement takes a normal mask or a prefix length, not a wildcard.'], { code: cfg }); },
  relay() { return choice(10, 'Troubleshooting', 'Clients in a new subnet get 169.254.x.x addresses. The DHCP server sits in another subnet and works for everyone else. What is most likely missing?', 'ip helper-address on the clients\' gateway interface', ['A static route on every client', 'A /32 mask on the server', 'NAT between the two subnets'], ['DHCP Discover is a broadcast, and routers do not forward broadcasts between subnets.', 'The relay goes on the interface facing the clients and points at the server.']); },
  overlapInt() { const o = R(0, 3) * 4 * 16, x = R(0, 255); return choice(10, 'Troubleshooting', `Router interface G0/0 is ${c(`192.168.${x}.${o + 1}/26`)}. Which address will G0/1 reject as overlapping?`, `192.168.${x}.${o + 33}/27`, [`192.168.${(x + 1) % 256}.${o + 33}/27`, `192.168.${x}.${(o + 65) % 256}/26`, `192.168.${x}.${(o + 129) % 256}/27`], [`G0/0 owns .${o} to .${o + 63}. ${c(`192.168.${x}.${o + 33}/27`)} is .${o + 32} to .${o + 63}, which is inside it.`, 'Each router interface must be in its own subnet.']); },
  assign() { const p = R(26, 29), n = net(privIp(p), p); return choice(10, 'Troubleshooting', `G0/0 must take the <b>first usable</b> address in ${c(f(n) + '/' + p)}. Which command is right?`, `ip address ${f(n + 1)} ${f(mask(p))}`, [`ip address ${f(n)} ${f(mask(p))}`, `ip address ${f(n + 1)} ${f(wild(p))}`, `ip address ${f(n + 1)} ${f(mask(p - 1))}`], [`First usable is ${c(f(n + 1))}, and /${p} is ${c(f(mask(p)))}. Interfaces take a normal mask, never a wildcard.`]); },
};

M[11] = {
  wild() { const p = R(17, 30); return text(11, 'Wildcards and ACLs', `What is the wildcard mask for a /${p}?`, f(wild(p)), [`255.255.255.255 − ${f(mask(p))} = ${c(f(wild(p)))}.`, 'Shortcut: in the interesting octet the wildcard is the block size minus 1.'], { hint: 'like 0.0.0.255' }); },
  aclNet() { const p = R(20, 29), n = net(privIp(p), p);
    return choice(11, 'Wildcards and ACLs', `Which ACL line permits exactly ${c(f(n) + '/' + p)}?`, `access-list 10 permit ${f(n)} ${f(wild(p))}`, [`access-list 10 permit ${f(n)} ${f(mask(p))}`, `access-list 10 permit ${f(n)} ${f(wild(p - 1))}`, `access-list 10 permit ${f(n)} ${f(wild(p + 1))}`], [`A 0 bit in a wildcard means "must match" and a 1 bit means "ignore". /${p} becomes ${c(f(wild(p)))}.`]); },
  match() { const p = R(21, 29), n = net(privIp(p), p), good = hostIn(n, p); return choice(11, 'Wildcards and ACLs', `Which source does this line match?`, f(good), [n + size(p), n - 1, n + size(p) + 3, n - 2].filter(x => x > 0).map(f), [`Wildcard ${c(f(wild(p)))} covers a block of ${num(size(p))}: ${c(f(n))} to ${c(f(bcast(n, p)))}.`], { code: `access-list 10 permit ${f(n)} ${f(wild(p))}` }); },
  order() { const n = net(privIp(24), 24), h = n + R(10, 60), kind = R(0, 1);
    const a = [`access-list 101 permit ip ${f(n)} 0.0.0.255 any\naccess-list 101 deny ip host ${f(h)} any`, `access-list 101 deny ip host ${f(h)} any\naccess-list 101 permit ip ${f(n)} 0.0.0.255 any`][kind];
    return choice(11, 'Wildcards and ACLs', `What happens to a packet from ${c(f(h))}?`, ['Permitted by the first line', 'Denied by the first line'][kind], [['Denied by the second line', 'Denied by the implicit deny'], ['Permitted by the second line', 'Denied by the implicit deny']][kind].concat('Both lines apply, and the deny wins'), ['ACLs are read top down and stop at the first match. ' + ['The wide permit catches it before the deny is ever read. Put specific lines first.', 'The specific deny is first, so it wins.'][kind]], { code: a }); },
  implicit() { const n = net(privIp(24), 24), o = net(privIp(24), 24) === n ? n + 256 : n + 256 * R(1, 3); return choice(11, 'Wildcards and ACLs', `This ACL is applied inbound. What happens to traffic from ${c(f((o > 0xffffff00 ? n - 256 : o) + 9))}?`, 'Dropped by the implicit deny', ['Permitted, because no line denies it', 'Permitted, but logged', 'Sent to the default route'], ['Every ACL ends with an unseen <code>deny any</code>. Anything not permitted is dropped.'], { code: `access-list 10 permit ${f(n)} 0.0.0.255` }); },
  keyword() { const a = f(privIp()); return choice(11, 'Wildcards and ACLs', `Which is the same as ${c('host ' + a)}?`, `${a} 0.0.0.0`, [`${a} 255.255.255.255`, `0.0.0.0 ${a}`, `${a} 0.0.0.255`], ['A wildcard of 0.0.0.0 means every bit must match, so it is one host. <code>any</code> is 0.0.0.0 255.255.255.255.']); },
  ospf() { const p = R(22, 30), n = net(privIp(p), p); return choice(11, 'Wildcards and ACLs', `Which statement puts only the ${c(f(n) + '/' + p)} interface into OSPF area 0?`, `network ${f(n)} ${f(wild(p))} area 0`, [`network ${f(n)} ${f(mask(p))} area 0`, `network ${f(n)} ${f(wild(p - 2))} area 0`, `network ${f(n)} area 0`], [`OSPF network statements use a wildcard. For /${p} that is ${c(f(wild(p)))}.`]); },
};

M[12] = {
  sum() { const k = R(1, 4), p = 24 - k, n = net(privIp(p), p), cnt = 2 ** k, last = n + (cnt - 1) * 256;
    return text(12, 'Summarizing routes', `What single route covers exactly ${c(f(n) + '/24')} through ${c(f(last) + '/24')}?`, f(n) + '/' + p, [`That is ${cnt} networks, and ${cnt} = 2<sup>${k}</sup>, so give back ${k} bits: /24 − ${k} = /${p}.`, `Start at the lowest network: ${c(f(n) + '/' + p)}. The third octet ${n >>> 8 & 255} is a multiple of ${cnt}, so it lines up.`], { hint: 'like 10.0.0.0/8', accept: [f(n) + ' ' + f(mask(p))] }); },
  covers() { const p = R(19, 22), n = net(privIp(p), p), cnt = size(p) / 256; return choice(12, 'Summarizing routes', `Which network is inside the summary ${c(f(n) + '/' + p)}?`, f(n + 256 * R(1, cnt - 1)) + '/24', [n + size(p), n - 256, n + size(p) + 256].filter(x => x >= 0).map(x => f(x) + '/24'), [`/${p} spans ${cnt} in the third octet: ${n >>> 8 & 255} to ${(n >>> 8 & 255) + cnt - 1}.`]); },
  count() { const p = R(18, 23); return text(12, 'Summarizing routes', `How many /24 networks does one /${p} cover?`, 2 ** (24 - p), [`24 − ${p} = ${24 - p} bits, and 2<sup>${24 - p}</sup> = <b>${2 ** (24 - p)}</b>.`]); },
  tight() { const o = pick([0, 8, 16, 32, 64, 128]), x = R(0, 255), from = o + R(1, 2), to = o + pick([5, 6]); const s = summary(ip(`10.${x}.${from}.0`), ip(`10.${x}.${to}.0`));
    return choice(12, 'Summarizing routes', `What is the smallest single summary that includes ${c(`10.${x}.${from}.0/24`)} through ${c(`10.${x}.${to}.0/24`)}?`, `${f(s.n)}/${s.p}`, [`${f(s.n)}/${s.p + 1}`, `${f(s.n)}/${s.p - 1}`, `10.${x}.${from}.0/${s.p + 1}`, `10.${x}.${from}.0/22`], [`In binary, ${from} is ${c(bin8(from))} and ${to} is ${c(bin8(to))}. The first ${s.p - 16} bits agree.`, `16 + ${s.p - 16} = /${s.p}, starting at ${c(f(s.n))}. It also covers a few networks you did not ask for, which is the price of one route.`]); },
  why() { const [q, a, w, y] = pick([
      ['What is the main benefit of summarizing routes?', 'Smaller routing tables, and changes stay hidden behind the summary', ['More usable hosts per subnet', 'Encryption between routers', 'It removes the need for a default route'], 'One route stands for many. If one small network flaps, routers beyond the summary do not have to react.'],
      ['Four /24s start at 10.1.2.0. Why can they not be summarized exactly by one /22?', 'A /22 must start on a multiple of 4 in the third octet', ['A /22 covers only 2 networks', 'Private ranges cannot be summarized', 'The summary would need a wildcard mask'], '2 is not a multiple of 4. A /22 would start at 10.1.0.0 and miss 10.1.4.0 and 10.1.5.0.']]);
    return choice(12, 'Summarizing routes', q, a, w, [y]); },
  mask() { const k = R(1, 5), n = net(privIp(24 - k), 24 - k); return choice(12, 'Summarizing routes', `Which static route sends all ${2 ** k} networks in ${c(f(n) + '/' + (24 - k))} to 10.255.0.1?`, `ip route ${f(n)} ${f(mask(24 - k))} 10.255.0.1`, [`ip route ${f(n)} ${f(wild(24 - k))} 10.255.0.1`, `ip route ${f(n)} 255.255.255.0 10.255.0.1`, `ip route ${f(n)} ${f(mask(24 - k - 1))} 10.255.0.1`], [`Static routes take a normal mask. /${24 - k} is ${c(f(mask(24 - k)))}.`]); },
};

M[13] = {
  lpm() { const a = net(privIp(16), 16) + R(1, 254) * 256 + R(1, 254), hit = R(0, 3), ps = [16, 20, 24, 28];
    const hops = shuffle(['10.255.0.1', '10.255.0.2', '10.255.0.3', '10.255.0.4']); // the last one is the default route
    const rows = ps.map((p, i) => ({ p, ok: i < hit })), used = [];
    const lines = rows.map((r, i) => { let n = net(a, r.p); if (!r.ok) n = r.p === 16 ? (n >= 65536 * 2 && inNet(n - 65536, n, 8) ? n - 65536 : n + 65536) : ((n ^ size(r.p)) >>> 0); return { n, p: r.p, ok: r.ok }; }).slice(0, 3);
    const all = [...lines.map((l, i) => ({ ...l, hop: hops[i] })), { n: 0, p: 0, ok: true, hop: hops[3] }];
    const win = all.filter(l => l.ok).sort((x, y) => y.p - x.p)[0];
    const codes = ['O   ', 'O   ', 'S   '];
    const code = 'S*   0.0.0.0/0 via ' + hops[3] + '\n' + shuffle(all.slice(0, 3)).map((l, i) => `${codes[i]} ${f(l.n)}/${l.p} via ${l.hop}`).join('\n');
    return choice(13, 'Routing decisions', `Where does the router send a packet for ${c(f(a))}?`, win.hop, all.map(l => l.hop), [win.p ? `Check which routes contain the address, then take the longest prefix. ${c(f(win.n) + '/' + win.p)} covers ${c(f(win.n))} to ${c(f(bcast(win.n, win.p)))}.` : 'None of the specific routes contain the address, so the default route 0.0.0.0/0 catches it.', 'Longest prefix wins before administrative distance or metric is even looked at.'], { code }); },
  ad() { const [q, a, w, y] = pick([
      ['OSPF and a plain static route both offer <code>10.5.0.0/16</code>. Which goes in the routing table?', 'The static route, because its administrative distance is 1', ['The OSPF route, because it is dynamic', 'Both, sharing the load', 'Neither, until one is removed'], 'Same prefix, so administrative distance decides: connected 0, static 1, EIGRP 90, OSPF 110, RIP 120. Lowest wins.'],
      ['The table holds <code>10.5.0.0/16</code> from a static route and <code>10.5.1.0/24</code> from OSPF. Which is used for 10.5.1.9?', 'The OSPF route, because /24 is more specific', ['The static route, because its distance is 1', 'The one learned first', 'Both, sharing the load'], 'Administrative distance only breaks ties between identical prefixes. Here the prefixes differ, so the longest match wins.'],
      ['Which command makes a floating static default route that backs up an OSPF one?', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1 200', ['ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'ip route 0.0.0.0 255.255.255.255 203.0.113.1', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1 90'], 'The number at the end is the administrative distance. It must be higher than OSPF\'s 110, so the static waits until OSPF goes away.'],
      ['What does the route <code>0.0.0.0/0</code> match?', 'Every address, as a last resort', ['Only the address 0.0.0.0', 'Only private addresses', 'Only directly connected networks'], 'Zero bits have to match, so everything does. It is also the shortest prefix, so anything more specific beats it.'],
      ['What does a <code>C</code> route next to an <code>L</code> route with /32 mean?', 'C is the connected subnet, L is the router\'s own address on it', ['C is a copy and L is a loopback interface', 'C is cached and L is learned', 'C is the cost and L is the load'], 'Giving an interface an address adds two entries: the subnet, and a /32 local route for the interface itself.'],
      ['A router has no matching route and no default route. What does it do with the packet?', 'Drops it', ['Broadcasts it on every interface', 'Sends it back to the sender\'s gateway', 'Holds it until a route appears'], 'It drops the packet and normally sends back an ICMP destination unreachable message.']]);
    return choice(13, 'Routing decisions', q, a, w, [y]); },
  staticCmd() { const p = R(20, 28), n = net(privIp(p), p); return choice(13, 'Routing decisions', `Which command sends traffic for ${c(f(n) + '/' + p)} to next hop 10.255.0.2?`, `ip route ${f(n)} ${f(mask(p))} 10.255.0.2`, [`ip route ${f(n)} ${f(wild(p))} 10.255.0.2`, `ip route 10.255.0.2 ${f(mask(p))} ${f(n)}`, `ip route ${f(n)} ${f(mask(p + 1))} 10.255.0.2`], [`Order is destination, normal mask, next hop. /${p} is ${c(f(mask(p)))}.`]); },
  covers() { const p = R(18, 28), n = net(privIp(p), p); return choice(13, 'Routing decisions', `Which packet matches the route ${c(f(n) + '/' + p)}?`, f(hostIn(n, p)), [n + size(p) + 5, n - 3, n + size(p) * 2 + 1].filter(x => x > 0).map(f), [`The route covers ${c(f(n))} to ${c(f(bcast(n, p)))}.`]); },
  gateway() { const p = R(24, 28), n = net(privIp(p), p), a = hostIn(n, p), far = n + size(p) + R(1, size(p) - 2); return choice(13, 'Routing decisions', `${c(f(a) + '/' + p)} sends a packet to ${c(f(far))}. Whose MAC address goes on the frame?`, 'The default gateway\'s', ['The destination host\'s', 'The broadcast MAC address', 'The DNS server\'s'], [`The sender's subnet ends at ${c(f(bcast(n, p)))}, so ${c(f(far))} is remote.`, 'Remote traffic goes to the gateway at layer 2, while the destination IP address stays the same.']); },
};

M[14] = {
  concept() { const [q, a, w, y] = pick([
      ['Where should a public web server go?', 'In a screened subnet (DMZ), between the internet and the internal network', ['In the same subnet as the database', 'On the management VLAN', 'Directly on the user LAN'], 'If the web server is breached, the attacker still has a firewall between them and the inside.'],
      ['The web server in the screened subnet needs data from an internal database. Which rule is best?', 'Allow only the web server\'s address to the database\'s address, on the database port', ['Allow the whole screened subnet to the whole internal network', 'Allow any source to the database port', 'Move the database into the screened subnet'], 'Least privilege: one source, one destination, one port. The implicit deny handles the rest.'],
      ['Guests on the Wi-Fi can see the payroll server. What fixes this most directly?', 'A separate guest VLAN and subnet with a rule that blocks internal ranges', ['A longer Wi-Fi password', 'A larger subnet for staff', 'Turning on DHCP snooping'], 'Give guests their own subnet, then deny traffic from it to private ranges and allow it to the internet.'],
      ['Ransomware spreads from one PC to every machine on a flat /16. Which design change limits this most?', 'Smaller segments with filtering between them', ['A larger subnet', 'Static addresses for all PCs', 'A faster core switch'], 'Hosts in one subnet reach each other without passing a firewall. Segments force the traffic through a control point.'],
      ['Two departments are in different subnets but nothing filters between them. What has segmentation achieved for security?', 'Little: it splits broadcasts, but the router still passes all traffic', ['Full isolation', 'Encryption between departments', 'An air gap'], 'A subnet is a boundary where you can put a control. Without an ACL or firewall rule, the router happily joins them.'],
      ['Which is physical rather than logical segmentation?', 'Separate switches and cabling with no link between them', ['VLANs on one switch', 'Subnets joined by a firewall', 'Security groups in a cloud network'], 'An air gap is the strongest form of physical isolation. VLANs and subnets are logical: they share the same hardware.'],
      ['Old factory controllers cannot be patched. What is the usual compensating control?', 'Put them in their own restricted segment', ['Give them public addresses', 'Put them on the user LAN so they are watched', 'Use a shorter prefix'], 'When you cannot fix the device, you limit who can reach it.'],
      ['What does microsegmentation add beyond ordinary subnets?', 'Policy around each workload, even between hosts in the same subnet', ['More usable addresses', 'Faster routing', 'Automatic NAT'], 'It is a core zero trust idea: a neighbor in the same subnet is not trusted by default.'],
      ['Admins reach servers in a protected segment through one hardened, logged machine. What is it called?', 'A jump server', ['A honeypot', 'A proxy ARP host', 'A load balancer'], 'A jump server (or bastion host) gives one controlled way in, so the segment can block everything else.'],
      ['Why keep an accurate IP address plan (IPAM)?', 'So unknown devices, overlaps and stale firewall rules stand out', ['It encrypts address traffic', 'It replaces DHCP and DNS', 'It lets hosts skip the gateway'], 'You cannot protect or investigate addresses you cannot account for. IPAM is named in the SY0-801 objectives.'],
      ['Which best describes a VLAN and a subnet in a normal design?', 'One VLAN maps to one subnet, and a router or layer 3 switch joins them', ['They are the same thing', 'Each subnet needs several VLANs', 'VLANs work only with public addresses'], 'The VLAN is the layer 2 segment. The subnet is its layer 3 addressing.']]);
    return choice(14, 'Secure segmentation', q, a, w, [y]); },
  ruleSize() { const p = R(24, 30), n = net(privIp(p), p); return text(14, 'Secure segmentation', `A firewall rule allows source ${c(f(n) + '/' + p)}. How many addresses does it let through, counting every address in the block?`, size(p), [`A rule matches the whole block, network and broadcast included: 2<sup>${32 - p}</sup> = <b>${size(p)}</b>.`, 'If you only meant one server, use a /32.']); },
  blockHost() { const a = privIp(24); return choice(14, 'Secure segmentation', `Logs show ${c(f(a))} scanning servers in other subnets. Which firewall rule blocks that one host and nothing else?`, `deny ${f(a)}/32`, [`deny ${f(net(a, 24))}/24`, `deny ${f(net(a, 30))}/30`, `deny ${f(a)}/0`], ['/32 is a single address. Anything shorter also cuts off innocent hosts, and /0 matches everyone.']); },
  tightRule() { const p = R(25, 29), n = net(privIp(p), p), k = usable(p); return choice(14, 'Secure segmentation', `The app servers fill ${c(f(n + 1))} to ${c(f(bcast(n, p) - 1))}. Which source is the tightest single rule that covers them?`, `${f(n)}/${p}`, [`${f(net(n, p - 1))}/${p - 1}`, `${f(n)}/${p + 1}`, `${f(net(n, 16))}/16`], [`${k} hosts plus network and broadcast is a block of ${size(p)}, which is /${p}.`, 'A shorter prefix lets in strangers. A longer one leaves servers out.']); },
  whichZone() { const x = R(1, 200), z = [['Users', 0, 25], ['Servers', 128, 26], ['Management', 192, 27], ['Guests', 224, 27]], t = pick(z), a = `10.20.${x}.${R(t[1] + 1, t[1] + size(t[2]) - 2)}`;
    return choice(14, 'Secure segmentation', `An alert names ${c(a)}. Which segment is it in?`, t[0], z.filter(y => y !== t).map(y => y[0]), [`${t[0]} covers .${t[1]} to .${t[1] + size(t[2]) - 1}.`, 'Reading an address back to its zone quickly is the subnetting skill security work uses most.'], { code: z.map(y => `${y[0].padEnd(11)} 10.20.${x}.${y[1]}/${y[2]}`).join('\n') }); },
  fw() { const x = R(1, 200), h = R(2, 254), port = pick([443, 22]); const okay = port === 443;
    return choice(14, 'Secure segmentation', `The rules are read top down. ${c(`10.9.${x}.${h}`)} connects to ${c('10.1.1.5')} on port ${port}. What happens?`, okay ? 'Allowed by rule 1' : 'Denied by rule 2', [okay ? 'Denied by rule 2' : 'Allowed by rule 1', 'Allowed by rule 3', 'Denied by rule 4'], [okay ? 'Source, destination and port all match rule 1, so reading stops there.' : 'Rule 1 is only for port 443. Rule 2 matches the source and destination on any port.'], { code: `1 allow 10.9.0.0/16 -> 10.1.1.0/24 443\n2 deny  10.9.0.0/16 -> 10.0.0.0/8  any\n3 allow 10.0.0.0/8  -> any         any\n4 deny  any         -> any         any` }); },
};

const SKILL = { 1: 'Binary', 2: 'Masks and prefixes', 3: 'Address types', 4: 'Counting hosts and subnets', 5: 'Block size', 6: 'Broadcast and host range', 7: 'Other octets', 8: 'Designing subnets', 9: 'VLSM', 10: 'Troubleshooting', 11: 'Wildcards and ACLs', 12: 'Summarizing routes', 13: 'Routing decisions', 14: 'Secure segmentation' };

function make(stop, type) {
  type = type || pick(Object.keys(M[stop]));
  const q = M[stop][type](); q.stop = stop; q.skill = SKILL[stop]; q.type = type; return q;
}
// n questions for one stop: every type appears before any repeats, and no question twice
function drill(stop, n) {
  const out = [], seen = new Set(); let bag = [];
  for (let guard = 0; out.length < n && guard < 400; guard++) {
    if (!bag.length) bag = shuffle(Object.keys(M[stop]));
    const q = make(stop, bag.pop()), k = q.q + (q.code || '');
    if (!seen.has(k)) { seen.add(k); out.push(q); }
  }
  return out;
}
function mix(stops) {                  // stops: list of stop numbers, repeats allowed
  const out = [], seen = new Set();
  for (const s of stops) for (let g = 0; g < 40; g++) { const q = make(s), k = q.q + (q.code || ''); if (!seen.has(k)) { seen.add(k); out.push(q); break; } }
  return shuffle(out);
}
const EXAMS = {
  ccna: { name: 'CCNA practice', mins: 35, stops: [2, 3, 4, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 10, 10, 10, 11, 11, 11, 12, 13, 13, 13] },
  sec: { name: 'Security+ practice', mins: 20, stops: [2, 3, 3, 4, 5, 6, 6, 10, 10, 11, 11, 11, 14, 14, 14, 14, 14, 14, 14, 14] },
};

/* ---------- Carve: VLSM puzzle ---------- */
const NAMES = ['Bakery', 'School', 'Harbor', 'Library', 'Clinic', 'Fire station', 'Post office', 'Cinema', 'Market', 'Town hall', 'Museum', 'Farm shop'];
const LINK = 'Bridge link';
function carveLevel(lv) {              // pick prefixes that are known to fit, then invent host counts for them
  const target = Math.min(256, [176, 200, 224, 240, 248, 256][Math.min(5, lv - 1)]), want = Math.min(9, 2 + lv);
  let best = null;
  for (let t = 0; t < 400; t++) {
    let left = 256; const ps = [];
    const lo = 25, hi = lv < 2 ? 27 : lv < 4 ? 28 : 30;
    while (ps.length < want) { const o = []; for (let p = lo; p <= hi; p++) if (size(p) <= left) o.push(p); if (!o.length) break; const p = pick(o); ps.push(p); left -= size(p); }
    const used = 256 - left; if (ps.length < want || used > target) continue;
    if (!best || used > best.used) best = { ps, used };
    if (best.used > target - 24) break;
  }
  const names = shuffle(NAMES); let L = 0;
  const jobs = shuffle(best.ps).map((p, i) => { const lo = p === 30 ? 2 : usable(p + 1) + 1, h = p === 30 ? 2 : R(lo, usable(p)); return { name: p === 30 ? `${LINK} ${++L}` : names[i], hosts: h, p }; });
  return { lv, base: net(privIp(24), 24), jobs, used: best.used };
}

root.Engine = { ip, f, mask, wild, net, size, bcast, usable, inNet, prefixForHosts, bin8, bin, isIp, summary, num, R, pick, shuffle, block, whyNet, M, SKILL, make, drill, mix, check, EXAMS, carveLevel };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Engine;
