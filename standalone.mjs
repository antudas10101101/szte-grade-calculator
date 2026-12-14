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
writeFileSync('dist/index.html', withLicenses)
writeFileSync('docs/index.html', withLicenses)
