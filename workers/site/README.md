# Private Admin Dashboard

The site Worker handles only the admin API and protected dashboard route; other paths continue to use static assets. The chat Worker is unchanged.

## Production setup (one-time)

On the Cloudflare **joel-montgomery-graphics** Worker, add these runtime secrets/variables under Settings → Variables and Secrets. Do not enter credentials into GitHub, chat, or the client source.

- ADMIN_CODE: choose a strong private access code/passphrase (12–256 characters; preferably a password-manager-generated random passphrase).
- ADMIN_SESSION_SECRET: independent random secret, at least 32 characters. Generate it in your password manager. Rotating either secret invalidates all existing sessions.
- CF_ACCOUNT_ID: your Cloudflare account ID (32 hex characters).
- CF_ANALYTICS_TOKEN: account-scoped API token with Account → Account Analytics → Read only. No edit permissions or Global API Key.

API token documentation: https://developers.cloudflare.com/analytics/graphql-api/getting-started/authentication/api-token-auth/

The bottom-right lock button is separate from the theme toggle. Unlocking reveals an Admin Dashboard link in the utility sidebar/overview. The code is checked in the Worker; it is not saved in local storage. The browser receives a signed, Secure, HttpOnly, SameSite=Strict host-only cookie valid for 30 days. Other browser profiles, devices, hostnames, and private windows have their own sessions. Lock dashboard clears the cookie in the current browser. Rotate the signing secret or code to invalidate all sessions. The login endpoint limits attempts per IP per Cloudflare location; a shared office IP may share the login-attempt limit but never shares the session.

The protected page and API check authentication on each request and return no-store responses. Only the site Worker queries Cloudflare analytics; no token is sent to the browser. Account-wide analytics can be delayed or sampled, so the remaining-neuron figure is an estimate, not a billing guarantee. No analytics credentials or private data are needed for previews.

## Preview

On the branch-specific Cloudflare preview hostname, use the public demonstration code dashboard-demo. This is deliberately isolated from production, uses a separate public demo signing key, and returns invented sample data only, even if production secrets are present. It never calls the analytics API. Production does not accept that code unless someone explicitly chooses it as their secret (do not do this). No live data until the production secrets are configured and the GraphQL request is verified.

The dashboard uses the normal utilities sidebar and content panel, with a horizontally scrolling, icon-only mobile utility strip. The open lock icon in the bottom-right locks the current browser from any utilities page; the dashboard header also has a clearly labelled lock action. Locking on a regular utility leaves that page open; locking the dashboard returns to the overview. Other open tabs recheck authentication on a session-change notification. The protected dashboard is a standalone same-origin page rather than an embedded utility iframe; the normal sidebar links navigate to the regular tool pages.

## Configuration troubleshooting

Production remains on GitHub Pages; add the Cloudflare Worker routes `joelmontgomery.graphics/api/admin/*` and `joelmontgomery.graphics/tools/admin*` on the proxied domain to reach the site Worker. Wrangler's `keep_vars: true` preserves dashboard-configured runtime variables on code deployments. Configure secrets on the production site Worker, not its build environment or preview settings.

If the lock reports unconfigured, visit https://joelmontgomery.graphics/api/admin/status?diagnostic=1 . This reports only missing/invalid/ok binding states when production is unconfigured or the caller is authenticated. It does not return any secret values, lengths, or analytics data. A preview never reports the production binding states.
