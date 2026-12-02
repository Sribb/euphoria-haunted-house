---
inclusion: always
---

# Product: Euphoria Haunted House

Working name. Built for Kiroween 2026, Costume Contest category, also entered for Best Startup Project.

## What it is

A spooky pixel-art spin-off of Euphoria, the app that teaches teens to invest. You explore a haunted mansion. Each room is one short investing lesson. You learn one idea, answer a question, and that room's ghost is set free. Free every ghost and you escape the house.

## Who it is for

Teens and beginners who think investing is boring or scary. The pitch: investing feels scary, so we made it literally scary, then made it make sense.

## The spooky design has to help the app work

Costume Contest judges want spooky design that improves the app, not decoration. Every haunted effect must do a job:

- A room starts dark. Each thing you learn lights a candle. The light in the room is the progress bar.
- The ghost's mood shows how you are doing. It calms down as you answer correctly, and its health bar drains.
- A wrong answer makes the room flicker, and the ghost explains the mistake. Wrong answers teach. They never just punish.
- The mansion map shows freed rooms lit and locked rooms dark, so you always know what is next.

## Core loop (built in room 1)

1. Walk the room with a lantern. Most of it is dark.
2. Three clues glow with a wisp. Each one lights a candle. One plays a short fullscreen Halloween pixel movie of the lesson's story (Play to start, no skipping, Continue at the end). The others are quick clue games built from the lesson's own practice steps: sort its true-or-false statements into two cauldrons before they land, or pick its drag-to-order items first to last. A game never fails you: a miss shows the right answer, and the candle lights anyway.
3. With all three candles lit, battle the ghost: a turn-based boss battle in the style of a classic handheld monster battle (no names, characters or art from any real game). The ghost and you each have a health bar. Each turn the ghost attacks with a question from the lesson, named like a move ("The Miser used Locked Drawer!"), and the answers are your moves. A right answer is a hit on the ghost. A wrong answer hits your lantern, the ghost lunges, the room flickers, the ghost explains, and the question comes back later. If your lantern runs out, Atlas relights it to full: nobody loses for good. The rules are src/game/battle.ts (.kiro/specs/boss-battle).
4. The freed ghost thanks you and rises away, warm light fills the room, and the door unseals.
5. Walk through the door to finish the room.

## Rooms (first five)

The lesson content comes from Euphoria's Investing Fundamentals course, lessons 1 to 5, in `content/euphoria/investing-fundamentals-1-5.json`. Suggested rooms:

1. The Foyer: Introduction to Investing
2. The Cellar: Risk vs. Reward
3. The Clock Tower: The Magic of Compound Interest
4. The Portrait Gallery: Stocks vs. Bonds
5. The Kitchen: Diversification (do not keep every egg in one basket)

Each source lesson has about 20 steps. A room should use a short subset: one story movie, one or two clue games, and two battle questions (the last ghost, the Cook, asks three). A whole room should take a minute or two. The tone can be spookier, but every number and fact must stay exactly as it is in the source.

## UI rules

- A guided flow, one step at a time. A step does not appear until the one before it is done.
- Plain English in complete sentences. Explain any finance word the first time it shows up.
- At most three main actions on any screen.
- While something loads, say "Loading...". Never show an empty screen that looks broken.
- No em dashes or en dashes anywhere in the copy. Use commas, periods, colons or parentheses.
- It must work on a phone and on a desktop browser.
- Respect `prefers-reduced-motion`: show the still frame and skip flicker and shake.
- Everything works with a keyboard.

## Rules from the hackathon

- Sound and music must be original or CC0. No copyrighted music, because the demo video cannot use it.
- No third-party logos or trademarks. Euphoria's own brand is fine.
- The demo video must be under three minutes.

## Not in scope

Accounts, payments, real trading, and the rest of the Euphoria app.
