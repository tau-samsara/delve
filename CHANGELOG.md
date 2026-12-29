# Changelog

All notable changes to Delve are documented in this file, newest first. It is also shown in the Delve menu, under What's new.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Older versions are grouped into one section per minor version. Version numbers are MAJOR.MINOR.PATCH but do not follow Semantic Versioning: new features can arrive in a patch version.

## [1.0.68] - 2026-12-29

### Added

- Scroll-down video size, on the Delve menu's Layout page: Default, Medium or Large. It sets how small the video gets when you scroll down in Watch, in the Default and Wide views.

### Changed

- With Video side on Right, the small video shown when you scroll down in Watch is on the right too.

## [1.0.67] - 2026-12-29

### Added

- Show play head, on the Delve menu's Guide page, off by default. A thin red line marks the current time down the whole guide, behind the programs' titles.

## [1.0.66] - 2026-12-29

### Added

- Group marathons, on the Delve menu's Guide page, with three choices. On, the default, keeps the site's marathon blocks; Container shows the marathon's name over a line where each program starts; Off gives every program its own cell.
- With Container or Off, clicking a marathon's program that has not started opens a card for that program. With Program information on, so does clicking one that is playing or already aired.

## [1.0.65] - 2026-12-29

### Added

- Show breaks, on the Delve menu's Guide page, off by default. The break between two programs in the guide is marked with a pale strip as wide as the break is long.
- Show previously aired program, on the Delve menu's Guide page, on by default. When off, a program in the guide that already ended is an empty cell.

## [1.0.64] - 2026-12-29

### Added

- Show Mouse, a row in the menu of the site's TV mode, off by default. When on, the mouse pointer shows while it moves and hides after 3 seconds without movement.

## [1.0.63] - 2026-12-29

### Added

- The site's Pages menu (☰) has a TV link that opens the site's TV mode.

## [1.0.62] - 2026-12-29

### Changed

- The site no longer scrolls while the Delve menu is open.
- Text in everything Delve adds, the Cable box included, can no longer be selected. Text fields still can.

## [1.0.61] - 2026-12-29

### Fixed

- Program information: clicking a program in the guide that already aired opens its card instead of tuning the channel.

## [1.0.60] - 2026-12-29

### Changed

- Minimalist skin: a channel name too long for its cell in the guide pans left and right. Windows 768 pixels wide or less still wrap it.

### Fixed

- Minimalist skin: channel names in the guide keep the same size whichever Delve features add buttons beside them.

## [1.0.59] - 2026-12-29

### Fixed

- Tapes tab on phones: a tape's title has its own line above the buttons and the due time, so it is no longer cut to a few letters.

## [1.0.58] - 2026-12-29

### Changed

- Minimalist skin: programs in the guide that started earlier no longer show an arrow before the title.

### Fixed

- Minimalist skin: the site's Big guide setting no longer enlarges the buttons and years in the Tapes tab, which made them overflow.

## [1.0.57] - 2026-12-29

### Changed

- Minimalist skin: the text of the program card in the guide is larger in windows over 1100 pixels.

### Fixed

- Minimalist skin: the site's Big guide setting no longer enlarges the text of the Guide and Tapes tabs, the guide toolbar and the program card's buttons.

## [1.0.56] - 2026-12-29

### Fixed

- Default and Wide layouts: in watch mode, the Guide and Tapes tabs, the guide toolbar and the time row stay visible below the small player when the page is scrolled.

## [1.0.55] - 2026-12-29

### Changed

- Minimalist skin: guide rows are taller, and program titles are larger and take up to two lines.
- Minimalist skin: channel names, numbers and icons in the guide are larger, and names stay on one line. The channel column is wider in windows over 1100 pixels.
- Minimalist skin: the guide shows the channel icons again.
- Minimalist skin: program cells have the same small gap between them as channel cells.

### Fixed

- Split layout: the guide scrolls in watch mode.
- Split layout: the guide's time row stays at the top in watch mode.

## [1.0.54] - 2026-12-29

### Changed

- Light palettes: panel frames now go from a dark outer edge to the panel's own color.
- The small player at the top of a scrolled guide and the profile page use the palette's colors.
- Pink palette (dark): plain buttons are a deeper pink, so their white text is easier to read.

### Fixed

- Light palettes: unreadable text on the Schedules page (search results, grid and program details), on each channel's schedule page, in the small player at the top of a scrolled guide and in the music strip under the video.
- Minimalist skin: selected buttons on the Schedules pages are readable in light palettes.

## [1.0.53] - 2026-12-29

### Changed

- Minimalist skin redesigned to be easier to read: larger type, flat square panels with gaps between them, and no frames.
- Minimalist skin: the main button and the selected choice are filled with the accent color, and other buttons are tinted.
- Minimalist skin: in the guide, every channel, time and program is a separate cell. Titles stay on one line (two on phones), and what is on now is tinted with a bold title.
- Minimalist skin: the player's popups, the Delve menu, What's new, the program list and the small player at the top of a scrolled guide match the new look.

## [1.0.52] - 2026-12-29

### Added

- Watcher count (Guide switch, off by default): the total number of people watching moves from the guide to the top bar, left of the clock, and is shown in full instead of shortened. On phones and in narrow windows it stays in the guide.

## [1.0.51] - 2026-12-29

### Added

- Delve menu: the About page has a link to Delve on GitHub and a notice that Delve is not affiliated with Spelunkr.
- Delve menu: every feature has a short explanation, and Guide and Player show how many of their features are on.

### Changed

- The Delve menu is a window in the middle of the screen, with its pages listed on the left: Layout, Theme, Guide, Player and About. On phones it fills the screen.
- Delve menu: the page behind it is not dimmed, so theme and layout changes show at once.
- Delve menu: it opens on the page you used last.
- Delve menu: view types are shown as small drawings, and palettes with their colors.
- What's new opens inside the Delve menu's window, with the versions in a list and one version's changes shown at a time.

## [1.0.50] - 2026-12-29

### Added

- Program list: < and > buttons show the previous or next channel's programs, in the guide's order, without going back to the guide or tuning.
- Program list: a REMOVED button lists the programs that the channel's previous line-up had and the current one does not.
- Program list: the version of the channel's line-up and the day it went live are shown under the number of programs.

### Changed

- Program list: on phones, the title and the ALL, NEW and REMOVED buttons each have their own line.

## [1.0.49] - 2026-12-29

### Added

- Cable box: a User Guide button in the quick menu and the Main Menu opens the Cable Box User Guide (PDF) in a new tab.

### Changed

- Program list: the total run time reads in hours and minutes with a label, as "Run Time: 2h 17m".
- The Cable Box User Guide shows the new button and has new pictures of both menus.

## [1.0.48] - 2026-12-29

### Added

- Program list: the total run time of the listed programs, in hours and minutes, is shown beside the number of programs.

### Changed

- Program list: every channel in the guide has a list button to the right of its name that opens its programs without tuning to it.
- Program list: the window is as wide as the guide, with the programs on the left and the selected program's details on the right. On phones a program's details open under it.

### Removed

- Program list: the PROGRAMS buttons in the guide and on channel pages. The list button on each channel in the guide replaces them.

### Fixed

- On phones, the Favorites star and the Hide channels button no longer push the channel's number, icon and name out of place in the guide.

## [1.0.47] - 2026-12-29

### Changed

- Tube: the popup has the same layout as the Audio tweaks popup, with larger buttons and each slider under its name and value.
- Tube: the Presets, Basic and Advanced buttons stay at the top of the popup while it scrolls.

### Fixed

- Tube: the Shape and From buttons in the Reflection group no longer run past the edge of the popup.
- On phones, the Tube, Audio tweaks, Picture tweaks, Watermark and Auto spelunk popups open in the center of the screen. They no longer run off the bottom or sit behind the guide's time row.

## [1.0.46] - 2026-12-28

### Added

- Tube: a new built-in screen, Tau's Tube. Unlike the other built-in screens, it also sets the cabinet.

## [1.0.45] - 2026-12-28

### Added

- Audio tweaks: Auto-hold, off by default, keeps Leveling from turning up scenes much quieter than the rest of the tape. In the Cable box it is in Advanced Audio.
- Lock playback controls, off by default, blocks pause, rewind and fast forward. Play and returning to live keep working. The same switch is in Cable Box Setup.
- Max reactions sets how many reactions can float over the video at once: Normal, x2, x3 or Uncapped. The Cable box has the same setting under Comments and Reactions.
- Program list, off by default, adds a PROGRAMS button to the guide and to channel pages. It lists the channel's programs with their details and next showing, and can show only the ones that are new since the previous line-up.
- A Cable Box User Guide (PDF), linked from the README.

### Changed

- Audio tweaks: Mono's Auto stays selected and tests each new tape. It plays Mix until it has heard enough sound to decide, then Left, Right, Mix or normal stereo.
- Audio tweaks: Mono's Auto no longer counts very quiet sound, such as tape hiss, when it decides.
- Audio tweaks: Hum filter's Auto stays selected and tests each new tape. The filter is off until it finds hum, and stays off on tapes without any.
- The README's Cable box section is now a short introduction; the details are in the user guide.

### Fixed

- Minimalist skin: the selected button in a group stands out again, with a frame and text in the accent color.
- Light palettes: program titles in the guide's highlighted row are dark instead of white.
- Cable box: the site's welcome, how-to and update cards no longer open unseen and take the key presses.
- Cable box: a long name in the corner of the guide and the Channel Selector is cut short instead of squeezing the logo.

## [1.0.44] - 2026-12-28

### Changed

- The README's Cable box and Tube sections are split into short sections and tables.

### Fixed

- The README now says what Reset all settings erases in the Cable box, when the MP4Box library is downloaded, and where the Cable box's volume keys are off.

## [1.0.43] - 2026-12-28

### Changed

- Cable box: Parental Control is now called Content Control, and its TV-MA Programs setting reads Unhide or Hide.
- Cable box: the box over a hidden TV-MA program's picture reads HIDDEN instead of LOCKED.

## [1.0.42] - 2026-12-28

### Added

- Cable box: Gamepad Input in Cable Box Setup, off by default, lets a controller work the Cable box while its window is in front. The README lists the buttons.
- Cable box: after a gamepad button is pressed, the key lines and the key list name the gamepad's buttons. A key or a click brings the keyboard's back.

## [1.0.41] - 2026-12-28

### Changed

- Cable box: with Series Titles on, TV Title Search finds series by name instead of by episode, lists each series once, and opens its earliest showing.
- Cable box: Series Information lists the episodes of a series from every channel, each once with its next airing. The top of the screen shows the highlighted episode's channel.
- Cable box: Update Available in the quick menu has a solid icon like the other buttons.

## [1.0.40] - 2026-12-28

### Added

- Cable box: Factory Reset, the last line of Cable Box Setup, erases the Cable box's settings, keys, your own favorite lists, reminders and saved searches after asking you to confirm. The site's favorites and the settings shared with the normal site stay.

### Changed

- Cable box: Movies, Actor/Director Search and Keyword Search list each title once, without a channel, time or date. The top of the screen shows them for the highlighted title.
- Cable box: Messages has a line of keys at the bottom instead of buttons, and shows six messages at a time.
- Cable box: Exit Cable Box in the quick menu has a solid icon like the other buttons.

### Fixed

- Cable box: holding up, down or a page key in Series Information keeps moving through the episodes.

## [1.0.39] - 2026-12-28

### Added

- Cable box: a box over the picture says when a stream has not played for 5 seconds (ONE MOMENT PLEASE), when the internet connection is off (NETWORK ISSUE) and when a program can't be played (PROGRAM UNAVAILABLE).
- Cable box: a hidden channel's number, typed while watching, or its address shows a NOT AUTHORIZED box. Changing the channel up or down still skips hidden channels.

### Changed

- Cable box: these boxes and the HIDDEN box also show over the small picture beside the guides and menus.
- Cable box: a channel number typed in the guide shows in a small black box with the channel's name.
- Cable box: comments and reactions are hidden while a program is hidden, unavailable or not playing.
- Cable box: reactions have a black outline and no shadow.

## [1.0.38] - 2026-12-28

### Fixed

- Cable box: the NEW icon has one drop shadow, like the other icons.

## [1.0.37] - 2026-12-28

### Added

- Cable box: What's New? lists, channel by channel, the programs that were not in the channel's previous line-up. It is on the Main Menu, in the quick menu and on each channel's own screen.

### Changed

- Cable box: each channel's new programs are saved for its line-up version, so the previous line-up is no longer requested every time.
- Cable box: the quick menu's buttons shrink to fit an upright phone.

## [1.0.36] - 2026-12-28

### Changed

- Cable box: the screen saver is a Spelunkr TV Guide logo that bounces around the screen and changes color at each edge, in place of the small logo and the time.

## [1.0.35] - 2026-12-28

### Changed

- Cable box: new icons for the listings, lists, movies, options, hearts, the lock and the keyboard on the Rename button.
- Cable box: the picture definition icons (SD, HD and the others) are dark letters on a light screen.
- Cable box: light text, light icons, arrows and square buttons have a solid black drop shadow, down and to the right.
- Cable box: buttons are darker in the Big Sky Blue, Arctic Silver and Sage guide colors, so their text is easier to read.

## [1.0.34] - 2026-12-28

### Added

- Cable box: Actor/Director Search, on the Search Menu, lists the people whose last name starts with the typed letters. Selecting a name lists that person's programs in the next 14 days, sorted by title or date.
- Cable box: actor and director searches can be saved. A saved one opens the list of names again.

### Changed

- Cable box: Keyword Search lists each program once, with its current or next showing, instead of every showing.

## [1.0.33] - 2026-12-28

### Fixed

- Cable box: programs on a channel that share a title each show their own description, year, icons and guide color. They all showed those of the first one.
- Cable box: Keyword Search looks in each program's own description when several share a title.

## [1.0.32] - 2026-12-28

### Added

- Cable box: Keyword Search, on the Search Menu, finds words in program titles and descriptions and lists every showing in the next 14 days, sorted by title or date.
- Cable box: keyword searches can be saved. The Saved Search page shows whether each search is a title or a keyword search.

### Changed

- Cable box: the Search Menu's order is now Movies, TV Title Search, Keyword Search, Saved Search.

### Removed

- Cable box: TV Listings By Channel is no longer on the Search Menu. It stays on the Main Menu.

## [1.0.31] - 2026-12-28

### Added

- Cable box: Movies, on the Search Menu, lists the movies of the next 14 days by genre, each with its next airing and channel.
- Cable box: movies are purple in the guides, TV Title Search and TV Listings By Channel.

### Changed

- Cable box: Delve asks query.wikidata.org which programs are movies, and saves the answers. Tampermonkey may ask you to allow it.

## [1.0.30] - 2026-12-28

### Added

- Cable box: Shift+D and Shift+A move the guide and TV Listings By Channel a day later or earlier, at the same time of day. Both keys can be changed on the Keybindings page.
- Cable box: setting a reminder for a program more than 24 hours away shows a note that the guide is less accurate that far ahead.

### Changed

- Cable box: listings cover the next 14 days instead of 24 hours, in the guides, TV Listings By Channel, TV Title Search, Other Airtimes and Series Information.
- Cable box: the guide shows which day its listings are for, and a program that starts after today has the date after its time.

### Fixed

- Cable box: the top of Other Airtimes is no longer unstyled when it is opened from the information panel.

## [1.0.29] - 2026-12-28

### Added

- Cable box: Messages, on the Main Menu, shows what is new in each Delve version. An envelope under the clock on the guide and menu screens marks a new message; Message Indicator in Guide Setup turns it off.
- Cable box: Save in TV Title Search keeps a search, and Saved Search on the Search Menu lists, opens and deletes up to 16 of them.
- Cable box: a screen saver covers a guide or menu screen left open for 3 minutes. Screen Saver Setup, in Setup, changes the time or turns it off.
- Cable box: Content Control on the Main Menu.

### Fixed

- Cable box: the Spelunkr name on Favorite Lists Setup is at the same height as on the other screens.

## [1.0.28] - 2026-12-28

### Added

- Cable box: up to five favorite lists. The first is the site's own; the other four are saved by Delve in your browser.
- Cable box: Favorite Lists, opened from Favorites in the quick menu or the Main Menu, has a button for each list and shows the one you pick in the guide.
- Cable box: Favorite Lists Setup makes, renames and deletes lists, and changes the channels on each.
- Cable box: a tab beside the channel banner names the favorite list when you press F while watching.

### Changed

- Cable box: F in the guides shows the active favorite list, then each other list, then all channels. The active list is the last one you opened.
- Cable box: F while watching, the heart buttons and the hearts in the guides use the active list.
- Cable box: the guides' time row shows lines with a heart while a favorite list is open.

## [1.0.27] - 2026-12-27

### Added

- Cable box: Banner Position in Guide Setup shows the channel banner and the information panel at the bottom or the top of the picture.
- Cable box: Channel Entry in Guide Setup can keep a typed channel number of one or two digits up until you press Select, instead of tuning after 2 seconds.

### Changed

- Cable box: Banner Time offers every second from 2 to 15. The default is now 3 seconds; a saved time is kept.
- Cable box: Banner Time, Mini-Guide Time, Reminder Time and Push Notifications moved from Cable Box Setup to Guide Setup.
- Cable box: Cell Height is now two settings, Grid Cell Height and Mini-Guide Cell Height. Both start with the height you had.
- Cable box: a single-height mini-guide shows three channels in a shorter strip.
- Cable box: the Setup menu has a new order.
- Cable box: the Hold Level and CC status shows over the guide, the menus and the program screen too.

## [1.0.26] - 2026-12-27

### Added

- Cable box: Reminder Options, in the box that sets a reminder, gives one reminder its own Start Time, from At Start to 15 minutes before.
- Cable box: the guides' time row has a listings icon, or a heart while only favorites are listed, and a left arrow once you have moved ahead.
- Cable box: a heart, a bell and a lock among a program's icons mark a favorite channel, a reminder and a program hidden by Content Control. The bell is no longer in the guide's rows, and the heart no longer follows the channel's name in the banner.

### Changed

- Cable box: descriptions start with the stars and the year, and end with the director and the program's length.
- Cable box: a program's screen shows Watch for later programs too; it tunes the program's channel. The reminder button now comes right after Back.
- Cable box: the boxes for setting a reminder and for a due reminder have a new layout with icons.
- Cable box: Reminder Time offers every minute up to 15.
- Cable box: the mini-guide's time row starts with the current time.
- Cable box: skipping back once shows a round replay arrow.

### Fixed

- Cable box: a reminder no longer shows up to a minute late. Its minutes count from the start time the guide shows.

## [1.0.25] - 2026-12-27

### Added

- Cable box: an information panel over the picture, opened with Q while the channel banner is up. It shows the whole description and has buttons for Other Airtimes, Series Information, Favorites, the Internet Archive and IMDb where they apply. It replaces the expanded banner.
- Cable box: G in the guide opens TV Listings By Channel on the highlighted channel, and G there returns to the guide.
- Cable box: F in the mini-guide switches between all channels and your favorites.

### Changed

- Cable box: E closes the channel banner while it is up, and opens the mini-guide otherwise. While you type a channel number, E tunes it, as Enter does.
- Cable box: E in the mini-guide opens the program's information instead of tuning. Watch there tunes a program that is on.
- Cable box: Tab in the quick menu opens the Main Menu, and Tab on the Main Menu closes it.
- Cable box: left and right loop around at the ends of the quick menu.

## [1.0.24] - 2026-12-27

### Fixed

- With Audio tweaks on, a video that Delve can't process no longer plays silent after another channel was playing. It now plays with the site's own sound, without the audio tweaks. This leaves the site's fullscreen.
- Delve no longer keeps downloading a video in the background after finding that it can't process it.
- Audio tweaks keep working when the site replaces its video player.

## [1.0.23] - 2026-12-27

### Changed

- With Audio tweaks on, a video keeps playing what is already loaded while archive.org fails, and Delve keeps asking for the rest. Short failures no longer interrupt the picture.
- If the loaded video runs out, the site shows its own tuning and PROGRAM UNAVAILABLE screens with the RETUNE button. The Cable box keeps trying by itself.

### Fixed

- With Audio tweaks on, a video no longer goes silent until the page is reloaded after archive.org fails or a file is missing.

## [1.0.22] - 2026-12-27

### Added

- Cable box: Content Control Setup in Setup hides programs rated TV-MA. It is off by default and is the site's own Hide TV-MA Tapes setting, so it also applies to the normal site.
- Cable box: a hidden program shows as "TV-MA Programming" without a description, and is left out of TV Title Search. A channel showing one has a black picture with a HIDDEN box that says when the next program you can watch starts.

## [1.0.21] - 2026-12-27

### Added

- Cable box: a Sign In button in the quick menu opens the site's Profile page, where you sign in with Discord. It is hidden once you are signed in.

### Changed

- Cable box: on an upright phone or tablet, the quick menu's buttons are slightly closer together so that all of them fit.

## [1.0.20] - 2026-12-27

### Fixed

- Switching Tube off now frees all the memory and graphics resources it used. Some of them were kept until the page was reloaded.

## [1.0.19] - 2026-12-27

### Removed

- The Watcher count switch, with its header badge and home page card. The site no longer provides the header figure they copied, and it now shows the total in the guide's time row.

## [1.0.18] - 2026-12-27

### Added

- Cable box: phones and tablets get a bar of touch buttons that change with the screen. It is along the bottom in portrait and down the right side in landscape, where it goes away after 5 seconds of watching until you tap the picture.
- Cable box: on a touch screen, the first tap on a program or list row highlights it and the second selects it. Menu buttons, setting arrows and Title Search's letters take one tap.
- Cable box: swiping left or right in the guide moves later or earlier.
- Cable box: a line of keycaps at the bottom of the guide, the mini-guide, the menus and the lists shows the most useful keys and what they do. The channel banner's key is a keycap too.
- Cable box: with Mouse Input on, the key line and the key list show which mouse button or wheel does the same as a key, and All Keys in the key line can be clicked to open the key list.
- Cable box: with Mouse Input on, a middle-click while watching shows the banner, then expands it, then hides it. A right-click closes it.
- Cable box: Hide Mouse in Cable Box Setup, on by default. Turned off, the mouse pointer stays visible instead of hiding after 3 seconds without movement.
- Cable box: Banner Time in Cable Box Setup sets how long the channel banner stays up: 3, 5, 10 or 15 seconds, or Until Closed. The default is 5 seconds, as before.
- Cable box: Mini-Guide Time in Cable Box Setup sets how long the mini-guide stays open without a key: 5, 10, 15 or 30 seconds, or Until Closed. The default is 10 seconds, as before.
- Cable box: Exit Cable Box, the last button in the quick menu, returns to the normal site on the channel you are watching.
- Cable box: the quick menu says when a Delve update is available and shows an Update Available button that opens it for installing.
- Cable box: mute is remembered. If you leave the Cable box muted, it opens muted next time, and M, + or - turns the sound back on. The normal site keeps its own mute.
- Audio tweaks: two more kinds of Hiss reduction. Strong cuts everything above 4.8 kHz, for loud hiss or buzz. Removed learns the steady noise under a show and takes it out.
- Audio tweaks: changing to the next channel, the previous channel or a favorite channel starts faster. Once a minute of the current video is loaded, Delve loads the index of what is on those channels ahead of time.
- This downloads more from archive.org: usually 1 to 6 MB per channel for each new program, and over 30 MB for some very long tapes.

### Changed

- On phones, DELVE is now the last item in the site's ☰ menu instead of a button in the top bar. The ☰ button glows gold when an update is available.
- Cable box: guide listings load in about a second. They come from the site's own scheduling code, and from its schedule page as before if that fails.
- Cable box: when guide listings are read from the site's schedule page, the guide stays on its loading screen until every channel has programs, for up to 20 seconds.
- Cable box: Q shows the banner instead of I, matching Information in the guides and menus. If you gave Q to another action while watching, the banner stays on I.
- Cable box: Series Information, Favorite Lists Setup and Other Airtimes show six rows and no longer have buttons under the list. Up and down scroll through the whole list.
- Cable box: Series Information opens from a program's information page, no longer from Other Airtimes.
- Cable box: the small player in the guide, menus and program screens reaches the top of the window, with no gap above it.
- Cable box: on phones and tablets, the message shown while the browser blocks sound says TAP FOR SOUND.
- Cable box: on a channel's own screen, the Watch button comes before the listings button.
- Cable box: the message in an empty Favorites guide also mentions Favorite Lists Setup.
- Cable box: the Sleep Timer's description spells out the minutes left.
- Audio tweaks: Hiss reduction is now a choice of Off, Light, Strong or Removed. If you had it on, it is set to Light, which sounds the same as before.
- Audio tweaks: many tapes start faster, most noticeably long ones. The part of the file needed before playback loads in fewer requests.
- Audio tweaks: 60 seconds of video are kept loaded ahead instead of 15, so playback rides out longer slow spells at archive.org. Changing the channel discards more downloaded video than before.

### Fixed

- Unhiding the channel that is playing brings its video back within a few seconds. It could stay on ONE MOMENT PLEASE for up to 40 seconds.
- On phones, the clock in the top bar is no longer cut off at the right edge.
- Tube and Audio tweaks: the site's mini-picture appears again when you scroll down to the guide on the Watch page. Open groups in a closed Tube or Audio panel had kept it away.
- Tube: its picture fills the site's mini-picture instead of showing as a tiny square in the corner.
- Tube: its picture no longer stays over the guide after leaving the player or turning Tube off.
- Picture tweaks: a zoomed or moved picture no longer spills out of the site's mini-picture.
- Cable box: the picture shows again. A change to the site's page had left only the sound.
- Cable box: if the channel list fails to load, it is requested again up to five times. Before, the guide and channel keys stayed unavailable until the page was reloaded.
- Cable box: the guide no longer stays on its loading screen when the site's schedule page doesn't load. After 20 seconds it shows the channels without programs, and opening it again retries.
- Cable box: listings read from the site's schedule page are at the right times on the night the clocks go back.
- Cable box: pointing at a reaction as the site removes its reaction buttons closes the Send Reactions box instead of causing an error.
- Cable box: the sort arrows in Favorite Lists Setup and the channel arrows in TV Listings By Channel show again.
- Cable box: Series Information keeps showing its airing times after TV Listings By Channel or Favorite Lists Setup has been opened.
- Cable box: in a short, wide window the small picture no longer covers part of the row below it.
- Cable box: channel numbers and names in the guides no longer have small gaps in some digits.

## [1.0.0] - 2026-12-25

### Added

- The Cable box: watch Spelunkr full-window through the screens of a 2000s cable box. Open it with the CABLE BOX button at the bottom of the Delve menu.
- A grid guide, a mini-guide, a channel banner, a quick menu, title search, favorites and reminders, all worked from the keyboard. Press / on any screen to see its keys, and change them on the Keybindings page.
- 21 guide color palettes, 13 of them taken from the original cable guide.
- Setup pages for the picture shape, clock, sleep timer, subtitles, audio, mouse, and comments and reactions.
- Send your own reactions in the Cable box: R opens a small box with the site's seven reactions. No sign-in is needed.

### Changed

- Cable box: floating reactions take the color of the guide's channel cells, a stronger shade of it in the first 13 palettes, and no longer have a shadow.

## [0.44.0 to 0.44.95] - 2026-12-25

### Added

- The Cable box, a full-window TV mode modeled on an old cable box. Open it with the CABLE BOX button at the bottom of the Delve menu or at spelunkr.tv/?cablebox, and leave with the browser's Back button.
- Cable box channels: change them up and down, by typed number, to the next favorite or back to the last channel. Hidden channels are skipped, and Startup Channel picks the channel the Cable box opens on.
- Cable box channel banner: shows the program, time slot and description on every channel change, expands to the whole description, and shows the next program during ad breaks.
- Cable box guide: five channels at a time with up to 24 hours of listings, while the picture keeps playing in the corner. Highlighting a channel shows its description and how many people are watching.
- Cable box mini-guide: two channels by three half-hours along the bottom of the picture.
- Cable box program screen: the whole description, with buttons to watch, set a reminder, add the channel to your favorites, and open the program on the Internet Archive or IMDb. Channels have a screen of their own.
- Cable box Other Airtimes lists every showing of a title in the next 24 hours, and Series Information lists every episode the channel has with its next airing.
- Cable box quick menu, over any screen: Main Menu, Guide, Search, Favorites and Audio Setup.
- Cable box TV Title Search finds programs of the next 24 hours by any part of their title, and TV Listings By Channel lists one channel's programs.
- Cable box favorites: the same ones as on the normal site, marked with a heart. The guide can show only your favorites, and Favorite Lists Setup adds and removes them.
- Cable box reminders: Remind Me shows a notice, and Auto Tune also changes the channel when the program starts. Cable Box Setup has Reminder Time and Push Notifications (off by default).
- Cable box video controls: pause, skip back or forward 15 seconds, go to the program's start or back to live. A scrub bar shows how much has aired and loaded.
- Cable box program icons: NEW, CC, the video's size from LD to 8K, a tape for programs recorded off real TV, and TV-MA.
- Cable box guide cell colors: marathons are green, TV-MA programs are dark red, and programs whose Internet Archive server is offline are gray.
- Cable box Guide Setup: Cell Height, Group Marathons, Show Breaks, Sort Channels and Series Titles.
- Cable box Guide Colors Setup: 21 color palettes, each previewed on every screen as you highlight it. Topaz Blue is the default.
- Cable Box Setup: Aspect Ratio (Auto, 16:9 or 4:3), a 12-hour or 24-hour Clock, and the site's own Sleep Timer.
- Cable box subtitles, for the programs and ads that have them, in four sizes. On or off and the size are the site's own settings.
- Cable box Audio Setup: the Audio tweaks settings, shared with the normal site's AUDIO panel. If Audio tweaks is on, it also applies in the Cable box.
- Cable box Comments and Reactions: other viewers' comments can pop up over the picture and their reactions can float up it. Both are off by default.
- Cable box volume and mute on every screen except TV Title Search. The volume is shared with the normal site and remembered between visits.
- Cable box keys: a Keybindings page changes the primary and secondary key of every action, and / lists the keys that work on the current screen.
- Cable box Mouse Input, off by default: the mouse highlights, selects, goes back, turns pages and changes the channel.

### Changed

- Audio tweaks: updated the MP4Box library to 0.5.3.

### Fixed

- Audio tweaks: parts of a tape were often downloaded twice, which could make playback stop to buffer on a slow connection.
- Audio tweaks: a download that archive.org never answers is tried again after 20 seconds. Before, playback stopped for good.
- Audio tweaks: a tape could fail to start with Audio sync set above 0.
- Audio tweaks: tapes start with less work and one download fewer.

## [0.43.98] - 2026-12-21

### Added

- The AUDIO popup has an Equalizer with five vertical band sliders (Bass, Low mids, Mids, Voice, Treble) and the presets Flat, Voice, Warm, Bright and Bass. It is folded shut when the page loads; its heading shows the preset in use.
- Hum filter in the AUDIO popup: Off, Auto, 50 Hz or 60 Hz. It cuts mains hum and its overtones. Auto listens for a few seconds and picks 50 or 60 Hz if it hears hum.
- Stereo width in the AUDIO popup, from 0% (mono) to 200% (wider than recorded).
- Pseudo-stereo in the AUDIO popup spreads a mono tape across both speakers. It still sounds the same when played in mono.
- Hold level in the AUDIO popup keeps Leveling at its current gain for the show playing, until the next show. Bumps keep leveling. A page reload releases it.
- With Audio tweaks on, the audio settings also reach music the site plays from archive.org, such as channel music.

### Changed

- The AUDIO popup is split into two tabs, Volume and Sound. It opens on Volume.
- The AUDIO popup has more space between its rows.
- Every setting in the AUDIO popup shows a short explanation when you hover over it.
- Volume boost now goes from 50% to 400%, so it can also turn a loud channel down.
- Target loudness now goes up to -10 LUFS.
- Audio sync now goes from -500 to +500 ms. A saved value beyond that is set to the nearest end.
- Audio sync no longer shifts the sound while Audio tweaks is off. Your setting is kept for when you turn them back on.

### Fixed

- With Audio tweaks on, the site no longer skips music tracks from archive.org as if they had failed to load.

## [0.43.97] - 2026-12-21

### Changed

- Delve now stays off on the site's TV mode (addresses with ?tv), which it doesn't support yet. No DELVE button or features show there. Your settings are kept and apply again on a normal page.

### Fixed

- The 24-hour clock converts the clock at the top of the page again. It had stopped after the site changed how the clock is written.

## [0.43.96] - 2026-12-21

### Changed

- Favorites now uses the site's own favorites list, the one on its Profile page that the FAV key flips through. Starring a channel in either place stars it in both, and when you are signed in the list follows your account.
- Delve's Favorites star in the guide replaces the site's small star next to the channel number.
- Favorites you starred in Delve before this version are added to the site's list the first time it loads.
- Reset all settings no longer clears your favorites, since the site keeps them.

### Removed

- Hide options is gone from the drawer. The site's Settings key now has its own REACTIONS and COMMENTS tick boxes. If Hide options was on, your choice is carried over to them the first time this version loads.

### Fixed

- With only Favorites switched on, the guide toolbar no longer shows the Hidden button and the Sort drop-down.

## [0.43.95] - 2026-12-21

### Fixed

- With Audio tweaks on, skipping a short way ahead into video that has already loaded no longer reloads the stream.
- With Audio tweaks on, a skip that reloads the stream no longer leaves a gap in the picture.

## [0.43.94] - 2026-12-21

### Removed

- Tag tooltips is gone from the drawer. The site now shows its own hover text on the guide's REWIND tag.

## [0.43.93] - 2026-12-20

### Fixed

- With Tape stack on, the guide page no longer keeps the browser busy on every frame; the guide and the page stay responsive.

## [0.43.90] - 2026-12-01

### Changed

- Theater mode no longer has an EXIT THEATER button; pressing the THEATER button again leaves it.
- The site's own CRT button is hidden while Tube is on.

## [0.43.89] - 2026-12-01

### Changed

- The Gruvbox palette is renamed Driftwood and its colors are less brown, a muted warm gray with cream in the light version. A saved Gruvbox choice carries over.

## [0.43.88] - 2026-12-01

### Changed

- With Tube on, the area around the tube is black in Theater mode and fullscreen instead of the palette color.

## [0.43.87] - 2026-12-01

### Changed

- The changelog follows the Keep a Changelog layout: changes are grouped under Added, Changed, Removed and Fixed, and older versions are folded into one section per minor version.
- What's new shows those group names under each version.

## [0.43.0 to 0.43.86] - 2026-12-01

### Added

- A Theme section in the Delve menu, below Layout, with Skin, Palette and Mode.
- Palette recolors the site's default look and Delve's own panels on every page: Blue (Default, the site's own colors), Teal, Pink, Graphite, Coastal, Stormy Morning, Matinee, Lichen and Driftwood. Channel logos, the Schedule page's channel number badges and the pictures in Updates keep their own colors.
- Mode (Auto, Light or Dark) picks the light or dark version of a palette; Auto follows your system setting. Every palette except Blue has both.
- Skin. Minimalist restyles the site with a plain sans-serif, flat fills, 1 px borders and cards that touch with their edges lined up, hides the small channel logos in the guide, and takes its colors from the Palette. Classic (Default) is the site's own look.
- Tube (Player group, off by default) puts a TUBE button on the video controls that redraws the video like an old CRT TV. Tube and Picture tweaks cannot be on at the same time.
- The TUBE popup's Presets tab has built-in screens, built-in cabinets and your own saved looks, with an Overwrite row that chooses whether a saved look sets the screen, the cabinet or both.
- The Basic tab has combo sliders that each move several Advanced settings at once: Screen size, Ambient lighting, Screen brightness, Tube age and Moire reduction, plus a Dust and scratches button.
- The Advanced tab has folding groups for Scanlines, Phosphor, Mask, Screen, Signal, Tuner (TV or VCR), Glass and Picture, Tube's own picture settings with Aspect ratio and Picture fit.
- The Glass group has Diffusion, Halation, Glass thickness, Tint, Scratches, Dust and Smudges. The Cabinet group puts a monitor frame round the picture, with Frame glow spilling the picture's light onto it.
- The Lighting group adds the room's light (Ambient, Light direction, Veiling glare, Shadow length), and the Reflection group puts a pale reflection of a window, lamp or other room object in the glass.
- With Tube on, the static between channels, the channel number, channel info, tuning text, captions, bumps, the up-next card and the watermark are all drawn on the tube, so they bend and scan like the show.
- Tube also works in browsers with WebGL turned off, such as LibreWolf. Its slower layers are drawn in the background, with a "Drawing" readout at the top left of the player.

### Changed

- The THEATER, PICTURE, AUDIO, TUBE, WATERMARK and AUTO buttons are icons; hover one to see its name. PICTURE (or TUBE), WATERMARK and THEATER sit together at the end of the key row, and on a phone Delve's keys are on their own line in the MORE row.
- Theater mode is black whatever the color palette.
- Auto spelunk shows its timer as a fill growing across the site's SPELUNK button instead of a countdown.
- The WATERMARK popup's Opacity goes up to 50%, and two new sliders, In from the side and In from the top/bottom, move the logo away from its corner.
- Program information adds its IMDb and Internet Archive links (with copy buttons) to the site's own program card, and Delve's own card is gone. Clicking the program that is playing opens its card instead of tuning the channel.
- With Tape stack on, the program card has a Check out tape button while its program is playing.

### Removed

- The Extended guide and Search. The site now has its own extended guide page with search.
- Clicking a row in the TAPES tab no longer shows the tape's program information.

### Fixed

- The 24-hour clock also converts the time labels of the site's newer guide.
- With a sort on, the site's program card stays under its own channel and is hidden with it when that channel is filtered out.
- Restoring the saved volume could move a slider in a Delve panel instead of the site's volume slider.

## [0.42.0 to 0.42.17] - 2026-11-28

### Added

- Audio tweaks now also apply to bumps and up-next cards, and to sound a channel plays apart from its video. Bumps match tape brings bumps to the show's loudness when Leveling is on.
- The extended guide shows the break between two programs as a pale strip, and keeps its place when you switch to Tapes and back.

### Changed

- Tapes are now on loan. Save tape is now Check out tape: at most 5 tapes can be out at once, and each is returned 48 hours after it was checked out.
- The TAPES tab is one list of your checked-out tapes, with drag to reorder, Play, On / Off, Return and a Due in countdown. The TAPES channel plays the tapes that are On, in list order.
- Check out tape also works in the guide with Program information off, under the description in watch mode, and on each show in a marathon block's card.
- Tapes keep their program details (description, director, stars, season and episode, IMDb link), shown under the player and on the guide's info card.
- The TAPES channel has a VHS tape icon, updates as soon as you change your tapes, is hidden when no tape is On, and has commenting and reacting switched off.

### Removed

- The Normal, Broken and Quiet flag and the note on each tape.

## [0.41.0 to 0.41.1] - 2026-11-28

### Changed

- Tape stack is now a mode of the guide. The guide panel has GUIDE and TAPES tabs, and TAPES shows your tapes as a table; Play tunes the TAPES channel in the guide's preview at that tape.
- The TAPES channel has the channel number --, listed last in the guide.

### Removed

- The INFO | TAPES tabs in the guide's info card.

## [0.40.0 to 0.40.2] - 2026-11-28

### Added

- Tape stack (Guide group in the menu, off by default). Save programs as tapes with the Save tape button on the program card or the guide's Now playing block.
- A TAPES tab in the guide lists your tapes, each with a note, a Normal, Broken or Quiet flag, Play from here and Remove.
- Your tapes play on a TAPES channel in the guide, which loops them and leaves out Broken ones.

### Fixed

- In the Wide and Split layouts the guide's WATCH / VIEW CHANNEL bar sits at the bottom of the info panel with no empty band under it.

## [0.39.0 to 0.39.19] - 2026-11-28

### Added

- Hide channels (Guide switch). A ✕ beside each channel's star hides it, and the ⊘ Hidden toolbar button lists hidden channels so you can restore them.
- Hidden channels are skipped by Search, Channel Up/Down, SPELUNK, R, Auto spelunk and the guide's small video.
- FAVORITE and HIDE CHANNEL buttons on channel pages while Favorites or Hide channels is on.
- A channel that moves up in the sort flashes briefly in yellow.

### Changed

- Hide options Reactions and Both also hide the hearts floating over the video.
- Mono Auto picks Mix when the left and right sides differ by 1 dB or more (was 1.5 dB).

### Fixed

- Audio tweaks retries a failed video download up to three times, no longer grows in memory when you rewind around a long video, and the Audio sync slider reloads the stream only once you let go.
- The chosen sort is applied after a refresh, and Most watched re-sorts when watcher counts change.
- On a phone, Theater mode no longer pushes SPELUNK and MORE off the screen, the Audio panel opens centered, and the SCHEDULE page's top links wrap properly.
- The Watermark and Picture panels are no longer cut off on narrow windows, and a zoomed picture in the guide no longer spills over the channel title.
- The page no longer shifts sideways when switching between Guide, Watch and Channel.
- The header clock no longer stops with 24-hour time on, and the Internet Archive and IMDb links are no longer shown twice in watch mode.
- Clicking the X to hide a channel in the wider guide no longer tunes it, and Extended guide hour labels are no longer hidden by the playhead.

## [0.38.0 to 0.38.1] - 2026-11-25

### Added

- Auto spelunk (Player switch). An AUTO button next to SPELUNK presses it for you every 15 s, 30 s, 1 min or 5 min, and can keep to ★ Favorites while the Favorites switch is on.

## [0.37.0] - 2026-11-25

### Added

- Volume slider (Player switch). Hover the mute button in the guide to get a volume slider.

## [0.36.0 to 0.36.2] - 2026-11-24

### Added

- What's new button in the menu footer, which opens this changelog.
- The Extended guide toolbar shows the time range of the schedule that is loaded.

### Changed

- The watermark sits in the corner of the visible picture, following Zoom, Width, Height and alignment, and its size is a percentage of the picture's height.

## [0.35.0 to 0.35.3] - 2026-11-24

### Added

- Tag tooltips (Guide switch), hover text on the guide's REWIND tag.
- Watcher count (Guide switch), a total-watchers badge beside the header clock and a card on the home page.

### Changed

- Theater mode stays on when the channel changes.

### Fixed

- Theater's exit button and key row are no longer hidden behind the site's bumper and tuning screens.
- Extended guide watch counts no longer go missing after a reload.

## [0.34.0 to 0.34.9] - 2026-11-24

### Added

- Watermark, with a popup for On/Off, Size, Opacity (1% to 20%), Corner and Logo (Original, or B&W in stepped grays without the logo's background).
- Picture tweaks Saturation, Dim, Zoom (down to 50%), Width, Height, Left/right and Up/down alignment, and Crop with Fill/Fit.
- Lights-out, part of Theater mode. Theater's key row now overlays the picture and slides away when idle.
- Hiss reduction in the Audio popup.
- Reset all settings.

### Changed

- The drawer is reorganized into collapsible Layout, Guide and Player sections that remember their state, with a pinned header and footer.

### Fixed

- Leveling no longer pushes quiet scenes to maximum boost, and the buttons in the popups are no longer too tall.

## [0.33.0 to 0.33.4] - 2026-11-23

### Added

- Audio tweaks, with an AUDIO popup for volume boost, sync, mono (with Auto channel detection), leveling and night mode.
- Hide options, with a HIDE popup for Off, Both, Comments and Reactions.

## [0.32.0 to 0.32.3] - 2026-11-23

### Added

- Picture tweaks, with a PICTURE button in the player's key row for brightness and contrast.

### Changed

- The Picture popup and Search modal use the site's popup styling, and sliders match the volume slider.

### Removed

- The play icon next to the active channel number in Watch mode's guide.

### Fixed

- Search input text and placeholder are no longer clipped.

## [0.31.0 to 0.31.4] - 2026-11-23

### Added

- Split in Watch mode, with the video on one half and the guide on the other, plus a program info card with an X button.
- Theater mode, a THEATER button that shows the video alone on a full window. The exit button and pointer hide after 3 s idle.
- 24-hour clock for the header, guide labels, Up Next, tooltips and program card.
- Search, a SEARCH button that opens a popup with results on the left and the chosen program or channel, with a Tune to channel button, on the right.

## [0.30.11 to 0.30.15] - 2026-11-23

### Added

- First public version of the rewrite, with auto-update for Tampermonkey.
- Delve checks GitHub hourly for a newer version. The DELVE button glows and the menu's Update footer turns gold when one is out.

### Changed

- Feature switches default to off, and when a page element Delve needs is missing, that feature is skipped and a warning is written to the console.

### Fixed

- The guide toolbar and header on a phone, and Guide zoom when the Favorites filter hides the first row.
