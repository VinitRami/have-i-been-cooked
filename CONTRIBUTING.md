# How to help

You don't need to write code to help. A wrong result or a cookie that is missing from the list is already useful.

## Before you write

- **Never paste a real cookie value** in an issue, a pull request or a test. Anyone who reads it could use your account. Change the value to something made up, like `auth_token=8f3kQ9zL2mN7pR4tV6xY1b`, and use `example.com` as the website.
- For a security problem, please read [SECURITY.md](SECURITY.md) first.

## If you change the code

```bash
npm ci && npx playwright install chromium
python3 build.py && npm test
```

- If you change a rule in `src/engine.js`, add a test to `test/engine.test.cjs` that fails without your change. Add one more for a cookie that the rule must leave alone.
- If you change how a line is read, run `npm run test:chrome`. Real Chrome and the checker must give the same answer.
- If you change a page, run `npm run serve` and then `npm run test:site`.
- Write every new text twice: once in simple words and once in technical words. The simple one should make sense to a person who has never heard of cookies.
- Add a line to [CHANGELOG.md](CHANGELOG.md).

The website has no framework, no analytics and no code from other websites, and I want to keep it like that.

By sending a pull request, you agree that I can use your change in this project. The [licence](LICENSE) explains what you can do with the rest of the code.

Please be kind to other people here. The [code of conduct](CODE_OF_CONDUCT.md) is short.
