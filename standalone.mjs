import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const packages = [
  'react', 'react-dom', 'scheduler', 'lucide-react',
  '@fontsource-variable/dm-sans', '@fontsource-variable/source-serif-4',
]
const notices = packages.map(name =>
  name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8')
).join('\n\n')
const page = readFileSync('dist/index.html', 'utf8')
const withLicenses = page.replace('</body>', () => '<!--\n' + notices + '\n-->\n</body>')
mkdirSync('docs', { recursive: true })

// Add installation metadata only when served from a web origin.
const install = `<script>
if (location.protocol !== 'file:') {
  const manifest = document.createElement('link')
  manifest.rel = 'manifest'
  manifest.href = './manifest.webmanifest'
  document.head.append(manifest)
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')
}
</script>`
const web = withLicenses.replace('</head>', install + '</head>')
for (const dir of ['docs', 'dist']) {
  writeFileSync(dir + '/index.html', web)
  for (const asset of ['manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png']) {
    writeFileSync(dir + '/' + asset, readFileSync('public/' + asset))
  }
}
