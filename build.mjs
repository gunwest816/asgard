import fs from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const root = process.env.ASG_MODULES || path.resolve('node_modules')
const require = createRequire(import.meta.url)
const esbuild = require(process.env.ASG_BUILDER || 'esbuild')
const read = (file) => fs.readFileSync(file, 'utf8')
const data = (file) => fs.readFileSync(file).toString('base64')
const {
  outputFiles: [js],
} = await esbuild.build({
  entryPoints: ['app.js'],
  nodePaths: [root],
  bundle: true,
  loader: { '.jpg': 'dataurl', '.mp3': 'dataurl' },
  format: 'iife',
  write: false,
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  charset: 'utf8',
})
const out = read('template.html')
  .replace('/*STYLE*/', () =>
    read('style.css').replace(/ASG_(latin|cyrillic)/g, (_, base) => data(base + '.woff2')),
  )
  .replace('/*LOGIC*/', () => js.text.replace(/<\/script/gi, '<\\/script'))
  .replace('ASG_MUSIC', () => data('dawn.mp3'))
  .replace(
    '<!--LICENSES-->',
    () =>
      '<!--\n' +
      read('THREE-LICENSE.txt') +
      '\n' +
      read('ONEST-LICENSE.txt') +
      '\n' +
      read('materials/README.md') +
      '\n-->',
  )
fs.writeFileSync(process.argv[2] || 'Asgard.html', out)
console.log('Asgard · ' + Math.round(Buffer.byteLength(out) / 1024) + ' KiB')
