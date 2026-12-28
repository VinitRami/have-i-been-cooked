# The tests

These are the results for the version of 28 December 2026.

| Test | What it does | Result |
| --- | --- | --- |
| `test/engine.test.cjs` | Examples of every rule, and statements that must be true for any text, tried 20,000 times each with random input | 97 of 97 |
| `test/chrome-diff.cjs 5000 27` | Makes up 5,000 `Set-Cookie` lines, many of them broken on purpose. Real Chromium 159 and the checker get the same bytes. Then it compares what each of them saved | 4,985 compared, 0 different answers. 15 cookies expired too fast to compare |
| `test/mutate.cjs` | Breaks the rules in 514 small ways, one at a time, and runs the tests again. A good test must notice | 452 noticed (88%) |
| `test/ui.cjs` | Uses the website like a person: types, pastes in many forms, copies, uses only the keyboard, goes offline, loses a file of the checker, opens the report and downloads it. It reads every line of the PDF back and looks for cookie values in it. It opens the steps for every device, answers the questions about the locks in different ways, and checks that the guide and the checker say the same. It also pastes hostile text | 857 of 857 |
| `test/safe.cjs` | Runs the website under strict security headers. Looks for code from other websites, for typed text that leaves the page, and for links that don't work | 707 of 707 |
| `test/errors.cjs` | Asks for good, wrong and closed addresses with the rules from `vercel.json`, and checks the code, the page and the security headers. It opens every error page, also three folders down and without JavaScript, follows its links, and types addresses with a mistake in them to see which page is suggested | 378 of 378 |
| `test/audit.cjs` | Opens the 8 pages and the 5 error pages on 8 screen sizes, in light and dark. Two of the pages are also opened full of results, one with names and values copied by hand, one with the report open, and the guide with all its answers open. It checks the layout, and runs axe for accessibility | 288 page loads, 0 problems |
| `html-validate` | Checks that the HTML is valid | No errors |
| `test/cross.cjs` | The website in Firefox 153 and in WebKitGTK 2.52 | 182 of 182 in each |
| `test/slow.cjs` | A phone on slow 4G | First text after 1.8 seconds at most, the largest part after 2.6 seconds at most |
| `test/claims.cjs` | Tries what the website says about browsers in real browsers | It prints what each browser did, for a person to read |

The first eight also run on GitHub for every change, except `mutate.cjs`. There, `chrome-diff.cjs` runs with 1,500 lines.

## The limits

- `chrome-diff.cjs` makes up its own lines. It can only find a mistake in something it thinks of.
- 62 of the 514 small changes were not noticed. Some of them change nothing that a person could see, and some are places where a test is missing.
- axe finds only a part of all accessibility problems. Nobody who uses a screen reader has tested the website yet.
- WebKitGTK is Safari's engine on Linux. It is not Safari.

## Checked by hand

The live website on a real Android phone, after the fourth version of 27 December 2026. This was a quick check by one person, and it doesn't replace the tests above.

## Not tested

A real iPhone, Safari, Edge, Brave, Windows and macOS.

If you try the website on one of these and something looks wrong, please [tell me](https://github.com/VinitRami/have-i-been-cooked/issues/new/choose).

## Firefox and WebKit

`test/cross.cjs` needs a WebDriver program for each browser. `GECKODRIVER` and `FIREFOX` can hold the paths to the two Firefox programs. WebKit needs `webkit2gtk-driver` and `xvfb`, which are packages for Debian and Ubuntu.

```bash
npm run serve &
node test/cross.cjs firefox
node test/cross.cjs webkit
```
