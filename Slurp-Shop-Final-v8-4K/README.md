# Slurp Stock

A small public Fortnite account stock page with a private admin inventory manager.

## What it does
- Public visitors can see all saved listings along with their live status (`Available`, `Reserved`, or `Sold`).
- Admin can sign in, add/edit/delete records, and mark them Available, Reserved, or Sold.
- Search, price, platform, skin count, and public description are supported.
- Inventory is stored in `inventory.json` on the server.

The app stores listing metadata only. It intentionally has no fields for account passwords, email credentials, 2FA codes, session tokens, or recovery codes.

## Run on Windows
1. Install Node.js 18 or newer.
2. Extract the ZIP.
3. Open Command Prompt in the extracted `slurp-stock` folder.
4. Set an admin password and start the app:

```bat
set ADMIN_PASSWORD=choose-a-long-unique-password
npm start
```

5. Open `http://localhost:3000`.

Keep the terminal window open while using the app.

## Run on macOS / Linux

```bash
ADMIN_PASSWORD='choose-a-long-unique-password' npm start
```

## Make it public for everyone
Deploy this folder to a Node.js host that supports a persistent disk/volume. Set:
- `ADMIN_PASSWORD` to a long unique password
- `NODE_ENV` to `production`
- `DATA_DIR` to the mount path of the persistent disk (for example `/var/data`)

Set the service start command to `npm start`. Attach a persistent disk at the chosen `DATA_DIR` path; otherwise inventory may be lost when the host restarts or redeploys. Share the deployed URL with visitors. Only the admin password should be kept private.

## Notes
- Public stock is read from `/api/stock`; only Available records are returned.
- The admin interface is at the same website using **Admin login**.
- Back up `inventory.json` periodically.
- The built-in default admin password is deliberately disabled. You must set `ADMIN_PASSWORD` before logging in.

## Admin inventory screenshots and account details

After signing in from the homepage (or opening `/admin`), admins can use the **+ Add Stock** button to add or edit a listing with account name, reference, platform, skin count, account level, rarity/highlights, counts or notes for emotes, pickaxes, gliders, back blings and wraps, price/currency, status, and a public description. Each listing supports up to 6 PNG, JPG or WEBP screenshots (about 1.5 MB each). Images are previewed before saving and shown on public Available listings.

Screenshots are stored as image data in `inventory.json`, so use persistent storage for `DATA_DIR` when hosting the site. The app does not store account passwords, email access, 2FA codes, session tokens, or recovery codes.


Latest update: the header uses the supplied glowing S logo and includes a language selector (English, Romanian, Russian, Spanish, French, German, Turkish). The chosen language is saved in the visitor browser.

## Persistent inventory storage

Inventory is saved on the server in `inventory.json` (not in the browser session), so admin logout does not clear stock. For hosting providers that use temporary/ephemeral filesystems, attach a persistent disk/volume and set `DATA_DIR` to its mounted directory before starting the server. Keep that same directory across deploys/restarts; otherwise the host may discard `inventory.json`. The server also keeps `inventory.json.bak` as a recovery copy.
