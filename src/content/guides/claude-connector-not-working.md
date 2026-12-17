---
title: "Claude connector not working? How to find the cause and fix it"
metaTitle: "Claude Connector Not Working? Causes and Fixes"
description: Claude connector not showing, not connecting, or connected with no tools? Work through plan, owner settings, sign-in, permissions, and MCP server checks.
published: 2026-12-17
updated: 2026-12-17
answer: "On a Team or Enterprise plan, first check that an owner has enabled the connector. Then disconnect it, reconnect it in a private browser window with the right account, approve every permission, and start a new chat. If it's your own MCP server, check that it runs outside Claude."
faqs:
  - q: Why is a Claude connector not showing?
    a: "On Team and Enterprise plans, an owner has to enable it for the organization before members can connect. Otherwise, check that it's switched on for the chat you're in."
  - q: Why does Claude say connected but can't find my files?
    a: "It's usually the wrong account, or an account without access to those files. Claude can only reach what that login can already open."
  - q: Do I need to reconnect after changing my password?
    a: "Often, yes. A password or security change can end the old sign-in. Disconnect and connect again rather than only refreshing."
related: [mcp-connector-help, claude-help, guides/chatgpt-connector-not-working]
---

Start with the symptom that matches yours.

## The connector isn't showing

If you're on a Team or Enterprise plan, [Anthropic's connector guide](https://support.claude.com/en/articles/10168395-set-up-claude-integrations) says an owner must enable a connector for the organization first. Each person then signs in separately. Being on the team doesn't connect you by itself.

**Fix:** ask an owner to add it, then connect your own account.

## It won't connect, or the sign-in loops

Your browser may be reusing an old session or a second account.

1. Disconnect the connector in Claude.
2. Open a private browser window and sign in to Claude there.
3. Connect again, and watch which account the other app offers.
4. Tick every permission you need on the approval page.

If the connector uses a company account, that company's admin may also need to approve Claude.

## It's connected, but Claude says it has no tools

Connected means the sign-in worked. It doesn't mean Claude can use it in this chat.

- Check that the connector is switched on for the conversation.
- Start a new chat, because an old one may not pick up the change.
- Look at the connector's settings for tools that are blocked.

## It can read, but not create or edit

Read and write are often separate permissions. Reconnect and look for the write option, and check whether your own login can make that change in the app. If you can't edit a file yourself, Claude can't either.

## It finds some files and misses others

Ask for one file by its exact name. If that works, the problem is the search, not the connection. If it doesn't, open the app in your browser with the same login and see whether that file is visible.

## Your own MCP server isn't found

1. Run the server outside Claude. If it fails there, fix that first.
2. Check the path in the config file, letter by letter. Full paths are safer.
3. Look for a missing comma or bracket. One typo can stop every server in the file.
4. Confirm the keys are current and belong to the right account.
5. Quit Claude completely and open it again. Closing the window may not be enough.

## It broke for everybody at once

Check the status pages for Claude and for the other app before you change anything. If both look normal, ask whether someone changed a company-wide security setting that day.

## Still not working?

Write down the exact message, the account you used, and when it last worked. Bring those and we can trace it with you. See [MCP and connector help in San Diego](/mcp-connector-help), or our wider [Claude help](/claude-help).
