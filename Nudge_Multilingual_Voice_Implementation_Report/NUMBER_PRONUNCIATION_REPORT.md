# Number, Date, and Time Pronunciation Report

**Module:** `src/lib/multilingual/speech-formatter.ts` (`formatTextForSpeech`, `localizeClockTime`, `localizeNumber`)

## Examples Verified

| Language | Input | Spoken Output Behavior |
| --- | --- | --- |
| Marathi (`mr-IN`) | `aaj ratri 10 vajta valo khelaychi aahe` | `दहा वाजता` + `Valorant` preserved |
| Minglish (`minglish`) | `aaj ratri 10pm valo khelaycha aahe` | `daha vajta` + `Valorant` preserved |
| Hindi (`hi-IN`) | `kal subah 11 baje groceries lana hai` | `ग्यारह बजे` |
| Hinglish (`hinglish`) | `kal subah 11am groceries lana hai` | `gyarah baje` |
| English (`en-IN`) | `Buy milk at 5 PM and pay 1,500 rupees for 25 tasks` | `five PM`, `one thousand five hundred rupees`, `twenty-five tasks` |
| Half-hour times | `11:30 AM` | `eleven thirty AM` (`en-IN`), `साडे अकरा वाजता` (`mr-IN`), `साढ़े ग्यारह बजे` (`hi-IN`) |

## Test Verification

- Verified in `tests/unit/speech-formatter.test.ts` (`5/5` tests passing).
