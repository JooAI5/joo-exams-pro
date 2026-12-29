// Small LZ-based compressor (LZString, URI-safe alphabet). Plain JS so the same file
// runs in the browser bundle and under node for testing.

const keyStrUriSafe = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$';
const baseReverseDic: Record<string, Record<string, number>> = {};

function getBaseValue(alphabet: string, character: string) {
    if (!baseReverseDic[alphabet]) {
        baseReverseDic[alphabet] = {};
        for (let i = 0; i < alphabet.length; i++) baseReverseDic[alphabet][alphabet.charAt(i)] = i;
    }
    const v = baseReverseDic[alphabet][character];
    return v === undefined ? 0 : v;
}

function _compress(uncompressed: string, bitsPerChar: number, getCharFromInt: (n: number) => string) {
    if (uncompressed == null) return '';
    const dictionary: Record<string, number> = {};
    const dictionaryToCreate: Record<string, boolean> = {};
    let c = '';
    let wc = '';
    let w = '';
    let enlargeIn = 2;
    let dictSize = 3;
    let numBits = 2;
    const data: string[] = [];
    let dataVal = 0;
    let dataPosition = 0;
    let i: number;
    let value: number;

    const has = (o: Record<string, unknown>, k: string) => Object.prototype.hasOwnProperty.call(o, k);

    for (let ii = 0; ii < uncompressed.length; ii++) {
        c = uncompressed.charAt(ii);
        if (!has(dictionary, c)) {
            dictionary[c] = dictSize++;
            dictionaryToCreate[c] = true;
        }
        wc = w + c;
        if (has(dictionary, wc)) {
            w = wc;
        } else {
            if (has(dictionaryToCreate, w)) {
                if (w.charCodeAt(0) < 256) {
                    for (i = 0; i < numBits; i++) {
                        dataVal = dataVal << 1;
                        if (dataPosition === bitsPerChar - 1) {
                            dataPosition = 0;
                            data.push(getCharFromInt(dataVal));
                            dataVal = 0;
                        } else dataPosition++;
                    }
                    value = w.charCodeAt(0);
                    for (i = 0; i < 8; i++) {
                        dataVal = (dataVal << 1) | (value & 1);
                        if (dataPosition === bitsPerChar - 1) {
                            dataPosition = 0;
                            data.push(getCharFromInt(dataVal));
                            dataVal = 0;
                        } else dataPosition++;
                        value = value >> 1;
                    }
                } else {
                    value = 1;
                    for (i = 0; i < numBits; i++) {
                        dataVal = (dataVal << 1) | value;
                        if (dataPosition === bitsPerChar - 1) {
                            dataPosition = 0;
                            data.push(getCharFromInt(dataVal));
                            dataVal = 0;
                        } else dataPosition++;
                        value = 0;
                    }
                    value = w.charCodeAt(0);
                    for (i = 0; i < 16; i++) {
                        dataVal = (dataVal << 1) | (value & 1);
                        if (dataPosition === bitsPerChar - 1) {
                            dataPosition = 0;
                            data.push(getCharFromInt(dataVal));
                            dataVal = 0;
                        } else dataPosition++;
                        value = value >> 1;
                    }
                }
                enlargeIn--;
                if (enlargeIn === 0) {
                    enlargeIn = Math.pow(2, numBits);
                    numBits++;
                }
                delete dictionaryToCreate[w];
            } else {
                value = dictionary[w];
                for (i = 0; i < numBits; i++) {
                    dataVal = (dataVal << 1) | (value & 1);
                    if (dataPosition === bitsPerChar - 1) {
                        dataPosition = 0;
                        data.push(getCharFromInt(dataVal));
                        dataVal = 0;
                    } else dataPosition++;
                    value = value >> 1;
                }
            }
            enlargeIn--;
            if (enlargeIn === 0) {
                enlargeIn = Math.pow(2, numBits);
                numBits++;
            }
            dictionary[wc] = dictSize++;
            w = c;
        }
    }

    if (w !== '') {
        if (has(dictionaryToCreate, w)) {
            if (w.charCodeAt(0) < 256) {
                for (i = 0; i < numBits; i++) {
                    dataVal = dataVal << 1;
                    if (dataPosition === bitsPerChar - 1) {
                        dataPosition = 0;
                        data.push(getCharFromInt(dataVal));
                        dataVal = 0;
                    } else dataPosition++;
                }
                value = w.charCodeAt(0);
                for (i = 0; i < 8; i++) {
                    dataVal = (dataVal << 1) | (value & 1);
                    if (dataPosition === bitsPerChar - 1) {
                        dataPosition = 0;
                        data.push(getCharFromInt(dataVal));
                        dataVal = 0;
                    } else dataPosition++;
                    value = value >> 1;
                }
            } else {
                value = 1;
                for (i = 0; i < numBits; i++) {
                    dataVal = (dataVal << 1) | value;
                    if (dataPosition === bitsPerChar - 1) {
                        dataPosition = 0;
                        data.push(getCharFromInt(dataVal));
                        dataVal = 0;
                    } else dataPosition++;
                    value = 0;
                }
                value = w.charCodeAt(0);
                for (i = 0; i < 16; i++) {
                    dataVal = (dataVal << 1) | (value & 1);
                    if (dataPosition === bitsPerChar - 1) {
                        dataPosition = 0;
                        data.push(getCharFromInt(dataVal));
                        dataVal = 0;
                    } else dataPosition++;
                    value = value >> 1;
                }
            }
            enlargeIn--;
            if (enlargeIn === 0) {
                enlargeIn = Math.pow(2, numBits);
                numBits++;
            }
        } else {
            value = dictionary[w];
            for (i = 0; i < numBits; i++) {
                dataVal = (dataVal << 1) | (value & 1);
                if (dataPosition === bitsPerChar - 1) {
                    dataPosition = 0;
                    data.push(getCharFromInt(dataVal));
                    dataVal = 0;
                } else dataPosition++;
                value = value >> 1;
            }
        }
        enlargeIn--;
        if (enlargeIn === 0) {
            enlargeIn = Math.pow(2, numBits);
            numBits++;
        }
    }

    // end of stream
    value = 2;
    for (i = 0; i < numBits; i++) {
        dataVal = (dataVal << 1) | (value & 1);
        if (dataPosition === bitsPerChar - 1) {
            dataPosition = 0;
            data.push(getCharFromInt(dataVal));
            dataVal = 0;
        } else dataPosition++;
        value = value >> 1;
    }
    // flush the last partial group
    for (;;) {
        dataVal = dataVal << 1;
        if (dataPosition === bitsPerChar - 1) {
            data.push(getCharFromInt(dataVal));
            break;
        }
        dataPosition++;
    }
    return data.join('');
}

function _decompress(length: number, resetValue: number, getNextValue: (index: number) => number) {
    const dictionary: (string | number)[] = [];
    let enlargeIn = 4;
    let dictSize = 4;
    let numBits = 3;
    let entry = '';
    const result: string[] = [];
    let i: number;
    let w: string;
    let bits: number;
    let resb: number;
    let maxpower: number;
    let power: number;
    let c: number | string;
    const data = { val: getNextValue(0), position: resetValue, index: 1 };

    for (i = 0; i < 3; i++) dictionary[i] = i;

    const readBits = (n: number) => {
        let out = 0;
        let p = 1;
        const max = Math.pow(2, n);
        while (p !== max) {
            const bit = data.val & data.position;
            data.position >>= 1;
            if (data.position === 0) {
                data.position = resetValue;
                data.val = getNextValue(data.index++);
            }
            out |= (bit > 0 ? 1 : 0) * p;
            p <<= 1;
        }
        return out;
    };

    switch ((bits = readBits(2))) {
        case 0:
            c = String.fromCharCode(readBits(8));
            break;
        case 1:
            c = String.fromCharCode(readBits(16));
            break;
        case 2:
            return '';
        default:
            return null;
    }
    dictionary[3] = c;
    w = c;
    result.push(c);
    for (;;) {
        if (data.index > length) return '';
        const code = readBits(numBits);
        if (code === 0) {
            dictionary[dictSize++] = String.fromCharCode(readBits(8));
            c = dictSize - 1;
            enlargeIn--;
        } else if (code === 1) {
            dictionary[dictSize++] = String.fromCharCode(readBits(16));
            c = dictSize - 1;
            enlargeIn--;
        } else if (code === 2) {
            return result.join('');
        } else {
            c = code;
        }
        if (enlargeIn === 0) {
            enlargeIn = Math.pow(2, numBits);
            numBits++;
        }
        if (dictionary[c as number] !== undefined) {
            entry = dictionary[c as number] as string;
        } else if (c === dictSize) {
            entry = w + w.charAt(0);
        } else {
            return null;
        }
        result.push(entry);
        dictionary[dictSize++] = w + entry.charAt(0);
        enlargeIn--;
        w = entry;
        if (enlargeIn === 0) {
            enlargeIn = Math.pow(2, numBits);
            numBits++;
        }
    }
}

export function compressToEncodedURIComponent(input: string) {
    if (input == null) return '';
    if (input === '') return '';
    return _compress(input, 6, (a) => keyStrUriSafe.charAt(a));
}

export function decompressFromEncodedURIComponent(input: string) {
    if (input == null) return '';
    if (input === '') return '';
    const normalized = input.replace(/ /g, '+');
    // 6 bits per character, so the read mask starts at the 6th bit (32).
    return _decompress(normalized.length, 32, (index) => getBaseValue(keyStrUriSafe, normalized.charAt(index)));
}
