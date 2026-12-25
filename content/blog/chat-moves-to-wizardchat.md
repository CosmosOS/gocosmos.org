---
title: "Cosmos chat moves from Element to WizardChat"
description: "chat.gocosmos.org now opens WizardChat instead of Element: same account, same rooms, and Element stays at /old. What's new, and what's missing."
date: 2026-12-25
category: announcements
---

**chat.gocosmos.org** has a new client: since 23 December it opens [WizardChat](https://wizardchat.org/) instead of Element 🧙

![The sign-in page of chat.gocosmos.org: a card titled "Welcome to WizardChat" with a login form. The gocosmos.org server is already selected, above a username field, a password field and a Login button.](/assets/blog/chat-moves-to-wizardchat-dark.webp "What chat.gocosmos.org shows now when you're signed out.")

WizardChat is an open source Matrix client, built as a Discord alternative. Only the web client changed. The server is the same one, bridged to the same Discord, so you sign in with the username and password you already have.

A few things to know:

- The forum channels (#cosmos-projects, #cosmos-help and #other-projects) are forums there too, with search, tags and a New post button.
- Element is still around, at [chat.gocosmos.org/old](https://chat.gocosmos.org/old/), with the same account.
- New accounts are still made at [chat.gocosmos.org/join](https://chat.gocosmos.org/join).

## What's missing

Forums in WizardChat itself. The forum view is our own addition to the web app, so WizardChat's desktop and phone apps don't have it. We [asked for one](https://gitlab.com/wizardchat/wizardchat/-/work_items/144) and its developers have started on it.

Voice rooms don't work either: WizardChat has them, but they need a call server next to ours and we haven't set one up yet. The web app doesn't run on phones: you get a page that sends you to WizardChat's apps (Android, and iOS in beta). Element X and FluffyChat work too, with `gocosmos.org` as the server. If you keep using Element, signing in or out of it signs your browser out of WizardChat, and old Element links like `chat.gocosmos.org/#/room/...` now open WizardChat instead of the room.

Stay tuned,

The Cosmos Team
