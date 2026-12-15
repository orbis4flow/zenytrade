// Vercel build: the site is plain files, the admin is a Vite app served at /admin.
// Output goes to dist/: the site files at the root, the built admin in dist/admin.
import { execSync } from 'node:child_process'
import { cpSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'

const out = 'dist'
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

for (const f of readdirSync('.')) {
  if (f.endsWith('.html') || f === 'favicon.ico' || f === 'apple-touch-icon.png') cpSync(f, `${out}/${f}`)
}
cpSync('assets', `${out}/assets`, { recursive: true })

execSync('npm ci && npm run build', { cwd: 'admin-src', stdio: 'inherit' })
if (!existsSync('admin-src/dist/index.html')) throw new Error('admin build produced no index.html')
cpSync('admin-src/dist', `${out}/admin`, { recursive: true })
console.log('built: site + /admin')
