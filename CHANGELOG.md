# Changes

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
