# Roadmap

- [x] Telegram-themed home controls: readable flags, outside-tap dismissal, paper-colored native chrome and adaptive safe areas

- [x] 1. Pen style, themes, bottom menu, home screen, single-player game (drag, radial digit/mark menus), stats + chart
- [ ] Page-turn transition that follows the finger (Android-like) — next step
- [ ] 2. Move secret + scoring to server (needs Lovable Cloud)
- [ ] 3. Telegram bot, login, friends, invites — user chose bot only for now; commands and secure webhook implemented and tested. Activation blocked: stable public dev webhook returns 404; publish, configure TELEGRAM_GAME_URL and register webhook before real Telegram testing. Login/friends/invites deferred; no separate profiles.
- [x] 4. Game vs friend: duel by invite code/link, each picks a number for the other, simultaneous race with the friend's moves in the side sheet, fewer moves wins (tie = draw, giving up = loss), rematch; solo demo opponent removed. Checked in the preview with two test players.
- [ ] Real Telegram duel test: connect the bot to this project, publish, set TELEGRAM_GAME_URL and register the webhook so invite links open the duel; Telegram sign-in itself is covered only by tests so far
- [ ] Friends list, friend requests and duel history (not built yet)
- [x] 5. Duel chat: one conversation with the current duel opponent (kept after the game and across rematches), text, ready phrases, four stickers, game events, switch-off per game, new-message dot. Checked in the preview with two test players.
- [ ] Telegram notification for a chat message received while the game is closed (needs the bot connected)
- [ ] 6. Docker deploy kit (Dockerfile, compose, guide)
- [x] Compact screens: remove game back/ellipsis buttons, center titles at the top, raise content, place New game / Give up / ? in one row
- [x] Place player greeting between Telegram controls and raise the digit row to leave more space for guesses; checked at 320, 393, 430 and 1280 px with simulated Telegram insets
- [x] Place Friends, Statistics and Chat titles in the Telegram header space; show the winning result in a centered, dismissible pen-style dialog rather than after the guesses
- [x] Statistics redesign from reference: six compact cards, chart tap values, average to three decimals
- [x] Compact opponent sheet: narrow pen-drawn torn edge, smaller move numbers, reserved space beside player moves
- [x] Opponent sheet: dim only the move area when expanded, close by tapping the shade, swipe both directions, compact stacked bull/cow results

- [x] Opponent sheet refinement: open-ended paper, continuous reveal, whole-surface dragging and overflow scrolling
- [x] Digit dragging follows the visible card: 14 px start, card 48 px above the finger, magnet with preview, misses return, a cell empties only when carried far away
- [x] «Редизайн меню»: pen-style fan for five marks and two arcs of digits, 44 px targets, disabled occupied digits, tap/hold selection and dismissal; checked at 320, 393 and 1280 px. Near the top, the fan moves below the protected header.
- [ ] Release blocker discovered during menu checks: the connected Cloud has no players, duels, duel_moves or chat_messages tables; restoring the existing duel/chat schema needs separate approval, not a menu redesign. Full typecheck remains blocked.
