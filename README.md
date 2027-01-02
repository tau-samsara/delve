# Delve

Quality-of-life tools for [Spelunkr](https://spelunkr.tv/). Delve is a userscript that adds things the site doesn't have yet: more ways to lay out the guide, program info on click, favorites, sorting, picture and audio tweaks, an old-CRT look for the video, and more. It uses the site's own fonts, colors and buttons, so it looks like part of the site.

![Delve's Wide view of the Spelunkr guide](images/guide-wide.png)

> **Written mainly by Claude.** This project is mostly written by Claude, an AI model made by Anthropic. The author decides what it does and how it behaves.

> **Not affiliated.** Delve is an unofficial, fan-made userscript. It is not made, endorsed or supported by Spelunkr or its team.

<img src="images/not-affiliated.png" alt="A loud warning page: NOT AFFILIATED. Delve is an unofficial, fan-made userscript, not made, endorsed or supported by Spelunkr or its team." width="480">

> **Status:** Delve is a rewrite of a personal userscript, made public because certain features are requested so often in the official Spelunkr Discord. Features from the original script are being brought over one at a time.

## Cable box

A TV mode modeled on an old digital cable box: a channel banner, a grid guide, menus, search, reminders and favorite lists, all worked with the keyboard, a mouse, a gamepad or a touch screen.

**[Read the Cable Box User Guide (PDF)](documents/cablebox-user-guide.pdf)** for everything it does and all its settings. **User Guide** in the Cable box's quick menu and Main Menu opens it too.

- **To open it:** once Delve is [installed](#install), click **Cable box** in the [DELVE menu](#the-delve-menu), or go to `spelunkr.tv/?cablebox`.
- **To leave:** press **Tab** and choose **Exit Cable Box**.
- **To see the keys:** press **/** for the ones that work on the screen you are on.

Of Delve's other features, Audio tweaks, Lock playback controls, Max reactions, the 24-hour clock and your hidden channels also apply in the Cable box.

## Install

1. Install the [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) browser extension.
2. Click **[Install Delve](https://raw.githubusercontent.com/tau-samsara/delve/main/delve.user.js)**. The extension opens an install page; click its install button.
3. Open [spelunkr.tv](https://spelunkr.tv/). A **DELVE** button now appears in the top bar (on a phone, in the ☰ menu).
4. Click **DELVE** and switch on the features you want. They are all off until you do, except Show previously aired program.

Installing from that link also turns on automatic updates: the extension checks for new versions on its own (daily by default in Tampermonkey). If you pasted the script in by hand instead, it won't update itself.

### What it connects to

The script only runs on `spelunkr.tv`. Outside requests:

| Host | Why | When |
|---|---|---|
| `data.spelunkr.tv` | Program descriptions, the channel list, line-ups, the list of subtitled programs, the list of tapes whose archive server is offline and viewers' reactions (the site's own data host) | When you look up a program, open a program list, Search or the Cable box, with Series titles on, or watch with Audio tweaks on or Max reactions above Normal |
| `raw.githubusercontent.com` | The published version number, and the changelog | About once an hour; the changelog when you open **What's new**, or Messages in the Cable box |
| `archive.org` | The video streams, the start of nearby channels' videos and, with [Preload favorites](#preload-favorites) on, favorite channels' (see [Audio tweaks](#audio-tweaks)), and music the site plays from archive.org | Only with Audio tweaks on |
| `archive.org` | A video file's height, for the picture size icon (LD to 8K) | In the Cable box, once for each tape whose details you look at; the answer is saved |
| `query.wikidata.org` | Which programs are movies, and their genres. It is sent the IMDb IDs of long programs, or their titles | In the Cable box, once for each program of the channels you look at in the guides (all channels when you open Movies), and in [Search](#search) once you choose a movie genre; the answers are saved |
| `cdn.jsdelivr.net` | The MP4Box library (pinned to one version and checked against a hash by Tampermonkey). Only Audio tweaks uses it | Your userscript extension downloads it when it installs or updates Delve |

## The DELVE menu

Click **DELVE** in the top bar (at the far right, after the clock). It's on every page of the site; on the landing page it sits with the Directory, About and Updates links. On a phone, DELVE is the last item in the site's ☰ menu. A window opens over the page, which stays visible behind it so you can see a theme or layout change as you make it (on a phone the menu fills the screen). Click anywhere outside it, or the **✕**, to close it. It also closes when you go to another page.

The menu has five pages: **Layout**, **Theme**, **Guide**, **Player** and **About**. It always opens on About. Every feature on the Guide and Player pages has a line saying what it does, a **?** and a switch, and is **off by default**, except [Show previously aired program](#show-previously-aired-program); the numbers beside those two pages show how many of their features are on. The **?** opens more about the feature inside its card: what it does, where to find it and what is good to know. **Cable box** opens the [Cable box](#cable-box) in the same tab.

**About** has the installed version, **Check for Updates**, **What's new**, a link to this repository and the disclaimer. **Reset all settings** there puts every setting back to its default, including your remembered volume; click it twice to confirm. Your favorites (the site keeps them) and your tapes are left alone, but everything you set in the Cable box goes too: its settings and keys, its other favorite lists, reminders and saved searches.

![The DELVE menu, on its Guide page](images/delve-menu.png)

## Features

| Group | Feature |
|---|---|
| Layout | [View type](#view-type) |
| Theme | [Skin](#skin) · [Palette](#palette) · [Mode](#mode) |
| Guide | [Program information](#program-information) · [Favorites](#favorites) · [Hide channels](#hide-channels) · [Sort](#sort) · [Search](#search) · [24-hour clock](#24-hour-clock) · [Watcher count](#watcher-count) · [Show breaks](#show-breaks) · [Show previously aired program](#show-previously-aired-program) · [Show play head](#show-play-head) · [Titles only](#titles-only) · [Series titles](#series-titles) · [Tape stack](#tape-stack) · [Program list](#program-list) · [Group marathons](#group-marathons) · [Time window](#time-window) · [Short programs](#short-programs) |
| Player | [Theater mode](#theater-mode) · [Picture tweaks](#picture-tweaks) · [Audio tweaks](#audio-tweaks) · [Preload favorites](#preload-favorites) · [Watermark](#watermark) · [Tube](#tube) · [Volume slider](#volume-slider) · [Auto spelunk](#auto-spelunk) · [Lock playback controls](#lock-playback-controls) · [Stay in Watch on refresh](#stay-in-watch-on-refresh) · [Max reactions](#max-reactions) |

Two things work without a switch: [volume and mute](#volume-and-mute) and [updates](#updates). The [Cable box](#cable-box) has its own address instead of a switch.

## Layout

### View type

Changes how the guide page is arranged. Pick one on the menu's Layout page:

| View | What it does |
|---|---|
| **Default** | The site's normal layout. |
| **Wide** | Uses the full window width. The video and info sit above the guide (at most 44% of the window height), and the guide fills the rest. |
| **Split** | Video and info on one half of the screen, the guide on the other half. Needs a window at least 1400 px wide; on narrower windows it falls back to Wide. |
| **Adaptive** | Picks for you based on window width: Default when narrow, Wide in the middle, Split on very wide screens. |

**Video side** (Left / Right) chooses which half the video takes in Split, and in Default and Wide it puts the video column on that side too. When you scroll down in watch mode, the small video at the top is on that side as well.

**Scroll-down video size** (Default / Medium / Large) sets how small the video gets when you scroll down in watch mode, in Default and Wide. Default is the site's own size; Medium is about a third larger and Large about two thirds larger, and the bar around the video grows with it. Narrow windows can limit it.

This and the small video's side need the site's default look and a window wider than 768 px.

![Split view with the video on the left](images/split.png)

Wide and Split also apply to watch mode and channel mode, with smooth transitions between modes. In watch mode, Wide puts the guide below the video; Split puts the video on one half and the guide on the other, with no page scrolling. On phone-width windows (768 px and under) the site's own single-column layout is used and Delve steps aside.

## Theme

### Skin

The last choice on the Theme page. **Classic (Default)** is the site's own look. **Minimalist** keeps every element and restyles it for reading: a plain, larger sans-serif instead of the pixel fonts, flat square panels with gaps between them instead of frames, and no gradients or text shadows. The main button and the selected choice are filled with the accent color, and other buttons are tinted. In the guide, every channel, time and program is a cell of its own, titles take up to two lines, a channel name too long for its cell pans left and right, and what is on now is tinted with a bold title. It takes its colors from the Palette, so it works with Blue, Teal, Pink, Graphite, Coastal, Stormy Morning, Matinee, Lichen and Driftwood. Like the palettes, it needs the site's default look and does nothing if you have switched the site to another skin. The site's TV mode (`?tv`) follows the skin, palette and mode chosen here, except while TV mode's own CRT TV setting is on.

### Palette

The first choice on the Theme page recolors the site's default look. Each palette shows its colors in the current mode. **Blue (Default)** is the site's own colors and is the default; **Teal** (it has a dark and a light version), **Pink** (hot pink; it has a dark and a light version), **Graphite** (near-black and gray, with a muted gold for what was yellow; it has a dark and a light version, the light one warm bone paper with a deep brass highlight), **Coastal** (cream and mint with steel blue and orange accents; it has a dark and a light version, the dark one deep sea blue with orange), **Stormy Morning** (blue-gray, with amber highlights; it has a dark and a light version), **Matinee** (wine and oxblood with amber highlights; it has a dark and a light version), **Lichen** (evergreen with a cream highlight; it has a dark and a light version) and **Driftwood** (muted warm gray and cream with blue highlights; it has a dark and a light version) replace its indigo and blue. Teal and Stormy Morning turn the yellow amber; the light Coastal turns it burnt orange and flips the text to dark, the dark Coastal turns it orange; the dark Pink keeps it yellow and the light Pink turns it deep violet. Layout, fonts and sizes stay as they are, Delve's own panels follow the palette, and it applies to every page of the site. Channel logos, the channel number badges on the Schedule page and the pictures in Updates keep their own colors. The home page's offer panel changes its paper, text and photo to suit. The palettes need the site's default look (the one it opens with) and do nothing if you have switched the site to another skin. It is saved like the other settings.

### Mode

Under Palette: **Auto** (the default) follows your system's light or dark setting; **Light** and **Dark** force one. Each palette can have a light and a dark version; a palette with only one version keeps showing it whatever the mode. Teal, Pink, Graphite, Coastal, Stormy Morning, Matinee, Lichen and Driftwood have both versions (Blue (Default) has one), so Mode changes nothing for that one.

## Guide

### Program information

Adds IMDb and Internet Archive links to the site's program cards, and makes the playing program and those that already aired open their cards.

- Click a program in the guide and the site opens its program card under the channel's row. With this on, the card also shows links to **IMDb** and the **Internet Archive**, each with a small copy-link button, under the description.
- Clicking the program that is playing now, or one that already aired, opens its card instead of tuning the channel, as for a program that has not started. Click it again to close the card.
- The same links appear under the currently playing program in the guide, watch and channel views.

### Favorites

Every channel in the guide has a star at the left (on phones, at the right edge of its cell). Click it to mark or unmark a channel (it won't tune the channel). On a channel's own page a **FAVORITE** button (gold while the channel is starred) sits above the WATCH and GUIDE buttons. Use the **★ Favorites** button in the guide toolbar to show only your favorites.

The stars use the site's own favorites list, the one on its Profile page that the site's FAV key flips through: a channel starred in either place is starred in both, and when you are signed in to the site the list follows your account. Delve's star takes the place of the site's small one next to the channel number. Favorites that Delve kept in its own list, before it used the site's, are added to the site's list the first time the new version loads.

![Starred channels in the guide](images/favorites.png)

![The Favorites button on, showing only starred channels](images/favorites-filtered.png)

### Hide channels

Every channel gets a small **✕** beside its star. Click it to hide that channel from the guide (it won't tune the channel). The **⊘ Hidden** button in the guide toolbar shows the hidden channels again, dimmed, with a **↺** to bring one back.

Hidden channels are skipped:

- Flipping with Channel Up / Down (the buttons or W and S) passes over them.
- SPELUNK (the button or R) and the Auto spelunk timer never stay on one.
- While shown dimmed, a click on them does nothing except ↺.
- [Search](#search) leaves them and their programs out.

If you reach a hidden channel some other way (typing its address, for example), the video's stream is removed, so nothing plays. On a channel's own page a **HIDE CHANNEL** button above WATCH and GUIDE hides it (the stream is removed at once); the same button, now **UNHIDE CHANNEL**, brings it back.

### Sort

The **Sort** drop-down in the guide toolbar orders the channels by:

- Channel #
- Name
- Most watched (by viewer count)
- Favorites first

When the order changes while you watch (for example a channel's viewer count rises), a channel that moves up flashes briefly in yellow.

![Sorted by Most watched](images/guide-sort-most-watched.png)

![Sorted with favorites first](images/guide-sort-favorites.png)

### Search

A **Search** button in the guide toolbar (a magnifying glass on phones) opens a popup that searches the channels and the programs of the next 14 days. Results appear as you type, in this order:

- **Channels**, by name or number.
- **Series**, by name. Click one for its episodes, by number, each with its next time. With more than one season, each season has an expander; the one with the next episode starts open.
- **People** (actors and directors), by any of their names. Click one for their programs.
- **Programs**, by title, soonest first. Each is listed once per channel.
- **Programs with the words in their description**, marked "in the description".

Click a result to see it on the right: the channel with a **Tune to channel** button, and for a program its year, length, description, next time, a few later ones, and its IMDb and Internet Archive links. With [Tape stack](#tape-stack) on, a program also has a **Check out tape** button. An episode or a person's program opens the same way, with a button above it that goes back to the list. On phones the details open under the result.

The drop-down to the left of the search box lists only series, or movies: all of them, or one genre. Leave the box empty to see every one, or type to search within them. Movies are found with Wikidata, as in the Cable box, and only once you choose a genre.

Series, people and descriptions take a little longer to load than titles. Hidden channels and the TAPES channel are left out; channels the ★ Favorites button leaves out of the guide are included. At most 200 results are shown. The site's own search, the magnifying glass in the top bar, covers the next 24 hours and stays as it is.

### 24-hour clock

The header clock, guide time labels, Up Next times, and marathon tooltips show 19:00 instead of 7:00 PM. Switching it off restores the original text.

### Watcher count

Moves the total number of people watching from the guide's time row to the top bar, left of the clock, and shows it in full (1,328 instead of 1.3K). On phones and in windows up to 640 pixels wide, where the top bar has no room, it stays in the guide as the site shows it.

### Show breaks

Marks the break between two programs in the guide with a pale strip as wide as the break is long. Without it, the site draws each program up to the start of the next one. Clicking a strip does nothing. A break that is on now is not marked. The TAPES channel has none.

### Show previously aired program

On by default, as on the site: a program that already ended stays in the guide, before the playing one, while there is room for it. Switched off, its cell is empty and clicking it does nothing.

### Show play head

Marks the current time with a thin red line down the whole guide, behind the programs' titles. It moves as time passes, and is out of view when the guide is moved to later times.

### Titles only

Shows only the title of each program in the guide. The line under it goes away: the tags (**REWIND**, **[TV-MA]** and **ARCHIVE DIFFICULTIES**), the year and the length, and a marathon's number of shows. The block above the guide still shows them for the program that is playing. This works in the site's TV mode too. The Cable box is not affected.

### Series titles

Shows a program by its series: "Double Dare" instead of "Double Dare: Mad Dogs". The episode's name, season and number go before the description: "Mad Dogs," S2/Ep1, ... This applies in the guide, Now playing, Up next, the program card, the site's schedule pages, [Search](#search) and [Program list](#program-list). The lists of episodes in Search and Program list keep each episode's name, and so does the guide's tooltip. Where the site has no description to put the episode in, the title stays whole.

A channel's titles change once its line-up has loaded, a moment after its row comes into view. Marathons, the TAPES channel and the results of the site's own search keep their titles. This works in the site's TV mode too. The Cable box has its own setting, Series Titles in Guide Setup.

### Tape stack

A personal playlist of programs. With this on, a **Check out tape** button checks out the program shown: in the guide it sits at the right end of the WATCH / VIEW CHANNEL row, for the program the site's Now playing block shows. In watch mode it sits under the description in the player info. It is also on the site's program card, among its buttons, and in the details of any program in [Search](#search). On both, the program doesn't have to be playing. Checked-out programs show **Checked out**; pressing it again returns the tape. At most 5 tapes can be checked out at once (with 5 out, the button is disabled and its tooltip says why), and each is returned automatically 48 hours after checkout, which also takes it out of the stack. Tapes checked out before 0.42.12 start their 48 hours the first time that version loads. A marathon block can't be saved as one tape, but each show in its card's list has its own Check out tape button (needs Program information on). The guide's own button needs no other feature; opening a program's card needs Program information.

A checked-out tape keeps the program's details (description, director, stars, season and episode, IMDb link), so the TAPES channel shows them under the player. Tapes checked out before 0.42.7 get theirs after one page load.

Two tabs, **GUIDE** and **TAPES (n/5)**, sit at the right end of the bar above the guide, in line with Favorites, Hidden and Sort when those are on. TAPES hides the guide and those buttons and shows every tape you have checked out, one row each, in play order (the order of the TAPES channel):

- **☰**: drag a row to reorder
- **Play**: reloads the guide with the TAPES channel tuned in the preview, starting at that tape; you stay in the view you were in (guide or watch) and on the TAPES tab
- the tape's title, year and length
- **Due in**: a countdown to the tape's automatic return (hours and minutes; minutes and seconds in the last hour)
- **On / Off**: whether the channel plays the tape. A newly checked-out tape is On and goes to the end
- **Return** gives the tape back

The tapes in the stack also play as a channel. When the stack has tapes that are On, a **TAPES** channel is added at the bottom of the guide (the site shows its number as `--`, and a cassette as its icon) and plays them in stack order, one after another, looping, starting when the page loads, or at the tape you chose with **Play**. You tune it, watch it and rewind it like any other channel, except that commenting and reacting are switched off on it. Changes to the stack show up in the channel without a reload: it is added, updated or removed in the guide within a few seconds (the site re-reads its channel list when asked to; a channel with no tapes On is hidden).

Tapes are stored by Delve in your browser, apart from the settings, so **Reset all settings** keeps them and switching the feature off keeps them too. Nothing is sent anywhere; the TAPES channel exists only in your browser, and the site's player plays the same archive.org video files it plays for any channel.

### Program list

A list button on every channel in the guide, to the right of the channel's name, opens a window as wide as the guide with every program in that channel's line-up, from A to Z. The TAPES channel has no list button. Programs that the channel's previous line-up did not have are tagged **NEW**, and **ALL** / **NEW** / **REMOVED** at the top shows all of them, only those, or the programs that only the previous line-up had. Beside them are the number of programs listed and their total run time in hours and minutes, and under those the version of the channel's line-up on the air and the day it went live.

The list is on the left. The panel on the right shows the selected program: its description, when it is next on (up to 14 days ahead) and its Internet Archive and IMDb links. The first program is selected when the window opens. On phones there is only the list, and a program's details open under it when you tap it. **<** and **>** at the top left show the previous or next channel's programs, in the order the guide shows its channels, without tuning. Past the last channel they go back to the first, and channels hidden from the guide are skipped. **ALL**, **NEW** or **REMOVED** stays as you set it. Close the window with ✕ or a click outside it.

### Group marathons

How the guide shows a marathon, several short programs in a row that the site draws as one block. The three choices are near the bottom of the Delve menu's Guide page:

- **On** (default): as on the site.
- **Container**: one block with the marathon's name, number of shows and length on top, and a line under it where each program starts. Point at a program's part to see its title.
- **Off**: every program has a cell of its own. Cells of short programs are narrow; point at one to see its whole title.

With Container and Off, clicking a program that has not started opens its own card, with its time, description and a **Watch channel** button. It has no reminder button; the marathon's card does. In Container, clicking the marathon's name opens the marathon's card. A program or marathon that is playing or already aired tunes the channel when clicked, unless [Program information](#program-information) is on, which opens its card. The Cable box has its own Group Marathons setting.

### Time window

How many hours the guide shows at once: **1:30**, **3:00** (default, as on the site) or **6:00**. The choices are at the bottom of the Delve menu's Guide page. The guide still moves half an hour at a time. At 6:00 the time row marks whole hours only. On phones the guide always shows one hour. The Cable box is not affected.

### Short programs

When a program's cell in the guide is too narrow for its title, a short line at the cell's left edge takes the title's place, as in the Cable box's guide. Point at the cell to see the whole title. This is always on, in the site's TV mode too.

## Player

The buttons these player features add (THEATER, PICTURE, AUDIO, TUBE, WATERMARK, AUTO) are icons in the key row; hover one for its name. AUDIO sits before the site's mute button; PICTURE (or TUBE), WATERMARK and THEATER sit together at the end of the row, after the site's fullscreen button; AUTO sits next to the site's SPELUNK button. On a phone all of them are in the site's **MORE** row: the site's own keys on one line and Delve's keys, all the same width, on a line beneath.

### Theater mode

A **THEATER** button in the player's key row, in watch and channel mode. The video fills the whole window on black, with no header, guide or footer; the player's key row sits over the bottom of the picture, so PICTURE and the other buttons still work.

Theater is black whatever the color palette: the key row's buttons and popups are black with light gray text, and the page behind is black.

Pressing the **THEATER** button again goes back, and so does leaving the watch view. Changing channel keeps theater mode on. After 3 seconds without mouse movement the key row slides down out of view and the mouse pointer hides; moving the mouse brings them back. Theater mode is not remembered between visits.

![Theater mode with the key row over the picture](images/theater.png)

### Picture tweaks

A **PICTURE** button in the player's key row, in watch and channel mode, opens a panel. Picture tweaks and [Tube](#tube) cannot be on together: switching one on switches the other off. The video changes as you drag, in every view. Click elsewhere to close. The settings are remembered.

| Control | Range |
|---|---|
| **Brightness**, **Contrast** | 50% to 150% |
| **Saturation** | 0% to 200% |
| **Dim** | 0% to 90% toward black |
| **Zoom** | 50% to 150% |
| **Width**, **Height** | 50% to 150% each, stretching one direction only |
| **Left / right**, **Up / down** | Up to 25% either way, like a TV's overscan: the picture moves, the far edge is cut off and black shows on the other side |
| **Crop** | Off, 4:3, 16:9 or 21:9: the largest box of that shape that fits the player, centered |
| **Crop fit** | **Fill** scales the picture to the box, cutting what overflows; **Fit** scales it to fit inside, cutting nothing |

![The PICTURE panel](images/picture-panel.png)

### Audio tweaks

An **AUDIO** button appears just left of the mute button in watch and channel mode. It opens a panel with two tabs, **Volume** and **Sound**. It opens on Volume after each page load. The controls, Volume tab first:

![The AUDIO panel](images/audio-panel.png)

| Control | What it does |
|---|---|
| *Volume tab* | |
| **Volume boost** | A slider from 50% to 400%: above 100% for channels that play too quietly, below it for ones that play too loud. |
| **Leveling** and **Target loudness** | Evens out the volume: quiet channels are lifted and loud ones trimmed toward the target (-30 to -10 LUFS, -23 by default), with a limiter to prevent clipping. The sound fades in when you change channel. |
| **Hold level** | Auto, On or Off; Off by default. Only matters with Leveling on. **Auto** keeps the show's gain while the sound is 10 dB or more below that tape's usual loudness, so quiet scenes stay quiet instead of being turned up. Usual loudness is an average over about the last five minutes, so a tape that turns quiet for good is leveled again. **On** freezes the show's leveling at its current gain (shown next to the label) until the next show, or until you turn Leveling off or reload; then your last choice of Auto or Off is back. It can be picked once Leveling is running. Bumps keep leveling. |
| **Bumps match tape** | Only matters with Leveling on. Audio tweaks also apply to the bumps and up-next cards between shows (boost, Night mode, Hiss reduction, Hum filter, Bass boost, Equalizer, Mono, Stereo width, Pseudo-stereo, Sound effect, Digital compression, Reverb and Leveling). The site plays them 10.5 dB quieter than the show; with this Off that gap stays, with it On Leveling brings them to the show's loudness. |
| **Night mode** | Compresses the sound: loud moments are pulled down toward the quiet ones, so you can keep the volume low without losing the dialogue. |
| *Sound tab* | |
| **Hiss reduction** | Off, Light, Strong or Removed. **Light** turns the highs above 6 kHz down by 6 dB, which softens tape and stream hiss and makes everything sound a little duller. **Strong** cuts everything above 4.8 kHz, for tapes with loud hiss or buzz; tapes with real highs sound clearly duller. **Removed** learns the steady noise under the show, taking about 1.5 seconds on each new show, and subtracts it across the whole range. It plays the sound about 0.04 seconds late, and long held notes can be softened along with the noise. |
| **Hum filter** | Off, Auto, 50 Hz or 60 Hz. Cuts mains hum and its overtones with narrow notches, leaving the rest of the sound alone. Auto tests each tape when it starts: it listens for about 6 seconds, skipping near silence, with the filter off, then cuts 50 or 60 Hz, or nothing if it hears no hum. It stays selected, also after a reload, until you pick another choice; select it again to repeat the test on the same tape. |
| **Equalizer** | Five vertical sliders, one per band, each from -12 to +12 dB: Bass (80 Hz), Low mids (250 Hz), Mids (1 kHz), Voice (3 kHz) and Treble (8 kHz). The presets Flat, Voice, Warm, Bright and Bass set all five at once; the matching preset stays lit. The section is folded shut each time the page loads; its heading shows the preset in use, or Custom. |
| **Mono** | A row of five choices: **Off**, **Auto**, **Left**, **Mix**, **Right**. Left or Right plays that channel in both ears and Mix plays both mixed (at half level), for files with sound in one ear only. |
| **Audio sync** | -500 to +500 ms. Minus plays the sound earlier, plus later, for sources whose sound is out of step with the picture. The buffer reloads once you let go of the slider (or pause for a moment), so the video stalls for a second per adjustment, not per step. With Audio tweaks off, no offset is applied. |
| *Effects tab* | |
| **Sound effect** | Off, FM, AM or Small speaker, one at a time; Off by default. **FM** keeps stereo and cuts the highs above about 12 kHz, which many old tapes don't have, so it can be hard to hear. **AM** is mono and muffled, with little deep bass and almost nothing above 5 kHz. **Small speaker** is mono, thin and boxy, with a slight distortion that grows with the volume. |
| **Digital compression** | Off, MP3, Web video or Dial-up; Off by default. Drops detail from the sound the way low-quality downloads do. **MP3** is slightly watery, with nothing above 11 kHz. **Web video** is mono, swirly and dull, with nothing above 5.5 kHz. **Dial-up** is mono and garbled, with nothing above 3.4 kHz. Each plays the sound about 0.04 seconds late, which Audio sync can make up for. It works together with Sound effect and Reverb. |
| **Reverb** and **Reverb amount** | Off, Room, Theater or Hall; Off by default. Adds the echo of a room (about 0.4 seconds), a theater (about 1 second) or a hall (about 2 seconds). The echo differs in each ear, so mono tapes sound wider. Reverb amount, 50% by default, sets how loud the echo is; near 100% it is louder than the tape, so speech gets hard to follow. It works together with Sound effect. |
| **Bass boost** | A slider from Off to 100%, Off by default. Lifts quiet bass most (by up to about 10 dB) and loud bass much less, so weak lows get fuller without booming. Needs speakers or headphones that can play low notes. |
| **Stereo width** | 0% to 200%, 100% by default. Lower narrows the sound toward the middle (0% is mono); higher spreads it wider than recorded. |
| **Pseudo-stereo** | Spreads a mono tape across both speakers by adding a slightly delayed copy of the middle frequencies to one side and taking it from the other. Played in mono, it still sounds the same as the original. |
| **Music overlay** | On by default, as on the site. On its silent film channels the site plays music over the tapes and mutes the tape's own sound, or plays it faintly. Off silences that music and plays the tape's own sound at your volume, in Watch and Chat; a tape without sound is then silent. Bumps, ads and the projector hum (below) don't change. |
| **Projector hum** | On by default, as on the site. On its silent film channels the site adds a faint projector sound in Watch and Chat. Off silences it. |

**Auto** (in the Mono row) tests each tape when it starts. It plays Mix until it has heard about ten seconds of sound louder than -45 LUFS in either channel, then picks for you:

- a dead side (30 dB or more quieter): plays the other side in both ears;
- sides that differ by 1 dB or more: Mix;
- evenly balanced sound: normal stereo.

Auto stays selected, also after a reload, until you pick another choice. Select Auto again to repeat the test on the same tape.

All of these are remembered, and they apply to every channel: Delve does not reset Audio sync or Mono when you change channel, so set them back to 0 ms and Off if a channel doesn't need them (Mono's Auto tests each tape by itself). Leveling starts fresh on each channel.

**How it works.** The site's video comes straight from archive.org, and a browser won't let a script process the sound of a video from another website. So, while Audio tweaks is on, Delve plays the stream itself: it fetches the video from archive.org in pieces, with audio and video fetched separately, and feeds it to the player. Seeking works as usual. Music the site plays from archive.org (channel music and some bump tracks) is downloaded whole the same way and played from that copy, so the audio settings reach it too; until the copy is in, it plays as the site made it. Tampermonkey may ask you once to allow connections to `archive.org`; allow it.

- **Faster channel changes.** Once a minute of the current video is loaded, Delve also loads the index (the part a video needs before it can start) of what is on now on the next channel and the previous channel, and on your favorite channels when [Preload favorites](#preload-favorites) is on. This is usually 1 to 6 MB per channel, and can be over 30 MB for a very long tape. It loads one at a time, skips hidden channels, and checks for new programs every minute.
- Other channels whose files store the index at the end (very large files) can take a little longer to start.
- When requests to archive.org fail, the part already loaded (up to about a minute, sometimes more) plays on while Delve keeps trying, every three seconds after the first two tries. If it runs out, the site is told that the stream failed, as if its own had: it shows its tuning screen, tries again, and after about half a minute shows PROGRAM UNAVAILABLE with a RETUNE button. The Cable box hides those screens, so there Delve keeps trying by itself, with a frozen or black picture and a ONE MOMENT PLEASE box until the stream is back.
- If the first stream after a page load can't be played this way, the site plays it as before, and the audio tweaks do nothing for that stream.
- Once a stream has been swapped, switching Audio tweaks off keeps the swap until you reload the page, with the boost back at 100%.
- Bumps and up-next cards join Delve's audio once the first stream has played, and stay in it until you reload (they pass unchanged with Audio tweaks off). Channels that play sound apart from the video (such as the music and projector hum on Vacation Slides) are handled the same way, and Leveling measures only the video and bumps. If one of these can't be loaded this way it plays as the site made it, without Audio tweaks. On iPhone and iPad the site already routes them itself, so Audio tweaks don't reach them there.
- If a stream can't be swapped *after* another channel has already been, Delve has the site rebuild its video player, because the old one would play that stream silent. This adds a moment to the start and leaves the site's fullscreen. The stream then plays with the site's own sound, without the audio tweaks, and the next channel is swapped again.

### Preload favorites

Loads the start of what is on now on your favorite channels, so they start faster when you change to one. It needs [Audio tweaks](#audio-tweaks): while that is off, the switch is grayed out and shows as off, and your choice is kept. It uses more data; see **Faster channel changes** there.

### Watermark

A **WATERMARK** button in the player's key row opens a popup that puts the channel's logo over a corner of the visible picture, not over the black bars. With Picture tweaks on, the corner is that of the picture where it meets the Crop box, after Zoom and alignment.

- **On/Off** (the watermark is Off until you turn it on in the popup)
- **Size**: 4% to 20% of the visible picture's height
- **Opacity**: 1% to 50%, in 1% steps
- **Corner**
- **In from the side** and **In from the top/bottom**: move the logo away from the corner, 0% to 50% of the visible picture's width and height
- **Logo**: Original, or **B&W** (the logo without its background, drawn in white and grays)

With Tube on, the logo is drawn into the picture and bends with the tube's curve (it is flat during a bump).

The settings are remembered.

![The WATERMARK popup, with the logo at the top left of the picture](images/watermark-popup.png)

### Tube

![Tube looks: the plain picture, then four built-in screens and a glass, lighting and reflection setup, some with a cabinet](images/tube-looks.png)

A **TUBE** button in the player's key row opens a popup that redraws the video like an old CRT TV, on a canvas over the video. Tube and [Picture tweaks](#picture-tweaks) cannot be on together: switching one on switches the other off. The settings are remembered.

The popup has three tabs and opens on **Presets**. It scrolls when the window is short.

While a bump or the up-next card is on screen, the tube redraws it as its picture, so it bends and scans like the show; a bump's music line is shown as a closed caption on the tube. Tuning shows the tube's own static.

#### Presets tab

A click applies a preset, and the one matching the current look is lit.

- **Built-in screens**: Consumer TV, Trinitron, Arcade cabinet, Green terminal, Clean CRT, Subtle scanlines and Tau's Tube. Only Tau's Tube also changes the cabinet.
- **Built-in cabinets**: No cabinet, Pro monitor, Trinitron, Terminal, Consumer TV and Arcade cabinet. They set only the cabinet.
- **My presets**: your own saved looks. Type a name and press Save to store the whole look (every Tube setting except the on switch). Saving under an existing name replaces it, and × deletes a saved one. The **Overwrite** row at the top (Both, Cabinet or Screen) decides which part of a saved look a click applies.

#### Basic tab

Combo sliders, each moving several Advanced sliders at once, and a button:

| Control | Range | What it does |
|---|---|---|
| **Screen size** | Small to Large | Sets Curvature, Corners, Glass thickness and Tint. A small screen is more curved, rounder and thicker, with less tint. |
| **Ambient lighting** | Dark to Bright | Sets Ambient, both Veiling glare sliders, the glare size, Frame glow (high when dark, low when bright) and Shadow sharpness and length (soft and short when dark, crisp and long when bright). It also moves your Diffusion, Halation, Tint, Brightness, Saturation and Dim by the amount you slide: a bright room washes the picture out and a dark one boosts it. |
| **Screen brightness** | Dim to Bright | Shifts Brightness, Gamma, Dim, Bloom and Halation together. |
| **Tube age** | Fresh to Worn | Sets Burn-in and Afterglow, and adds to Halation, Diffusion and Color fringing. |
| **Moire reduction** | Off to Max | Lowers Scanlines and Mask strength by up to 50 points over the slider. Its **Decouple from curve** button turns Follow curve off for both the scanlines and the mask. |
| **Dust and scratches** | On or off | Adds both to the glass, or clears them. |

#### Advanced tab

A list of groups: **Scanlines**, **Phosphor**, **Mask**, **Screen**, **Signal**, **Tuner**, **Glass**, **Cabinet**, **Lighting**, **Reflection** and **Picture**. Each folds open or shut with its arrow, and Tube remembers which are shut (all but Scanlines, Mask and Screen start shut).

The Scanlines, Mask and Screen sliders run from 0% to 100%. These are the controls in the Scanlines, Phosphor, Mask and Screen groups:

- **Scanlines**: how dark the gaps between the picture's lines are
- **Beam width**: how much of each line is lit (narrow lines show the gaps most)
- **Bloom** (off by default): bright areas swell and glow into the gaps around them, and the lit part of each line widens; it needs Scanlines above 0
- **Color fringing** (off by default): the red and blue parts of the picture drift apart toward the edges, as on a tube whose colors are out of line; 100% is about 3 px at the edge
- **Phosphor**: Color (the default) or a single-color tube, Green P1, Amber P3 or White P4; the picture is shown in that one color and the mask is switched off (Mask, Saturation and Tint then have no effect)
- **Afterglow**: how long a bright spot takes to fade after the picture moves on, 0 to 500 ms (0, the default, is off); a paused picture keeps fading until the trail is gone
- **Burn-in**: areas lit for a long time dim, building over about a minute of playing and lost on reload, 0 to 100% (0, the default, is off); a paused picture adds nothing
- **Mask**: how strongly the tube's screen pattern shows
- **Type** (in the Mask group): the pattern, Grille (stripes, the default), Shadow (a staggered grid of dots) or Slot (stripes broken by slots)
- **Follow curve** (in both the Scanlines and the Mask group, On by default): Off keeps the scanlines, or the mask, straight while the picture is still bowed by Curvature
- **Curvature**: bows the picture, and the scanlines with it
- **Deflection angle** (70°, 90° or 110°, 90° by default): how much the same curvature bends the picture; a wider angle bends it more
- **Corners**: rounds the picture's corners
- **Vignette**: darkens toward the corners; with Glass thickness on it also shades the picture's edge, deeper with a thicker glass and a higher Vignette

The Glass group holds the glass effects, all off until you raise them: **Diffusion** (a soft blur), **Halation** (a glow around bright areas), **Glass thickness** (a ring round the picture, black until the room's light falls on it, which shrinks to fit it), **Tint** with a **Tint color** (Smoked grey, Green, Bronze or Blue), and **Scratches** with a **Scratch count**, plus **Dust** (a film over the glass that looks half wiped off, mostly in left-to-right strokes with one or two up and down, leaves the middle of the screen nearly clear and cakes up in a narrow, uneven rim along the edges and in the corners, with fine specks over the glass, and also covers the ring Glass thickness makes round the picture, which takes the same light as the picture (Ambient, both glares, the reflection, the tint, the scratches and the shadows); it glints with Ambient and the glares, most under the directional glare, and dims the picture and casts a faint shadow along the Light direction), and **Smudges** (a faint, uneven oily haze over the glass, also over the ring; it is nearly invisible in a dark room and shines with Ambient and the glares, most under the directional glare). It is hidden while a bump or the up-next card shows.

The Cabinet group puts a monitor cabinet around the picture, off until you switch **Cabinet** to On. **Bezel** sets the frame's width (a share of the monitor's width, the picture shrinks to leave room), **Flat face** how much of that width is flat (drawn as the monitor's body, and the rest of the player is cut away outside the monitor's outline), the rest being a sloped plastic edge lit from the Lighting group's light direction (the top left by default), **Corner radius** how round the slope's outer corners are, and **Top and bottom thickness** how thick the slope is above and below the picture compared with the sides (the flat face stays as wide on every side, and the monitor always fills the video's height). **Frame glow** spills the picture's light onto the slope, **Glow specularity** turns that from a soft spill into a mirrored reflection of the picture's edges (starting at the glass's outer edge when Glass thickness is on), and **Glow update rate** sets how often the glow is redrawn (it never runs faster than the video). The glow is hidden while a bump or the up-next card shows.

The Lighting group is the room's light on the screen, all off until you raise it: **Ambient** (room light that lifts the blacks), **Veiling glare (directional)** with **Directional size** (a pale wash on the glass, strongest toward the light), **Veiling glare (even)** (the same wash all over), and **Shadow length** with **Shadow sharpness** (the cabinet bezel's shadow on the edge of the picture and on the slope; it needs the Cabinet on, and its reach follows the width of the slope, so a larger Flat face shortens it). With Glass thickness and Scratches both raised, the scratches also cast shadows. **Light direction** is the way the light travels, 0° to the right and 90° down, so the default 45° comes from the top left; it sets where the glare sits, which way the shadow falls and how the cabinet's slope is lit.

The Reflection group puts a pale reflection of a room object in the glass, off until you raise **Reflection**: a window, lamp, ceiling lights, bar, hotel lamps, big window, two windows, sunbeams or fireplace. Choosing a **Shape** also sets its size and place; **From** picks the side it comes from (by default opposite the shadow, following the Light direction), and the scale, foreshortening (either way on X and Y), edge sharpness and position sliders adjust it. Dust on the glass hides the reflection where it lies.

The Picture group holds Tube's own picture settings, the same controls and ranges as [Picture tweaks](#picture-tweaks) (Brightness, Contrast, Saturation, Dim, Zoom, Width, Height, Left / right, Up / down; except that Tube's Brightness and Contrast start at 0% instead of 50%), kept separately so that Picture's values are not changed, plus three that only Tube has: **Gamma** (lightens or darkens the mid-tones without moving black and white), **Tint** (rotates the colors toward green or magenta) and **White point** (4000 K is warmer, 12000 K is bluer, 6500 K is neutral). They move, scale and crop only the picture; the scanlines, mask, vignette and frame stay in place. **Aspect ratio** (Off, 4:3, 5:4, 16:9) sets the shape of the whole tube, Off matching the video, and **Picture fit** (Fill, Fit) chooses whether the video fills the tube, cutting off the overflow, or fits inside it with bars. The picture is drawn with 480 scan lines and 640 pixels per line (sharpness 0.3), fixed for now; a tube shorter than 960 pixels gets half its height in lines.

In the Signal group, **Type** is how clean the picture is when it reaches the tube: RGB is untouched; S-Video smears the color sideways so it is softer than the brightness; Composite does that more, delays the color slightly and adds dot crawl (a rainbow shimmer on color edges); RF does that a little more again and adds faint snow over the picture. **Ghost strength** (0% to 50%, off at 0%) lays a faint second copy of the picture to the right, as from a reflected signal, and **Ghost offset** (1 to 20 px) sets how far to the right.

In the Tuner group, **Type** (TV or VCR) changes the between-channels look: the TV shows static; the VCR shows a blue screen, tears the picture with tracking noise for a second when a channel arrives, and draws its own text, a status line (PLAY, PAUSE, FF, RW) and the channel number at the top left. While the site shows its static between channels, Tube draws its own snow inside the tube, so the scanlines, mask and curve apply to it. The channel number, channel info and tuning text are drawn in a dot-matrix font on the tube (the site's own are hidden), and captions are drawn on the tube too. Bumps, the ad hold and the up-next card get the scanlines, mask, vignette and frame over the whole player.

If the browser has no WebGL (LibreWolf and other privacy-hardened browsers often turn it off), the scanline, mask and frame layers are drawn on a normal canvas instead: the same picture, but it takes a moment to draw after a slider moves. That work runs in the background so playback keeps its frame rate, and a small "Drawing 42%" readout appears at the top left of the player while it runs. The console says so once.

### Volume slider

In the guide's compact player the site shows no volume slider. With this on, hovering the mute button opens a small volume slider above it, and it closes when the pointer leaves. Moving the slider changes the volume only; it does not mute or unmute.

### Auto spelunk

An icon key (a circular arrow, tooltip "Auto spelunk") next to the site's SPELUNK button opens a popup: **Off**, **15 s**, **30 s**, **1 min** or **5 min**. Pick an interval and Delve presses SPELUNK for you each time the fill that grows across the SPELUNK button reaches the end, so you land on a new random channel. Pressing SPELUNK yourself restarts the fill. The chosen interval is remembered, so auto spelunk carries on after you reload.

The popup's **Spelunk among** row switches between **All channels** and **★ Favorites**. With Favorites, both SPELUNK and the timer jump to a random starred channel other than the one you are on. The row only shows while the Favorites switch is on; with Favorites off, SPELUNK and the timer never pick from your stars. If you have no other starred channel, SPELUNK does its usual random jump.

### Lock playback controls

Blocks pause, rewind and fast forward: the player's buttons, dragging or clicking the scrub bar, jumping to a comment's time, the site's keys for them, and the pause of media keys and headsets. Play works whenever the video is paused, and Live always works. The blocked buttons are dimmed, with the tooltip "Playback controls are locked in Delve"; the scrub bar still shows the progress, and its comments still open.

The same switch is in the Cable box, under Cable Box Setup. There Pause, Rewind, Fast Forward and Go to Start do nothing, and All Keys leaves them out.

### Stay in Watch on refresh

The site opens a channel's Chat (or channel) page when you refresh in Watch. With this on, refreshing in Watch opens Watch again, on the same channel. Each refresh adds one more Guide step to the browser's Back button.

### Max reactions

The site shows at most 12 floating reactions at once and drops the rest. **x2** allows 24, **x3** 36, and **Uncapped** shows them all; **Normal**, the default, leaves the site's own alone. With a higher limit Delve draws the reactions itself, in the site's look and at the same moments. If you have hidden reactions on the site, they stay hidden. If their data can't be loaded, the site's own show.

The same setting is in the Cable box, under Comments and Reactions.

## Always on

### Volume and mute

- Your volume is remembered between visits.
- Whether you left the video muted is remembered too. If you left it unmuted, the first click or key press on the page unmutes it (browsers don't allow sound before that).
- A mute button is added to the guide's controls when the site hasn't drawn its own.

### TV link

The site's Pages menu (☰) has a **TV** link that opens the site's TV mode. Most features you turned on work there too (Troubleshooting lists [those that are off](#troubleshooting)), and its MENU has a [DELVE row](#the-delve-row-in-tv-mode).

### The DELVE row in TV mode

The MENU of the site's TV mode, on the bar over the video, has a **DELVE** row at the bottom. It opens a page made for a remote or the arrow keys: up and down pick a row, left and right change it, and Back goes up one page. With a mouse, click **‹** or **›**.

- **PICTURE**, **AUDIO** and **WATERMARK** open the settings of [Picture tweaks](#picture-tweaks), [Audio tweaks](#audio-tweaks) and [Watermark](#watermark). Each row is there only while its feature is on in the Delve menu. Audio has a page each for Volume, Sound and Effects.
- **PLAYBACK CONTROLS** set to OFF is [Lock playback controls](#lock-playback-controls).
- **SHOW MOUSE**, off by default: TV mode always hides the mouse pointer. When on, the pointer shows while you move the mouse and hides after 3 seconds without movement.

### Updates

About once an hour Delve reads the version number of the published script on GitHub. When a newer one exists, the DELVE button (on a phone, the ☰ button) pulses with a gold glow, and the Cable box's quick menu says so. The menu's **About** page shows the installed version and a button. When an update is available it reads **Update Available** (gold) and opens the script (in a new tab on phones and tablets) so your userscript extension can install it, and the page reloads when you come back to it; otherwise it reads **Check for Updates** and checks GitHub right away.

**What's new** (beside the update button) opens in the menu's window, on the notes of the version you have installed (marked **Yours**).

- **List by** picks what the list on the left holds: versions (newest first), dates, areas, features, screens, settings, the kind of problem fixed, devices, keys and more. In every list but Version and Type of change, buttons narrow the changes down to Added, Changed, Removed or Fixed.
- **The search box** finds changes by their words, tags, version number, or another name of a feature: "crt" finds Tube. It works together with **List by**.
- **The links on a change** open its version, date, area or feature, or the later version that changed or removed it.

**Back** returns to the menu. It is read from `changelog-index.json` on GitHub when you open it, so it also lists versions you haven't installed yet.

## Your settings

Everything is saved by your userscript extension, in your browser, and kept between visits: view type, video side, scroll-down video size, skin, palette, mode, the menu page you used last, the favorites-only toggle, hidden channels, sort, volume, mute, the audio settings (boost, leveling, its target and Hold level's Auto, Bumps match tape, night mode, hiss reduction, hum filter, Bass boost, equalizer, Mono and its choice, stereo width, pseudo-stereo, sync, Sound effect, Digital compression, Reverb and its amount, Music overlay, Projector hum), the picture settings, the watermark settings, the Tube settings, the auto spelunk interval and its All channels / Favorites choice, the Cable box's settings and keys, Show Mouse in TV mode, the guide's Group marathons and Time window choices, and the feature switches. Your saved tapes, the stack and the Cable box's list of video heights are stored separately. None of it is sent anywhere. Favorites are the site's own list (see [Favorites](#favorites)), so the site keeps them, and **Reset all settings** leaves them alone. The Cable box's settings and keys, its other favorite lists, reminders and saved searches are saved with Delve's settings, so the reset deletes them.

## Troubleshooting

- **The DELVE button isn't there:** check that Tampermonkey or Violentmonkey is enabled for `spelunkr.tv` and that only one Delve script is installed.
- **Some features are off in the site's TV mode** (`?tv`), because they don't fit it: View type, Scroll-down video size, Favorites, Hide channels, Sort, Search, Show breaks, Show play head, Group marathons, Time window, Program information, Program list, Show previously aired program, Tape stack, Tube, Theater mode, Volume slider, Auto spelunk and Stay in Watch on refresh. The Delve menu shows them as off there; your choices are kept for normal pages. Audio tweaks, Preload favorites, Picture tweaks and Watermark work there with the same settings as on a normal page. TV mode hides their buttons; change the settings of all but Preload favorites under DELVE in its MENU.
- **Split looks like Wide:** your window is under 1400 px wide.
- **Descriptions or links are missing:** not every program has an IMDb or Archive entry, and descriptions come from `data.spelunkr.tv`. Make sure your userscript extension allows that connection.
- **Audio tweaks: a channel has no sound or the AUDIO button does nothing:** that stream couldn't be played through Delve (see the Delve messages in the browser console, which start with `[delve]`). Reload the page; if the channel keeps failing, switch Audio tweaks off for it.
- **Audio tweaks: Tampermonkey asks about archive.org:** that is the stream fetch described under [Audio tweaks](#audio-tweaks). Allow it, or the feature can't work.
- **Something looks wrong after a site update:** Delve depends on the site's page structure, so site changes can break it. Reload first, then report the problem.

## Planned

Ideas under consideration:

- More color palettes and skins
- Hotkeys on the normal site (the Cable box has its own)
- An ambient screensaver mode on the normal site

## License

[MIT](LICENSE). Keep the copyright notice if you copy or modify the script.
