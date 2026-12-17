---
title: "Zapier not working? Why your Zap won't trigger, and how to fix it"
metaTitle: "Zapier Not Working? Why Your Zap Won't Trigger"
description: Zap not triggering, missing records, or running with the wrong data? Check these causes in order, from polling delays to renamed fields and webhooks.
published: 2026-12-17
updated: 2026-12-17
answer: "Open Zap history first. If there's no run, the problem is the trigger: the Zap is off, the connection expired, or the wrong event is selected. If there's a run, open it and find the first step with missing or wrong data. That step is your problem."
faqs:
  - q: Why does my Zap work in a test but not live?
    a: "A test often uses an older sample record. Live records may be missing a field, fail a filter, or come from a different form or folder. Compare the sample with a real record."
  - q: How long does Zapier take to trigger?
    a: "Instant triggers run right away. Polling triggers check on a schedule, which Zapier lists as every 15 minutes on the free plan and 1 to 2 minutes on paid plans."
  - q: Why did my Zap miss some records?
    a: "Zapier says this can happen when many records arrive between checks, or when a trigger condition is too strict. Bulk imports are a common cause."
related: [zapier-make-n8n-help, fix, guides/what-to-automate-first-small-business]
---

## Step 1: look at Zap history

Everything else depends on this. Search for the record you expected.

- **No run at all:** the trigger didn't fire. Go to the next section.
- **A run with an error:** read the failed step.
- **A successful run, but nothing happened:** the data was wrong. Skip ahead to wrong data.

## The Zap isn't triggering

Check these in order.

1. **Is it on?** Zaps can be switched off by a teammate, or after repeated errors.
2. **Is it just waiting?** Many triggers [check on a schedule](https://help.zapier.com/hc/en-us/articles/8495906143373) instead of instantly. On the free plan that's every 15 minutes.
3. **Is the connection alive?** Test the app account, and reconnect it if it fails.
4. **Is it the right account?** A Zap watching an old inbox will wait forever.
5. **Is it the right event?** "New" and "updated" are different. Editing a row won't fire a new-row trigger.

Zapier's own [trigger checklist](https://help.zapier.com/hc/en-us/articles/8496199211277) covers permissions too.

## The webhook isn't arriving

Confirm that the sending app has the current webhook address. A copied Zap has a new one. Then send a single test and see whether it appears. If Zapier receives your manual test, the fault is in the other app's settings.

## It runs with the wrong data

- **A renamed field.** Someone changed a form question or column heading. Map it again.
- **A blank value.** The customer skipped an optional field that a later step needs.
- **A date or phone format.** Add a formatting step before the app that rejects it.
- **The wrong record.** A search step returned the first match, not the right one.

## It creates duplicates

Add a step that searches for the contact first and only creates one if nothing is found. Match on email rather than name.

## It stops partway

Look at any filter or path. A filter that stops a run is doing its job, so check whether the rule still matches how you work.

## Keep it from failing quietly

1. Send error alerts to an inbox someone reads.
2. Connect apps with a company login, so the Zap survives when people leave.
3. Name each Zap for what it does, such as "Web form to CRM and text."
4. Put a real test record through once a month.

## When to rebuild instead

If a Zap has been patched by three people and nobody can explain it, a clean version is often quicker. Before rebuilding, decide whether the process itself still makes sense. Our guide on [what to automate first](/guides/what-to-automate-first-small-business) can help.

Prefer to do it with someone beside you? We offer [Zapier, Make, and n8n help in San Diego](/zapier-make-n8n-help).
