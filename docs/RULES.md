# The rules

This page lists every rule that can change a result. The rules are the same for every website. The code is in [`src/engine.js`](../src/engine.js).

## From a problem to a result

| The worst problem found | Result |
| --- | --- |
| High | **Cooked** |
| Medium | **Toasted** |
| Only notes, or nothing | **Raw** |
| A browser would refuse the cookie | **Not saved** |

## What you can paste

| You paste | What the checker does |
| --- | --- |
| A name | It says what the cookie is for |
| A name and a value | The same, and it also looks at the value. A space, a new line, a tab, `:`, `,` or `=` can be between them |
| The value right behind the name, with nothing between them | It finds the place where the value starts, if the name is known or the value has a well-known start such as `eyJ` or `GA1.` |
| Only a value | It asks for the name |
| Several names or pairs | One result for each cookie |
| A row of the cookie table in DevTools | The full check |
| A `Set-Cookie` line or a full response | The full check |
| A `Cookie` header or `document.cookie` | It looks at the names and the values |
| A file with all your cookies | It stops and warns you. It doesn't read the file |

In Chrome, Ctrl+C on a selected row of the cookie table copies nothing. You can copy one cell after a double-click, or drag the mouse over a row and copy that. The copied row can stop in the middle of the last column, so `No` counts as `None`, `La` as `Lax` and `S` as `Strict`.

If the text has no locks in it, the checker doesn't call them missing. For a login cookie you can add three columns by hand: `HttpOnly`, `Secure` and `SameSite`. This is optional, and the result comes without it. Every answer starts at "Not sure", and one answer is enough. The checker says which locks it checked, and says nothing about the others.

## What counts as a login cookie

A cookie is a login cookie if both of these are true:

1. The name looks like one, for example `auth_token` or `sessionid`, or the value is a JWT.
2. The value looks like a secret, which means long and random. A placeholder like `<value>` counts too, so you can hide the real value before you paste.

Some names, such as `PHPSESSID`, are given by the software the website uses. They are often a login, but nobody can tell from the outside. For these, a missing lock is a medium problem.

## Login cookies of websites I know

A name such as `xs` doesn't look like a login, and the public list calls it marketing. So the checker has its own small table for the login cookies of well-known websites. The table is `LOGINS` in `src/engine.js`.

| Website | Opens the account | Works only together with others |
|---|---|---|
| Facebook | `xs`, `m_user` | `c_user` |
| Instagram | `sessionid` | `ds_user_id` |
| TikTok | `sessionid`, `sessionid_ss`, `sid_tt`, `sid_guard` | `uid_tt` |
| Google, YouTube | `__Secure-1PSID`, `__Secure-3PSID`, `LSID`, `__Host-1PLSID`, `__Host-3PLSID` | `SID`, `HSID`, `SSID`, `APISID`, `SAPISID`, `__Secure-1PAPISID`, `__Secure-3PAPISID`, `__Secure-1PSIDTS`, `__Secure-3PSIDTS` |
| LinkedIn | `li_at`, `li_a` | `liap` |
| X | `auth_token` | `ct0` |
| Microsoft | `ESTSAUTH`, `ESTSAUTHPERSISTENT`, `MSPAuth`, `WLSSC` | `ESTSAUTHLIGHT` |
| GitHub | `user_session`, `__Host-user_session_same_site` | |
| Netflix | `NetflixId` | `SecureNetflixId` |
| Spotify | `sp_dc` | `sp_key` |
| Shopee | `SPC_EC`, `SPC_ST` | `SPC_U` |
| Slack | `d` | |
| BBC | `ckns_atkn` | `ckns_id`, `ckns_idtkn` |
| Roblox | `.ROBLOSECURITY` | |

- The name counts only on the website's own domain. A cookie called `xs` on another website is not a Facebook login.
- If you type only a name, the checker says which website it belongs to. If other websites use the same name, it says that too.
- A cookie in the last column gets no warning for a missing `HttpOnly`. Some websites let their own scripts read it on purpose.
- A value shorter than 10 characters, such as `deleted`, is not a login.

Not every website writes down what its cookies do. The rows for [Google](https://policies.google.com/technologies/cookies) (also [Chromium's code](https://github.com/chromium/chromium/blob/main/google_apis/gaia/oauth_multilogin_result_unittest.cc)), [Microsoft](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-authentication-web-browser-cookies), [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-cookies), [Netflix](https://github.com/Netflix/msl/wiki/Netflix-ID-Cookies-User-Authentication), [Facebook](https://www.facebook.com/policies/cookies) and [Roblox](https://devforum.roblox.com/t/introducing-account-session-protection/2668306) use what the companies say themselves. For the BBC, `ckns_id` is in [the BBC's own code](https://github.com/bbc/simorgh/blob/latest/src/app/lib/uasApi/tokenRefresh/tokenManager.ts). The other two are in a list from the BBC that people [quoted in 2018](https://uk.tech.digital-tv.narkive.com/xRFRmljQ/bbc-cookie-clutter). The others come from the public list and from developers who work with these websites. Which column a cookie is in is my own reading of these sources.

## Cookies that are not on the public list

The public list doesn't have these names, so the checker has them in a second small table. It is `MORE` in `src/engine.js`.

| Cookie | Company | What it does | Source |
| --- | --- | --- | --- |
| `_cb`, `_chartbeat2`, `_cb_svref` | Chartbeat | Counts visits | [Chartbeat](https://help.chartbeat.com/hc/en-us/articles/360044659014-Chartbeat-Cookies) |
| `cto_bundle`, `cto_bidid` | Criteo | Holds an ID for ads | [Criteo's code in Prebid.js](https://github.com/prebid/Prebid.js/blob/master/modules/criteoIdSystem.js) |
| `ckns_mvt` | BBC | Puts you in a test group for new versions of a page | [BBC's code](https://github.com/bbc/simorgh/tree/latest/src/app/lib/utilities/getOrCreateCknsMvtCookie) |
| `ckns_sylphid` | BBC | An ID that the BBC gives to Chartbeat | [BBC's code](https://github.com/bbc/simorgh/blob/latest/src/app/components/ChartbeatAnalytics/utils/index.ts) |
| `ckns_policy`, `ckns_explicit`, `ckns_privacy` | BBC | Remember your answer to the cookie message | [BBC's code](https://github.com/bbc/simorgh/tree/latest/src/app/legacy/containers/ConsentBanner/useConsentBanners) |

## Your answer to a cookie message

Some cookies remember what you chose when a website asked about cookies, for example `OptanonConsent`, `euconsent-v2` and `CookieConsent`. The checker knows them by their name and says that they remember your choice. They are not a login, and they don't track you.

## High and medium

| Problem | When | Level |
| --- | --- | --- |
| Scripts can read a login cookie | `HttpOnly` is missing | High. Medium for names like `PHPSESSID` |
| A login cookie can be sent without protection | `Secure` is missing on an https website | High. Medium for names like `PHPSESSID` |
| A login cookie on a website without https | The address you gave starts with `http://` | High |
| An email address or phone number in the cookie | The value can be read, also after decoding | High. Medium if the cookie has `HttpOnly` |
| An ad company can recognise you on other websites | The list says it is a marketing cookie and it has no `Partitioned` | Medium |
| Other websites can use a login in the background | `SameSite=None` on a login cookie | Medium |

## Notes

These don't change the result.

| Note | When |
| --- | --- |
| It counts your visits | The list says it is for analytics |
| A login token has your details in it | A JWT with details that identify you |
| Every part of the website gets the login | A login cookie with `Domain` |
| You stay logged in for a long time | A login cookie that stays for more than 90 days |
| Not every browser protects this cookie | A login cookie without `SameSite`. Chrome, Edge and Brave treat it as `Lax`. Firefox and Safari don't |
| It asks to stay too long | More than 400 days, the most that Chrome and Firefox allow |

## When a browser refuses a cookie

The checker reads a line in the same way as Chrome. It says "Not saved" for example when a `__Host-` cookie has a `Domain`, when `SameSite=None` or `Partitioned` has no `Secure`, when the name and value are longer than 4,096 bytes, or when the cookie is for another website.

## Where it can be wrong

- It sees only what you paste. It can't see the server, the other cookies of the website, or tokens in memory.
- A long random value that is not a secret can look like one.
- A very long random name can look like a value. Then the checker asks for the name.
- If you copy the locks by hand, the result is only as good as your copy.
- If a cookie is not on the list, the checker guesses from its name.
- The table of login cookies has only some well-known websites, and a website can change its cookies at any time.
- If you paste only a name, a name and a value, a `Cookie` header or a `document.cookie` string, the flags are not there. Then the checker can't tell if a lock is missing.
