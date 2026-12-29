import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const esbuild = require('/usr/lib/node_modules/tsx/node_modules/esbuild');

const root = process.cwd();
rmSync(path.join(root, 'dist'), { recursive: true, force: true });
mkdirSync(path.join(root, 'dist', 'assets'), { recursive: true });

const result = await esbuild.build({
    entryPoints: [path.join(root, 'src', 'main.tsx')],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2019'],
    jsx: 'automatic',
    outdir: path.join(root, 'dist', 'assets'),
    entryNames: '[name]-[hash]',
    assetNames: '[name]-[hash]',
    publicPath: './assets',
    loader: { '.jpg': 'file', '.jpeg': 'file', '.png': 'file', '.svg': 'file', '.woff2': 'file' },
    minify: true,
    metafile: true,
    legalComments: 'none',
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'info',
});

const outputs = Object.keys(result.metafile.outputs).map((p) => p.replace(/^dist\//, ''));
const js = outputs.find((o) => o.endsWith('.js'));
const css = outputs.find((o) => o.endsWith('.css'));

const html = `<!doctype html>
<html lang="ar" dir="rtl">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>JOO EXAMS PRO</title>
        <meta name="description" content="منصة امتحانات: المدرس يبني اختبار، ياخد لينك واحد يبعته للطلاب على واتساب، ودرجاتهم ترجعله على واتساب." />
        <meta name="theme-color" content="#070c16" />
        <meta name="color-scheme" content="dark" />
        <link rel="manifest" href="./manifest.webmanifest" />
        <link rel="icon" type="image/png" sizes="192x192" href="./icon-192.png" />
        <link rel="shortcut icon" href="./favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="JOO EXAMS PRO" />
        <meta name="application-name" content="JOO EXAMS PRO" />
        <meta property="og:title" content="JOO EXAMS PRO" />
        <meta property="og:description" content="اختبار في دقيقة، ولينك على واتساب." />
        <meta property="og:image" content="./icon-512.png" />
        <meta property="og:type" content="website" />
        <link rel="stylesheet" href="./${css}" />
    </head>
    <body>
        <div id="root"></div>
        <script type="module" src="./${js}"></script>
    </body>
</html>
`;
writeFileSync(path.join(root, 'dist', 'index.html'), html);

for (const name of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.ico', 'manifest.webmanifest', 'sw.js']) {
    const from = path.join(root, 'static', name);
    if (existsSync(from)) copyFileSync(from, path.join(root, 'dist', name));
}

console.log(JSON.stringify({ js, css, outputs }, null, 2));
