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

- **PDF.js.** The PDF viewer uses PDF.js 4.10.38, loaded as an ES module from jsDelivr on the first preview, with eval disabled. The old bundled version 3.11.174 that was exposed to CVE-2024-4367 is no longer used.
- **Admin identity.** The admin user ID appears in two places (SQL and the frontend). They must always match.

## Supported versions

Only the latest release, currently `26.12.18.18`, receives security fixes.
