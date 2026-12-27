# The rules

This page lists every rule that can change a result. The rules are the same for every website. The code is in [`src/engine.js`](../src/engine.js).

## From a problem to a result

| The worst problem found | Result |
| --- | --- |
| High | **Cooked** |
| Medium | **Toasted** |
| Only notes, or nothing | **Raw** |
| A browser would refuse the cookie | **Not saved** |

## What counts as a login cookie

A cookie is a login cookie if both of these are true:

1. The name looks like one, for example `auth_token` or `sessionid`, or the value is a JWT.
2. The value looks like a secret, which means long and random. A placeholder like `<value>` counts too, so you can hide the real value before you paste.

Some names, such as `PHPSESSID`, are given by the software the website uses. They are often a login, but nobody can tell from the outside. For these, a missing lock is a medium problem.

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
- If a cookie is not on the list, the checker guesses from its name.
- If you paste only a name, a `Cookie` header or a `document.cookie` string, the flags are not there. Then the checker can't tell if a lock is missing.
