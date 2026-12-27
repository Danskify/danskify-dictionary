/**
 * Build the word-form and frequency files in lexicon/. Each source gets its own
 * file so that every file stays under one licence (see LICENSES.md). Additions
 * by Danskify are kept by hand in additions/forms.json.
 *
 * Usage: node scripts/build-lexicon.mjs
 */
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

/** Downloads are checked, so a changed source is noticed and reviewed. */
const SOURCES = {
  unimorph: [
    'https://raw.githubusercontent.com/unimorph/dan/master/dan',
    '3fa7338992f9e49deb9d033426d29de156575648de22b5783e32ac1604255605'
  ],
  danish: [
    'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/da/da_50k.txt',
    '6a83e4deb5e38d873b1ccfb4be4fb25903878c07c8522af708027ac8b540c6b1'
  ]
}

async function download([url, sha256]) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  const text = await response.text()
  const actual = createHash('sha256').update(text).digest('hex')
  if (actual !== sha256) throw new Error(`${url} changed: ${actual}`)
  return text.split('\n').filter(Boolean)
}

const read = (path) => readFileSync(path, 'utf8').split('\n').filter(Boolean)
const write = (name, data) =>
  writeFileSync(`lexicon/${name}.json`, `${JSON.stringify(data)}\n`)

const unimorph = await download(SOURCES.unimorph)
const danish = await download(SOURCES.danish)

/** Position of each UniMorph tag in the output arrays. */
const SLOTS = {
  'N;DEF;NOM;SG': ['nouns', 0],
  'N;INDF;NOM;PL': ['nouns', 1],
  'N;DEF;NOM;PL': ['nouns', 2],
  'V;ACT;IND;PRS': ['verbs', 0],
  'V;ACT;IND;PST': ['verbs', 1],
  'V.PTCP;PASS;PST': ['verbs', 2],
  'ADJ;INDF;NEUT;SG': ['adjectives', 0],
  'ADJ;INDF;PL': ['adjectives', 1]
}
const SIZES = { nouns: 3, verbs: 3, adjectives: 2 }

/** Suffix rules of a hunspell .aff file, by flag. */
function readSuffixRules(path) {
  const rules = new Map()
  for (const line of read(path)) {
    const [type, flag, strip, addition, condition] = line.trim().split(/\s+/)
    if (type !== 'SFX' || condition === undefined) continue
    const [add, next = ''] = addition.split('/')
    if (!rules.has(flag)) rules.set(flag, [])
    rules.get(flag).push({
      strip: strip === '0' ? '' : strip,
      add: add === '0' ? '' : add,
      next: next ? next.split(',') : [],
      condition: new RegExp(`${condition}$`)
    })
  }
  return rules
}

/** Every suffixed form of a word, following one level of continuation. */
function expand(word, flags, rules, forms, depth = 0) {
  for (const flag of flags) {
    for (const rule of rules.get(flag) ?? []) {
      if (!rule.condition.test(word) || !word.endsWith(rule.strip)) continue
      const form = word.slice(0, word.length - rule.strip.length) + rule.add
      forms.add(form)
      if (depth === 0) expand(form, rule.next, rules, forms, 1)
    }
  }
}

function readWordForms() {
  const base = 'node_modules/dictionary-da/index'
  const rules = readSuffixRules(`${base}.aff`)
  const forms = new Map()
  for (const line of read(`${base}.dic`).slice(1)) {
    const [entry] = line.split(/\s/)
    const [word, flags = ''] = entry.split('/')
    if (!forms.has(word)) forms.set(word, new Set([word]))
    expand(word, flags.split(','), rules, forms.get(word))
  }
  return forms
}

/**
 * Stems endings attach to: "kat" doubles to "katt", "cykel" drops to "cykl".
 */
function stems(lemma) {
  const list = [lemma]
  if (/[bdfgklmnprst]$/.test(lemma)) list.push(lemma + lemma.at(-1))
  const syncope = /^(?<head>.+?)(?<double>(?<c>.)\k<c>?)e(?<end>[lnr])$/.exec(
    lemma
  )
  if (syncope)
    list.push(syncope.groups.head + syncope.groups.c + syncope.groups.end)
  return list
}

const firstKnown = (forms, options) => options.find((form) => forms.has(form))

/** Word → rank in everyday text, 1 being the most common. */
const ranks = new Map(
  danish.map((line, index) => [line.split(' ')[0], index + 1])
)

function clearlyMoreCommon(first, second) {
  const one = ranks.get(first) ?? Infinity
  const two = ranks.get(second) ?? Infinity
  if (one * 5 <= two) return first
  return two * 5 <= one ? second : ''
}

/** Neuter nouns ending in "e", also as the last part of a compound. */
const NEUTER_E =
  /(arbejde|billede|brænde|bytte|bælte|dække|emne|gilde|hjerte|hjørne|hæfte|klæde|løfte|menneske|minde|mærke|møde|område|rige|sigte|skifte|skøde|spænde|studie|stykke|sæde|tæppe|vidne|værelse|æble|øje|ønske)$/

function nounForms(lemma, forms) {
  const all = stems(lemma)
  const endsInE = lemma.endsWith('e')
  const common = firstKnown(
    forms,
    endsInE ? [`${lemma}n`] : all.map((stem) => `${stem}en`)
  )
  const neuter = firstKnown(
    forms,
    endsInE ? [`${lemma}t`] : all.map((stem) => `${stem}et`)
  )
  // With both endings listed ("skolen", "skolet"), one of them is usually a
  // verb form: take the one far more common in text, or neither.
  // Nouns in "e" are common gender with few exceptions, and their "-et" form
  // is often the participle of a verb ("fange", "fanget").
  let definite = common ?? neuter ?? ''
  // Berries are neuter: "jordbærret".
  if (common && neuter && lemma.endsWith('bær')) definite = neuter
  else if (common && neuter) {
    if (endsInE) definite = NEUTER_E.test(lemma) ? neuter : common
    else definite = clearlyMoreCommon(common, neuter)
  }

  const definitePlural =
    firstKnown(
      forms,
      endsInE
        ? [`${lemma}rne`]
        : all.flatMap((stem) => [`${stem}erne`, `${stem}ene`])
    ) ?? ''
  const plural = definitePlural
    ? (firstKnown(forms, [definitePlural.slice(0, -2), lemma]) ?? '')
    : ''
  return [definite, plural, definitePlural]
}

function verbForms(lemma, forms) {
  const stem = lemma.replace(/e$/, '')
  const all = stems(stem)
  const past =
    firstKnown(forms, [
      ...all.map((s) => `${s}ede`),
      ...all.map((s) => `${s}te`),
      `${lemma}de`
    ]) ?? ''
  // A past in "-te" goes with a participle in "-t": "førte", "ført".
  const short = all.map((s) => `${s}t`)
  const long = all.map((s) => `${s}et`)
  const participle = firstKnown(
    forms,
    all.some((s) => past === `${s}te`) ? short : [...long, ...short]
  )
  return [firstKnown(forms, [`${lemma}r`]) ?? '', past, participle ?? '']
}

function adjectiveForms(lemma, forms) {
  // "bange" and "stille" never take an ending.
  if (lemma.endsWith('e')) return [lemma, lemma]
  const all = stems(lemma)
  // An adjective in "t" takes no second one: "et tæt net".
  // Nor do those in "sk": "et dansk hus".
  const neuter = /(t|sk)$/.test(lemma)
    ? lemma
    : firstKnown(forms, [`${lemma}t`])
  const plural = firstKnown(forms, [
    ...all.slice(1).map((s) => `${s}e`),
    `${lemma}e`,
    // "udviklet" becomes "udviklede".
    ...(lemma.endsWith('et') ? [`${lemma.slice(0, -2)}ede`] : [])
  ])
  // Left empty when unknown, so that no ending is made up. Adjectives that
  // end in "e", "a" or "å" stay as they are.
  const unchanged = /[aeå]$/.test(lemma) ? lemma : ''
  return [neuter ?? unchanged, plural ?? unchanged]
}

/** Hand-checked words are left out of the generated files. */
const additions = JSON.parse(readFileSync('additions/forms.json', 'utf8'))
const isAdded = (kind, lemma) => Object.hasOwn(additions[kind] ?? {}, lemma)

const dictionary = JSON.parse(readFileSync('data/data-clean.json', 'utf8'))
const wordForms = readWordForms()
const builders = {
  noun: ['nouns', nounForms],
  verb: ['verbs', verbForms],
  adjective: ['adjectives', adjectiveForms]
}

/** A prefixed verb inflects like its hand-checked base: "tilbyde" as "byde". */
/** Longest first, so that "foretrække" is "fore" + "trække". */
const PREFIXES =
  'under fore over gen for fra ind med mod und af an be om op på til ud'.split(
    ' '
  )
function fromBase(lemma) {
  const prefix = PREFIXES.find(
    (start) =>
      lemma.startsWith(start) && isAdded('verbs', lemma.slice(start.length))
  )
  if (!prefix) return null
  const base = lemma.slice(prefix.length)
  return additions.verbs[base].map((form) => (form ? prefix + form : ''))
}

const paradigms = { nouns: {}, verbs: {}, adjectives: {} }
for (const entry of dictionary) {
  const [kind, build] = builders[entry.form] ?? []
  if (!kind) continue
  // Only the verb of "se på" and the last word of a compound noun inflect.
  const lemma = kind === 'verbs' ? entry.dansk.split(' ')[0] : entry.dansk
  const forms = wordForms.get(lemma)
  if (!forms || isAdded(kind, lemma)) continue
  const derived = kind === 'verbs' ? fromBase(lemma) : null
  const built = derived
    ? [build(lemma, forms)[0], derived[1], derived[2]]
    : build(lemma, forms)
  if (built.some(Boolean)) paradigms[kind][lemma] = built
}
const labelled = { nouns: {}, verbs: {}, adjectives: {} }
for (const line of unimorph) {
  const [lemma, form, tag] = line.trim().split('\t')
  const slot = SLOTS[tag]
  if (!slot) continue
  const [kind, index] = slot
  if (isAdded(kind, lemma)) continue
  labelled[kind][lemma] ??= Array.from({ length: SIZES[kind] }, () => '')
  labelled[kind][lemma][index] ||= form
}
write('forms-unimorph', labelled)

// A guess that a labelled form contradicts is not published.
for (const [kind, table] of Object.entries(paradigms)) {
  for (const [lemma, forms] of Object.entries(table)) {
    const known = labelled[kind][lemma]
    if (!known) continue
    table[lemma] = forms.map((form, i) =>
      known[i] && known[i] !== form ? '' : form
    )
    if (!table[lemma].some(Boolean)) delete table[lemma]
  }
}
write('forms-stavekontrolden', paradigms)

const words = new Set(
  dictionary.flatMap((entry) => entry.dansk.toLowerCase().split(' '))
)
write(
  'frequency-da',
  Object.fromEntries([...ranks].filter(([word]) => words.has(word)))
)
