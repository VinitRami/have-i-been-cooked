# Changes

## 28 December 2026

- The website has its own error pages now, with the same design, two reading levels and light and dark. A wrong address (404) shows only crumbs and suggests the page you may have wanted. An address that only bots ask for, like `/.env`, shows a locked cookie jar (403). There are also pages for a server error (500), for maintenance (503) and for an answer that takes too long (504). The README says when the host can show each of them.
- Without JavaScript, the labels on the big cookie of the home page are there from the start. Before, they stayed hidden.

## 27 December 2026, fourth version

- The questions about the safety locks are optional now. The result comes without them, they are closed at the start, and every answer can stay at "Not sure". You can also answer only one of them. The checker says which locks it checked and never calls an open one missing.
- "How to use it" is new, under the checker. It has the steps for Windows, Mac, Linux, Chromebook, Android, iPhone and iPad, and it opens with the ones for your device. The pictures are real screenshots with made-up cookies.
- [The guide](https://cooked.vinitrami.co.in/guide.html) is a new page. It explains every column of the cookie table, reads three rows as examples, and has things to try yourself. The technical version also covers the network tab, the terminal and the console.
- You can switch between light and dark in the header now. The button is a cookie: whole, with crumbs around it like a sun, or bitten into a moon.
- The rows that Safari copies are read in the right order. Safari puts Secure before HttpOnly.
- The line about how the pictures were made is gone.

## 27 December 2026, third version

- The form for the safety locks starts without answers. Before, a box that you left empty counted as "this cookie has no lock", so the checker could say "Cooked" about a safe cookie. Now you choose "Tick" or "Empty" for each lock, and the button tells you which answer is missing.
- If you gave only a name, the result has no line about the value.
- The report is here. "View report" next to the result opens it on the same page, and "Download the report" saves it as a PDF. It says what you can do, what the website should change, and everything about each cookie. The values are left out, and the page makes the file on your own device.
- An advertising or analytics cookie with a random value now says "A random ID" instead of "A random secret".
- The photos in the README, and the picture you see when you share the link, show the two report buttons.

## 27 December 2026, second version

- You can now paste a cookie the way you copy it from the F12 table: a name and a value with a space, a tab, a new line or nothing between them, several names at once, or a whole row. Before, the checker said "No cookie found".
- If you paste only the value, the checker tells you that it needs the name.
- A name and a value say nothing about the safety locks, so the checker no longer calls them missing. For a login cookie it shows a small form where you can copy them from the table.
- Cookies that remember your answer to a cookie message, such as `OptanonConsent`, are now described that way. Before, the checker said that they protect the website.
- New names: the cookies of the BBC, Chartbeat and Criteo. [docs/RULES.md](docs/RULES.md) has the sources.
- "Hide the values" works for all these ways of pasting too.

## 27 December 2026, first version

The first version in this repository.

- The cookie checker is on the home page and on its own page. It opens empty.
- Every text is in simple English. The technical version is one switch away.
- The browser extension is marked as coming soon.
- Three cookies in the list showed "undefined" as the time they stay. They now show "Not stated".
- The Copy button sits next to the heading on phones, and the table of dates on the privacy page fits small screens.
- The website is live at [cooked.vinitrami.co.in](https://cooked.vinitrami.co.in/). It runs on Vercel, `vercel.json` has the settings, and the build stops if it does not know the address of the website.
- A cookie button at the bottom right takes you back to the top of the page.
- If a file of the checker does not load, the page says so and shows a button to reload it. Before, the box was there but did nothing.
- Login cookies of well-known websites, such as `xs` from Facebook and `li_at` from LinkedIn, are now shown as login cookies. Before, some were called advertising and some unknown. [docs/RULES.md](docs/RULES.md) has the full table.
- The README has product photos. They use the same cookies as the website and real screens of the checker.
