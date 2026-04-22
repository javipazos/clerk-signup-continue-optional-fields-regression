# Clerk SignUp — optional fields regression on invitation `continue` step

Minimal reproduction for a regression where organization invitation acceptance stops rendering optional `firstName` / `lastName` fields on the `#/continue` step, despite `appearance.layout.showOptionalFields: true`.

## Context

Introduced by [clerk/javascript#7101](https://github.com/clerk/javascript/pull/7101) in `@clerk/clerk-js@5.103.2`. The PR redirects ticket-based sign-ups with `missing_requirements` to `/sign-up/continue`, where `minimizeFieldsForExistingSignup` unconditionally strips non-required fields — ignoring `showOptionalFields`.

Before 5.103.2 the flow landed on `SignUpStart`, which honors `showOptionalFields` and rendered the optional name fields. Full issue description lives in the GitHub issue linked from this repo.

## Run it

```bash
cp .env.example .env.local   # uses a public dev pk_test by default
npm install
npm run dev
```

Open `http://localhost:5173`.

The default publishable key points to a dev instance preconfigured with the settings described below. You can also plug your own `pk_test_*` — any dev instance configured with `first_name`, `last_name` as optional and `password` as required will reproduce.

## Required Clerk Dashboard configuration

On the instance backing the publishable key:

| Attribute | `enabled` | `required` |
|---|---|---|
| `first_name` | ✅ | ❌ |
| `last_name` | ✅ | ❌ |
| `password` | ✅ | ✅ |
| `email_address` | ✅ | ✅ |

Organizations must be enabled so you can send an invitation.

## Steps to reproduce

1. In the Clerk Dashboard, create an organization and invite a fresh email address to it.
2. Open the invitation email; copy the accept link.
3. Paste the link in an incognito window. It has the shape:
   ```
   http://localhost:5173?__clerk_status=sign_up&__clerk_ticket=...#/continue?__clerk_status=sign_up&__clerk_ticket=...
   ```
4. Clerk renders the "Fill in missing fields" card (the `SignUpContinue` step).

## Expected

The card renders `Password`, `First name`, and `Last name`. The two name inputs are optional (no required marker) and the user can skip them. This matches the documented behavior of `appearance.layout.showOptionalFields`:

> *"Whether to show optional fields on the sign in and sign up forms."*

## Actual

The card renders only `Password` (plus OAuth alternatives). `First name` and `Last name` never appear, regardless of `showOptionalFields`.

The underlying `SignUp` resource confirms the fields exist as optional:

```js
window.Clerk.client.signUp.optionalFields
// => ["phone_number", "first_name", "last_name", "oauth_google"]
```

## Root cause (code pointers, v5 / v6)

`SignUpStart` → `SignUpForm.tsx`: respects `showOptionalFields`.
```ts
// packages/clerk-js/src/ui/components/SignUp/SignUpForm.tsx
return !!fields[name] && (showOptionalFields || fields[name]?.required);
```

`SignUpContinue` → `signUpFormHelpers.ts`: strips non-required fields unconditionally.
```ts
// packages/clerk-js/src/ui/components/SignUp/signUpFormHelpers.ts
// "Hide any non-required fields"
Object.entries(fields).forEach(([k, v]) => {
  if (v && !v.required) {
    delete fields[k as FieldKey];
  }
});
```

Same behavior on `main` (v6 `packages/ui/...`), so upgrading past the renaming `layout.showOptionalFields` → `options.showOptionalFields` does not fix this.

## Versions tested

- `@clerk/clerk-js@5.114.0` (bug present)
- `@clerk/clerk-js@5.125.9` (bug present — latest v5)
- `@clerk/clerk-js` on `main` at commit `c224a5c` (bug present)
- `@clerk/clerk-js@5.103.1` (bug absent — ticket flow stays on `SignUpStart`)
