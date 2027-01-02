# Roadmap

- [x] Bidirectional top-row eraser: sharp swipe in either direction, mirrored blur and reversible marks; touch checks passed at 320/360/1280 px and 107 tests passed. Real Telegram not checked.
- [x] Eraser appearance: covers 75% of the digit height, with a rubbing animation; measured in the browser at 320/360/1280 px and verified reduced motion disables it.
- [x] Restore the game preview: connected the throw animation to its existing physics functions and fixed frame-time accumulation; all tests pass and eraser touch checks pass.

- [x] Top digit-strip eraser: sharp rightward swipe from anywhere, reversible live erasure in strip and all moves, full clear or full restore on release. Checked cancellation, persistence, tap/hold menus and downward drag at 320/360/1280 px, dark theme and reduced motion. Real Telegram and a live duel were not exercised for this gesture.

- [x] Friend statistics: icon beside deletion, private pair-only totals, two-color winning-move chart and latest 20 results. Checked real guessed win from both players, surrender/empty states, tap values and 320/393/1280 px; 74 tests passed. Existing games/results unchanged; one new real preview test game completed.

- [x] Friends screen: explicit loading, retryable errors, invitation sharing state, helpful empty/Telegram states and incoming-call count; existing friend actions preserved.
- [x] Three fictional friends and a real two-window duel: opened separate identities, accepted a call, chose numbers, sent a scored move, synchronized the outcome and persisted the friend score. Checked at 320, 393 and 1280 px; 68 tests passed. Test identities are development-only; real Telegram testing still needs the bot connection.

- [x] Move history: after each move finished rows and gaps shrink together, just enough for the next move to fit (56/8 px down to 40/4 px, then scrolling); the current move row stays full size; resets for a new game. Checked at 320, 393 and 545 px wide. Owner will test and may raise the minimums.

- [x] Telegram-themed home controls: readable flags, outside-tap dismissal, paper-colored native chrome and adaptive safe areas

- [x] 1. Pen style, themes, bottom menu, home screen, single-player game (drag, radial digit/mark menus), stats + chart
- [ ] Page-turn transition that follows the finger (Android-like) — next step
- [ ] 2. Move secret + scoring to server (needs Lovable Cloud)
- [ ] 3. Telegram bot, login, friends, invites — user chose bot only for now; commands and secure webhook implemented and tested. Activation blocked: stable public dev webhook returns 404; publish, configure TELEGRAM_GAME_URL and register webhook before real Telegram testing. Login/friends/invites deferred; no separate profiles.
- [x] 4. Game vs friend: duel by invite code/link, each picks a number for the other, simultaneous race with the friend's moves in the side sheet, fewer moves wins (tie = draw, giving up = loss), rematch; solo demo opponent removed. Checked in the preview with two test players.
- [ ] Real Telegram duel test: connect the bot to this project, publish, set TELEGRAM_GAME_URL and register the webhook so invite links open the duel; Telegram sign-in itself is covered only by tests so far
- [x] Friends list, direct invitation acceptance, challenges and head-to-head score; fictional friends seeded for preview testing.
- [x] 5. Duel chat: one conversation with the current duel opponent (kept after the game and across rematches), text, ready phrases, four stickers, game events, switch-off per game, new-message dot. Checked in the preview with two test players.
- [ ] Telegram notification for a chat message received while the game is closed (needs the bot connected)
- [x] 6. Self-hosted server kit: APP_MODE=selfhosted (PostgreSQL + direct Telegram), db/migrations, migrate/webhook scripts, Dockerfile, compose, Caddy, docs/DEPLOY.md. Checked here on PostgreSQL 16 without Docker; the Docker build, HTTPS and the real bot still need a run on the owner's server.
- [x] Compact screens: remove game back/ellipsis buttons, center titles at the top, raise content, place New game / Give up / ? in one row
- [x] Place player greeting between Telegram controls and raise the digit row to leave more space for guesses; checked at 320, 393, 430 and 1280 px with simulated Telegram insets
- [x] Place Friends, Statistics and Chat titles in the Telegram header space; show the winning result in a centered, dismissible pen-style dialog rather than after the guesses
- [x] Statistics redesign from reference: six compact cards, chart tap values, average to three decimals
- [x] Compact opponent sheet: narrow pen-drawn torn edge, smaller move numbers, reserved space beside player moves
- [x] Opponent sheet: dim only the move area when expanded, close by tapping the shade, swipe both directions, compact stacked bull/cow results

- [x] Opponent sheet refinement: open-ended paper, continuous reveal, whole-surface dragging and overflow scrolling
- [x] Digit dragging follows the visible card: 14 px start, card floats a screen-relative gap above a finger (under the cursor with a mouse) and rises smoothly from its digit, magnet with preview, misses return, a cell empties only when carried far away
- [x] «Редизайн меню»: pen-style fan for five marks and two arcs of digits, 44 px targets, disabled occupied digits, tap/hold selection and dismissal; checked at 320, 393 and 1280 px. Near the top, the fan moves below the protected header.
- [x] Ring menus opening from the pressed spot: digits in three rings (1 2 / 3 4 5 / 6 7 8 9 0, 140°), marks in two rings (present, absent / right place, clear, maybe); cells open sideways, the top digit row opens downwards; tap or hold-and-slide. Checked at 320 and 393 px.
- [x] Resolve the menu-check release blocker: applied the existing pending duel/chat schema, preserved server-only access, refreshed generated types; build OK, all 47 tests passed, two-player duel and message delivery checked in the preview.
- [x] Owner-authorized test storage: players, friendships, duels, moves and private game events created; fictional identities stay development-only.
- [x] Ring menus: a short tap opens the menu and it stays open (the follow-up click no longer closes it), first ring starts 50 px from the pressed spot, hovered sector is pen-hatched, taken digits are paler. Checked with touch taps at 393 px.
- [x] Ring menus: fans on the field start at 11 o'clock (left half) and 1 o'clock (right half) when there is room above; in the first moves the row sits under the digits and the fan opens downwards. The sector under the finger is shown in a circle floating above it and chosen on release; a release that closes the menu no longer clicks the button or link under it. Checked with touch at 393 px.
- [x] Ring menus: lifting the finger after the hold that opened the menu, without choosing, closes it at once; a tap-opened menu still waits for the next touch. Checked with touch at 360 px.
- [x] Finished moves: rows shrink as before (cells 56 -> 40 px, gaps 8 -> 4 px, then the list scrolls). Bulls and cows always stand in two lines and follow the row height: the gap between the lines closes first (3 -> 0 px), then the icons shrink to fill the row exactly (24 -> 20 px).
- [x] Digit landing and swap: a dropped digit rocks to a stop in its cell; when two digits trade places the displaced one flies to the freed cell in an arc (over the row, under it on the first move). Off with reduced motion. Checked at 360 px.
- [x] Send button: when the fourth digit is in place, the arrow turns from grey to blue and the pen hatches it stroke by stroke, tail to tip. Off with reduced motion.
- [x] Victory: the pen circles the guessed number three times in red, then drawn stars and confetti fly out and fade (solo win dialog; in a duel, around the friend's number when I win). With reduced motion only the finished circle shows. Checked in the solo dialog at 320 and 393 px; the duel dialog was not opened.
- [x] Giving up: the pen crosses the secret number out with two red strokes, one after the other (solo game); finished strokes at once with reduced motion.
- [ ] Opponent sheet: curled corner while pulling; crown animation over the opponent's winning move
- [x] Home screen: bull and cow blink at different times and occasionally twitch their outer ears; original drawing preserved, responsive SVG pieces, no motion with reduced motion.
- [ ] Bottom menu: outline redrawn around the chosen item; notification dot pulses once on a new event
- [x] Theme change: the old sheet fades away over the new one (0.7 s); instant with reduced motion or in webviews without view transitions.
- [x] Language change: the chosen flag floats up from the list onto the language button while the old one fades; instant with reduced motion.
- [x] Home screen: on first open the bull and cow walk up to each other from the edges of the paper, then settle in their drawn places; checked at 320 and 360 px, dark theme and reduced motion.

- [x] Interactive tutorial on the playing field: six steps, first-entry launch, action or Next progression, pen-drawn close and replay from home/game rules. Practice does not change the saved game, unfinished input or statistics. Notes stay clear of the highlighted area and the opponent sheet; dragging measures only its own board. Checked at 320/360/393/430/1280 px, mouse and simulated touch, all four languages, dark theme and reduced motion; 116 tests passed. Real Telegram not checked. Detailed plan: docs/tutorial-plan.md

## Future animation ideas (owner asked to keep them as future tasks; all in ballpoint-pen style)

Playing field
- [x] Pen-written bull/cow counts and statistics count-up/new-record circle: checked at 360/1280 px, exact decimal values, first/strictly improved win, no replay of old moves and reduced motion; 119 tests passed. Real Telegram not checked.
- [x] Digit thrown out of a cell crumples into a paper ball and flies off the nearer side of the screen
- [x] Fan menu sectors are ruled one by one when the menu opens
- [ ] Four bulls: before the win dialog the last row is ticked with green check marks, cell by cell
- [x] Score written by the pen: bull and cow numbers are drawn with a stroke, bulls first, then cows
- [ ] Yellow marker: the current-row highlight is drawn by a marker from left to right
- [ ] Invalid input: sending an incomplete move makes the row rock briefly, empty cells get a dashed outline
- [ ] New game: old moves are rubbed out with an eraser top to bottom, leaving a pale trace on the paper
- [ ] First-move hint: a dash cursor blinks in the empty cell, like a pen tip above the paper

Game with a friend
- [ ] Opponent is thinking: three dots on their sheet that the pen puts down and erases in turn
- [ ] Opponent moved: the edge of the collapsed sheet twitches, the new move-number circle is drawn
- [ ] Choosing the secret: after confirming, the number is hidden by quick pen hatching over the cells
- [ ] Waiting for the friend: a drawn hourglass turns over
- [ ] Loss and draw: on a loss the number gets one limp circle and the paper crumples slightly; on a draw an equals sign is drawn between the two scores

Other screens
- [x] Statistics: card numbers count up from zero; a new record is circled in red pen
- [ ] Friends: a new friend is written into the list as a line, a removed one is struck through and disappears; an invitation flies off as a paper plane
- [ ] Chat: the message bubble is outlined by the pen when sent; stickers bounce slightly; the "read" tick is drawn
- [ ] Theme change: the sheet is recoloured by a fill spreading from the pressed button, like spilled ink
- [ ] Language change: the flag is re-hatched in the new colours instead of switching at once
- [ ] Loading: instead of an empty screen the pen draws a spiral, or the bull and cow are traced along their outline

Small touches
- [ ] Button press: the outline gets thicker for a moment, as if the pen were pressed harder
- [ ] Blots: now and then, during fast input, a small ink dot stays on the paper

Suggested first: Four bulls, Score written by the pen, Opponent is thinking (seen in every game).
- [ ] Top digit row: sideways swipe is an eraser (icon follows the finger, marks vanish along the way, pulling back redraws them, swiping on to the end confirms clearing all marks); a downward pull still drags the digit
- [ ] Paper ball throw: finish rendering the existing physics (three drawings, height, squash, impact dust, shrinking shadow and final fade); verify gestures and appearance in the preview. Real Telegram check waits on the owner.
