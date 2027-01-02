# The lessons, as plain text

Everything the app teaches is written here, in ordinary text files. `tools/build.py` checks them and turns them into the files in `data/`. Edit here, never in `data/`.

## The one rule

**One line is one meaning in all eight languages**, always in this order:

```
English | Russian | Spanish | French | German | Chinese | Arabic | Portuguese || Arabic in Latin letters
```

That is why every language can be learned from every other one. The part after `||` is needed at levels A1 and A2, and for songs, poems and proverbs that are originally Arabic.

- Lines that start with `#` are notes. Empty lines don't matter.
- English is British. Spanish is the Spanish of Spain. Portuguese is Brazilian.
- The app speaks to the learner politely in Russian and French, and informally in Spanish and German.
- Words in round brackets explain something: `the bank (money)`. They are shown, but not spoken.

## What is where

| File | What it holds |
|---|---|
| `course/A1.txt` … `C2.txt` | The units: words, conversations, stories |
| `words/` | More words by theme, words that belong together, small words |
| `verbs/A1.txt` … `C2.txt` | The verbs, each with an example to build sentences from |
| `grammar/<language>.txt` | The rules of one language, explained in the other seven |
| `sounds/<language>.txt` | Sounds and writing of one language, explained in the other seven |
| `roles/` | Conversations where the learner picks the answer |
| `writing.txt` | One writing task for the end of every unit |
| `library/` | Tales, songs, poems, proverbs, tongue twisters |
| `ui.txt` | The texts on buttons and screens |
| `terms.txt` | Short grammar words used in tables ("one", "several", "now", "before") |

## The course

```
== a1u1 | Hello! | Привет! | …            a unit and its title
goal | I can greet people … | …           what the learner can do afterwards
@ deck a1-greet                           a lesson: deck, dialogue, story, culture
t | Say hello | …                         its title
w Good morning! | …                       a word or short phrase to learn
s I am from Kenya. | …                    a sentence
r A | Waiter | …                          who speaks in a dialogue
d A Good morning! | …                     what they say
q + The shop is open. | …                 a statement about the text that is true (q - = not true)
p Practice makes perfect. | …             a saying, with m = its meaning
f … / i …                                 how to say it formally / casually
```

`@ bank <id>` holds extra sentences that only appear in exercises and as examples.

## Words

```
== family A1 | Family | …                 a theme and its usual level
+ mother father sister                    words of the course that belong here too
n the family | семья | la familia | …     a new word
n A2 the twins | …                        a new word of another level
```

The first letter says what it is: `n` noun, `a` adjective, `d` adverb, `v` verb, `m` number, `i` exclamation, `e` phrase, `P` pronoun, `r` preposition, `c` conjunction, `q` question word, `t` article, `x` particle, `N` name, `w` = let the builder decide.

- English nouns take "the" when they can be counted. Spanish, French, German and Portuguese nouns take their article, because that shows the gender. Arabic nouns take ال.
- Several forms in one cell are separated by ", ".
- `chunks.txt` holds words that belong together. After ` ~` stands what sounds wrong: `A1 to take a photo ~to make a photo/to do a photo | …`
- `forms.txt` holds more base forms that lead to an entry. They are never shown. They only help to find the right entry when somebody taps a word. `=word` is another form of the same word (went for go). `?word` counts only when at least three languages have this entry in the sentence.
- `zh.txt` lists Chinese words that must not be cut into single characters.
- Names have a row too (`N`, at the end of `small.txt`), so that a tap on Кёльн shows Cologne. A name without a row is treated like an ordinary word.
- A word that is made of others needs no row when its parts have one: `Freitagabend`, `vingt-cinq`, `dámelo` and `二十五` are explained by their parts.

## Verbs

```
a | buy :: a new car | покупать/купить :: новую машину | comprar :: un coche nuevo | …
```

Left of `::` stands the verb, right of it what follows in the example. From this the app builds sentences in every tense, with yes, no and question. The engine in `js/verbs/` knows the rules and the exceptions, so a line needs no tables. After a change run `python3 tools/verbs.py`.

The first letters say what kind of verb it is: `a` action, `s` state, `m` modal, `v` motion, `w` weather, `x` happens in one moment, `e` a state that still takes the "-ing" form, `h` people can do it although the subject is given, `g` several people do it together, `z` nobody is ever told to do it. If the verb can be passive, a `P` follows after a blank: `a P | open :: the door | …`.

A line that starts with `!` belongs to the verb above it and gives the example for commands: `! have | patience>fear | …`. Left of `>` stands what follows after yes, right of it what follows after no.

`about/<language>.txt` says what each tense is for, `about/why.txt` why some verbs need another case or another helper.

Signs inside a cell:

| Sign | Meaning |
|---|---|
| `verb (note)` | a note that is shown, for example which meaning |
| `<verb` | the person stands in the dative: me gusta, мне нравится |
| `<<verb` | the person stands in the accusative |
| `^the film^ …` | the subject is always this |
| `{a\|b\|c}` | masculine, feminine, plural |
| `~f ~m ~n ~p` | gender, where the article doesn't show it |
| `=latin` | how the Arabic is read |
| `говорить/сказать` | Russian: the two aspects |
| `说\|话` | Chinese: a verb that can be split |

## Grammar

```
== gender A1 | Two kinds of nouns | …     a point and its level
own …                                     its title in the language itself
r The rule in one or two sentences | …    "-" in the language's own column
b More about it | …                       as often as needed
T {person} | ser                          a table: the head …
- {1s} | *soy*                            … and its rows
! la problema > el problema               a typical mistake > how it is right
? [el|la|un|una] NOUN                     which sentences of the course show this rule
g el|la                                   words to choose from in the exercise
x I am a doctor. | …                      an example of its own
```

Words that the dictionary has in one piece count as one word here, too: `peut-être`, `что-нибудь`.

In tables `{name}` is a word from `terms.txt` or from the dictionary (`{w:house}`), `*…*` is a form that can be heard, and a cell that starts with `~` is not read aloud.

### The `?` lines

They tell the app where a rule is at work. From them come the examples, the exercises and the answer to "Why is it like this?". One sign stands for one word:

| Sign | Fits |
|---|---|
| `el\|la` | one of these words |
| `=ser` | any form of this word |
| `NOUN` `VERB` `ADJ` `ADV` `PRON` `DET` `PREP` `CONJ` `NUM` `NAME` `PART` `QW` | this kind of word |
| `Case=Dat` | a word with this feature |
| `~pret.1s` `~pret.*` | a verb form, for one person or for all |
| `@S` | the part it plays: `S` who, `V` verb, `O` whom or what, `R` to whom, `C` what somebody is |
| `*ing` `un*` | an ending, a beginning |
| `^` `$` | the start, the end of a sentence |
| `_` | any word |
| `!x\|y` | none of these |
| `a&b` | both at once |
| `..` | up to seven words in between, but no comma |
| `[ … ]` | the part that is marked in the example |

## Sounds

```
== vowels | Five vowels, that's all | …
r / b                                     rule and explanation, as in grammar
l a | a | house                           a letter | its sound | a word of the dictionary as an example
h One vowel, another word | …             a small heading
s The flat is small. | …                  a sentence to hear
m Are you coming? | … ~ 2 2 3 4           a sentence with its melody, 1 low to 4 high
T / -                                     a table, as in grammar
```

`*بيت=bayt*` or `*得=de*` says how something is read where the machine would get it wrong.

## How things are read

The builder writes the pronunciation itself. Where it is wrong, correct it here:

| File | What it corrects |
|---|---|
| `tools/say.txt` | the phonetic spelling of English, Spanish, French, German and Portuguese words: `de Hotel = /hoˈtɛl/` |
| `tools/stress-ru.txt` | the stress of Russian words, also for one context only: `*` any word, `^` the start, `$` the end, `-word` no stress |
| `tools/pron.py` | Chinese characters with more than one reading, and Chinese names |

A stress mark in a Russian text (`замо́к`) always wins. Arabic up to A2, and Arabic originals at every level, are spelled in Latin letters by hand after `||`.

## Conversations with choices

```
== cafe A1 a1u7 | Order in a café | …     name, level, unit, title
goal | …                                  what the learner should manage
who | Waiter | …                          who the other person is
1 Good morning! What would you like? | …  a step
+ A coffee, please. | … > 2               the best answer > the next step
~ Coffee. | … > 2 : Clear, but short. | … an acceptable answer, with a remark
- See you tomorrow! | … > 1 : …           a poor answer, with a remark
```

A step without answers ends the conversation. A step whose name starts with `x` is a bad ending.

## Writing tasks

`== a1u1 3` is the unit and how many sentences are asked for. `p` is the task, `h` a useful phrase, `m` a sentence of the model answer.

## Library

```
== turnip A1 tale | The Enormous Turnip | …
== kalinka B1 song ru | …                 with a language: only people who learn Russian see it
about | …                                 a word about it, in the learner's own language
by …                                      author and year, shown to everybody
bpm 116                                   the speed of the melody
l A line | …                              one line (Chinese originals: 白日|依|山|尽=jìn，)
~ G4 1 A4 1 B4 .5 - .5                    its melody: note and length in beats, "-" is a rest
--                                        a new verse or paragraph
```

The kinds are `tale`, `song`, `poem`, `proverbs` and `twister`. Only traditional songs and texts whose authors died long ago belong here. In songs, poems and proverbs the column of the original language is the original, the others are our own translations.

## Build

```bash
python3 tools/build.py
```

It names every line with a missing column, every unknown word and every rule without examples. New sentences also need the grammar analysis once (see the top of `tools/parse.py`):

```bash
python3 tools/parse.py
```

```bash
python3 tools/build.py
```
