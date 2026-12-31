import React, { useEffect, useMemo, useState } from 'react';
import { CopyButton, useLocalState, useLocation } from './kit';
import logo from './photos/logo.jpg';
import type { Question, Test } from './lib/link';
import { decodeTestPayload, encodeTestPayload, newQuestion } from './lib/link';

const BASE = 'https://jooai5.github.io/joo-exams-pro';
const CREDIT_URL = 'https://www.tiktok.com/@jooexamspro';

const TYPE_LABEL: Record<string, string> = {
    mc: 'اختيار من متعدد',
    tf: 'صح وغلط',
    essay: 'مقالي',
};

const newId = () => 't' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);

function normalizePhone(input: string) {
    let d = String(input || '').replace(/[^\d]/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('0')) d = '20' + d.slice(1);
    return d;
}

function prettyPhone(d: string) {
    return d ? '+' + d : '';
}

function pluralQuestions(n: number) {
    if (n === 1) return 'سؤال واحد';
    if (n === 2) return 'سؤالين';
    if (n >= 3 && n <= 10) return n + ' أسئلة';
    return n + ' سؤال';
}

function answerText(q: Question, a: number | string | undefined) {
    if (q.t === 'tf') return typeof a === 'number' ? (a === 0 ? 'صح' : 'غلط') : '';
    if (q.t === 'mc') return typeof a === 'number' && q.o[a] !== undefined ? q.o[a] : '';
    return typeof a === 'string' ? a.trim() : '';
}

function waLink(phone: string, text: string) {
    const base = phone ? 'https://wa.me/' + phone : 'https://wa.me/';
    return base + '?text=' + encodeURIComponent(text);
}

function typeChipClass(t: string) {
    return 'q-chip q-chip-' + t;
}

/* ------------------------------- teacher ------------------------------- */

function AppHeader({ onBack, backLabel, note }: { onBack?: () => void; backLabel?: string; note?: string }) {
    return (
        <header className="q-header">
            {onBack ? (
                <button type="button" className="q-back" onClick={onBack}>
                    <span aria-hidden="true">›</span>
                    {backLabel || 'رجوع'}
                </button>
            ) : (
                <span />
            )}
            <span className="q-brandmark">
                <img src={logo} alt="" width={30} height={30} />
                <span>JOO EXAMS PRO</span>
            </span>
            <span className="q-header-note">{note || ''}</span>
        </header>
    );
}

function CreditLine() {
    return (
        <p className="q-credit">
            صنع بواسطة{' '}
            <a className="q-credit-link" href={CREDIT_URL} target="_blank" rel="noopener noreferrer">
                يوسف صلاح
            </a>
        </p>
    );
}

/* footer on the student screens: the app's own growth line, then the credit */
function MadeWith() {
    return (
        <div className="q-made">
            <div className="q-made-row">
                <span>الاختبار ده اتعمل بـ JOO EXAMS PRO</span>
                <a className="q-made-link" href={BASE + '/'}>
                    اعمل اختبارك في دقيقة
                </a>
            </div>
            <CreditLine />
        </div>
    );
}

/* footer on the teacher screens: credit only, there is nothing to grow here */
function CreditFooter() {
    return (
        <div className="q-made q-made-slim">
            <CreditLine />
        </div>
    );
}

function Teacher({ pathname }: { pathname: string }) {
    const [testsRaw, setTests, testsSaved] = useLocalState('tests.v1', [] as Test[]);
    const [phoneRaw, setPhone, phoneSaved] = useLocalState('phone.v1', '');

    const tests: Test[] = Array.isArray(testsRaw) ? (testsRaw as Test[]) : [];
    const storedPhone = typeof phoneRaw === 'string' ? (phoneRaw as string) : '';

    const [view, setView] = useState<'home' | 'teach' | 'build' | 'preview'>(
        pathname === '/teach' ? 'teach' : pathname === '/build' ? 'build' : pathname === '/preview' ? 'preview' : 'home'
    );
    const [currentId, setCurrentId] = useState('');
    const [editing, setEditing] = useState<{ index: number; draft: Question } | null>(null);
    const [confirmQ, setConfirmQ] = useState(-1);
    const [confirmTest, setConfirmTest] = useState('');
    const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
    const [phoneError, setPhoneError] = useState('');

    useEffect(() => {
        if (phoneDraft === null && (!phoneSaved || phoneSaved.ready)) setPhoneDraft(storedPhone);
    }, [phoneSaved, storedPhone, phoneDraft]);

    const current = tests.filter((t) => t.id === currentId)[0];

    const go = (next: 'home' | 'teach' | 'build' | 'preview') => {
        setView(next);
        setEditing(null);
        setConfirmQ(-1);
    };

    const saveTest = (test: Test) => {
        setTests(tests.map((t) => (t.id === test.id ? test : t)));
    };

    const createTest = () => {
        const t: Test = { id: newId(), title: '', qs: [] };
        setTests([t].concat(tests));
        setCurrentId(t.id);
        go('build');
    };

    const openTest = (id: string) => {
        setCurrentId(id);
        go('build');
    };

    const removeTest = (id: string) => {
        if (confirmTest !== id) {
            setConfirmTest(id);
            return;
        }
        setTests(tests.filter((t) => t.id !== id));
        setConfirmTest('');
        if (currentId === id) setCurrentId('');
    };

    const move = (index: number, delta: number) => {
        if (!current) return;
        const target = index + delta;
        if (target < 0 || target >= current.qs.length) return;
        const qs = current.qs.slice();
        const tmp = qs[index];
        qs[index] = qs[target];
        qs[target] = tmp;
        saveTest({ ...current, qs });
    };

    const dropQuestion = (index: number) => {
        if (!current) return;
        if (confirmQ !== index) {
            setConfirmQ(index);
            return;
        }
        saveTest({ ...current, qs: current.qs.filter((_, i) => i !== index) });
        setConfirmQ(-1);
    };

    const commitQuestion = () => {
        if (!current || !editing) return;
        const draft = editing.draft;
        const text = draft.q.trim();
        if (!text) return;
        let ready: Question = { ...draft, q: text };
        if (ready.t === 'mc') {
            const opts = ready.o.map((o) => o.trim());
            const filled = opts.filter((o) => o !== '');
            if (filled.length < 2) return;
            ready = { ...ready, o: filled, c: Math.min(ready.c, filled.length - 1) };
        }
        if (ready.t !== 'mc') ready = { ...ready, o: [] };
        if (ready.t === 'essay') ready = { ...ready, c: -1 };
        const qs = current.qs.slice();
        if (editing.index < 0) qs.push(ready);
        else qs[editing.index] = ready;
        saveTest({ ...current, qs });
        setEditing(null);
    };

    const startNew = () => setEditing({ index: -1, draft: newQuestion('mc') });

    const startEdit = (index: number) => setEditing({ index, draft: { ...current.qs[index], o: current.qs[index].o.slice() } });

    const link = useMemo(() => {
        if (!current) return '';
        const usable = current.qs.filter((q) => q.q.trim() !== '');
        if (usable.length === 0) return '';
        try {
            return BASE + '/?t=' + encodeURIComponent(encodeTestPayload(current.title.trim() || 'اختبار', storedPhone, usable));
        } catch (e) {
            return '';
        }
    }, [current, storedPhone]);

    const savePhone = () => {
        const value = normalizePhone(phoneDraft || '');
        if (value.length < 8) {
            setPhoneError('الرقم قصير. اكتبه بالكود الدولي، مثال: 201012345678');
            return;
        }
        setPhoneError('');
        setPhone(value);
        setPhoneDraft(value);
    };

    const savingNote = testsSaved && testsSaved.ready && testsSaved.message ? String(testsSaved.message) : '';

    /* ---- screens ---- */

    if (view === 'preview' && current) {
        return (
            <div className="q-app" dir="rtl" lang="ar">
                <div className="q-wrap">
                    <AppHeader onBack={() => go('build')} backLabel="رجوع للتحرير" note="معاينة الطالب" />
                    <Student test={{ id: 'p', title: current.title || 'اختبار', qs: current.qs }} phone={storedPhone} preview />
                </div>
            </div>
        );
    }

    if (view === 'build' && current) {
        return (
            <div className="q-app" dir="rtl" lang="ar">
                <div className="q-wrap">
                    <AppHeader onBack={() => go('teach')} backLabel="رجوع" note={pluralQuestions(current.qs.length)} />
                    <div className="q-split">
                        <div className="q-split-main">

                    <label className="q-label" htmlFor="q-title">
                        عنوان الاختبار
                    </label>
                    <input
                        id="q-title"
                        className="q-input"
                        value={current.title}
                        placeholder="مثال: مراجعة علوم - الوحدة الأولى"
                        onChange={(e) => saveTest({ ...current, title: e.target.value })}
                    />

                    <div className="q-section-head">
                        <h2 className="q-h2">الأسئلة</h2>
                        <button type="button" className="q-btn q-btn-small" onClick={startNew}>
                            أضف سؤال
                        </button>
                    </div>

                    {current.qs.length === 0 && !editing ? <p className="q-note">لسه مفيش أسئلة. اضغط «أضف سؤال».</p> : null}

                    <ul className="q-list">
                        {current.qs.map((q, i) => (
                            <li key={i} className="q-card q-qcard">
                                <div className="q-qhead">
                                    <span className="q-num">{i + 1}</span>
                                    <span className={typeChipClass(q.t)}>{TYPE_LABEL[q.t]}</span>
                                </div>
                                <p className="q-qtext">{q.q}</p>
                                {q.t === 'mc' ? (
                                    <ul className="q-opts">
                                        {q.o.map((o, oi) => (
                                            <li key={oi} className={oi === q.c ? 'q-opt q-opt-right' : 'q-opt'}>
                                                {oi === q.c ? <span className="q-mark">✓</span> : null}
                                                {o}
                                            </li>
                                        ))}
                                    </ul>
                                ) : null}
                                {q.t === 'tf' ? <p className="q-note">الإجابة الصح: {q.c === 1 ? 'غلط' : 'صح'}</p> : null}
                                <div className="q-row">
                                    <button type="button" className="q-btn q-btn-small q-btn-ghost" onClick={() => startEdit(i)}>
                                        تعديل
                                    </button>
                                    <button type="button" className="q-btn q-btn-small q-btn-ghost" onClick={() => move(i, -1)}>
                                        فوق
                                    </button>
                                    <button type="button" className="q-btn q-btn-small q-btn-ghost" onClick={() => move(i, 1)}>
                                        تحت
                                    </button>
                                    <button
                                        type="button"
                                        className={confirmQ === i ? 'q-btn q-btn-small q-btn-danger' : 'q-btn q-btn-small q-btn-ghost'}
                                        onClick={() => dropQuestion(i)}
                                    >
                                        {confirmQ === i ? 'متأكد؟' : 'امسح'}
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>

                    {editing ? (
                        <QuestionEditor
                            draft={editing.draft}
                            onChange={(draft) => setEditing({ ...editing, draft })}
                            onSave={commitQuestion}
                            onCancel={() => setEditing(null)}
                            isNew={editing.index < 0}
                        />
                    ) : null}

                    <div className="q-actions">
                        <button type="button" className="q-btn q-btn-ghost" onClick={() => go('preview')}>
                            معاينة الاختبار
                        </button>
                    </div>

                        </div>
                        <aside className="q-card q-share">
                        <h2 className="q-h2">لينك الاختبار</h2>
                        {link ? (
                            <>
                                <p className="q-note">اللينك فيه الاختبار كله، فالطالب بيفتحه ويجاوب على طول من غير سيرفر.</p>
                                <div className="q-linkbox" dir="ltr">
                                    {link}
                                </div>
                                <div className="q-row">
                                    <CopyButton text={link} label="انسخ اللينك" />
                                    <a className="q-btn q-btn-primary" href={waLink('', shareText(current, link))} target="_blank" rel="noopener noreferrer">
                                        ابعته للطلاب على واتساب
                                    </a>
                                </div>
                                <p className="q-note q-note-small">طول اللينك: {link.length} حرف</p>
                                <div className="q-share-app">
                                    <a className="q-btn q-btn-ghost q-btn-small q-btn-block" href={waLink('', appShareText())} target="_blank" rel="noopener noreferrer">
                                        شارك التطبيق نفسه
                                    </a>
                                    <p className="q-note q-note-small">لو حابب تعرّف مدرس تاني بالتطبيق، من غير ما تبعتله اختبار.</p>
                                </div>
                            </>
                        ) : (
                            <p className="q-note">اكتب عنوان الاختبار وضيف سؤال واحد على الأقل، وبعدها اللينك يظهر هنا.</p>
                        )}
                        {!storedPhone ? (
                            <p className="q-note q-note-warn">مفيش رقم واتساب محفوظ، فإجابات الطلاب مش هتوصلّك أوتوماتيك. حطّه من صفحة «اختباراتك».</p>
                        ) : null}
                        </aside>
                    </div>
                    <CreditFooter />
                </div>
            </div>
        );
    }

    if (view === 'teach') {
        return (
            <div className="q-app" dir="rtl" lang="ar">
                <div className="q-wrap">
                    <AppHeader onBack={() => go('home')} backLabel="الرئيسية" />

                    <h1 className="q-h1">اختباراتك</h1>
                    <p className="q-sub">اعمل اختبار، خد اللينك، وابعته لطلابك على واتساب.</p>

                    <button type="button" className="q-btn q-btn-primary q-btn-block" onClick={createTest}>
                        اختبار جديد
                    </button>

                    {tests.length === 0 ? (
                        <p className="q-note">لسه مفيش اختبارات محفوظة.</p>
                    ) : (
                        <ul className="q-list">
                            {tests.map((t) => (
                                <li key={t.id} className="q-card q-testcard">
                                    <div>
                                        <p className="q-testtitle">{t.title || 'بدون عنوان'}</p>
                                        <p className="q-note q-note-small">{pluralQuestions(t.qs.length)}</p>
                                    </div>
                                    <div className="q-row">
                                        <button type="button" className="q-btn q-btn-small" onClick={() => openTest(t.id)}>
                                            افتح
                                        </button>
                                        <button
                                            type="button"
                                            className={confirmTest === t.id ? 'q-btn q-btn-small q-btn-danger' : 'q-btn q-btn-small q-btn-ghost'}
                                            onClick={() => removeTest(t.id)}
                                        >
                                            {confirmTest === t.id ? 'متأكد؟' : 'امسح'}
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}

                    <div className="q-card q-phonecard">
                        <h2 className="q-h2">رقم واتسابك</h2>
                        <p className="q-note">إجابات الطلاب هترجعلك على الرقم ده.</p>
                        <input
                            className="q-input"
                            dir="ltr"
                            inputMode="tel"
                            placeholder="201012345678"
                            value={phoneDraft || ''}
                            onChange={(e) => {
                                setPhoneDraft(e.target.value);
                                setPhoneError('');
                            }}
                        />
                        {phoneError ? <p className="q-error">{phoneError}</p> : null}
                        {storedPhone ? <p className="q-note q-note-good">هيتبعت على {prettyPhone(storedPhone)}</p> : null}
                        <button type="button" className="q-btn q-btn-block" onClick={savePhone}>
                            احفظ الرقم
                        </button>
                    </div>

                    {savingNote ? <p className="q-note q-note-small">{savingNote}</p> : null}
                    <p className="q-note q-note-small">الاختبارات بتتحفظ على الجهاز ده. لو مسحت بيانات المتصفح بتتمسح معاها.</p>
                    <CreditFooter />
                </div>
            </div>
        );
    }

    return (
        <div className="q-app" dir="rtl" lang="ar">
            <div className="q-wrap">
                <div className="q-landing">
                    <div className="q-hero">
                        <img className="q-logo" src={logo} alt="JOO EXAMS PRO" width={116} height={116} />
                        <p className="q-wordmark">JOO EXAMS PRO</p>
                        <h1 className="q-h1">اختبار في دقيقة، ولينك على واتساب</h1>
                        <p className="q-sub">اعمل الأسئلة، خد لينك واحد، ابعته للطلاب. إجاباتهم ودرجاتهم ترجعلك على واتساب.</p>
                    </div>

                    <div className="q-hero-side">
                        <button type="button" className="q-btn q-btn-primary q-btn-block q-btn-tall" onClick={() => go('teach')}>
                            أنا مدرس
                        </button>
                        <p className="q-note q-note-small q-free">مجاني، في دقيقة، ومن غير تسجيل.</p>

                        <div className="q-divider">للطلاب</div>

                        <div className="q-card q-studentcard">
                            <h2 className="q-h2">معاك لينك اختبار؟</h2>
                            <p className="q-note">افتح اللينك اللي وصلك على واتساب من المدرس، والاختبار هيفتح لوحده.</p>
                        </div>

                        <p className="q-note q-note-small">بيشتغل من غير سيرفر: الاختبار كله جوه اللينك.</p>
                    </div>
                    <CreditFooter />
                </div>
            </div>
        </div>
    );
}

function appShareText() {
    return 'جرّب JOO EXAMS PRO: اعمل اختبار في دقيقة، وابعته لطلابك على واتساب. مجاني ومن غير تسجيل.\n' + BASE + '/';
}

function shareText(test: Test, link: string) {
    const count = test.qs.filter((q) => q.q.trim() !== '').length;
    return 'اختبار: ' + (test.title || 'اختبار') + '\n' + pluralQuestions(count) + '\nافتح اللينك وجاوب:\n' + link;
}

/* ----------------------------- question editor ----------------------------- */

function QuestionEditor({
    draft,
    onChange,
    onSave,
    onCancel,
    isNew,
}: {
    draft: Question;
    onChange: (q: Question) => void;
    onSave: () => void;
    onCancel: () => void;
    isNew: boolean;
}) {
    const setType = (t: 'mc' | 'tf' | 'essay') => {
        if (t === draft.t) return;
        onChange({ ...newQuestion(t), q: draft.q });
    };
    const setOption = (index: number, value: string) => {
        const o = draft.o.slice();
        o[index] = value;
        onChange({ ...draft, o });
    };
    const addOption = () => {
        if (draft.o.length >= 4) return;
        onChange({ ...draft, o: draft.o.concat(['']) });
    };
    const removeOption = (index: number) => {
        if (draft.o.length <= 2) return;
        const o = draft.o.filter((_, i) => i !== index);
        const c = draft.c === index ? 0 : draft.c > index ? draft.c - 1 : draft.c;
        onChange({ ...draft, o, c });
    };

    return (
        <div className="q-card q-editor">
            <h2 className="q-h2">{isNew ? 'سؤال جديد' : 'تعديل السؤال'}</h2>

            <p className="q-label">نوع السؤال</p>
            <div className="q-row q-row-wrap">
                {(['mc', 'tf', 'essay'] as const).map((t) => (
                    <button
                        key={t}
                        type="button"
                        className={draft.t === t ? 'q-btn q-btn-small q-btn-chosen' : 'q-btn q-btn-small q-btn-ghost'}
                        onClick={() => setType(t)}
                    >
                        {TYPE_LABEL[t]}
                    </button>
                ))}
            </div>

            <label className="q-label" htmlFor="q-qtext">
                السؤال
            </label>
            <textarea
                id="q-qtext"
                className="q-input q-textarea"
                rows={3}
                value={draft.q}
                placeholder="اكتب السؤال هنا"
                onChange={(e) => onChange({ ...draft, q: e.target.value })}
            />

            {draft.t === 'mc' ? (
                <>
                    <p className="q-label">الاختيارات، وعلّم على الصح</p>
                    <div className="q-opts-edit">
                        {draft.o.map((o, i) => (
                            <div key={i} className="q-opt-row">
                                <button
                                    type="button"
                                    className={draft.c === i ? 'q-pick q-pick-on' : 'q-pick'}
                                    onClick={() => onChange({ ...draft, c: i })}
                                    aria-label="الإجابة الصح"
                                >
                                    {draft.c === i ? '✓' : ''}
                                </button>
                                <input
                                    className="q-input q-input-inline"
                                    value={o}
                                    placeholder={'اختيار ' + (i + 1)}
                                    onChange={(e) => setOption(i, e.target.value)}
                                />
                                {draft.o.length > 2 ? (
                                    <button type="button" className="q-x" onClick={() => removeOption(i)} aria-label="امسح الاختيار">
                                        ×
                                    </button>
                                ) : null}
                            </div>
                        ))}
                    </div>
                    {draft.o.length < 4 ? (
                        <button type="button" className="q-btn q-btn-small q-btn-ghost" onClick={addOption}>
                            أضف اختيار
                        </button>
                    ) : null}
                </>
            ) : null}

            {draft.t === 'tf' ? (
                <>
                    <p className="q-label">الإجابة الصح</p>
                    <div className="q-row">
                        <button
                            type="button"
                            className={draft.c === 0 ? 'q-btn q-btn-small q-btn-chosen' : 'q-btn q-btn-small q-btn-ghost'}
                            onClick={() => onChange({ ...draft, c: 0 })}
                        >
                            صح
                        </button>
                        <button
                            type="button"
                            className={draft.c === 1 ? 'q-btn q-btn-small q-btn-chosen' : 'q-btn q-btn-small q-btn-ghost'}
                            onClick={() => onChange({ ...draft, c: 1 })}
                        >
                            غلط
                        </button>
                    </div>
                </>
            ) : null}

            {draft.t === 'essay' ? <p className="q-note">السؤال المقالي مالوش إجابة صح، وبيتصحح يدوي عند المدرس.</p> : null}

            <div className="q-row q-editor-actions">
                <button type="button" className="q-btn q-btn-primary" onClick={onSave}>
                    احفظ السؤال
                </button>
                <button type="button" className="q-btn q-btn-ghost" onClick={onCancel}>
                    إلغاء
                </button>
            </div>
            {!draft.q.trim() ? <p className="q-note q-note-small">اكتب نص السؤال الأول.</p> : null}
        </div>
    );
}

/* ------------------------------- student ------------------------------- */

function Student({ payload, test, phone, preview }: { payload?: string; test?: Test; phone: string; preview?: boolean }) {
    const decoded = useMemo(() => {
        if (test) return { title: test.title, qs: test.qs, phone };
        const parsed = decodeTestPayload(payload || '');
        return parsed ? { title: parsed.title, qs: parsed.qs, phone: parsed.phone } : null;
    }, [payload, test, phone]);

    const [stage, setStage] = useState<'start' | 'quiz' | 'done'>('start');
    const [name, setName] = useState('');
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState<Record<number, number | string>>({});

    if (!decoded || decoded.qs.length === 0) {
        return (
            <div className="q-student">
                <div className="q-card q-bad">
                    <h1 className="q-h2">اللينك مش سليم</h1>
                    <p className="q-note">اتأكد إنك فتحت اللينك كامل زي ما المدرس بعتهولك، أو اطلب منه يبعته تاني.</p>
                </div>
                <CreditFooter />
            </div>
        );
    }

    const qs = decoded.qs;
    const gradable = qs.filter((q) => q.t !== 'essay');
    let correct = 0;
    qs.forEach((q, i) => {
        if (q.t === 'essay') return;
        if (answers[i] === q.c) correct++;
    });

    const start = () => {
        setStage('quiz');
        setIndex(0);
    };

    if (stage === 'start') {
        return (
            <div className="q-student">
                <AppHeader />
                <p className="q-eyebrow">{decoded.title}</p>
                <h1 className="q-h1">جاهز تبدأ؟</h1>
                <p className="q-sub">
                    {pluralQuestions(qs.length)}
                    {gradable.length ? '، و' + (gradable.length === 1 ? 'واحد بس بيتصحح' : gradable.length === 2 ? 'اتنين بيتصححوا' : gradable.length + ' بيتصححوا') + ' أوتوماتيك' : ''}
                </p>
                <label className="q-label" htmlFor="q-name">
                    اسمك (اختياري)
                </label>
                <input id="q-name" className="q-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="اكتب اسمك" />
                <button type="button" className="q-btn q-btn-primary q-btn-block q-btn-tall" onClick={start}>
                    ابدأ الاختبار
                </button>
                <MadeWith />
            </div>
        );
    }

    if (stage === 'quiz') {
        const q = qs[index];
        const answer = answers[index];
        const isLast = index === qs.length - 1;
        const pct = Math.round(((index + 1) / qs.length) * 100);
        const setAnswer = (value: number | string) => setAnswers({ ...answers, [index]: value });

        return (
            <div className="q-student" key={index}>
                <AppHeader />
                <div className="q-progress">
                    <div className="q-progress-track" aria-hidden="true">
                        <div className="q-progress-fill" style={{ width: pct + '%' }} />
                    </div>
                    <span className="q-progress-label">
                        سؤال {index + 1} من {qs.length}
                    </span>
                </div>
                <h2 className="q-question">{q.q}</h2>

                {q.t === 'mc' ? (
                    <div className="q-answers">
                        {q.o.map((o, oi) => (
                            <button
                                key={oi}
                                type="button"
                                className={answer === oi ? 'q-answer q-answer-on' : 'q-answer'}
                                onClick={() => setAnswer(oi)}
                            >
                                <span className="q-answer-key">{['أ', 'ب', 'ج', 'د', 'هـ'][oi] || oi + 1}</span>
                                <span>{o}</span>
                            </button>
                        ))}
                    </div>
                ) : null}

                {q.t === 'tf' ? (
                    <div className="q-answers">
                        <button type="button" className={answer === 0 ? 'q-answer q-answer-on' : 'q-answer'} onClick={() => setAnswer(0)}>
                            صح
                        </button>
                        <button type="button" className={answer === 1 ? 'q-answer q-answer-on' : 'q-answer'} onClick={() => setAnswer(1)}>
                            غلط
                        </button>
                    </div>
                ) : null}

                {q.t === 'essay' ? (
                    <textarea
                        className="q-input q-textarea"
                        rows={4}
                        placeholder="اكتب إجابتك"
                        value={typeof answer === 'string' ? answer : ''}
                        onChange={(e) => setAnswer(e.target.value)}
                    />
                ) : null}

                <div className="q-row q-navrow">
                    {index > 0 ? (
                        <button type="button" className="q-btn q-btn-ghost" onClick={() => setIndex(index - 1)}>
                            السابق
                        </button>
                    ) : (
                        <span />
                    )}
                    {isLast ? (
                        <button type="button" className="q-btn q-btn-primary" onClick={() => setStage('done')}>
                            سلّم الاختبار
                        </button>
                    ) : (
                        <button type="button" className="q-btn q-btn-primary" onClick={() => setIndex(index + 1)}>
                            التالي
                        </button>
                    )}
                </div>
                <MadeWith />
            </div>
        );
    }

    const message = buildMessage(decoded.title, name, qs, answers, correct, gradable.length);
    const hasPhone = !!decoded.phone;

    return (
        <div className="q-student">
            <AppHeader />
            <h1 className="q-h1">خلّصت</h1>
            {gradable.length > 0 ? (
                <div className="q-score">
                    <div className="q-ring" style={{ '--p': Math.round((correct / gradable.length) * 100) } as React.CSSProperties}>
                        <div className="q-ring-inner">
                            <span className="q-ring-num">{correct}</span>
                            <span className="q-ring-of">من {gradable.length}</span>
                        </div>
                    </div>
                    <div className="q-score-copy">
                        <h2 className="q-h2">درجتك</h2>
                        <p className="q-note">
                            {correct === gradable.length ? 'كل الإجابات صح، ممتاز.' : 'راجع الإجابات تحت، وابعت النتيجة للمدرس.'}
                        </p>
                    </div>
                </div>
            ) : (
                <p className="q-sub">مفيش أسئلة بتتصحح أوتوماتيك في الاختبار ده.</p>
            )}
            {qs.length > gradable.length ? (
                <p className="q-note">
                    {qs.length - gradable.length === 1
                        ? 'سؤال مقالي واحد هيتصحح من المدرس.'
                        : qs.length - gradable.length + ' أسئلة مقالية هتتصحح من المدرس.'}
                </p>
            ) : null}

            <ul className="q-list">
                {qs.map((q, i) => {
                    const a = answers[i];
                    const right = q.t !== 'essay' && a === q.c;
                    const text = answerText(q, a) || 'مفيش إجابة';
                    return (
                        <li key={i} className="q-card q-review">
                            <p className="q-qtext">
                                {i + 1}. {q.q}
                            </p>
                            <p className={q.t === 'essay' ? 'q-ans q-ans-essay' : right ? 'q-ans q-ans-right' : 'q-ans q-ans-wrong'}>
                                <span className="q-ans-badge">{q.t === 'essay' ? '✎' : right ? '✓' : '✕'}</span>
                                <span>
                                    {text}
                                    {q.t === 'essay' ? ' (مقالي، بيتصحح يدوي)' : ''}
                                </span>
                            </p>
                        </li>
                    );
                })}
            </ul>

            {preview ? (
                <p className="q-note">ده عرض تجريبي من صفحة المدرس. الطالب هيشوف زرار يبعت بيه إجاباته على واتساب.</p>
            ) : hasPhone ? (
                <a className="q-btn q-btn-primary q-btn-block q-btn-tall" href={waLink(decoded.phone, message)} target="_blank" rel="noopener noreferrer">
                    ابعت إجاباتك للمدرس على واتساب
                </a>
            ) : (
                <p className="q-note q-note-warn">المدرس ماحطّش رقم واتساب، فابعتله إجاباتك بنفسك.</p>
            )}

            {!preview ? (
                <button
                    type="button"
                    className="q-btn q-btn-ghost q-btn-block"
                    onClick={() => {
                        setAnswers({});
                        setStage('start');
                    }}
                >
                    حل تاني
                </button>
            ) : null}

            <MadeWith />
        </div>
    );
}

function buildMessage(title: string, name: string, qs: Question[], answers: Record<number, number | string>, correct: number, gradable: number) {
    const lines: string[] = [];
    lines.push('اختبار: ' + title);
    lines.push('الطالب: ' + (name.trim() || 'بدون اسم'));
    lines.push('الدرجة: ' + correct + ' من ' + gradable);
    lines.push('');
    qs.forEach((q, i) => {
        const a = answers[i];
        lines.push(i + 1 + ') ' + q.q);
        if (q.t === 'essay') {
            const text = answerText(q, a) || 'مفيش إجابة';
            lines.push('إجابته: ' + text + ' (مقالي، بيتصحح يدوي)');
        } else {
            const text = answerText(q, a) || 'مفيش إجابة';
            const right = a === q.c;
            const rightText = q.t === 'tf' ? (q.c === 0 ? 'صح' : 'غلط') : q.o[q.c];
            lines.push('إجابته: ' + text + (right ? ' ✔' : ' ✘ (الصح: ' + rightText + ')'));
        }
        lines.push('');
    });
    return lines.join('\n').trim();
}

export function App() {
    useEffect(() => {
        try {
            document.title = 'JOO EXAMS PRO';
            const link = document.createElement('link');
            link.rel = 'icon';
            link.type = 'image/jpeg';
            link.href = logo;
            document.head.appendChild(link);
        } catch (e) {
            /* head edits are best effort */
        }
    }, []);
    let shared = '';
    try {
        shared = new URLSearchParams(window.location.search).get('t') || '';
    } catch (e) {
        shared = '';
    }
    if (shared) {
        return (
            <div className="q-app" dir="rtl" lang="ar">
                <div className="q-wrap">
                    <Student payload={shared} phone="" />
                </div>
            </div>
        );
    }
    const loc = useLocation();
    const pathname = (loc && loc.pathname) || '/';
    if (pathname.indexOf('/t/') === 0) {
        return (
            <div className="q-app" dir="rtl" lang="ar">
                <div className="q-wrap">
                    <Student payload={pathname.slice(3)} phone="" />
                </div>
            </div>
        );
    }
    return <Teacher pathname={pathname} />;
}
