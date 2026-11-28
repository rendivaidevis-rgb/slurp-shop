Slurp Shop update: Accounts + V-Bucks

What's changed:
- Inventory now has separate Accounts and V-Bucks categories on the public stock page.
- Admin listing form has a Category selector.
- V-Bucks listings have a required whole-number quantity field and use the existing Price and Currency fields.
- Existing inventory records without a category are treated as Accounts.
- Account-specific locker fields are hidden for V-Bucks listings.

Install:
1. Replace the existing project files with this project folder's files.
2. Keep your existing inventory.json if you want to preserve your current listings.
3. Set ADMIN_PASSWORD to a strong private password before running the server.
4. Start with the existing package/start instructions.

The server creates a new .session-secret automatically if one is not present. Existing admin sessions will need to log in again.
