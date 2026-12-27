# Data in this package

Each file has its own licence. Keep the credit with the file when you share it.

| File                         | Source and authors                                                                                                                                                                                                                                    | Licence                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `data.json`                  | [English–Danish Wiktionary](https://en.wiktionary.org/wiki/User:Matthias_Buchmeier), Matthias Buchmeier and Wiktionary contributors; cleaned and converted by Danskify contributors                                                                   | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)                             |
| `forms-stavekontrolden.json` | Word forms derived from [Stavekontrolden](http://www.stavekontrolden.dk), © Foreningen for frit tilgængelige sprogværktøjer, based on data from [Det Danske Sprog- og Litteraturselskab](https://dsl.dk); taken from the npm package `dictionary-da` | [MPL 1.1](https://www.mozilla.org/en-US/MPL/1.1/) (one of the licences it is offered under) |
| `forms-unimorph.json`        | [UniMorph Danish](https://github.com/unimorph/dan)                                                                                                                                                                                                    | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)                             |
| `forms-danskify.json`        | Danskify contributors                                                                                                                                                                                                                                 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)                             |
| `frequency-da.json`          | [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave, built from OpenSubtitles; filtered to the words in `data.json`                                                                                                         | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)                             |

The source files used to build the word forms and frequencies are named in
[`scripts/build-lexicon.mjs`](https://github.com/Danskify/danskify-dictionary/blob/ff03d9500c4e9aaa0882a5c6d08ed17f0285e595/scripts/build-lexicon.mjs).

## `forms-stavekontrolden.json` (MPL 1.1)

The contents of this file are subject to the Mozilla Public License Version 1.1
(https://www.mozilla.org/MPL/1.1/, copy in the package at `licences/MPL-1.1.txt`). Software distributed under the License is
distributed on an "AS IS" basis, without warranty of any kind, either express or
implied.

The original code is the Danish Hunspell dictionary 2.8.034 (1 November 2023) by
Stavekontrolden, whose initial developer is Foreningen for frit tilgængelige
sprogværktøjer. Changes by Danskify contributors, December 2026: the suffix rules
were expanded, a few forms were picked for the words in `data.json`, and the
result was written as JSON.

No endorsement by any of these projects is implied.
