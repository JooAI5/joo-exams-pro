import { useCallback, useMemo, useState } from 'react';

export function useLocalState(key: string, initial: unknown) {
    const [value, setValue] = useState<unknown>(() => {
        try {
            const raw = window.localStorage.getItem(key);
            return raw === null ? initial : JSON.parse(raw);
        } catch (e) {
            return initial;
        }
    });

    const set = useCallback(
        (next: unknown) => {
            setValue(next);
            try {
                window.localStorage.setItem(key, JSON.stringify(next));
            } catch (e) {
                /* storage can be blocked; the in-memory value still works */
            }
        },
        [key]
    );

    const saved = useMemo(() => ({ ready: true, message: '' }), []);

    return [value, set, saved] as const;
}

export function useLocation() {
    return { pathname: window.location.pathname };
}

export function CopyButton({ text, label }: { text: string; label?: string }) {
    const [done, setDone] = useState(false);

    const copy = () => {
        const fallback = () => {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            try {
                document.execCommand('copy');
            } catch (e) {
                /* nothing else to try */
            }
            document.body.removeChild(area);
        };
        const finish = () => {
            setDone(true);
            window.setTimeout(() => setDone(false), 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(finish, () => {
                fallback();
                finish();
            });
        } else {
            fallback();
            finish();
        }
    };

    return (
        <button type="button" className="q-btn" onClick={copy}>
            {done ? 'اتنسخ ✓' : label || 'انسخ'}
        </button>
    );
}
