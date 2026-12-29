# Delve

Quality-of-life tools for [Spelunkr](https://spelunkr.tv/). Delve is a userscript that adds things the site doesn't have yet: more ways to lay out the guide, program info on click, favorites, sorting, picture and audio tweaks, an old-CRT look for the video, and more. It uses the site's own fonts, colors and buttons, so it looks like part of the site.

![Delve's Wide view of the Spelunkr guide](images/guide-wide.png)

> **Written mainly by Claude.** This project is mostly written by Claude, an AI model made by Anthropic. The author decides what it does and how it behaves.

> **Not affiliated.** Delve is an unofficial, fan-made userscript. It is not made, endorsed or supported by Spelunkr or its team.

> **Status:** Delve is a rewrite of a personal userscript, made public because certain features are requested so often in the official Spelunkr Discord. Features from the original script are being brought over one at a time.

## Install

1. Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension.
2. Click **[Install Delve](https://raw.githubusercontent.com/tau-samsara/delve/main/delve.user.js)**. Tampermonkey opens an install page; click **Install**.
3. Open [spelunkr.tv](https://spelunkr.tv/). A **DELVE** button now appears in the top bar (on a phone, in the ☰ menu).
4. Click **DELVE** and switch on the features you want. They are all off until you do.

Installing from that link also turns on automatic updates: Tampermonkey checks for new versions on its own (daily by default). If you pasted the script in by hand instead, it won't update itself.

### What it connects to

The script only runs on `spelunkr.tv`. Outside requests:

| Host | Why | When |
|---|---|---|
| `data.spelunkr.tv` | Program descriptions, the channel list, line-ups, the list of subtitled programs and the list of tapes whose archive server is offline (the site's own data host) | When you look up a program, open the Cable box, or watch with Audio tweaks on |
| `raw.githubusercontent.com` | The published version number, and the changelog | About once an hour; the changelog when you open **What's new**, or Messages in the Cable box |
| `archive.org` | The video streams, the start of nearby and favorite channels' videos (see [Audio tweaks](#audio-tweaks)), and music the site plays from archive.org | Only with Audio tweaks on |
| `archive.org` | A video file's height, for the picture size icon (LD to 8K) | In the Cable box, once for each tape whose details you look at; the answer is saved |
| `query.wikidata.org` | Which programs are movies, and their genres. It is sent the IMDb IDs of long programs, or their titles | In the Cable box, once for each program of the channels you look at in the guides (all channels when you open Movies); the answers are saved |
| `cdn.jsdelivr.net` | The MP4Box library (pinned to one version and checked against a hash by Tampermonkey). Only Audio tweaks uses it | Tampermonkey downloads it when it installs or updates Delve |

## The DELVE menu

Click **DELVE** in the top bar (at the far right, after the clock). It's on every page of the site; on the landing page it sits with the Directory, About and Updates links. On a phone, DELVE is the last item in the site's ☰ menu. A drawer slides in from the right. Click anywhere outside it, or the **✕**, to close it. The drawer also closes when you go to another page.

The drawer has four groups: **Layout**, **Theme**, **Guide** and **Player**. Click a group's arrow to fold or unfold it; the drawer remembers which are folded. The title and the footer stay in place while the list scrolls. **Reset all settings** in the footer puts every setting back to its default, including your remembered volume; click it twice to confirm. Your favorites (the site keeps them) and your tapes are left alone, but everything you set in the Cable box goes too: its settings and keys, its other [favorite lists](#cable-box-favorite-lists), [reminders](#cable-box-reminders) and [saved searches](#cable-box-saved-searches).

Every feature has an On/Off switch and is **off by default**. Below the groups, the **CABLE BOX** button opens the [Cable box](#cable-box) in the same tab.

![The DELVE drawer](images/drawer.png)

## Features

| Group | Feature |
|---|---|
| Layout | [View type](#view-type) |
| Theme | [Skin](#skin) · [Palette](#palette) · [Mode](#mode) |
| Guide | [Program information](#program-information) · [Favorites](#favorites) · [Hide channels](#hide-channels) · [Sort](#sort) · [24-hour clock](#24-hour-clock) · [Tape stack](#tape-stack) |
| Player | [Theater mode](#theater-mode) · [Picture tweaks](#picture-tweaks) · [Audio tweaks](#audio-tweaks) · [Watermark](#watermark) · [Tube](#tube) · [Volume slider](#volume-slider) · [Auto spelunk](#auto-spelunk) |

Two things work without a switch: [volume and mute](#volume-and-mute) and [updates](#updates). The [Cable box](#cable-box) has its own address instead of a switch.

## Layout

### View type

Changes how the guide page is arranged. Pick one in the drawer:

| View | What it does |
|---|---|
| **Default** | The site's normal layout. |
| **Wide** | Uses the full window width. The video and info sit above the guide (at most 44% of the window height), and the guide fills the rest. |
| **Split** | Video and info on one half of the screen, the guide on the other half. Needs a window at least 1400 px wide; on narrower windows it falls back to Wide. |
| **Adaptive** | Picks for you based on window width: Default when narrow, Wide in the middle, Split on very wide screens. |

**Video side** (Left / Right) chooses which half the video takes in Split, and in Default and Wide it puts the video column on that side too.

![Split view with the video on the left](images/split.png)

Wide and Split also apply to watch mode and channel mode, with smooth transitions between modes. In watch mode, Wide puts the guide below the video; Split puts the video on one half and the guide on the other, with no page scrolling. On phone-width windows (768 px and under) the site's own single-column layout is used and Delve steps aside.

## Theme

### Skin

The first drop-down in the Theme group. **Classic (Default)** is the site's own look. **Minimalist** keeps every element and restyles it: a plain sans-serif at a lighter weight instead of the pixel fonts, flat fills instead of gradients, a single thin frame instead of the stepped rings, and no text shadows. Every border and frame is 1 px, and the video, info and guide cards (and, in channel view, the video and chat) have no gap between them: they touch, share one line where they meet, and line up on both sides, in every layout and on a phone. The only thing it hides is the small channel logo beside each channel in the guide. It takes its colors from the Palette, so it works with Blue, Teal, Pink, Graphite, Coastal, Stormy Morning, Matinee, Lichen and Driftwood. Like the palettes, it needs the site's default look and does nothing if you have switched the site to another skin.

### Palette

A drop-down under Skin recolors the site's default look. **Blue (Default)** is the site's own colors and is the default; **Teal** (it has a dark and a light version), **Pink** (hot pink; it has a dark and a light version), **Graphite** (near-black and gray, with a muted gold for what was yellow; it has a dark and a light version, the light one warm bone paper with a deep brass highlight), **Coastal** (cream and mint with steel blue and orange accents; it has a dark and a light version, the dark one deep sea blue with orange), **Stormy Morning** (blue-gray, with amber highlights; it has a dark and a light version), **Matinee** (wine and oxblood with amber highlights; it has a dark and a light version), **Lichen** (evergreen with a cream highlight; it has a dark and a light version) and **Driftwood** (muted warm gray and cream with blue highlights; it has a dark and a light version) replace its indigo and blue. Teal and Stormy Morning turn the yellow amber; the light Coastal turns it burnt orange and flips the text to dark, the dark Coastal turns it orange; the dark Pink keeps it yellow and the light Pink turns it deep violet. Layout, fonts and sizes stay as they are, Delve's own panels follow the palette, and it applies to every page of the site. Channel logos, the channel number badges on the Schedule page and the pictures in Updates keep their own colors. The home page's offer panel changes its paper, text and photo to suit. The palettes need the site's default look (the one it opens with) and do nothing if you have switched the site to another skin. It is saved like the other settings.

### Mode

A drop-down under Palette: **Auto** (the default) follows your system's light or dark setting; **Light** and **Dark** force one. Each palette can have a light and a dark version; a palette with only one version keeps showing it whatever the mode. Teal, Pink, Graphite, Coastal, Stormy Morning, Matinee, Lichen and Driftwood have both versions (Blue (Default) has one), so Mode changes nothing for that one.

## Guide

### Program information

Adds IMDb and Internet Archive links to the site's program cards, and makes the playing program open its card.

- Click a program in the guide and the site opens its program card under the channel's row. With this on, the card also shows links to **IMDb** and the **Internet Archive**, each with a small copy-link button, under the description.
- Clicking the program that is playing now opens its card instead of tuning the channel, as for a program that has not started. Click it again to close the card.
- The same links appear under the currently playing program in the guide, watch and channel views.

### Favorites

Every channel in the guide has a star at the left. Click it to mark or unmark a channel (it won't tune the channel). On a channel's own page a **FAVORITE** button (gold while the channel is starred) sits above the WATCH and GUIDE buttons. Use the **★ Favorites** button in the guide toolbar to show only your favorites.

The stars use the site's own favorites list, the one on its Profile page that the site's FAV key flips through: a channel starred in either place is starred in both, and when you are signed in to the site the list follows your account. Delve's star takes the place of the site's small one next to the channel number. Favorites that Delve kept in its own list, before it used the site's, are added to the site's list the first time the new version loads.

![Starred channels in the guide](images/favorites.png)

![The Favorites button on, showing only starred channels](images/favorites-filtered.png)

### Hide channels

Every channel gets a small **✕** beside its star. Click it to hide that channel from the guide (it won't tune the channel). The **⊘ Hidden** button in the guide toolbar shows the hidden channels again, dimmed, with a **↺** to bring one back.

Hidden channels are skipped:

- Flipping with Channel Up / Down (the buttons or W and S) passes over them.
- SPELUNK (the button or R) and the Auto spelunk timer never stay on one.
- While shown dimmed, a click on them does nothing except ↺.

If you reach a hidden channel some other way (typing its address, for example), the video's stream is removed, so nothing plays. On a channel's own page a **HIDE CHANNEL** button above WATCH and GUIDE hides it (the stream is removed at once); the same button, now **UNHIDE CHANNEL**, brings it back.

### Sort

The **Sort** drop-down in the guide toolbar orders the channels by:

- Channel #
- Name
- Most watched (by viewer count)
- Favorites first

When the order changes while you watch (for example a channel's viewer count rises), a channel that moves up flashes briefly in yellow.

![The Sort drop-down open](images/guide-sort.png)

![Sorted by Most watched](images/guide-sort-most-watched.png)

![Sorted with favorites first](images/guide-sort-favorites.png)

### 24-hour clock

The header clock, guide time labels, Up Next times, and marathon tooltips show 19:00 instead of 7:00 PM. Switching it off restores the original text.

### Tape stack

A personal playlist of programs. With this on, a **Check out tape** button checks out the program shown: in the guide it sits at the right end of the WATCH / VIEW CHANNEL row, for the program the site's Now playing block shows. In watch mode it sits under the description in the player info. It is also on the site's program card, among its buttons, while that card's program is playing. Checked-out programs show **Checked out**; pressing it again returns the tape. At most 5 tapes can be checked out at once (with 5 out, the button is disabled and its tooltip says why), and each is returned automatically 48 hours after checkout, which also takes it out of the stack. Tapes checked out before 0.42.12 start their 48 hours the first time that version loads. A marathon block can't be saved as one tape, but each show in its card's list has its own Check out tape button (needs Program information on). The guide's own button needs no other feature; opening a program's card needs Program information.

A checked-out tape keeps the program's details (description, director, stars, season and episode, IMDb link), so the TAPES channel shows them under the player. Tapes checked out before 0.42.7 get theirs after one page load.

The guide panel gets two tabs, **GUIDE** and **TAPES (n/5)**. TAPES hides the guide and shows every tape you have checked out, one row each, in play order (the order of the TAPES channel):

- **☰**: drag a row to reorder
- **Play**: reloads the guide with the TAPES channel tuned in the preview, starting at that tape; you stay in the view you were in (guide or watch) and on the TAPES tab
- the tape's title, year and length
- **Due in**: a countdown to the tape's automatic return (hours and minutes; minutes and seconds in the last hour)
- **On / Off**: whether the channel plays the tape. A newly checked-out tape is On and goes to the end
- **Return** gives the tape back

The tapes in the stack also play as a channel. When the stack has tapes that are On, a **TAPES** channel is added at the bottom of the guide (the site shows its number as `--`, and a cassette as its icon) and plays them in stack order, one after another, looping, starting when the page loads, or at the tape you chose with **Play**. You tune it, watch it and rewind it like any other channel, except that commenting and reacting are switched off on it. Changes to the stack show up in the channel without a reload: it is added, updated or removed in the guide within a few seconds (the site re-reads its channel list when asked to; a channel with no tapes On is hidden).

Tapes are stored by Delve in your browser, apart from the settings, so **Reset all settings** keeps them and switching the feature off keeps them too. Nothing is sent anywhere; the TAPES channel exists only in your browser, and the site's player plays the same archive.org video files it plays for any channel.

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
| **Hold level** | Only works with Leveling on and running. Freezes the show's leveling at its current gain (shown next to the label) until the next show, or until you turn it or Leveling off. Bumps keep leveling. It is not saved; a reload releases it. |
| **Bumps match tape** | Only matters with Leveling on. Audio tweaks also apply to the bumps and up-next cards between shows (boost, Night mode, Hiss reduction, Hum filter, Equalizer, Mono, Stereo width, Pseudo-stereo and Leveling). The site plays them 10.5 dB quieter than the show; with this Off that gap stays, with it On Leveling brings them to the show's loudness. |
| **Night mode** | Compresses the sound: loud moments are pulled down toward the quiet ones, so you can keep the volume low without losing the dialogue. |
| *Sound tab* | |
| **Hiss reduction** | Off, Light, Strong or Removed. **Light** turns the highs above 6 kHz down by 6 dB, which softens tape and stream hiss and makes everything sound a little duller. **Strong** cuts everything above 4.8 kHz, for tapes with loud hiss or buzz; tapes with real highs sound clearly duller. **Removed** learns the steady noise under the show, taking about 1.5 seconds on each new show, and subtracts it across the whole range. It plays the sound about 0.04 seconds late, and long held notes can be softened along with the noise. |
| **Hum filter** | Off, Auto, 50 Hz or 60 Hz. Cuts mains hum and its overtones with narrow notches, leaving the rest of the sound alone. Auto listens to the show for about 6 seconds of play, then picks 50 or 60 Hz; if it hears no hum, the choice you had stays. |
| **Equalizer** | Five vertical sliders, one per band, each from -12 to +12 dB: Bass (80 Hz), Low mids (250 Hz), Mids (1 kHz), Voice (3 kHz) and Treble (8 kHz). The presets Flat, Voice, Warm, Bright and Bass set all five at once; the matching preset stays lit. The section is folded shut each time the page loads; its heading shows the preset in use, or Custom. |
| **Mono** | A row of five choices: **Off**, **Auto**, **Left**, **Mix**, **Right**. Left or Right plays that channel in both ears and Mix plays both mixed (at half level), for files with sound in one ear only. |
| **Stereo width** | 0% to 200%, 100% by default. Lower narrows the sound toward the middle (0% is mono); higher spreads it wider than recorded. |
| **Pseudo-stereo** | Spreads a mono tape across both speakers by adding a slightly delayed copy of the middle frequencies to one side and taking it from the other. Played in mono, it still sounds the same as the original. |
| **Audio sync** | -500 to +500 ms. Minus plays the sound earlier, plus later, for sources whose sound is out of step with the picture. The buffer reloads once you let go of the slider (or pause for a moment), so the video stalls for a second per adjustment, not per step. With Audio tweaks off, no offset is applied. |

**Auto** (in the Mono row) listens for about ten seconds of sound and then picks for you:

- a dead side (30 dB or more quieter): plays the other side in both ears;
- sides that differ by 1 dB or more: Mix;
- evenly balanced sound: nothing changes and Auto switches itself off.

It decides once. Select Auto again to repeat it, for example on another channel.

All of these are remembered, and they apply to every channel: Delve does not reset Audio sync or Mono when you change channel, so set them back to 0 ms and Off if a channel doesn't need them. Leveling starts fresh on each channel.

**How it works.** The site's video comes straight from archive.org, and a browser won't let a script process the sound of a video from another website. So, while Audio tweaks is on, Delve plays the stream itself: it fetches the video from archive.org in pieces, with audio and video fetched separately, and feeds it to the player. Seeking works as usual. Music the site plays from archive.org (channel music and some bump tracks) is downloaded whole the same way and played from that copy, so the audio settings reach it too; until the copy is in, it plays as the site made it. Tampermonkey may ask you once to allow connections to `archive.org`; allow it.

- **Faster channel changes.** Once a minute of the current video is loaded, Delve also loads the index (the part a video needs before it can start) of what is on now on the next channel, the previous channel and your favorite channels. This is usually 1 to 6 MB per channel, and can be over 30 MB for a very long tape. It loads one at a time, skips hidden channels, and checks for new programs every minute.
- Other channels whose files store the index at the end (very large files) can take a little longer to start.
- When requests to archive.org fail, the part already loaded (up to about a minute, sometimes more) plays on while Delve keeps trying, every three seconds after the first two tries. If it runs out, the site is told that the stream failed, as if its own had: it shows its tuning screen, tries again, and after about half a minute shows PROGRAM UNAVAILABLE with a RETUNE button. The Cable box hides those screens, so there Delve keeps trying by itself, with a frozen or black picture until the stream is back.
- If the first stream after a page load can't be played this way, the site plays it as before, and the audio tweaks do nothing for that stream.
- Once a stream has been swapped, switching Audio tweaks off keeps the swap until you reload the page, with the boost back at 100%.
- Bumps and up-next cards join Delve's audio once the first stream has played, and stay in it until you reload (they pass unchanged with Audio tweaks off). Channels that play sound apart from the video (such as the music and projector hum on Vacation Slides) are handled the same way, and Leveling measures only the video and bumps. If one of these can't be loaded this way it plays as the site made it, without Audio tweaks. On iPhone and iPad the site already routes them itself, so Audio tweaks don't reach them there.
- If a stream can't be swapped *after* another channel has already been, Delve has the site rebuild its video player, because the old one would play that stream silent. This adds a moment to the start and leaves the site's fullscreen. The stream then plays with the site's own sound, without the audio tweaks, and the next channel is swapped again.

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

- **Built-in screens**: Consumer TV, Trinitron, Arcade cabinet, Green terminal, Clean CRT and Subtle scanlines. They never change the cabinet.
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

A list of groups: **Scanlines**, **Phosphor**, **Mask**, **Screen**, **Signal**, **Tuner**, **Glass**, **Cabinet**, **Lighting**, **Reflection** and **Picture**. Each folds open or shut with its arrow, like the groups in the Delve menu, and Tube remembers which are shut (all but Scanlines, Mask and Screen start shut).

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

## Cable box

A TV mode modeled on an old cable box, built one piece at a time. Open it with the **CABLE BOX** button at the bottom of the drawer, or at `spelunkr.tv/?cablebox`. To leave, use Exit Cable Box in the quick menu.

It plays the site's last channel, or the Startup Channel you choose in Cable Box Setup, full-window: the whole picture, with black bars at the sides. The channel is shared with the normal site. Of Delve's other features, only Audio tweaks runs in the Cable box.

The keys named here are the defaults; the [table below](#cable-box-keys) lists them all, and the Keybindings page changes them. **/** opens a box listing the keys that work on the screen you are on, as you have set them; **/** or **Esc** closes it. In a text box, **/** types instead. A line at the bottom of the guides, the menus and the lists shows the most useful keys, drawn as keycaps, and what they do. Keys without an action do nothing.

### Cable box channels and playback

**Changing the channel**

- **W** and **S** change the channel up and down. They wrap around at the ends of the dial and skip channels you have hidden with [Hide channels](#hide-channels) (while Hide channels is on). The screen goes black while the channel changes.
- **F** jumps to the next channel of your active [favorite list](#cable-box-favorite-lists), whose name shows on a tab beside the banner.
- **Backspace** goes back to the channel that was on before; pressed again, it returns.
- You can type a channel number: three digits tune at once, and a shorter number tunes after 2 seconds (unless Channel Entry in Guide Setup waits for Select) or with **E** or **Enter**. **Esc** cancels. The digits show in the banner. In the guide they show in a small box with the channel's name, and move the highlight to that channel instead of tuning.
- A number with no channel says "Channel not available", as does one you have hidden when typed in the guide. While watching, a hidden channel's number shows a NOT AUTHORIZED box instead of a program.
- If the last channel is hidden, the next visible channel plays; if every channel is hidden, the screen stays black.

**Pausing and skipping**, while you watch a program:

- **P** pauses and plays.
- **;** goes back 15 seconds and **'** forward 15 seconds (no further than live). Holding one keeps skipping until you let go or press another key.
- **[** goes to the program's start and **]** back to live.

Each of them shows a scrub bar for 3 seconds, or for as long as you are paused: the program's title and length, how much has aired in green, what is loaded as a lighter band, where you are, what is playing, paused or skipping (a round arrow for a single skip back), and a blinking red light with "Live" while you are at live. They do nothing during the site's ad breaks.

**Sound**

- **+** and **-** change the volume in 20 steps and **M** mutes, on every Cable box screen except the ones where you type: TV Title Search, the typing pages of Keyword Search and Actor/Director Search, and the box that renames a favorite list.
- The volume is the same one Delve remembers for the normal site. If you leave the Cable box muted, it opens muted next time; muting the normal site doesn't affect it.
- If the browser blocks sound, a mute icon with **PRESS ANY KEY FOR SOUND** (**TAP FOR SOUND** on a phone or tablet) shows at the top right. A click or any key except Esc turns sound on (that first click does nothing else).

**When a program can't play**, a box over the picture, also over the small picture beside the guides and menus, says why:

- PROGRAM UNAVAILABLE: the program can't be played.
- ONE MOMENT PLEASE: the stream has not played for 5 seconds.
- NETWORK ISSUE: your internet connection is off.

### Cable box banner

When the Cable box opens and on every channel change, a channel banner shows across the bottom (or the top, with Banner Position in Guide Setup). It stays 3 seconds (or your Banner Time) once the program is playing, and shows the program's title, the channel number and name, the time, the program's time slot, icons, and two lines of its description.

- **Q** (info) brings the banner up, and a line at the bottom of the banner says what Q does next. **E** or **Esc** closes it.
- **Q** while the banner is up opens an information panel over the picture instead, with the whole title and description and a row of buttons (**A** and **D** pick one, **E** presses it): Back, Other Airtimes, Series Information, the heart, the Internet Archive and IMDb, each only when the program has it. The panel stays until you press **Q** or **Esc**, choose Back, open another screen, skip or change the channel.
- During the site's ad breaks the banner shows the next program instead: "Up Next" with its title, when it starts, and its description.
- A description starts with the first two stars and the year, and ends with the director and the length in brackets, as far as the site has them; the program screen and the information panel name every star.

The guide, the program screen, the information panel, Title Search, TV Listings By Channel, Other Airtimes and Series Information show the same icons as the banner:

| Icon | Meaning |
|---|---|
| NEW | The program wasn't in the channel's previous line-up |
| CC | The site has subtitles for it |
| LD, SD, ED, HD, FHD, QHD, UHD, 8K | The size of its video: LD below 360 lines, SD from 360, ED from 480, HD from 720, FHD from 1080, QHD from 1440, UHD from 2160, 8K from 4320 |
| REWIND tape | It was recorded off real TV |
| TV-MA | The site marks it mature |
| Heart | The channel is a favorite |
| Bell | You have set a [reminder](#cable-box-reminders) for it |
| Lock | [Content Control](#cable-box-content-control) hides it |

### Cable box guide

**G** opens the grid guide. The picture moves to the top right corner and keeps playing, and the highlighted program's details show top left. Below them, five channels at a time, in dial order and each with its icon (names too long for their cell scroll), list their programs over an hour and a half. Long titles wrap onto a second line, and programs too short for a title are marked with a line. Before the times is a listings icon, with a heart in place of its clock while only favorites are listed, and a left arrow once you have moved ahead.

- **W**, **A**, **S** and **D** move through channels and programs, up to 14 days ahead. The list stops at the last channel; moving down from there goes back to the first, and up from the first goes to the last.
- **Shift+W** and **Shift+S** move five channels at a time.
- **Shift+D** and **Shift+A** move a day later or earlier at the same time of day. The cell before the times shows the day, and a program after today has the date after its time.
- **E** tunes the highlighted channel and closes the guide.
- **Q** opens the program's own [screen](#cable-box-program-and-channel-screens).
- **F** goes through your [favorite lists](#cable-box-favorite-lists) and back to all channels. A small heart marks the active list's channels in both the guide and the mini-guide.
- **G** opens TV Listings By Channel on the highlighted channel. **G** again returns to the guide, on the channel the list shows, or where you left it if the guide shows only favorites and that channel isn't one.
- **A** from the program on now highlights the channel itself: the top of the guide then shows the channel's icon, number, name and description and how many people are watching it, and **Q** opens the channel's own screen. **D** returns to the programs.
- **Esc** closes the guide.

In the guide and the mini-guide, TV-MA programs are dark red, and programs whose tape's server at the Internet Archive is offline are gray; their description says so too.

**TV Listings By Channel** lists one channel's programs for the next 14 days. Left and right or a typed number change the channel, **Shift+D** and **Shift+A** move a day later or earlier, **E** or **Q** opens a program's screen, and **G** opens the guide on that channel.

**Where the listings come from.** The site's own scheduling code, which the Cable box asks a few seconds after it opens and again when the guide opens if they are over 30 minutes old. If a site update stops that from working, it reads the site's schedule grid in a hidden frame instead, which covers about a day and takes longer: the first hours show first and later hours keep loading behind them. Until there are listings, the guide shows only its top bar and time row.

### Cable box mini-guide

**E** opens a mini-guide along the bottom while the channel keeps playing (while the banner is up, **E** closes that first). It shows two channels (three at single height) by three half-hours, with the time now before the times.

- **W**, **A**, **S**, **D** and **Shift+W** / **Shift+S** move around it.
- **E** or **Q** opens the highlighted program's screen, where Watch tunes its channel.
- **A** from the program on now highlights the channel itself, as in the guide, without the details at the top.
- **F** goes through your favorite lists and back to all channels, and **G** opens the full guide.
- **Esc** or 10 seconds without a key (or your Mini-Guide Time) closes it.

### Cable box program and channel screens

A program's own screen shows its title, time slot and rating, the channel's icon, number and name, the program's whole description, and buttons under it. **A** and **D** pick one, **E** presses it, and **Esc** goes back.

| Button | What it does |
|---|---|
| Back | Goes to the previous screen |
| Bell | Sets a [reminder](#cable-box-reminders); shown before the program starts |
| Clock | Opens Other Airtimes |
| Table | Opens Series Information; shown for a program with a series |
| Watch | Tunes the program's channel, whatever is on it now, and closes the guide |
| Heart | Adds the channel to your active favorite list or removes it |
| Temple | Opens the tape on the Internet Archive in a new tab |
| IMDb | Opens the program's IMDb page; shown when it has one |

**Other Airtimes** lists every showing of exactly the same title in the next 14 days, on any channel. Up and down move through them, **Shift+W** and **Shift+S** move six at a time, **E** or **Q** opens one, and **Esc** goes back.

**Series Information** lists every episode any channel has, once each, with its season and episode number and its next airing; the channel of the highlighted one is at the top. Up and down move through them, **Shift+W** and **Shift+S** six at a time, and **E** or **Q** opens an episode's program screen.

**A channel's own screen** shows what the top of the guide shows for it and its line-up version with the date it started, with Back, Watch, the channel's listings, its new programs ([What's New?](#cable-box-whats-new)) and the heart.

### Cable box menus

**Tab** opens the **quick menu** from any Cable box screen, a strip across the bottom. Left and right pick a button and loop around at the ends, **E** presses it, **Tab** again opens the Main Menu, and **Esc** closes the menu and returns to the screen behind it. On the Main Menu, **Tab** closes it to the picture.

| Quick menu button | What it does |
|---|---|
| Main Menu | Opens the Main Menu |
| Guide | Opens the guide |
| What's New? | Opens [What's New?](#cable-box-whats-new) |
| Search | Opens the [Search Menu](#cable-box-search) |
| Favorites | Opens your [favorite lists](#cable-box-favorite-lists) |
| Audio Setup | Opens [Audio Setup](#cable-box-audio) |
| Sign In | Leaves the Cable box for the site's Profile page, where you sign in with Discord; gone once you are signed in |
| Update Available | Shown while a [Delve update](#updates) is available, when the menu's title says so too. Opens the script in a new tab so Tampermonkey can install it; refresh the Cable box afterwards |
| Exit Cable Box | Returns to the normal site on the channel you are watching |

The **Main Menu** has eight buttons:

| Main Menu button | What it does |
|---|---|
| Find Shows | Opens the same Search Menu |
| TV Listings | Opens the guide; **Esc** there returns to the Main Menu |
| TV Listings By Channel | Opens [one channel's listings](#cable-box-guide) |
| Messages | Opens [Messages](#cable-box-messages) |
| What's New? | Opens [What's New?](#cable-box-whats-new) |
| Favorites | Opens your favorite lists |
| Content Control | Opens the same page as [Content Control Setup](#cable-box-content-control) |
| Setup | Opens the [Setup page](#cable-box-setup) |

**Esc** goes back one screen. On a menu page with More Choices, **Shift+W** and **Shift+S** turn its pages.

### Cable box setup

Setup, on the Main Menu, has these pages: [Guide Setup](#guide-setup), [Favorite Lists Setup](#cable-box-favorite-lists), [Cable Box Setup](#cable-box-setup-page), [Screen Saver Setup](#cable-box-screen-saver), [Audio Setup](#cable-box-audio), [Content Control Setup](#cable-box-content-control), [Guide Colors Setup](#guide-colors-setup) and [Comments and Reactions](#cable-box-comments-and-reactions). Settings are picked with left and right, and remembered.

#### Cable Box Setup page

| Setting | What it does |
|---|---|
| **Keybindings** | Changes the keys (see below) |
| **Aspect Ratio** | Auto fills the window; 16:9 and 4:3 fit the whole Cable box screen (guide, menus, banner and picture) to that shape, with black around it |
| **Clock** | Shows times as 12-hour or 24-hour; the same setting as Delve's [24-hour clock](#24-hour-clock) |
| **Sleep Timer** | The site's own sleep timer (15, 30, 45 or 60 minutes): the picture and sound fade out, a GOODNIGHT screen shows, and any key or click tunes back in |
| **Startup Channel** | The channel the Cable box opens on: Last Channel (the default) or any channel you haven't hidden. Refreshing the page stays on the channel you are watching. If you later hide your choice or the site drops it, the last channel plays instead |
| **Mouse Input**, **Hide Mouse** | See [mouse](#cable-box-mouse) |
| **Gamepad Input** | See [gamepad](#cable-box-gamepad) |
| **Subtitles** | See [subtitles](#cable-box-subtitles) |
| **Factory Reset** | See [factory reset](#cable-box-factory-reset) |

The site also stops after 4 hours without a key press or click and asks if you are still watching; any key or click answers it, and using the Cable box counts as watching.

**Keybindings** lists every action with a primary and a secondary key, four to a page. **E** on a key waits for the new one (**Esc** cancels), **Delete** clears it, and a button under the list resets every key.

- A key another action already uses is refused, and the page names that action. The keys for watching and the keys for guides and menus are separate, so the same key can be used in both.
- Up, Down, Left, Right and Select always keep at least one key.
- Letters can be combined with Shift. Esc, Delete, the number keys, F1 to F12 and combinations with Ctrl, Alt or the Windows key can't be used, and Backspace works only for a watching action.

#### Guide Setup

Thirteen settings over three pages:

| Setting | Choices |
|---|---|
| **Banner Position** | Bottom, or Top, for the channel banner and the information panel |
| **Banner Time** | How long the channel banner stays up: 2 to 15 seconds (3 by default), or Until Closed |
| **Channel Entry** | Auto-Tune, or Wait for Select, which keeps a number of one or two digits up until **E**, a third digit or **Esc** |
| **Mini-Guide Time** | How long the mini-guide stays open without a key: 5, 10 (the default), 15 or 30 seconds, or Until Closed, which means until you press **Esc** or open another screen |
| **Reminder Time**, **Push Notifications** | See [reminders](#cable-box-reminders) |
| **Grid Cell Height** | Double, or Single for twice as many channels in the guide with titles on one line |
| **Mini-Guide Cell Height** | Double, or Single for three channels |
| **Message Indicator** | See [Messages](#cable-box-messages) |
| **Group Marathons** | On by default: a marathon is one listing, green in the guides, and its screen lists its programs with their times, four to a page. Up and down pick one, whose details show at the top, **E** or **Q** opens its own screen, and down from the last one reaches the buttons. Off lists each program on its own |
| **Show Breaks** | Off by default: a program lasts until the next one starts. On shows the breaks between programs as black gaps, except inside a marathon, where the site doesn't give them |
| **Sort Channels** | Number, Name, Watchers with the most first, or Favorites with yours first. The order is set when the guide opens, and changing the channel while watching always goes by number |
| **Series Titles** | Off by default. On, the guides, lists, search results, banner and program screen show a program's series as its title, and start its description with the episode's name in quotes and its season and episode number, where the site has them. Programs the site labels REWIND stay as they are |

TV Listings By Channel, TV Title Search and Other Airtimes list a marathon's programs one by one whatever Group Marathons says, except that Other Airtimes opened from a marathon lists that marathon.

#### Guide Colors Setup

Lists 21 color palettes over three pages, the last eight (Copper, Cherry Red, Harvest Gold, Dusty Rose, Hot Pink, Tangerine, Slime Green and Electric Violet) Delve's own. Topaz Blue is the default. Highlighting one recolors every Cable box screen at once (the guide's program cells stay blue), **E** keeps it (and it stays after a reload), and **Esc** without it puts back the one you had.

### Cable box search

The **Search Menu** has Movies, TV Title Search, Actor/Director Search, Keyword Search and [Saved Search](#cable-box-saved-searches).

**TV Title Search** finds programs of the next 14 days by any part of their title. The matching titles are listed beside the letters from A to Z, each once with its current or next showing.

- It opens in the text box, where the keyboard types. Press **Down** or **Esc** to leave the box and pick letters with **W**, **A**, **S**, **D** and **E**; moving up from the top row returns to the text box.
- **?!&** switches to the special characters and **ABC** back, and **Save** keeps the search.
- **Enter** in the text box, or moving right past the letters, goes to the results. **E** or **Q** on one opens its program screen, and **Esc** outside the text box goes back.
- Punctuation is ignored unless you type some; then the title must contain exactly what you typed.
- With Series Titles on, it finds series by their own name instead of their episodes', each once, and opens the series' current or next showing. Keyword Search and Actor/Director Search still list every episode.

**Movies** are purple in the guides, TV Title Search and TV Listings By Channel. A program is a movie when Wikidata lists it as a film and it runs 40 minutes or more; a movie rated TV-MA stays dark red in the guides, and one Wikidata does not know under the same title and year stays blue. **Movies** on the Search Menu lists the genres that have movies in the next 14 days, and **E** opens one: its movies' titles from A to Z, with the highlighted one's next airing and channel at the top. The first time, finding them all takes about a minute; the list fills in meanwhile.

**Actor/Director Search** on the Search Menu finds programs by the people in them. Type the start of a last name and the matching names appear at the right, last name first; **E** on a name lists that person's programs in the next 14 days, each title once, sorted by title; the highlighted one's current or next showing is at the top. The buttons at the left go back to the names, switch the sorting to date, and save the search. Only programs whose cast or director the site names can be found.

**Keyword Search** on the Search Menu finds words in program titles and descriptions. Type a word and choose **Search Now** (or press **Enter** while typing). A part of a word finds the words that start with it, and with several words a program must have them all. The results list each title in the next 14 days once, sorted by title, with the highlighted one's current or next showing at the top; the buttons at the left go back to the word, switch the sorting to date, and save the search.

### Cable box favorite lists

You can have up to five favorite lists. The first, **Favorites**, is the site's own list, the same as the [stars](#favorites) in the normal guide; it can't be renamed or deleted. The other four are saved by Delve in this browser and work only in the Cable box.

One list is active at a time: the last one you opened, or a new one. The hearts in the guides, the heart buttons on a program's and a channel's screen, and **F** while watching all use the active list.

- **Favorite Lists**, from Favorites in the quick menu or the Main Menu, has a button for each list. Picking one opens the guide on that list's channels.
- **F** in the guide or the mini-guide shows the active list, then each other list, then all channels again.
- **Favorite Lists Setup**, in Setup, manages the lists. NEW makes a list named List 01 and opens it. On a list's page the heart opens the Channel Selector, the keyboard renames the list, and the X deletes it after asking.
- The **Channel Selector** lists every channel: up and down (or a typed number) pick one, **Shift+W** and **Shift+S** move six at a time, **E** adds it to the list or removes it at once, and left and right sort the channels by number, name, watchers or favorites.
- When you rename a list, type the name and press **Enter**, or press **Down** or **Esc** to pick letters on the screen. Names have letters, digits and spaces, up to 20, and each word gets a capital.

### Cable box saved searches

**Save** beside the letters in TV Title Search keeps what you typed, as **Save Search** does in Keyword Search and Actor/Director Search, up to 16 searches in all; saving one you already have moves it to the top. **Saved Search** on the Search Menu lists them, newest first: **E** opens one with its current results, a row's right side says whether it is a title, keyword or actor/director search (which opens on the list of names), and moving right leads to the X, which deletes the highlighted search at once. They are saved by Delve in this browser.

### Cable box What's New?

**What's New?**, on the Main Menu, in the quick menu and on a channel's own screen, lists the programs a channel did not have in its previous line-up, each once, from A to Z. The top of the screen shows the highlighted one's current or next airing, and **E** opens it. Left and right go to the other channels with something new. It opens on the channel you are watching (or whose screen you came from), or on the first channel with new programs when that one has none. With Content Control on, TV-MA programs are left out. Each channel's list is saved, so its previous line-up is read once per version.

### Cable box messages

**Messages** on the Main Menu shows what is new in Delve: a message for each version in the published changelog, newest first. **E** opens one, and up and down scroll it. Messages can't be deleted.

An envelope under the clock on the guide and menu screens means there is a new message, after you install Delve and after each update, until you open that version's message. **Message Indicator** in Guide Setup (on by default) turns the envelope off.

### Cable box screen saver

When a guide or menu screen is left open without a key press or mouse movement, the screen goes black except for a Spelunkr TV Guide logo that bounces around it, changing color each time it hits an edge. Its path always reaches a corner sooner or later, whatever the size of the window. The sound keeps playing. Any key, click or mouse movement brings the screen back and does nothing else, and a reminder's notice brings it back too. It never covers the full picture, the mini-guide, the banner or the quick menu.

**Screen Saver Setup**, in the Main Menu under Setup, turns it on (the default) or off and sets the **Activation Time**: 1 to 15 minutes, 3 by default.

### Cable box on a phone or tablet

On a phone or tablet the Cable box shows a bar of buttons that change with the screen, in place of the key line: along the bottom when the phone is upright, down the right side when it is on its side. It needs a browser that can run userscripts. It works whether Mouse Input is on or off, and there is nothing to turn on.

- While watching, the buttons are Menu, Guide, Info, Ch − and Ch +. In the guide, the lists and the menus they are Back and Menu, then Info or Guide, then Page ▲ and Page ▼ where there is another page.
- The first tap on a program or a list row highlights it and shows its details; a second tap does what Select does. Menu buttons, setting arrows and the letters in Title Search take one tap.
- Swipe left or right in the guide to move later or earlier.
- While you watch with the phone on its side, the bar goes away after 5 seconds; tap the picture to bring it back.
- Use the phone's own buttons for the volume. Channel numbers can't be typed.

### Cable box mouse

**Mouse Input** in Cable Box Setup is off by default: the keyboard controls the Cable box, and the mouse works as on any page, so links can be clicked, text can be selected and a right-click opens the browser's own menu. Turned on, the mouse controls the Cable box:

- While you watch, a click opens the quick menu and the wheel changes the channel. A middle-click works like **Q**: it shows the banner, then the information panel, then closes it.
- In the guides, menus and lists, pointing at something highlights it and a click selects it. Arrows can be clicked too.
- In the guides, a middle-click opens the program's or channel's information, like **Q**.
- The wheel turns the page in the guides, lists and menus, and does nothing where there is only one page. In the guides, a sideways wheel (or **Shift** and the wheel) moves earlier and later.
- A right-click goes back, or closes the banner or the information panel, like **Esc**. The browser's own right-click menu does not open.
- A click outside the quick menu, the mini-guide, the information panel or the key list closes it.
- The key lines and the key list show a small mouse beside each key that has a mouse button or the wheel doing the same, and All Keys in the key line can be clicked to open the key list.
- In Title Search, pointing highlights nothing while the text box is selected, so you can keep typing.

**Hide Mouse** in Cable Box Setup is on by default: the mouse pointer hides after 3 seconds without movement and comes back when the mouse moves. Turned off, the pointer always stays visible. It works whether Mouse Input is on or off.

### Cable box gamepad

**Gamepad Input** in Cable Box Setup is off by default. Turned on, a controller works the Cable box while its window is in front. The buttons are named here as on an Xbox controller, and they can't be changed:

| Button | While watching | In the guides and menus |
|---|---|---|
| D-pad or left stick | Up and down change the channel, left and right rewind and fast forward | Move |
| A | Mini-guide | Select |
| B | Close the banner | Go back |
| X | Banner, then the information panel | Information |
| Y | Guide | Switch between the guide and TV Listings By Channel |
| LB, RB | Last channel, pause or play | Previous and next page |
| LT, RT | Go to start, go to live | A day earlier, a day later |
| View | Next favorite | Favorites or all channels |
| Menu | Quick menu, and again for the Main Menu | The same |
| Right stick | Up and down change the volume, a click mutes | The same |
| Left stick click | The key list | The same |

- After a gamepad button, the key lines and the key list name the gamepad's buttons. A key or a click brings the keyboard's back.
- Holding the D-pad or a stick repeats, as holding a key does.
- A button wakes the screen saver or the site's sleep screens and does nothing else.
- Channel numbers can't be typed, and Hold Level, Subtitles and Send Reactions stay on the keyboard.
- The controller needs the browser's standard button layout. One without it is ignored, with a message in the browser console.

### Cable box reminders

The information page of a program that has not started has a bell button that sets a reminder. A bell among a program's icons shows that it has one, and pressing the button again removes it. The button opens a box; up and down pick a choice, and Select takes it:

- **Remind** shows a notice over any screen, with **Watch** and **Dismiss**. It stays until you answer or the program ends.
- **Reminder Options** sets a Start Time for this reminder alone, from At Start to 15 minutes before, then offers Remind and Auto Tune with it. **Esc** goes back to the first box.
- **Auto Tune** counts down, with **Watch Now** and **Cancel**, then changes the channel when the program starts.
- **Don't Set A Reminder** closes the box.

Each reminder is for one showing; they do not repeat.

For a program more than 24 hours away, the box that sets the reminder says that the guide is less accurate that far ahead, because channel line-ups may be updated.

Guide Setup has two settings for them. **Reminder Time** sets how early the notice shows: at the start, or 1 (the default) to 15 minutes before the time the guide shows. A reminder with its own Start Time does not follow it. **Push Notifications** (off by default) also sends each reminder as a browser notification; your browser asks you to allow it first.

Reminders only work while the Cable box is open in a tab. If it is closed when a program starts, that reminder is removed. The site's own Discord reminders are separate.

### Cable box comments and reactions

Other viewers' comments can pop up over the picture, and their reactions can float up it, in the color of the guide's channel cells (a stronger shade of it in the first 13 palettes). Both are off by default; turn on either one in the Main Menu under Setup, **Comments and Reactions**. Neither shows while a program is hidden, unavailable or not playing.

To react yourself, press **R** while watching. A small box in the lower right shows the site's seven reactions: left and right pick one and **E** sends it, as the site's own reaction buttons do, so everyone sees it at that moment of the program. No sign-in is needed. The box stays open for more, and closes with **R**, **Esc** or after 10 seconds without a key. When the site asks you to wait before the next one, its icons dim. The site takes no reactions during its ad breaks, so the box doesn't open then.

- A comment shows for about 6 seconds when the program reaches the moment it was written for, at most two at a time. They stack, the newest at the bottom.
- They show only over the full picture, and move up above the banner, mini-guide, scrub bar and quick menu.
- Turning one on also turns it on in the site's own settings, if you had hidden it there. Turning it off leaves the site alone.

### Cable box audio

**Audio Setup**, in the Main Menu under Setup, has the main settings of [Audio tweaks](#audio-tweaks). They are the same settings as in the normal site's AUDIO panel, so a change in one place shows in the other.

- **Audio Tweaks** turns them all on or off (off by default). The Advanced settings also apply only while it is on.
- **Volume Leveling** brings quiet and loud channels to about the same volume.
- **Hold Level** freezes the leveling at its current gain until the next program. While you watch, **H** switches it, and the top left of the screen shows its status for 3 seconds, over anything else there. It works only while Volume Leveling is running, and it is not saved.
- **Night Mode** softens loud moments, **Volume Boost** goes from 50% to 400%, and **Equalizer** picks one of the presets, or Custom when you have set your own bands.
- **Advanced** opens a page with the rest, five at a time: Target loudness, Bumps match tape, Hiss reduction, Hum filter, Mono, the five equalizer bands, Stereo width, Pseudo-stereo and Audio sync. They work the same way, and holding left or right keeps changing a number. **Esc** returns to Audio Setup.

### Cable box content control

**Content Control Setup**, in the Main Menu under Setup (or Content Control on the Main Menu itself), has one setting, **TV-MA Programs**: Unhide (the default) or Hide. It is the site's own Hide TV-MA Tapes setting, so a change here also applies to the normal site, and a change on the site's Profile page applies here. There is no PIN.

While they are hidden, programs the site marks TV-MA are called "TV-MA Programming" in the guides and lists, without a description, and keep their time slot, TV-MA icon and dark red color. On a channel showing one, the picture, also the small one beside the guides and menus, is black with a HIDDEN box that says when the next program you can watch starts, and the banner shows a lock. TV Title Search, Actor/Director Search and Keyword Search leave hidden programs out, and their program screens have no Other Airtimes or reminder button. Reminders you set earlier are kept, and show "TV-MA Programming" as the title while the program is hidden.

### Cable box subtitles

The Cable box shows the site's own English subtitles, for the programs and ads that have them, as white typewriter text on black. The CC icon marks programs that have them, and many are machine-translated. **C** turns them on and off while you watch, and the Subtitles line in Cable Box Setup does the same or picks a size: Small, Medium, Large or Extra Large. On or off and the size are the site's own settings, so a change here also applies to the normal site after a reload, and they start on unless you turned them off there. They show only over the full picture, not beside the guide and menus.

### Cable box factory reset

**Factory Reset**, the last line of Cable Box Setup, puts the Cable box back to how it was when it was new, after asking you to confirm. It erases its settings, keys and guide colors, your own favorite lists, reminders and saved searches, then reloads. What the normal site also uses stays: the site's favorites, the audio settings, the clock, Content Control, subtitles and the rest of Delve's settings.

### Cable box keys

| Action | Primary | Secondary |
|---|---|---|
| **Everywhere** (except the screens where you type) | | |
| Volume up / down | + / - | = / _ |
| Mute | M | |
| Quick menu (also where you type); in it, Main Menu; on the Main Menu, close | Tab | |
| Show the keys of this screen (also where you type, outside the text box) | / | |
| **Watching** | | |
| Channel up / down | W / S | Page Up / Page Down |
| Close the banner, or open the mini-guide | E | Enter |
| Guide; in the guide, TV Listings By Channel and back | G | |
| Banner, then information panel | Q | |
| Next favorite | F | |
| Last channel | Backspace | |
| Hold level | H | |
| Subtitles | C | |
| Send reactions | R | |
| Pause / play | P | Space |
| Back / forward 15 seconds | ; / ' | Left / Right |
| Start of the program / live | [ / ] | Home / End |
| **Guides and menus** | | |
| Move | W, A, S, D | Arrows |
| Previous / next page | Shift+W / Shift+S | Page Up / Page Down |
| A day earlier / later (guide and TV Listings By Channel) | Shift+A / Shift+D | |
| Select | E | Enter |
| Information | Q | |
| Favorites / all channels (guide and mini-guide) | F | |
| **Always** | | |
| Close or go back | Esc | |
| Type a channel number | 0 to 9 | |

## Always on

### Volume and mute

- Your volume is remembered between visits.
- Whether you left the video muted is remembered too. If you left it unmuted, the first click or key press on the page unmutes it (browsers don't allow sound before that).
- A mute button is added to the guide's controls when the site hasn't drawn its own.

### Updates

About once an hour Delve reads the version number of the published script on GitHub. When a newer one exists, the DELVE button (on a phone, the ☰ button) pulses with a gold glow, and the Cable box's quick menu says so. The bottom of the menu shows the installed version and a button. When an update is available it reads **Update Available** (gold) and opens the script so Tampermonkey can install it; otherwise it reads **Check for Updates** and checks GitHub right away.

**What's new** (below the update button) opens a popup with the changelog: what changed in each version (older ones grouped by minor version), newest first, sorted under Added, Changed, Removed and Fixed. It is read from `CHANGELOG.md` on GitHub when you open it, so it also lists versions you haven't installed yet. The same file is in the repository.

## Your settings

Everything is saved by Tampermonkey, in your browser, and kept between visits: view type, video side, skin, palette, mode, which drawer groups are folded, the favorites-only toggle, hidden channels, sort, volume, mute, the audio settings (boost, leveling and its target, Bumps match tape, night mode, hiss reduction, hum filter, equalizer, Mono and its choice, stereo width, pseudo-stereo, sync), the picture settings, the watermark settings, the Tube settings, the auto spelunk interval and its All channels / Favorites choice, the Cable box's settings and keys, and the feature switches. Your saved tapes, the stack and the Cable box's list of video heights are stored separately. None of it is sent anywhere. Favorites are the site's own list (see [Favorites](#favorites)), so the site keeps them, and **Reset all settings** leaves them alone. The Cable box's settings and keys, its other [favorite lists](#cable-box-favorite-lists), [reminders](#cable-box-reminders) and [saved searches](#cable-box-saved-searches) are saved with Delve's settings, so the reset deletes them.

## Troubleshooting

- **The DELVE button isn't there:** check that Tampermonkey is enabled for `spelunkr.tv` and that only one Delve script is installed.
- **Delve is off on the TV version of the site:** addresses with `?tv` (the site's TV mode, also used by its TV app) aren't supported yet. Delve stays out of those pages completely, with no DELVE button. Your settings are kept and apply again on a normal page.
- **Split looks like Wide:** your window is under 1400 px wide.
- **Descriptions or links are missing:** not every program has an IMDb or Archive entry, and descriptions come from `data.spelunkr.tv`. Make sure Tampermonkey allows that connection.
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
