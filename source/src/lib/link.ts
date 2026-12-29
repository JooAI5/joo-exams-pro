// Compact test serialization + link payload. Plain JS so node can test the same code.
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from './lz';

export type QType = 'mc' | 'tf' | 'essay';
export type Question = { t: QType; q: string; o: string[]; c: number };
export type Test = { id: string; title: string; qs: Question[] };

const clean = (s: string) => String(s == null ? '' : s).replace(/[;~\n\r|]/g, ' ').replace(/\s+/g, ' ').trim();

export function newQuestion(t: QType): Question {
    if (t === 'mc') return { t: 'mc', q: '', o: ['', ''], c: 0 };
    if (t === 'tf') return { t: 'tf', q: '', o: [], c: 0 };
    return { t: 'essay', q: '', o: [], c: -1 };
}

export function serializeTest(title: string, phone: string, qs: Question[]) {
    const lines = ['1', clean(title), String(phone || '').replace(/[^0-9]/g, '')];
    for (const q of qs) {
        const type = q.t === 'mc' ? 'm' : q.t === 'tf' ? 't' : 'e';
        const opts = q.t === 'mc' ? q.o.map(clean).filter((x) => x !== '').join('~') : '';
        const correct = q.t === 'essay' ? '' : String(q.t === 'tf' ? (q.c === 1 ? 1 : 0) : q.c);
        lines.push([type, clean(q.q), opts, correct].join(';'));
    }
    return lines.join('\n');
}

export function parseTest(text: string) {
    const lines = String(text || '').split('\n');
    if (lines.length < 2 || lines[0] !== '1') return null;
    const title = lines[1].trim();
    const phone = (lines[2] || '').replace(/[^0-9]/g, '');
    const qs: Question[] = [];
    for (let i = 3; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;
        const parts = line.split(';');
        const kind = parts[0];
        const q = (parts[1] || '').trim();
        if (!q) continue;
        if (kind === 'm') {
            const o = (parts[2] || '').split('~').map((x) => x.trim()).filter((x) => x !== '');
            if (o.length < 2) return null;
            const c = parseInt(parts[3], 10);
            qs.push({ t: 'mc', q, o: o.slice(0, 4), c: Number.isFinite(c) && c >= 0 && c < o.length ? c : 0 });
        } else if (kind === 't') {
            qs.push({ t: 'tf', q, o: [], c: parts[3] === '1' ? 1 : 0 });
        } else if (kind === 'e') {
            qs.push({ t: 'essay', q, o: [], c: -1 });
        } else {
            return null;
        }
    }
    if (!title || qs.length === 0) return null;
    return { title, phone, qs };
}

export function encodeTestPayload(title: string, phone: string, qs: Question[]) {
    return compressToEncodedURIComponent(serializeTest(title, phone, qs));
}

export function decodeTestPayload(payload: string) {
    try {
        const text = decompressFromEncodedURIComponent(String(payload || ''));
        if (!text) return null;
        return parseTest(text);
    } catch (e) {
        return null;
    }
}
