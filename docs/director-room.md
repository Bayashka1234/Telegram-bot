# Director’s Room

The existing chat stays at `/`. Public pages are `/manifesto.html` and the
login shell `/director.html`. Neither HTML file includes private content.
The server-only `POST /api/director` returns the configured treatment only
after checking a separate bearer access code. It grants no CORS access.

## Owner setup

In the Vercel project’s Environment Variables page, set these **Secret**
variables for the intended environment. Do not paste either value into
GitHub, chat, source files or a URL:

- `DIRECTOR_ACCESS_TOKEN`: a unique password-manager-generated random token,
  32–256 ASCII characters, not the existing chat code or an API key.
- `DIRECTOR_TREATMENT_TEXT`: the full treatment and storyboard as plain text.
  Keep it out of this repository, which may be public. Markdown is displayed
  literally as text, never rendered as executable HTML.

Deploy after setting the variables. Missing configuration returns 503 and
never reveals a sample treatment. Check the public pages, incorrect-code
rejection and a valid login on the intended deployment before release.
The login shell is intentionally public; the protected content is not.

## Security boundaries

This is shared-code access, not named user accounts. Anyone given the code
can retrieve and copy the treatment. Use a distinct token per environment.
Rotate it to revoke future access. Content already received cannot be revoked.
No cookie, local storage, session storage or persistent client credential is
created. Reloading, locking, hiding or leaving the page clears the UI copy;
this is not DRM and cannot remove copies from a recipient’s device.

The endpoint sends no-store and noindex headers. These supplement authentication;
they do not replace it. The page uses textContent for the protected payload.
Tokens and content must not be logged by application or observability tooling.
Use HTTPS. High-entropy tokens are required; there is no distributed rate limiter
in this change. For a wider private audience use a managed identity provider and
per-user authorization rather than sharing this code.

Tests: `node --test tests/director.test.mjs`.
Local server: `npm install`, then `npm start`. The existing chat’s configuration
is unchanged and is independent of the director’s room.
