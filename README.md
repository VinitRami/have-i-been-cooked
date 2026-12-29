<p align="center">
  <a href="https://cooked.vinitrami.co.in/">
    <img src="docs/readme/hero.webp" width="100%" alt="Have I Been Cooked? A free cookie checker. The photo shows a phone with the website open. The result is Cooked, and below it are the buttons View report and Download the report. A burnt chocolate chip cookie leans on the phone.">
  </a>
</p>

<p align="center">
  <b>Paste a cookie, or only its name. You see what it is for, if it is safe and how to fix it.</b><br>
  It is free, it needs no account, and what you type stays in your browser.
</p>

<p align="center">
  <a href="https://github.com/VinitRami/have-i-been-cooked/actions/workflows/tests.yml"><img alt="Tests" src="https://github.com/VinitRami/have-i-been-cooked/actions/workflows/tests.yml/badge.svg"></a>
  <img alt="HTML, CSS and JavaScript, no framework" src="https://img.shields.io/badge/made%20with-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-d6803a">
  <img alt="No cookies and no trackers" src="https://img.shields.io/badge/cookies%20and%20trackers-0-2f6b45">
  <img alt="Browser extension: coming soon" src="https://img.shields.io/badge/extension-coming%20soon-8f5a0b">
  <a href="LICENSE"><img alt="Licence: all rights reserved" src="https://img.shields.io/badge/licence-all%20rights%20reserved-555"></a>
</p>

<p align="center">
  <a href="https://cooked.vinitrami.co.in/"><b>Open the website</b></a> ·
  <a href="#run-it-on-your-computer">Run it yourself</a> ·
  <a href="docs/RULES.md">The rules</a> ·
  <a href="docs/TESTS.md">The tests</a> ·
  <a href="SECURITY.md">Report a security issue</a> ·
  <a href="CHANGELOG.md">Changes</a>
</p>

<br>

<h2 align="center">Most people never see their cookies.</h2>

<p align="center">
  Websites save small files in your browser, called cookies. Some keep you logged in and some track you for ads.
  A few are set up badly and can put your account at risk. The tools that show cookies are made for developers,
  and they give you a long list of names like <code>_ga_X2K9QW</code>. <b>This one tells you what they mean.</b>
</p>

<p align="center">
  <img src="docs/readme/how.webp" width="100%" alt="Paste a cookie. See what it does. The photo shows a laptop with the checker open. A made-up login cookie for example.com is in the box. The result is Cooked, and below it are the buttons View report and Download the report.">
</p>

<div align="center">

| Step | What happens |
| :--- | :--- |
| **1. Paste** | A cookie's name, its name and value, or its whole row from the browser's cookie table. |
| **2. Read** | It splits the line into parts, with the same rules Chrome uses. |
| **3. Check** | It looks at the safety locks and finds the name in a list of 2,287 cookies. |
| **4. Answer** | You get the result, the reason and a fixed line to copy. |
| **5. Keep it** | View the full report, or download it as a PDF. |

</div>

<br>

<p align="center">
  <img src="docs/readme/results.webp" width="100%" alt="Three cookies side by side. Raw: only what it needs. Toasted: ads can track you. Cooked: someone could get in.">
</p>

<div align="center">

| Result | What it means |
| :--- | :--- |
| **Raw** | The website saves only what it needs, like your login or your language. |
| **Toasted** | Your account is fine, but ad companies can recognise you on other websites. |
| **Cooked** | Someone else could get into your account or read your personal details. |

</div>

<p align="center">
  If a browser would refuse the cookie, the result is <i>Not saved</i> and the page says why.<br>
  All the rules are in <a href="docs/RULES.md">docs/RULES.md</a>, and the code that decides is <a href="src/engine.js">src/engine.js</a>.
</p>

<br>

<p align="center">
  <img src="docs/readme/reason.webp" width="100%" alt="What is wrong, and how to fix it. The photo shows a phone up close. The screen says that any code on the page can copy your login, and that you should add the HttpOnly lock.">
</p>

<div align="center">

| Who | What you get |
| :--- | :--- |
| **For everyone** | Every result is in simple words first. It says what the cookie does and what you can do about it. |
| **For people who run a website** | You get the fixed line to copy, and a list of what each part of the cookie means. |
| **For people who want to learn** | [The guide](https://cooked.vinitrami.co.in/guide.html#columns) explains every column of the browser's cookie table, with things to try yourself. |
| **For security people** | Turn on Technical. You see the exact attribute, what it allows and how browsers differ. |
| **On any device** | It works on phones, tablets and computers, in light and dark. [The guide](https://cooked.vinitrami.co.in/guide.html) has the steps for each one. |

</div>

<br>

<p align="center">
  <img src="docs/readme/private.webp" width="100%" alt="Your cookie stays with you. Nothing you type is sent or saved. The photo shows cookies in a closed glass jar.">
</p>

<div align="center">

| When | What happens |
| :--- | :--- |
| **While you type** | The page reads your cookie on your own device. It loads two lists from its own website, and your text is in neither request. |
| **When you close the tab** | Your cookie is gone. It was not sent, saved or put in the page address. |
| **When you copy the result or save the report** | The value of your cookie is left out. The report is a PDF that the page makes on your own device. |
| **After that** | The website keeps two display settings and nothing else. There is no account, no ads, no cookies and no analytics. |

</div>

<p align="center">
  You can check this yourself. Open DevTools, go to Network and type something.<br>
  Please don't paste a real cookie value in an issue here, and never give one to anyone who asks for it.
</p>

<br>

<p align="center">
  <img src="docs/readme/numbers.webp" width="100%" alt="4,985 tests. Same answer as Chrome. The photo shows two stacks of cookies that are the same height, one for Chrome and one for this checker.">
</p>

<div align="center">

| Test | Result |
| :--- | :--- |
| The same made-up cookies in real Chrome and in the checker | 4,985 compared, **0 different answers** |
| Security checks on the built website | 707 of 707 |
| 13 pages on 8 screen sizes, light and dark | 288 page loads, 0 layout or accessibility problems |

</div>

<p align="center">
  <a href="docs/TESTS.md">docs/TESTS.md</a> says what each test does and what I have not tested.
</p>

<br>

<p align="center">
  <img src="docs/readme/next.webp" width="100%" alt="The browser extension is coming soon. The photo shows six raw cookies on a baking tray.">
</p>

<p align="center">
  On the website you paste a cookie yourself. The extension will check a whole website in one click.<br>
  It will come to Chrome, Edge and Brave on a computer first. There is no public download yet.<br>
  If someone offers you one, it is not from me.
</p>

<br>

## Run it on your computer

| | Use it | Run it | Test it |
| --- | --- | --- | --- |
| **What** | The website | The same website on your computer | All the tests |
| **How** | [Open it](https://cooked.vinitrami.co.in/) and paste a cookie | `python3 build.py` | `npm ci`, then `npm test` |
| **Needs** | A browser | Python 3 | Node 22, and Chromium through Playwright |

```bash
git clone https://github.com/VinitRami/have-i-been-cooked && cd have-i-been-cooked
python3 build.py            # src/ -> out/
npm run serve               # http://127.0.0.1:8765
```

There is no server part and no database. `out/` is plain files, so any web host can serve it.

<br>

## Under the hood

<details>
<summary><b>What you can paste</b></summary>
<br>

| You paste | What it does |
| --- | --- |
| A name, like `_ga` | Finds it in the list and says who sets it and why |
| `Set-Cookie: …` | Reads every part, gives the result and writes a fixed line |
| A full response from `curl -I` or DevTools | Checks every cookie in it |
| `Cookie: …` or a `document.cookie` string | Explains each name. These don't show the flags, so it can't check the locks |

It also decodes the value on your device (percent, base64, JSON and JWT) to see if your email address, your phone number or a login token is in it.

</details>

<details>
<summary><b>How the code is laid out</b></summary>
<br>

```
  what you paste
        │
  src/checker.js      the box, the buttons and the page
        │
  src/engine.js       reads the line, decodes the value and applies the rules
        │             no network, no storage
        ├── src/data/cookies.json   2,287 known cookies
        └── src/vendor/tldts.js     which website an address belongs to
        │
  src/cards.js        writes the result in simple words and in technical words
```

| Folder | What is in it |
| --- | --- |
| `src/` | The 8 pages, the 5 error pages, the checker, the styles, the fonts and the pictures |
| `test/` | The tests. [docs/TESTS.md](docs/TESTS.md) says what each one does |
| `art/` | The scripts that made the cookies and the photos on this page, and the script that makes the fonts for the PDF report |
| `docs/` | The rules, the tests and the pictures on this page |
| `licenses/` | The licences of the work by other people |
| `build.py` | Puts the shared header and footer into each page |
| `vercel.json` | The settings for the host: security headers, and which address gets which error page |

There is no framework and nothing to compile. My scripts are not shortened or scrambled, so you can read them. Only tldts in `src/vendor/` is in the short form its authors give out.

</details>

<details>
<summary><b>Put it on a web host</b></summary>
<br>

```bash
python3 build.py https://example.com/
```

This adds the page address, a share picture and a content security policy to every page. The policy allows only the scripts that are in this folder.

On Vercel, import this repository and press **Deploy**. `vercel.json` has the build command, the output folder and the security headers, so leave the settings as they are. Every change on `main` then goes live. After you add your own domain, deploy once more so that the pages use the new address.

</details>

<details>
<summary><b>The error pages</b></summary>
<br>

| Code | Picture | When you see it |
| --- | --- | --- |
| 403 | A locked cookie jar | Addresses that only bots ask for, like `/.env` and `/admin`. The rules are in `vercel.json` |
| 404 | Only crumbs | Any address that doesn't exist. If it looks like a typing mistake, the page suggests the right one |
| 500 | A cookie in three pieces | The host failed |
| 503 | Raw dough on a tray | The website is closed for maintenance |
| 504 | A burnt cookie | The host took too long to answer |

[Open a wrong address](https://cooked.vinitrami.co.in/nothing-here) to see one, or go to `/403`, `/500`, `/503` or `/504`.

Vercel shows the 403 and 404 pages on every plan. Some addresses, like `/wp-admin`, it blocks before these rules are read, and then you see its own short text. It shows your own page for its server errors only on [the Enterprise plan](https://vercel.com/docs/custom-error-pages), so on other plans 500 and 504 open only at their own address. You can turn 503 on yourself. To close the website for a while, add this line to `routes` in `vercel.json`, after the lines with `continue`. The pages then answer with 503, and the styles and pictures still load:

```json
{ "src": "/(?:[^.]*|.*\\.html)", "status": 503, "dest": "/503.html", "headers": { "Retry-After": "600" } },
```

</details>

<br>

## Tests

```bash
npm ci && npx playwright install chromium     # once
npm test                # 97 tests of the rules, with random input
npm run test:chrome     # gives the same cookies to real Chrome and to the checker
npm run test:html       # valid HTML
npm run serve &         # the next one needs the website running
npm run test:site       # what people do, hostile input, security, 8 screen sizes
```

These run on every change. I also ran the website in Firefox 153 and in WebKitGTK 2.52, the engine family that Safari uses. I checked the live website by hand on a real Android phone. I have not tested it on a real iPhone, Windows or macOS. [docs/TESTS.md](docs/TESTS.md) has the numbers and the limits.

## What a result means

A result is only guidance, based on what a cookie shows. It is not a security audit. A website can be raw here and still have problems that a browser can't see, such as on its servers. The checker can also be wrong, because it has to guess when a cookie is not on the list. If you think a result is wrong, please [tell me](https://github.com/VinitRami/have-i-been-cooked/issues/new/choose).

## What comes next

- [x] The cookie checker, in simple words and technical words
- [x] A fixed line to copy
- [ ] The browser extension for Chrome, Edge and Brave
- [ ] A contact form that sends the message itself. Now it opens your email app
- [ ] The website in Hindi
- [ ] The extension for Firefox

## Help and ideas

Wrong results, cookies that are missing from the list and bugs are all useful to me. [CONTRIBUTING.md](CONTRIBUTING.md) says how to send them.

## Licence and credits

© 2026 Vinit Rami. All rights reserved for the text, design and images. You can read the code here and check that it does what I say. Please ask me before you use it in your own work. The browser extension's code will be under the MIT licence when it is out. [LICENSE](LICENSE) has the details.

This project uses the [Open Cookie Database](https://github.com/jkwakman/Open-Cookie-Database) (Apache-2.0), [tldts](https://github.com/remusao/tldts) (MIT), and the fonts Archivo and IBM Plex Mono (OFL 1.1). Thank you to everyone who made them. Their licences are in [licenses/](licenses/).

<br>

<p align="center">
  Made by <a href="https://www.vinitrami.co.in/">Vinit Rami</a>, cybersecurity analyst.<br>
  Also by me: <a href="https://github.com/vinitrami-Soc/intelpulse">IntelPulse</a>, <a href="https://phishhawk.vinitrami.co.in">PhishHawk</a> and <a href="https://linkeye.vinitrami.co.in">LinkEye</a>.<br>
  <sub>Every cookie in the pictures is made up. This project is not affiliated with Google, Microsoft or Brave.</sub>
</p>
