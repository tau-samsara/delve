# Changelog

All notable changes to Delve are documented in this file, newest first. It is also shown in the Delve menu's What's new popup.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Older versions are grouped into one section per minor version. Version numbers are MAJOR.MINOR.PATCH but do not follow Semantic Versioning: new features can arrive in a patch version.

## [1.0.0] - 2026-12-25

### Added

- The Cable box: watch Spelunkr full-window through the screens of a 2000s cable box. Open it with the CABLE BOX button at the bottom of the Delve menu.
- A grid guide, a mini-guide, a channel banner, a quick menu, title search, favorites and reminders, all worked from the keyboard. Press / on any screen to see its keys, and change them on the Keybindings page.
- 21 guide color palettes, 13 of them taken from the original cable guide.
- Setup pages for the picture shape, clock, sleep timer, subtitles, audio, mouse, and comments and reactions.
- Send your own reactions in the Cable box: R opens a small box with the site's seven reactions. No sign-in is needed.

### Changed

- Cable box: floating reactions take the color of the guide's channel cells, a stronger shade of it in the first 13 palettes, and no longer have a shadow.

## [0.44.95] - 2026-12-25

### Added

- Cable box: Series Titles in Guide Setup, off by default. Every screen that lists programs shows the series as the title, and starts the description with the episode name in quotes and the season and episode number. Programs labeled REWIND stay as they are.
- Cable box: Series Information, a new button on the program screen and in Other Airtimes for programs with a series. It lists every episode the channel has, with its season and episode number and next airing, and opens the program screen of any of them.

## [0.44.94] - 2026-12-25

### Changed

- Cable box: viewers' reactions take the color of the Cable box's icons, which follows the guide color palette.

## [0.44.93] - 2026-12-25

### Added

- Cable box: buttons on the program screen open the program on the Internet Archive and, when it has a page there, on IMDb, in a new browser tab.

## [0.44.92] - 2026-12-25

### Added

- Cable box: the scrub bar shows how much of the program is loaded, as a lighter band.

## [0.44.91] - 2026-12-25

### Changed

- Cable box: viewers' comments stack when two show at once, the newest at the bottom.

### Fixed

- Cable box: the quick menu no longer covers viewers' comments and reactions.

## [0.44.90] - 2026-12-25

### Changed

- Cable box: programs recorded off real TV are marked with the site's own tape icon.

## [0.44.89] - 2026-12-25

### Added

- Cable box: Audio Setup button in the quick menu.
- Cable box: a cassette icon marks programs recorded off real TV.
- Cable box: the channel banner shows a heart on favorite channels, and Esc closes it.

### Changed

- Cable box: comments appear and disappear without an animation.

## [0.44.88] - 2026-12-25

### Added

- Cable box: Startup Channel in Cable Box Setup chooses the channel the Cable box opens on. The default is the last channel, as before.

### Fixed

- Cable box: changing a Delve setting on the normal site no longer turns Mouse Input off.

## [0.44.87] - 2026-12-25

### Added

- Cable box: TV-MA programs are dark red in the guide and mini-guide.
- Cable box: programs whose tape's server at the Internet Archive is offline are gray in the guide and mini-guide, and their description says so.

## [0.44.86] - 2026-12-25

### Added

- Cable Box Setup: Mouse Input, off by default. Off, the mouse works as on any page: links can be clicked, text can be selected and a right-click opens the browser's own menu. On, the mouse controls the Cable box.

### Changed

- Cable box: the mouse no longer controls the Cable box until Mouse Input is turned on.
- Cable Box Setup now has two pages.

## [0.44.85] - 2026-12-25

### Changed

- Audio tweaks: updated the MP4Box library to 0.5.3.

### Fixed

- Audio tweaks: parts of a tape were often downloaded twice, which could make playback stop to buffer on a slow connection.
- Audio tweaks: a download that archive.org never answers is tried again after 20 seconds. Before, playback stopped for good.
- Audio tweaks: a tape could fail to start with Audio sync set above 0.
- Audio tweaks: tapes start with less work and one download fewer.

## [0.44.84] - 2026-12-25

### Added

- Cable box: subtitles, for the programs and ads that have them, as white typewriter text on black over the full picture. They move up when the banner, mini-guide, scrub bar or volume shows.
- Cable box: C turns subtitles on and off while watching. The key can be changed on the Keybindings page.
- Cable Box Setup: Subtitles turns them off or picks a size: Small, Medium, Large or Extra Large. This is the site's own setting, so subtitles are on unless they were turned off there.

### Changed

- Cable box: viewers' comments sit higher while a program has subtitles.

## [0.44.83] - 2026-12-25

### Added

- Cable box: eight new guide colors in Guide Colors Setup: Copper, Cherry Red, Harvest Gold, Dusty Rose, Hot Pink, Tangerine, Slime Green and Electric Violet.

### Changed

- Cable box: in menus with several pages, moving down from the right column reaches a next page that has only one button.

## [0.44.82] - 2026-12-25

### Added

- Cable box: an Audio Setup page in Setup turns Audio Tweaks on or off and has Volume Leveling, Hold Level, Night Mode, Volume Boost and Equalizer. The settings are shared with the normal site's AUDIO panel.
- Cable box: an Advanced page in Audio Setup has the other audio settings: Target Loudness, Bumps Match Tape, Hiss Reduction, Hum Filter, Mono, the five equalizer bands, Stereo Width, Pseudo-Stereo and Audio Sync.
- Cable box: H while watching turns Hold Level on or off and shows its status at the top left. The key can be changed on the Keybindings page.

### Changed

- Cable box: if Audio tweaks is on for the normal site, it now also applies in the Cable box.

## [0.44.81] - 2026-12-25

### Changed

- Delve's code is arranged in a new order, so the Cable box can use the audio settings. Nothing looks or works differently.

## [0.44.80] - 2026-12-24

### Added

- Cable box: other viewers' comments can pop up over the picture, and their reactions can float up it. Both are off by default.
- Cable box: a Comments and Reactions page in Setup turns each one on or off. Turning one on also turns it on in the site's own settings.

## [0.44.79] - 2026-12-24

### Added

- Cable box: Backspace while watching goes back to the channel that was on before, and pressing it again returns. The key can be changed on the Keybindings page as Last Channel.

### Changed

- Keybindings page: Backspace can now be used for watching actions.

## [0.44.78] - 2026-12-24

### Changed

- Cable box: grouped marathons are green in the guide and mini-guide.

## [0.44.77] - 2026-12-24

### Added

- Cable box: a bell button on the information page of a program that has not started sets a reminder. Remind Me shows a notice, and Auto Tune also changes the channel when the program starts.
- Cable box: a bell in the guide and mini-guide marks programs with a reminder.
- Cable Box Setup: Reminder Time sets how early the notice shows, and Push Notifications also sends reminders as browser notifications. Push Notifications is off by default.

### Fixed

- Cable box: upcoming programs that are no longer in the schedule are removed from the guide when the listings are read again.

## [0.44.76] - 2026-12-24

### Changed

- Cable box: the mouse wheel turns the page in the guides, menus and lists instead of moving the highlight, and does nothing where there is only one page.

### Fixed

- Cable box: clicking the down arrow under TV Listings By Channel and the Title Search results shows the next full page.

## [0.44.75] - 2026-12-24

### Added

- Cable box: the mouse works on every screen. Pointing highlights, a click selects, a right-click goes back, and the arrows on screen can be clicked.
- Cable box: while watching, a click opens the quick menu and the wheel changes the channel.
- Cable box: the wheel moves through the guides and menus and turns the page in lists that have pages. In the guides, a sideways wheel moves earlier and later.
- Cable box: a middle-click in the guide or mini-guide opens the program's or channel's information.
- Cable box: a click outside the quick menu, the mini-guide or the key list closes it.

### Changed

- Cable box: the browser's right-click menu no longer opens.
- Cable box: when the browser blocks sound, the first click turns the sound on and does nothing else.

## [0.44.74] - 2026-12-24

### Added

- Cable box: a Keybindings page in Cable Box Setup to change the primary and secondary key of every action, clear a key or reset them all. A key that is already in use is refused.
- Cable box: / opens a list of the keys that work on the current screen.

### Changed

- Cable box: in every guide, menu and list, W, A, S and D move, E selects, and Shift+W and Shift+S turn pages. The arrows, Enter, Page Up and Page Down still work.
- Cable box: Q opens information from the guides, in place of I.
- Cable box: only Esc closes a screen or goes back. G no longer closes the guide, Tab no longer closes the quick menu, and I no longer closes the information screens.
- Cable box: while watching, W and S change the channel, E opens the mini-guide, P pauses and plays, ; and ' go back and forward 15 seconds, [ goes to the program's start and ] goes to live. A and D no longer skip; the other earlier keys still work.
- Cable box: TV Title Search has a text box, and the keyboard types only while it is selected. Outside it, the menu keys move and select.

## [0.44.73] - 2026-12-24

### Added

- Cable box: video controls while you watch. Space pauses and plays, A or Left goes back 15 seconds, D or Right goes forward 15 seconds, Home goes to the program's start and End goes back to live.
- Cable box: holding A, D, Left or Right keeps skipping until you let go.
- Cable box: a scrub bar shows the program's title and length, how much has aired, where you are and whether you are live. It hides after 3 seconds and stays up while paused.

## [0.44.72] - 2026-12-24

### Added

- Cable box: a NEW icon on programs that weren't in the channel's previous line-up, and a CC icon on programs the site has subtitles for.
- Cable box: an icon for the size of a program's video, from LD to 8K. The size comes from archive.org, which is asked once for each tape; the answer is saved in your browser.

### Changed

- Cable box: the program icons sit together in one row, wherever the TV-MA icon was shown.

## [0.44.71] - 2026-12-24

### Added

- Cable box: Sort Channels, in Guide Setup, orders the guide and the mini-guide by number, name, watchers or favorites. Page Up and Page Down while watching still go by number.

## [0.44.70] - 2026-12-24

### Added

- Cable box: Favorite Lists Setup, on the Setup page, lists every channel. Enter adds the highlighted one to your favorites or removes it.
- The list can be sorted by number, name, watchers or favorites with Left and Right.

## [0.44.69] - 2026-12-24

### Added

- Cable box: Guide Setup, on the Setup page, has three settings for the guide and the mini-guide.
- Cell Height: Single shows twice as many channels, with titles on one line.
- Group Marathons, on by default, shows a marathon as one listing. Off lists each of its programs.
- Show Breaks, off by default, shows the breaks between programs as gaps.
- Cable box: a marathon's screen lists its programs with their times. The highlighted program's details show at the top, and Enter opens its own screen.

### Changed

- Cable box: the full 24 hours of listings take longer to load behind the guide, because every program is now checked for being a marathon.

### Fixed

- Cable box: marathons on channels that also show single programs were listed without their programs.

## [0.44.68] - 2026-12-24

### Added

- Cable box: TV Title Search takes special characters, typed on the keyboard or picked from a page that the new ?!& key opens. With one in the search, the title must contain exactly what was typed.

### Changed

- Cable box: + and - type into TV Title Search instead of changing the volume there.

## [0.44.67] - 2026-12-24

### Changed

- Cable box: the line-up version moved from the guide to the channel's own screen.
- Cable box: the watcher count in the guide is level with the channel number, which leaves the whole line below for the channel's name.

## [0.44.66] - 2026-12-24

### Added

- Cable box: with a channel highlighted in the guide, the top shows how many people are watching it, with the site's eye icon.
- Cable box: the same place shows the channel's line-up version and the date it started.

## [0.44.65] - 2026-12-24

### Added

- Cable box: F jumps to your next favorite channel while watching.
- Cable box: F in the guide switches between all channels and your favorites.

### Changed

- Cable box: programs that have finished show a blank block in the guide and mini-guide.

## [0.44.64] - 2026-12-24

### Changed

- Cable box: the volume shows at the bottom center, at the same size and place on every screen and on top of everything else.
- Cable box: muting shows a speaker icon at the top right instead of the word MUTE.
- Cable box: when the browser blocks sound, the speaker icon and PRESS ANY KEY FOR SOUND show at the top right instead of the site's TAP FOR SOUND button.
- Cable box: any key except Esc now turns on sound that the browser blocked.

## [0.44.63] - 2026-12-24

### Fixed

- Cable box: long channel names no longer slide out of view after the window changes size.

## [0.44.62] - 2026-12-24

### Changed

- Cable box: the guide and mini-guide stop at the last channel instead of running on into the first. Down from the last channel goes back to the first, and Up from the first goes to the last.
- Cable box: Page Up and Page Down in the guide and mini-guide stop at the ends of the list; one more press goes to the other end.

### Fixed

- Cable box: the Favorites guide no longer shows a stray line above the bottom strip when there are fewer than five favorites.
- Cable box: the minutes left on the Sleep Timer show as soon as it is set.

## [0.44.61] - 2026-12-24

### Fixed

- Cable box: channels 0 to 9 show two digits, 00 to 09, on every screen, as in the channel banner and on the site.
- Cable box: in a window taller than it is wide, the guide no longer shows stray marks under two-line program titles.

## [0.44.60] - 2026-12-24

### Changed

- Cable box: the quick menu is taller, with larger icons, a new Main Menu icon and the highlighted button's name in yellow, like the real box's.
- Cable box: Guide in the quick menu and TV Listings on the Main Menu have a new icon.
- Cable box: the mini-guide's rows are the same size as the guide's.
- Cable box: the volume display sits higher while the quick menu is open.

## [0.44.59] - 2026-12-24

### Changed

- Cable box: Title Search has a centered heading, and spacing and lines like the real box's.
- Cable box: the box around the selected letter in Title Search is larger, and so is the backspace arrow.

## [0.44.58] - 2026-12-24

### Changed

- Cable box: List by Channel and Other Airtimes have spacing, lines and headings like the real box's, and a larger arrow when more rows follow.
- Cable box: Other Airtimes lines up the channel numbers and centers the channel names.
- Cable box: the TV-MA icon is wider, with dark letters that are easier to read.

## [0.44.57] - 2026-12-24

### Changed

- Cable box: the program screen's description, button panel and buttons are laid out like the real box's, with larger icons and new Back and Watch icons.
- Cable box: Other Airtimes has the same buttons and panel, and slightly taller rows.

## [0.44.56] - 2026-12-24

### Added

- Cable box: the channel banner shows the TV-MA icon for programs the site marks mature, including the next program during ad breaks.

### Changed

- Cable box: the channel banner is laid out like the real box's. The description has two lines, the title is pale yellow, and the text lines up with the guide and menus.
- Cable box: the volume display sits a little higher while the channel banner is open, clear of the taller banner.

## [0.44.55] - 2026-12-24

### Changed

- Cable box: light text has a small, soft drop shadow on every screen and on the sleep timer's messages, like the real box. Dark text, icons and the volume display have none.

## [0.44.54] - 2026-12-24

### Removed

- Cable box: the purple movie cells are switched off until movies can be told apart more reliably. All program cells are blue again.

## [0.44.53] - 2026-12-24

### Added

- Cable box: movies have purple cells in the guide, mini-guide, TV Listings By Channel and TV Title Search. The site does not label movies, so Delve goes by a program's length, director and channel, and a few are missed or marked wrongly.

## [0.44.52] - 2026-12-24

### Fixed

- Cable box: a long channel name no longer cuts off the program's time in the guide, or wraps it in TV Listings By Channel.

## [0.44.51] - 2026-12-24

### Changed

- Cable box: program times are shorter, with no minutes on the hour and the letter only at the end. 24-hour times are unchanged.
- Cable box: noon is written "12:00n" and midnight "12:00m" in the time row and the lists.
- Cable box: the clock in the channel banner writes "am" and "pm" in full, like the other screens.
- Cable box: the light line beside the channels in the guide and mini-guide is thinner. It is also lighter there and in TV Listings By Channel and Other Airtimes.
- Cable box: the arrow in the guide's time row is larger, and the space after the last time is wider.
- Cable box: programs too short for a title are marked with a thin line in the color of the grid lines.

### Fixed

- Cable box: the bottoms of letters in program titles are no longer cut off in the guide and mini-guide.
- Cable box: a program that runs past the last time shown no longer has a line at the right edge of the screen.

## [0.44.50] - 2026-12-24

### Changed

- Cable box: the picture, "Spelunkr" name, clock, logo and information panel are in the same place on the guide, the menus, the program screen, TV Listings By Channel and Other Airtimes. The picture sits a little below the top of the screen, and text starts further from the left edge.
- Cable box: the "Spelunkr" name and the text in Title Search also start further from the left edge.
- Cable box: the time row in the guide and mini-guide is taller, with taller dividers that line up with the program lines below them.
- Cable box: program and time text starts closer to the edge of its cell, which leaves more room for titles.
- Cable box: the line above the guide's key hints is thin, like the lines between its rows.

### Fixed

- Cable box: "TV Listings" in the guide's top bar stays on one line on 4:3 screens.

## [0.44.49] - 2026-12-24

### Changed

- Cable box: the text is Verdana on every screen, closer to a real cable box's wide, open letters.
- Cable box: the Main Menu, Search Menu and Setup pages have a smaller picture with the information panel running under it, a wider left margin, shorter buttons closer together, and a gradient strip at the bottom.
- Cable box: the highlight and the program and item titles are a brighter yellow on every screen, in every guide color.
- Cable box: the clock in the top bar writes "am" and "pm" in full.
- Cable box: the More Choices arrow is wider and flatter.

## [0.44.48] - 2026-12-24

### Changed

- Cable box: text is regular weight instead of bold on every screen. The "Spelunkr" name stays bold.
- Cable box: channel numbers and names in the guide and mini-guide are slightly thicker than the rest of the text.

## [0.44.47] - 2026-12-23

### Changed

- Cable box: the button panel in Other Airtimes is the same height as on the program screen, so the buttons stay in place between the two. The rows above it are shorter.

## [0.44.46] - 2026-12-23

### Added

- Cable box: Other Airtimes shows a ▼ at the bottom when there is another page.

### Changed

- Cable box: Other Airtimes shows the highlighted button's description under the buttons.
- Cable box: program and time text starts at the same distance from the edge of its cell in TV Listings By Channel, Other Airtimes, Title Search and the guides.
- Cable box: TV Title Search on the Search Menu has a magnifying glass icon.

### Fixed

- Cable box: text no longer has a drop shadow from the site's theme, which also showed as black text at the bottom of the guide while it loaded.
- Cable box: the channel's icon, number and name stay in place when its information screen opens from the guide.

## [0.44.45] - 2026-12-23

### Changed

- Cable box: the information panel's text has the same line spacing and position on every screen.
- Cable box: Title Search's top bar is the same height as on the other screens.
- Cable box: the guide, TV Listings By Channel and Title Search have a dark line above the bottom strip, like the other screens.
- Cable box: a highlighted channel's name at the top of the guide is white instead of yellow.
- Cable box: the quick menu uses the same guide and search icons as the Main Menu, and icons beside headings share one size.

### Fixed

- Cable box: a thin line of video no longer shows between the parts of the channel banner.
- Cable box: the program screen no longer adds a period after a year shown on its own.

## [0.44.44] - 2026-12-23

### Changed

- Cable box program screen: a long title wraps to a second line.

### Removed

- Cable box program screen: the channel's description. It is still on the channel's own screen.

## [0.44.43] - 2026-12-23

### Added

- Cable box: a channel's own screen has a button that opens TV Listings By Channel on that channel. Esc there returns to the channel's screen.

## [0.44.42] - 2026-12-23

### Changed

- Cable box Other Airtimes: Down from the last row reaches the buttons under the list, and Up returns to that row. Left and Right now move only between the buttons.

## [0.44.41] - 2026-12-23

### Added

- Cable box guide and mini-guide: Left from the program on now highlights the channel. Up and Down move through the channels, and Right returns to the programs.
- Cable box guide: the top shows the highlighted channel's icon, number, name and description.
- I on a highlighted channel opens the channel's own screen, with its whole description and Back, Watch and favorite buttons.

### Changed

- The line beside a channel in the Cable box guides and Other Airtimes no longer changes color with the highlight.

## [0.44.40] - 2026-12-23

### Added

- Cable box program screen: a clock button opens Other Airtimes, which lists every showing of exactly the same title in the next 24 hours, on any channel.
- Other Airtimes: Up and Down move through the four showings on a page, Enter opens one, and buttons under the list go back and turn pages. The Series Info button does nothing yet.

## [0.44.39] - 2026-12-23

### Changed

- Cable box: the GOODNIGHT and STILL WATCHING? screens match the Cable box and follow its colors.

### Fixed

- Cable box: the picture no longer goes black without explanation after 4 hours on one channel. The site's STILL WATCHING? question now shows, and any key or click answers it.
- Cable box: key presses, clicks and scrolling count as watching, so the question only comes up after 4 hours without any.

## [0.44.38] - 2026-12-23

### Added

- Cable Box Setup: Sleep Timer uses the site's own sleep timer, with 15, 30, 45 or 60 minutes. The picture and sound fade out, and any key or click tunes back in.
- Cable Box Setup: Clock shows every Cable box time as 12-hour or 24-hour. It is the same setting as the 24-hour clock in the Delve menu.

### Changed

- Cable box: a 24-hour clock already turned on in the Delve menu now applies to the Cable box too.

## [0.44.37] - 2026-12-23

### Added

- Cable box Search Menu: a TV Listings By Channel button opens List by Channel. Esc there returns to the Search Menu.

## [0.44.36] - 2026-12-23

### Added

- Cable box List by Channel: the channel box shows the channel's icon, and a name too long for the box scrolls.
- Cable box List by Channel: a down arrow at the bottom shows when more programs follow.

### Changed

- Cable box List by Channel: start times sit in their own light column, the highlight covers only the program title, and the channel sits in a filled box between two arrows.

## [0.44.35] - 2026-12-23

### Added

- Cable box Main Menu: a TV Listings By Channel button opens List by Channel, which lists one channel's programs for the next 24 hours with their start times.
- Cable box List by Channel: Left and Right or a typed number change the channel, Up, Down, Page Up and Page Down move through the programs, and Enter opens the program screen. Esc returns to the Main Menu.

## [0.44.34] - 2026-12-23

### Added

- Cable box Main Menu: a TV Listings button, between Find Shows and Setup, opens the guide.

## [0.44.33] - 2026-12-23

### Added

- Cable box Main Menu: a Find Shows button, before Setup, opens the Search Menu. Esc there returns to the Main Menu.

## [0.44.32] - 2026-12-23

### Added

- Cable box: Search in the quick menu opens a Search Menu with TV Title Search, which finds programs of the next 24 hours by any part of their title.
- Cable box Title Search: pick letters on the screen or type on the keyboard, and matching titles are listed as you go. Enter on a title opens its program screen.

## [0.44.31] - 2026-12-22

### Added

- Cable box: Favorites in the quick menu opens the guide with only your favorite channels, the same ones as the stars on the normal site.
- Cable box program screen: a heart button adds the channel to your favorites or removes it.
- Cable box guide and mini-guide: a small heart beside the channel number marks favorites.

## [0.44.30] - 2026-12-22

### Added

- Cable box: + and - change the volume in 20 steps and M mutes, on every Cable box screen. The level shows as green text and bars over the picture.
- Cable box: the volume is shared with the normal site and remembered between visits.

## [0.44.29] - 2026-12-22

### Added

- Cable box: Enter opens a mini-guide along the bottom while the channel keeps playing, with two channels by three half-hours.
- Cable box mini-guide: the arrows, Page Up and Page Down move around it, Enter watches the highlighted channel and I shows the program. Esc or 10 seconds without a key closes it.

## [0.44.28] - 2026-12-22

### Changed

- Cable box guide: internal reorganization. Nothing looks or works differently.

## [0.44.27] - 2026-12-22

### Changed

- Cable box guide: the dividers in the time row are short and in the text color, with the times centered between them. The arrow comes after the last divider.

## [0.44.26] - 2026-12-22

### Changed

- Cable box: text and icons no longer have a drop shadow.
- Cable box: text in the guide's info panel, the program screen and the channel banner is larger, the same size as the guide grid and menus.

## [0.44.25] - 2026-12-22

### Added

- Cable box: type a channel number to tune it. Three digits tune at once; a shorter number tunes after 2 seconds or with Enter, and Esc cancels.
- Cable box: typing a channel number in the guide shows it in a box at the top and moves the highlight to that channel.
- Cable box: a number with no channel, or a hidden one, shows "Channel not available".

## [0.44.24] - 2026-12-22

### Changed

- Cable box: the Aspect Ratio setting now works and is remembered. Auto fills the window; 16:9 and 4:3 fit the whole Cable box screen to that shape, with black around it.
- Cable box: Cable Box Setup has a new description in the Setup page.

## [0.44.23] - 2026-12-22

### Added

- Cable box: Setup has a Cable Box Setup page with an Aspect Ratio setting (Auto, 16:9 or 4:3). The setting does nothing yet.

## [0.44.22] - 2026-12-22

### Changed

- Cable box guide: the listings appear much sooner. The guide shows once the first hours are loaded, and later hours load behind it.

## [0.44.21] - 2026-12-22

### Changed

- Cable box guide: until the channels and listings have loaded, the guide shows only its top bar, the picture and the time row.

### Fixed

- Cable box guide: a guide opened before the channels have loaded no longer stays empty.

## [0.44.20] - 2026-12-22

### Added

- Cable box program screen: the channel's icon beside its number and name, with the channel's description below.

### Changed

- Cable box program screen: the text in the info panel is slightly smaller.

## [0.44.19] - 2026-12-22

### Changed

- Cable box guide: channel names keep a margin from the strip at their right.

## [0.44.18] - 2026-12-22

### Changed

- Cable box: the name, clock and logo sit at the bottom of the top bar on the guide, the program screen and the menus.

## [0.44.17] - 2026-12-22

### Changed

- Cable box: Tab opens the quick menu on every screen, not only over the full picture. Closing it returns to the screen behind it.

### Fixed

- Cable box quick menu: the screen behind it no longer shows through a thin gap under the title bar.

## [0.44.16] - 2026-12-22

### Changed

- Cable box: text takes the color palette's own tint instead of the same near-white in every palette.
- Cable box: the info panel on the guide, the program screen and the menus keeps near-white text in every palette, and the program title in it is pale yellow.

## [0.44.15] - 2026-12-22

### Added

- Cable box guide: each channel shows its icon at the left of its cell.
- Cable box guide: the strip beside each channel is wider and turns pale yellow on the channel of the selected program.

### Changed

- Cable box guide: program cells stay the same blue in every color palette. Channel cells still follow the palette.
- Cable box guide: the lines around the channels match the color of the time row.
- Cable box guide: channel names too long for their cell scroll instead of being cut off.
- Cable box guide: the heading reads TV Listings.

## [0.44.14] - 2026-12-21

### Added

- Cable box guide color palettes: highlighting one of the 13 palettes on Guide Colors Setup recolors every Cable box screen at once. Enter keeps it and Esc without Enter puts back the one you had.
- The kept palette is remembered after a reload.

### Changed

- The Cable box now starts in the Topaz Blue palette, a brighter blue than before, with near-white text.
- Menu buttons take the palette's button color.

## [0.44.13] - 2026-12-21

### Added

- Cable box Guide Colors Setup: Guide Colors Setup on the Setup page opens a list of 13 color palettes over two pages, with More Choices to show there is another page. Esc goes back to the Setup page.
- The palettes are placeholders until their colors are added.

## [0.44.12] - 2026-12-21

### Added

- Cable box Setup page: Setup on the Main Menu opens a page with Guide Setup, Favorite Lists Setup and Guide Colors Setup buttons, each with its description above the buttons. Esc goes back to the Main Menu.
- The three Setup buttons are placeholders for settings screens still to come.

## [0.44.11] - 2026-12-21

### Added

- Cable box Main Menu: Main Menu in the quick menu opens a menu screen with the picture top right and a Setup button, with its description above the buttons. Esc closes it back to the picture.
- Setup is a placeholder for a settings screen still to come.

## [0.44.10] - 2026-12-21

### Added

- Cable box quick menu: Tab opens a strip across the bottom over the picture with Main Menu, Guide, Search and Favorites buttons. Left and Right pick a button, Enter presses it, and Tab or Esc close the menu.
- Guide in the quick menu opens the grid guide. The other buttons are placeholders for screens still to come.

## [0.44.9] - 2026-12-21

### Changed

- The picture in the Cable box guide and program view no longer has a border.

## [0.44.8] - 2026-12-21

### Changed

- In the Cable box guide, I now opens a full-screen view of the highlighted program in place of the info box: its title, time slot, channel and rating, and its whole description with the year, director and stars, while the picture keeps playing top right.
- The program view has buttons along the bottom: Back returns to the guide, and Watch, shown while the program is on, tunes its channel and closes the guide. Left and Right pick a button, Enter presses it, and I or Esc go back.
- Mature programs show the TV-MA rating icon instead of a red TV-MA tag.

## [0.44.7] - 2026-12-21

### Changed

- Cable box colors now follow the Xfinity guide: navy bars, a dark-to-blue program panel, deep blue listings with sky blue channel numbers, light cyan grid lines and a pale yellow highlight. The channel banner and the I box use the same colors.
- The Cable box banner, guide and I box share one set of text sizes and line widths, scaled to the screen height, and use bold Helvetica.
- The guide lists five channels at a time, each two lines tall, and Page Up and Page Down move five channels.
- Long program titles in the guide wrap onto a second line between words; anything that still does not fit ends in ….
- Programs too short for a title show a short line instead.
- The time row ends with a mark after the last half-hour, and a program still running there carries on to the right edge without a dividing line.

### Removed

- The arrows beside program titles that start before or run past the guide's time row.

## [0.44.6] - 2026-12-21

### Added

- Cable box grid guide: G opens it. The picture keeps playing in the top right corner, the highlighted program's details show top left, and four channels at a time list their programs over an hour and a half, up to 24 hours ahead.
- In the guide, the arrow keys move through channels and programs, Page Up and Page Down move four channels, Enter tunes the highlighted channel, and G or Esc closes the guide.
- In the guide, I opens a box with the channel's logo and description and the program's time slot, year, director, stars and whole description; I or Esc closes it.
- The guide's listings come from the site's own schedule grid, read in a hidden frame a few seconds after the Cable box opens, and again when the guide opens if they are over 30 minutes old. Marathon blocks are listed as the programs inside them.

### Changed

- The Cable box channel banner uses the guide's colors.

## [0.44.5] - 2026-12-21

### Changed

- During ad breaks, the Cable box channel banner reads "Starts at" before the next program's start time.

## [0.44.4] - 2026-12-21

### Changed

- Every time on the Cable box channel banner ends in a or p: the clock, both ends of the time slot, and the ad break's start time.

## [0.44.3] - 2026-12-21

### Added

- During the site's ad breaks, the Cable box channel banner shows the next program: "Up Next" with its title, when it starts, and its year and description.

## [0.44.2] - 2026-12-21

### Added

- In the Cable box, I (info) brings up the channel banner. Pressed while the banner is up, it expands the banner to show the whole title and description; the expanded banner stays until I is pressed again or the channel changes.
- The banner's bottom line shows what I does next: Expand Banner or Close Banner.

### Changed

- The channel banner's 5 seconds now start once the program is playing, so a slow channel change no longer hides the banner before the picture appears.

## [0.44.1] - 2026-12-21

### Added

- In the Cable box, a channel banner shows across the bottom of the screen for 5 seconds when the Cable box opens and on every channel change.
- The banner shows the program's title, the channel number and name, the time, the program's time slot, and its year and description.

## [0.44.0] - 2026-12-21

### Added

- Cable box, a TV mode modeled on an old cable box, opened with the CABLE BOX button at the bottom of the DELVE menu or at spelunkr.tv/?cablebox. It is being built in pieces; so far it plays the site's last channel full-window with black bars, and Page Up and Page Down change the channel.
- In the Cable box, channel changes wrap around at the ends of the dial and skip hidden channels. The screen goes black while the channel changes.
- In the Cable box, every other key and every click does nothing, and the mouse pointer hides after 3 seconds without movement. Use the browser's Back button to leave.
- None of Delve's other features run in the Cable box.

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
