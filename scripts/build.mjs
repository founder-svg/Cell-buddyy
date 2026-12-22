import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const templateHtml = path.join(root, 'index.vite.html');
const rootHtml = path.join(root, 'index.html');
const distDir = path.join(root, 'dist');
const docsDir = path.join(root, 'docs');
const standaloneHtml = path.join(root, 'Cell-Buddyy-CRM.html');

if (fs.existsSync(templateHtml)) {
  fs.copyFileSync(templateHtml, rootHtml);
}

try {
  execSync('npm run build:raw', { stdio: 'inherit' });

  // Ensure dist/index.html doesn't use type="module" for iife bundle so file:// and GitHub Pages both work
  const distHtmlPath = path.join(distDir, 'index.html');
  let distHtml = fs.readFileSync(distHtmlPath, 'utf8');
  distHtml = distHtml.replace(/<script type="module" crossorigin/g, '<script defer');
  distHtml = distHtml.replace(/<script type="module"/g, '<script defer');
  fs.writeFileSync(distHtmlPath, distHtml, 'utf8');

  fs.mkdirSync(docsDir, { recursive: true });
  fs.cpSync(distDir, docsDir, { recursive: true, force: true });

  // Build self-contained Cell-Buddyy-CRM.html that works via file:// double-click (classic defer script, no module CORS)
  let html = distHtml;
  const assetsDir = path.join(distDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    const files = fs.readdirSync(assetsDir);
    for (const file of files) {
      const full = path.join(assetsDir, file);
      if (file.endsWith('.css')) {
        const css = fs.readFileSync(full, 'utf8');
        const linkRegex = new RegExp(`<link[^>]+href="[^"]*${file}"[^>]*>`, 'g');
        html = html.replace(linkRegex, `<style>${css}</style>`);
      } else if (file.endsWith('.js')) {
        const js = fs.readFileSync(full, 'utf8').replace(/<\/script>/gi, '<\\/script>');
        const scriptRegex = new RegExp(`<script[^>]+src="[^"]*${file}"[^>]*></script>`, 'g');
        html = html.replace(scriptRegex, '');
        html = html.replace('</body>', () => `<script defer>${js}</script>\n</body>`);
      }
    }
  }

  fs.writeFileSync(standaloneHtml, html, 'utf8');
  fs.copyFileSync(distHtmlPath, rootHtml);
  fs.cpSync(path.join(distDir, 'assets'), path.join(root, 'assets'), { recursive: true, force: true });

  console.log('✅ Built dist/, docs/, index.html, and file://-ready Cell-Buddyy-CRM.html!');
} catch (err) {
  console.error('❌ Build failed:', err);
  process.exit(1);
}
