#!/usr/bin/env node
/**
 * build.js — gera o index.html "tudo em um" a partir de src/index.html + css/ + js/.
 *
 * Por que existe: no GitHub Pages (upload pela web) as pastas css/ e js/ costumam
 * se perder, e o site fica sem estilo e sem lógica. O arquivo gerado é autocontido:
 * um único index.html que funciona no Pages, em file:// e até enviado por WhatsApp.
 *
 * Uso:  node build.js
 * Editar sempre em src/index.html, css/app.css e js/*.js — depois rodar o build.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const TEMPLATE = path.join(ROOT, 'src', 'index.html');
const OUTPUT = path.join(ROOT, 'index.html');

const escScript = (code) => code.replace(/<\/script/gi, '<\\/script');
const escStyle = (code) => code.replace(/<\/style/gi, '<\\/style');

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let html = fs.readFileSync(TEMPLATE, 'utf8');
const inlined = [];

// <link rel="stylesheet" href="css/app.css?v=13" />
html = html.replace(
  /[ \t]*<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>\s*/gi,
  (match, href) => {
    const file = href.split('?')[0];
    if (/^https?:|^\/\//i.test(file)) return match;
    const css = read(file);
    inlined.push(`${file} (${(css.length / 1024).toFixed(0)} kB)`);
    return `<style>\n/* ${file} */\n${escStyle(css)}\n</style>\n`;
  }
);

// <script src="js/app.js?v=13"></script>
html = html.replace(
  /[ \t]*<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>\s*/gi,
  (match, src) => {
    const file = src.split('?')[0];
    if (/^https?:|^\/\//i.test(file)) return match;
    const js = read(file);
    inlined.push(`${file} (${(js.length / 1024).toFixed(0)} kB)`);
    // \n no começo protege caso o arquivo termine com comentário de linha.
    return `<script>\n/* ${file} */\n${escScript(js)}\n</script>\n`;
  }
);

// Ícone embutido: o arquivo único continua com cara de app mesmo em file://.
try {
  const svg = fs.readFileSync(path.join(ROOT, 'icon.svg'));
  const dataUri = `data:image/svg+xml;base64,${svg.toString('base64')}`;
  html = html.replace(/href=["']icon\.svg["']/gi, `href="${dataUri}"`);
} catch (_) { /* ícone opcional */ }

const banner = `<!-- Arquivo gerado por node build.js em ${new Date().toISOString().slice(0, 10)}.
     Edite src/index.html, css/app.css e js/*.js e rode o build de novo.
     Fontes embutidas: ${inlined.join(', ')} -->\n`;

if (!html.includes('src="js/') && !html.includes('href="css/')) {
  // ok, nada externo sobrou
} else {
  console.warn('! Ainda existem referências externas a css/ ou js/ no HTML gerado.');
}

fs.writeFileSync(OUTPUT, html.replace(/<!DOCTYPE html>\s*/i, (m) => m + banner), 'utf8');

const size = fs.statSync(OUTPUT).size;
console.log('index.html gerado:', (size / 1024).toFixed(0), 'kB');
for (const item of inlined) console.log('  +', item);
