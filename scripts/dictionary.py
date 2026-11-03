"""
Looks the passages' words up in WordNet, for the dictionary a player opens by holding a word.

    python scripts/dictionary.py <words.json> <out.json>

words.json lists the passages' words, lower case, each with whether it's only ever written as a name
(capitalised mid-sentence). out.json gets, for each word with an entry, its headword (the form
WordNet lists: "sneered" is under "sneer") and a few senses, each with its part of speech. Words
WordNet lacks, and the little words every sentence uses, get nothing. Also writes each word's Zipf
frequency (wordfreq), so the build can list the rarer ones for a hand-written note.
"""

import json
import re
import sys

from nltk.corpus import stopwords
from nltk.corpus import wordnet as wn
from wordfreq import zipf_frequency

POS = {"n": "noun", "v": "verb", "a": "adjective", "s": "adjective", "r": "adverb"}
SENSES = 3  # in all
PER_POS = 2

LITTLE = (set(stopwords.words("english")) - {"won"}) | {"mr", "mrs", "miss", "sir", "ma", "o", "oh", "ah"}

# Senses a family game shouldn't show: WordNet's slang and worse ("tarts", "huffed").
UNFIT = re.compile(
    r"sex|prostitut|recreational drug|illegal drug|obscen|genital|penis|vagin|testic|buttock|whore|copulat|vulgar|slang|"
    r"offensive|disparaging|derogatory|ethnic slur|fleshy part of the human body",
    re.I,
)


def lemma_count(synset, base):
    return sum(l.count() for l in synset.lemmas() if l.name().lower() == base)


def clean(gloss):
    # WordNet folds a quotation's remains into some glosses: "...proportion; ; ; ; - Thackeray".
    cut = re.split(r'\s*;\s*(?:;|-\s)|\s*;?\s*["`]|\s*;?\s*--', gloss)[0]
    if cut.count("(") > cut.count(")"):
        cut = cut[: cut.rindex("(")]
    cut = cut.strip(" ;,:")
    if cut != gloss.strip() and re.search(r"\b(for|of|to|as|or|and|the|a|an|with)$", cut):
        return ""  # "euphemisms for", once its quoted example is gone
    if UNFIT.search(cut):
        return ""
    return cut if re.search(r"[a-z]{3}", cut) else ""


def ranked(synsets):
    """Everyday senses before a specialist's (baseball's glove, chemistry's chain), keeping WordNet's order otherwise."""
    usage = lambda s: any(d.name().split(".")[0] in ("slang", "vulgarism", "obscenity", "ethnic_slur") for d in s.usage_domains())
    kept = [s for s in synsets if not usage(s)]
    return sorted(kept, key=lambda s: 1 if s.topic_domains() else 0)


def entry(word, proper):
    if word in LITTLE or len(word) < 2 or word.isdigit():
        return None
    # Every reading of the word: "found" is find's past, or found itself (a city, say); "felt" is
    # feel's, or the cloth. The commonest reading leads, weighed by how often each sense turns up in
    # WordNet's tagged texts. People and places named in WordNet (Moody, the tennis player) only
    # for a word the passages write as a name.
    readings = []
    for pos in "nvar":
        for base in dict.fromkeys(wn._morphy(word, pos)):
            synsets = [s for s in wn.synsets(base, pos) if s.pos() == pos or (pos == "a" and s.pos() == "s")]
            if not proper:
                synsets = [s for s in synsets if not s.instance_hypernyms()]
            synsets = ranked(synsets)
            if synsets:
                weight = sum(lemma_count(s, base) for s in synsets) + (0.5 if base == word else 0)
                readings.append((weight, pos, base, synsets))
    if not readings:
        return None
    readings.sort(key=lambda r: -r[0])
    head = readings[0][2]
    senses = []
    for weight, pos, base, synsets in readings:
        if senses and weight < 2:
            continue  # a rare reading, after a common one
        seen = set()
        taken = 0
        for s in synsets:
            gloss = clean(s.definition())
            if not gloss or gloss in seen:
                continue
            seen.add(gloss)
            senses.append([POS[pos], gloss] if base == head else [POS[pos], gloss, base.replace("_", " ")])
            taken += 1
            if taken >= PER_POS or len(senses) >= SENSES:
                break
        if len(senses) >= SENSES:
            break
    return {"head": head.replace("_", " "), "senses": senses} if senses else None


def main():
    words = json.load(open(sys.argv[1], encoding="utf-8"))
    out = {}
    for w in words:
        e = entry(w["word"], w["proper"])
        out[w["word"]] = {"zipf": zipf_frequency(w["word"], "en"), **({"entry": e} if e else {})}
    json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)


if __name__ == "__main__":
    main()
