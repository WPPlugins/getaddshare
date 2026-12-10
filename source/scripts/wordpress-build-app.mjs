import { build } from 'esbuild'
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const require = createRequire(import.meta.url)
const appDir = resolve(root, process.argv[2] ?? 'wordpress-plugin/getaddshare/app')
const buildDir = join(root, '.wp-build')
const studioHtml = readFileSync(join(buildDir, 'wp-studio', 'index.html'), 'utf8')
const htmlClass = studioHtml.match(/<html\b[^>]*\bclass="([^"]+)"/)?.[1]
const stylesheets = [...studioHtml.matchAll(/<link\s+rel="stylesheet"\s+href="\.\.\/(_next\/static\/chunks\/[^"]+\.css)"/g)].map((match) => match[1])
if (!htmlClass || !stylesheets.length) throw new Error('WordPress styles are missing from the Next.js build')
mkdirSync(appDir, { recursive: true })
cpSync(join(buildDir, '_next', 'static', 'chunks'), join(appDir, '_next', 'static', 'chunks'), { recursive: true, filter: (path) => !path.endsWith('.js') })
cpSync(join(buildDir, '_next', 'static', 'media'), join(appDir, '_next', 'static', 'media'), { recursive: true })
mkdirSync(join(appDir, 'images'), { recursive: true })
for (const file of ['getaddshare-logo-transparent.png', 'getaddshare-g-plus.webp']) {
  cpSync(join(buildDir, 'images', file), join(appDir, 'images', file))
}
writeFileSync(join(appDir, 'manifest.json'), JSON.stringify({ htmlClass, stylesheets }))

function globalExports(packageName, globalName, additionalNames = []) {
  const names = [...new Set([...Object.keys(require(packageName)), ...additionalNames])]
    .filter((name) => /^[A-Za-z_$][\w$]*$/.test(name) && name !== 'default')
  return `const value = window.${globalName};\nif (!value) throw new Error('WordPress did not provide ${globalName}');\nexport default value;\n${names.map((name) => `export const ${name} = value.${name};`).join('\n')}`
}

const wordpressExternals = {
  name: 'wordpress-react-globals',
  setup(context) {
    context.onResolve({ filter: /^(react|react-dom|react-dom\/client|react\/jsx-runtime|react\/jsx-dev-runtime|next\/navigation|next\/image)$/ }, (args) => ({ path: args.path, namespace: 'wordpress-globals' }))
    context.onLoad({ filter: /.*/, namespace: 'wordpress-globals' }, ({ path }) => {
      if (path === 'react') return { contents: globalExports('react', 'React') }
      if (path === 'react-dom' || path === 'react-dom/client') {
        return { contents: globalExports('react-dom', 'ReactDOM', ['createRoot', 'hydrateRoot']) }
      }
      if (path.startsWith('react/jsx-')) {
        return { contents: `import React from 'react'; export const Fragment = React.Fragment; export function jsx(type, props, key) { return React.createElement(type, key === undefined ? props : { ...props, key }); } export const jsxs = jsx; export const jsxDEV = jsx;` }
      }
      if (path === 'next/navigation') {
        return { contents: `export function usePathname() { return document.documentElement.dataset.getaddshareFrame === 'studio' ? '/wp-studio' : '/embed'; }` }
      }
      return { contents: `import React from 'react'; export default function Image({ priority, unoptimized, ...props }) { return React.createElement('img', props); }` }
    })
  },
}

const result = await build({
  absWorkingDir: root,
  metafile: true,
  entryPoints: ['scripts/wordpress-app.tsx'],
  outfile: join(appDir, 'widget.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  jsx: 'automatic',
  plugins: [wordpressExternals],
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_BASE_PATH': 'window.__GETADDSHARE_APP_URL__',
  },
  logLevel: 'info',
})
writeFileSync(join(buildDir, 'widget-metafile.json'), JSON.stringify(result.metafile))
