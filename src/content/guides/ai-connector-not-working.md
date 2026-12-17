---
title: Why your AI connector or automation stopped working, and how to fix it
metaTitle: "AI Connector Not Working? 7 Causes and Fixes"
description: ChatGPT, Claude, Zapier, or Make connection stopped working? Check these seven causes in order, from expired sign-ins to renamed fields, and fix it.
published: 2026-12-17
updated: 2026-12-17
answer: "Most broken AI connections come down to sign-in or permissions. Disconnect the app, reconnect it with the right account, and approve every permission it asks for. If that fails, look for a renamed field, a changed file location, a usage limit, or an admin block."
faqs:
  - q: Why does my AI connector keep disconnecting?
    a: "Common reasons are a password change, a company rule that expires sign-ins, or two accounts with the same app. If it fails on a regular schedule, ask your admin about session or token limits."
  - q: Why does my automation say success but nothing happens?
    a: "The steps ran, but on empty or wrong data. A filter may have skipped the record, or a renamed field sent a blank. Open one run and read what each step received."
  - q: Is it safe to reconnect an app?
    a: "Usually, if you start from the app's own settings page and read the permissions before approving. Don't reconnect from a link in an unexpected email."
related: [chatgpt-help, claude-help, ai-agents]
---

Work through these in order. The first three solve a large share of problems and take a few minutes.

## Before you change anything

Write down the exact error and when it last worked. Then ask what changed around that date: a password, a staff member, a file name, a plan. The answer is often there.

## 1. The sign-in expired

A password change, a new security rule, or simple age can end a connection. Open the connector's settings, disconnect, and sign in again. Refreshing the page isn't enough.

## 2. It's signed in to the wrong account

This is easy to miss when you have personal and work accounts with the same service. The connection looks healthy but can't find your files. Check the email address shown beside the connection, or reconnect in a private browser window so it can't pick the wrong one.

## 3. A permission was never granted

If it can read but not write, or sees some folders and not others, a permission is missing. Errors that mention **403**, **scope**, or **insufficient permission** point here. A **401** usually means the sign-in itself. Reconnect and read each checkbox on the approval screen.

## 4. An admin is blocking it

On company accounts, an administrator may need to approve the app. The message may say it needs approval, or the connect button may do nothing. Send your admin the app's name and what you need it for.

## 5. Something was renamed or moved

Automations look for exact names. If someone renames a spreadsheet column, moves a folder, or edits a form question, the next step gets a blank. Compare a run that worked with one that failed and look for the first difference.

## 6. You hit a limit

Plans cap tasks, messages, and file sizes. Failures that begin late in the month or on busy days suggest a limit. An error that mentions **429** or **rate limit** confirms it.

## 7. The vendor changed or went down

Check the vendor's status page before you rebuild anything. If a model or feature was retired, the step needs a new setting, not a new automation.

## If it's an MCP server

Check these four things in order:

1. Does the server start by itself, outside the AI app?
2. Is the path or web address in the config exactly right?
3. Are the keys present, current, and for the right account?
4. Did you fully quit and reopen the AI app after editing the config?

## Stop it happening again

- Use a shared company login for connections, not one employee's.
- Send failure alerts to a person who will read them.
- Keep a short list of what is connected to what.
- Run one real record through every month.

Still stuck? We [fix broken AI tools and automations in San Diego](/fix), in person or by screen share. Bring the error message and the logins for both apps.
