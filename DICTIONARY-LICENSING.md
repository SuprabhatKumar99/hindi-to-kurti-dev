# Release 1.2 language assets

The original Hindi Hunspell files in data/hi_IN.dic and data/hi_IN.aff came from https://github.com/LibreOffice/dictionaries/tree/master/hi_IN . See data/Copyright, data/COPYING and data/README_hi_IN.txt for GPL-2.0-or-later terms and authorship. The affix file also credits ShreeDevi Kumar. public/words.txt is the normalized and expanded word list derived from these files, distributed under the same terms. Source files and the generation script are included.

The training and test sentences are from contributors to Tatoeba, https://tatoeba.org, released under CC BY 2.0 FR https://creativecommons.org/licenses/by/2.0/fr/. Source export https://downloads.tatoeba.org/exports/per_language/hin/hin_sentences_detailed.tsv.bz2 . Citation guidance https://en.wiki.tatoeba.org/articles/show/faq . Each row of data/train-credits.tsv or data/test-credits.tsv identifies the corresponding text line by sentence ID and author. View a sentence at https://tatoeba.org/en/sentences/show/ID using that ID.

The release filters for attributed Hindi entries, deduplicates exact strings, shuffles with Python Random seed 71 and selects the first 1,600 for testing. scripts/train.py builds public/grams.json from the remaining training sentences by Unicode normalization, token filtering and counting contiguous one-, two- and three-word sequences. Keep attribution and the licence URL with redistributions. The earlier HDTB corpus and its model are excluded. This file is an inventory of the included data, not a legal clearance of the product.

## Version 1.7

public/english.txt is a sorted, deduplicated list of 2–30 character lowercase ASCII entries from an-array-of-english-words 2.0.0 (https://www.npmjs.com/package/an-array-of-english-words), derived from the Letterpress word list. The package MIT notice is in public/notices/english.txt.

public/roman.txt is an index derived from the Hindi list described above, under the same GPL-2.0-or-later terms. Run python scripts/roman-index.py from the repository root whenever public/words.txt changes. Each row pairs a Latin lookup key with the zero-based line number of a Hindi entry. Ship both files together.

## Version 1.8 — Hindi word formation

- Roark, Brian, Lawrence Wolf-Sonkin, Christo Kirov, Sabrina J. Mielke, Cibu Johny, Işin Demirşahin and Keith Hall (2020). Processing South Asian Languages Written in the Latin Script: the Dakshina Dataset. https://aclanthology.org/2020.lrec-1.294/
- Google Research Dakshina v1.0, https://github.com/google-research-datasets/dakshina . Source archive https://storage.googleapis.com/gresearch/dakshina/dakshina_dataset_v1.0.tar . Original Hindi train and test TSV files under data/dakshina and adapted attested.txt index are distributed under CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ . See public/notices/dakshina.txt. Only the training split is indexed. Changes include filtering, combining alternate spellings, weighting by annotation count and compressing by prefix.
- The separate native.txt index uses the existing expanded Hindi dictionary under its original GPL-2.0-or-later terms and orders options using the existing Tatoeba unigram counts. See Hindi source files, scripts and credits above. Rebuild both indexes using python scripts/word-forms.py. Neither training nor Python is needed on the deployed site.

## 2.0 local character model

HindiType uses the Dakshina Dataset v1.0 by Google Research, Hindi romanization lexicon.
Source https://github.com/google-research-datasets/dakshina
https://storage.googleapis.com/gresearch/dakshina/dakshina_dataset_v1.0.tar
See Roark et al. (2020), Processing South Asian Languages Written in the Latin Script.
The original lexicons and the adapted Hindi spelling index are licensed CC BY-SA 4.0.
https://creativecommons.org/licenses/by-sa/4.0/
Changes include filtering, combining romanization variants, ranking by counts, grouping by prefix and compressing. No endorsement is implied.
The 2.0 character model is adapted from the Hindi training lexicon using learned sequence alignments and contextual frequency counts. The model is distributed under CC BY-SA 4.0.
The transformation is implemented in scripts/train-local.py.
