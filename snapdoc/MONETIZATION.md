# SnapDoc — monetization & anti-copy plan (future)

This is a working plan for turning SnapDoc into a paid product while making it
hard for clones to profit. It is not implemented yet.

## Principle

You cannot hide client-side extension code — anyone can unzip and read it. So do
**not** rely on secrecy of the shipped code. Instead:

1. Keep the free tier fully local (as it is today).
2. Put the **paid value behind a server** you control, unlocked by a license the
   server validates. A copied extension gets the UI but not working premium
   features.

## Free vs paid split (suggested)

Keep free (local, no account):
- PDF / image / ZIP export, page ranges, quality, current formats.

Make paid (requires a valid license):
- OCR / searchable-text PDF and .txt export (heaviest, highest value).
- Bulk/queued export across many files, or very large documents.
- Cloud features: save straight to Drive/Dropbox, email, or a shareable link.
- Higher limits (e.g. > N pages per export), watermark-free output.

Rule of thumb: a feature is a good "paid" candidate if it needs a server, an API
key, or heavy compute — because those are exactly what a clone can't copy.

## Licensing options (easiest → most control)

1. **ExtensionPay (extensionpay.com)** — built for Chrome extensions. Handles
   Stripe checkout + "is this user paid?" checks with a few lines. Fastest path.
2. **Gumroad / Lemon Squeezy license keys** — user buys, gets a key, extension
   calls the vendor's license-verify API. Simple, low maintenance.
3. **Your own license server** — a small backend (e.g. serverless function +
   database) issuing and validating keys. Most control, most work.

## How validation should work

- On activation, the extension sends the license key to the licensing server
  over HTTPS and receives a signed "entitlements" response.
- Cache the result in `chrome.storage` with an expiry (e.g. re-check every few
  days) so it works offline for a grace period.
- Verify a **cryptographic signature** on the entitlements client-side using a
  public key baked into the extension — so a clone can't just fake a "paid: true"
  JSON response. (The private signing key stays on your server only.)
- For features that truly must resist copying (OCR at scale, cloud export), run
  the actual work **on the server** and return the result — never ship that
  logic to the client at all.

## Manifest changes you'll need later

- Add `host_permissions` for your licensing/API domain (e.g.
  `https://api.snapdoc.app/*`).
- Keep everything else least-privilege.
- Update the Privacy Policy to disclose that a license key + activation request
  is sent to your server (still no document content leaves the device).

## Brand protection (do this regardless)

- The name **SnapDoc**, the icon, and the listing are your identity. Web Store
  policy prohibits impersonation/copycats — keep evidence (publish date,
  screenshots) so you can file takedowns.
- Consider registering the name/logo as a trademark before a big marketing push.

## Build/ship reminder

- Ship the **obfuscated** `dist/` build (see `build.mjs`) — a deterrent, not
  protection.
- Real protection = server-gated premium features + license signatures.
