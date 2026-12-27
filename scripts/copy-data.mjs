/** Put the data files next to the compiled code, minified for download. */
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'

const FILES = {
  'data.json': 'src/data.json',
  'forms-danskify.json': 'additions/forms.json',
  'forms-stavekontrolden.json': 'lexicon/forms-stavekontrolden.json',
  'forms-unimorph.json': 'lexicon/forms-unimorph.json',
  'frequency-da.json': 'lexicon/frequency-da.json',
  'frequency-en.json': 'lexicon/frequency-en.json'
}

for (const [name, source] of Object.entries(FILES)) {
  const data = JSON.parse(readFileSync(source, 'utf8'))
  writeFileSync(`dist/${name}`, JSON.stringify(data))
}
copyFileSync('src/data-info.txt', 'dist/data-info.txt')
copyFileSync('LICENSES.md', 'dist/LICENSES.md')
