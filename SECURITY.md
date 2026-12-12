# Security Policy

## Reporting a problem

If you find a security problem, please **do not open a public issue**. Send the details privately to me, Reda Mohammed, through the contact on my GitHub profile (github.com/remodv). Include:

- what you found and where (file and line if possible),
- steps to reproduce it,
- the impact you expect.

I will reply as soon as I can, fix the problem, and credit you if you want that.

## What is protected

- **Admin writes** are allowed only for the single admin account. The database checks this in its own functions and policies, not only in the frontend.
- **Row Level Security** is enabled on every table.
- **Secrets** (service role keys, database passwords, bot tokens) are never stored in this repository.

## Known open items

- **PDF.js.** The PDF viewer uses PDF.js 3.11.174 with eval disabled, which mitigates CVE-2024-4367. A full upgrade to a patched release is planned and will be tested before it is released.
- **Admin identity.** The admin user ID appears in two places (SQL and the frontend). They must always match.

## Supported versions

Only the latest release, currently `26.12.12.14`, receives security fixes.
