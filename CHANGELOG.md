# Changelog

What changed in each Delve version, newest first. Also shown in the Delve menu.

## 0.43.86 - 2026-12-01
- Fixed: Switching Theater mode or fullscreen with Tube on no longer freezes the video for a moment. The dust, smudges, glare and reflection are redrawn in the background, and the old ones stretch to the new size until then.

## 0.43.85 - 2026-12-01
- Added: A Gruvbox option in the Palette drop-down: warm brown and cream with blue highlights, with a dark version and a light version for Mode Light.

## 0.43.84 - 2026-12-01
- Fixed: Moving the Tube Smudges slider no longer makes the page stutter.

## 0.43.83 - 2026-12-01
- Fixed: The directional veiling glare's fade no longer shows faint rings on a large tube.

## 0.43.82 - 2026-12-01
- Added: Tube has a Smudges slider in the Glass group: a faint, uneven oily haze on the glass. It is almost invisible in a dark room and shows as the room's light and glare fall on it.

## 0.43.81 - 2026-12-01
- Changed: Tube dust looks more like real dust on the glass: a thin, uneven layer caked along the edges instead of a wide band, fine irregular specks instead of round spots, and a patchy film.

## 0.43.80 - 2026-12-01
- Fixed: On a small Tube screen the large TUNING title shrinks to normal size so it no longer runs into the channel number in the corner.

## 0.43.79 - 2026-12-01
- Changed: While you drag a slider that changes the picture's size (Glass thickness, Bezel), the reflection and the cabinet's shadows are hidden and come back when you let go, which keeps the drag smooth in Firefox-based browsers.

## 0.43.78 - 2026-12-01
- Fixed: Dragging the Glass thickness or Bezel slider with Dust on no longer freezes the picture on large screens; the dust is redrawn once the slider stops, and the wait adapts to slower browsers.

## 0.43.77 - 2026-12-01
- Changed: Dragging the Glass thickness or Bezel slider is smoother on large screens: the scanlines, mask and corners are redrawn once the slider stops instead of on every step, and stretch to fit in between.

## 0.43.76 - 2026-12-01
- Fixed: With Glass thickness on, the mirrored reflection of the picture on the cabinet's slope now starts at the glass's outer edge instead of the picture's edge.

## 0.43.75 - 2026-12-01
- Changed: The Tube menu's tabs now run Presets, Basic, Advanced, with Presets first.

## 0.43.74 - 2026-12-01
- Added: Screen brightness (Dim to Bright) in the Tube Basic tab shifts Brightness, Gamma, Dim, Bloom and Halation together.

## 0.43.73 - 2026-12-01
- Fixed: With the Cabinet on, the monitor now fills the video's height exactly instead of running a few pixels past it.
- Fixed: The cabinet's flat face is now the same width on all four sides, also when Top and bottom thickness is below 100%.
- Changed: A lower Top and bottom thickness now makes the monitor shorter, so the picture can grow to fill the video.

## 0.43.72 - 2026-12-01
- Changed: With Glass thickness on, the Vignette also shades the picture's edge, deeper with a thicker glass and a higher Vignette, so the picture looks recessed behind the glass. With no Glass thickness the Vignette is unchanged.

## 0.43.71 - 2026-12-01
- Fixed: With Picture zoom above 100%, the Diffusion and Halation glow no longer fills the glass ring with the picture's colors; it spreads from the picture's edge only.
- Fixed: With Diffusion or Halation on, the glow no longer shows as a lit rectangle with a dark band round the picture's rounded corners; it fades out smoothly from the picture's edge.

## 0.43.74 - 2026-12-01
- Changed: The black ring Glass thickness makes round the picture now takes the same light as the picture: Ambient, both Veiling glare sliders, the reflection, the tint, the scratches and their shadows, the dust and the cabinet's shadow all reach over it, so it is no longer pure black.
- Changed: The cabinet's shadow on the ring no longer depends on Dust being on.
- Fixed: The picture's rounded corners no longer leave black squares next to the lit ring.

## 0.43.69 - 2026-12-01
- Added: Tube age (Fresh to Worn) in the Tube Basic tab sets Burn-in and Afterglow and raises Halation, Diffusion and Color fringing.
- Added: Moire reduction in the Tube Basic tab lowers Scanlines and Mask strength, with a Decouple from curve button that turns Follow curve off for both.
- Added: A Dust and scratches button in the Tube Basic tab adds both to the glass or clears them.

## 0.43.68 - 2026-12-01
- Added: A Basic tab in the Tube menu with two combo sliders, each moving several Advanced sliders at once. Screen size (Small to Large) sets Curve, Corners, Glass thickness and Tint.
- Added: Ambient lighting (Dark to Bright) sets Ambient, both Veiling glare sliders, the glare size, Frame glow and the shadow sharpness and length, and shifts your Diffusion, Halation, Tint, Brightness, Saturation and Dim by the amount you slide.

## 0.43.67 - 2026-12-01
- Changed: The Tube Brightness and Contrast sliders now start at 0% instead of 50%, for a wider range of control.

## 0.43.66 - 2026-12-01
- Changed: Dust on the glass now hides the Tube reflection where it lies.

## 0.43.65 - 2026-11-30
- Fixed: Tube reflections now follow the screen's curvature and bend with the picture.

## 0.43.64 - 2026-11-30
- Added: Tube has a Reflection group that puts a pale reflection of a room object in the glass: Window, Lamp, Ceiling, Bar, Hotel, Big window, Two windows, Sunbeams or Fireplace. It is off until you raise Reflection.
- Added: Reflection has From, width and height scale, foreshortening in either direction on X and Y, edge sharpness and position settings. Choosing a shape also sets its size and place.

## 0.43.63 - 2026-11-30
- Changed: Tube's Dust is now one continuous pattern across the picture and the black ring that Glass thickness makes, and the dust on the ring catches the light the same way as on the picture.

## 0.43.62 - 2026-11-30
- Fixed: The cabinet bezel's shadow now also falls on the black ring that Glass thickness makes round the picture.

## 0.43.61 - 2026-11-30
- Changed: Tube's Dust now also covers the black ring that Glass thickness makes round the picture.

## 0.43.60 - 2026-11-30
- Changed: Tube's Dust wipes now run mostly left to right with one or two up and down, and the middle of the screen stays nearly clear even at full Dust.

## 0.43.59 - 2026-11-30
- Added: Tube's Glass group has a Dust slider: a grey-brown film over the glass that looks half wiped off and cakes up thick along the edges and in the corners.
- Added: Dust glints with Ambient and the glares, reads as a dark film over a bright picture, dims the picture, and casts a close and a soft shadow along the Light direction when Glass thickness is above 0.

## 0.43.58 - 2026-11-30
- Fixed: With Tube on, comment bubbles now appear inside the screen instead of in the letterboxed area under the monitor.

## 0.43.57 - 2026-11-30
- Added: The Tube popup has a Lighting group, all off until you raise it: Ambient, Light direction, Veiling glare (directional) with Directional size, Veiling glare (even), and Shadow length with Shadow sharpness.
- Added: With the Cabinet on, Shadow length casts the bezel's shadow onto the picture and the slope. Its reach follows the width of the slope, so a larger Flat face shortens it.
- Added: With Glass thickness and Scratches both raised, the scratches cast shadows.
- Changed: The cabinet's slope is lit from the Light direction (the top left by default) instead of a fixed corner.
- Fixed: Raising Scratches no longer darkens the whole picture.

## 0.43.56 - 2026-11-30
- Added: The Tube popup's Presets tab has six built-in screen looks (Consumer TV, Trinitron, Arcade cabinet, Green terminal, Clean CRT and Subtle scanlines) that never change the cabinet.
- Added: The Presets tab has six built-in cabinets (No cabinet, Pro monitor, Trinitron, Terminal, Consumer TV and Arcade cabinet) that change only the cabinet.
- Added: An Overwrite row (Both, Cabinet or Screen) at the top of My presets chooses which part of a saved preset is applied.
- Changed: The Tube popup now always opens on Presets.
- Fixed: The empty My presets message no longer makes the Tube popup scroll sideways.

## 0.43.55 - 2026-11-30
- Added: The Tube popup's Presets tab saves your own looks. Type a name and press Save to store every Tube setting except the on switch; click a preset to apply it, and × deletes it. Saving under an existing name replaces that preset.

## 0.43.54 - 2026-11-30
- Changed: Auto spelunk no longer shows a countdown beside its icon. A fill grows across the site's SPELUNK button as the interval runs out, and empties when a new channel is tuned.

## 0.43.53 - 2026-11-30
- Changed: PICTURE (or TUBE), WATERMARK and THEATER now sit together at the end of the player's key row, after the fullscreen button.
- Changed: The AUTO button of Auto spelunk is now an icon. While a timer is set, its countdown shows beside the icon.
- Changed: On a phone, Delve's keys are in the MORE row, on their own line below the site's keys and all the same width, so the main key row stays as the site has it.

## 0.43.52 - 2026-11-30
- Changed: The THEATER, PICTURE, AUDIO, TUBE and WATERMARK buttons in the player's key row are now icons; hover one to see its name.

## 0.43.51 - 2026-11-30
- Changed: Theater mode is black whatever the color palette: the key row's buttons and popups, the EXIT THEATER button and the page behind the player no longer take the palette's colors.

## 0.43.50 - 2026-11-30
- Changed: With Tube on, the watermark is drawn into the picture and bends with the tube's curve. It stays flat during a bump.

## 0.43.49 - 2026-11-30
- Changed: The WATERMARK popup's Opacity slider now goes up to 50% (was 20%).
- Added: The WATERMARK popup has two sliders, In from the side and In from the top/bottom, that move the logo away from its corner by up to half the picture's width or height.

## 0.43.48 - 2026-11-30
- Changed: Program information now adds its IMDb and Internet Archive links (with copy buttons) to the site's own program card, under the description. Delve's own program card is gone.
- Changed: With Program information on, clicking the program that is playing opens its card instead of tuning the channel. Click it again to close the card.
- Added: With Tape stack on, the program card has a Check out tape button while its program is playing.
- Removed: Clicking a row in the TAPES tab no longer shows the tape's program information.

## 0.43.47 - 2026-11-30
- Fixed: With a sort on, the site's program card stays under its own channel instead of jumping to the top of the guide, and it is hidden together with its channel when that channel is filtered out.

## 0.43.46 - 2026-11-30
- Removed: The Extended guide, with its Window zoom, Now button, Now line and break strips. The site now has its own extended guide page.
- Removed: Search. The site's extended guide page has its own search.
- Fixed: The 24-hour clock now also converts the time labels of the site's newer guide.
- Fixed: The program card shows the title and times of a program that began before the visible part of the guide.

## 0.43.45 - 2026-11-30
- Changed: With Tube on, bumps and the up-next card are redrawn on the tube, so they bend, scan and glow like the show instead of lying flat over it.
- Changed: With Tube on, the channel number and info shown during a bump are drawn as normal tube text.

## 0.43.44 - 2026-11-30
- Fixed: With Tube on, bumps and the up-next card are covered by the tube's scanlines, mask, frame and vignette again.
- Changed: With Tube on, a bump's music line is shown as a closed caption on the tube.
- Fixed: With Tube on, the channel number and channel info on a bump are drawn on the tube instead of being cut off by its frame.
- Fixed: With Tube on, tuning to a channel that is playing a bump now shows the tube's own static instead of the flat bump.

## 0.43.43 - 2026-11-30
- Added: With Tube's TV tuner, a channel change now ends with the picture rolling up past a black bar and settling, as on a real TV.
- Added: With Tube's TV tuner, a dark band drifts down through the snow between channels.

## 0.43.42 - 2026-11-30
- Changed: The Tube panel's Mask group is split in two. A new Phosphor group, shut at first, holds the Phosphor choice, Afterglow and Burn-in; the Mask group keeps Mask, Type and Follow curve.

## 0.43.41 - 2026-11-30
- Added: Tube has an Afterglow slider in the Mask group, 0 to 500 ms. A bright spot fades out slowly after the picture moves on, and a paused picture keeps fading until the trail is gone. It is off by default.
- Added: Tube has a Burn-in slider in the Mask group. Areas that stay lit for a long time dim, building up over about a minute of playing and cleared on reload. It is off by default.

## 0.43.40 - 2026-11-30
- Added: Tube has a Phosphor choice at the top of the Mask group: Color (the default), Green P1, Amber P3 or White P4. A single-color tube shows the picture in that one color and has no mask.

## 0.43.39 - 2026-11-30
- Added: Tube has a Bloom slider in the Scanlines group. Bright areas swell and glow into the gaps around them, and the lit part of each line widens. It needs Scanlines above 0 and is off by default.
- Added: Tube has a Color fringing slider in the Scanlines group. The red and blue parts of the picture drift apart toward the edges, as on a tube whose colors are out of line. It is off by default.

## 0.43.38 - 2026-11-30
- Added: Tube has a Signal group with a Type choice: RGB (unchanged), S-Video, Composite and RF. S-Video softens the color sideways; Composite does that more and adds a rainbow shimmer on color edges; RF adds faint snow as well.
- Added: Ghost strength and Ghost offset in the Signal group lay a faint second copy of the picture to the right of it. Ghosting is off by default.

## 0.43.37 - 2026-11-30
- Added: The TUBE popup has two tabs, Presets and Advanced. Advanced holds the groups as before and opens first; Presets is empty for now.

## 0.43.36 - 2026-11-30
- Added: Tube's Picture group has three new sliders: Gamma (lightens or darkens the mid-tones), Tint (rotates the colors toward green or magenta) and White point (warmer at low values, bluer at high values). All start neutral.
- Added: Tube's Screen group has a Deflection angle choice (70°, 90° or 110°) that sets how much the curvature bends the picture. It starts at 90°, as before.

## 0.43.35 - 2026-11-30
- Changed: The TUBE popup is now a list of groups (Scanlines, Mask, Screen, Tuner, Glass, Cabinet, Picture) that fold open and shut like the Delve menu, instead of four tabs. Tube remembers which are shut.
- Changed: The TUBE popup's rows are more compact: each slider is on one line, and the On/Off and other choices sit beside their labels.
- Fixed: The Cabinet and Picture tab labels no longer overflow their buttons.

## 0.43.34 - 2026-11-30
- Added: Tube has two switches in the Look tab, Scanlines follow curve and Mask follows curve. Both are On by default; Off keeps the scanlines, or the mask, straight while the picture stays curved.

## 0.43.33 - 2026-11-30
- Changed: The "Drawing" readout now sits at the top left of the video player (inside the monitor when the Cabinet is on) instead of beside the TUBE button.

## 0.43.32 - 2026-11-30
- Changed: In browsers with WebGL turned off, Tube's scanlines, mask and frame are now drawn in the background, so playback keeps its frame rate while a slider moves.
- Added: A small "Drawing 42%" readout appears beside the TUBE button while those layers are being drawn.

## 0.43.31 - 2026-11-30
- Added: Tube has a Glass thickness slider in the Glass tab: a black ring round the picture, which shrinks to make room for it.
- Changed: With the Cabinet on, the bezel's flat face is now drawn with square outer corners, and the player is cut to the monitor's outline.
- Fixed: Gaps no longer show between the glass ring and the bezel's slope at the corners.
- Added: Tube's scanlines, mask and frame now also work in browsers with WebGL turned off, such as LibreWolf. Moving their sliders is slower there, but the page stays smooth.
- Fixed: In browsers that report the wrong screen pixel ratio, such as LibreWolf, Tube's scanlines were garbled and playback was choppy.

## 0.43.30 - 2026-11-30
- Added: Tube has a Cabinet tab. Switch Cabinet on for a monitor frame around the picture, with Bezel, Flat face, Corner radius and Top and bottom thickness controls for its sloped edge.
- Added: Frame glow spills the picture's light onto the frame, with Glow specularity for a mirrored reflection and Glow update rate. The glow is hidden while a bump or the up-next card shows.

## 0.43.29 - 2026-11-30
- Changed: Tube's scratches are now only darker than the picture; the light copy is gone.

## 0.43.28 - 2026-11-29
- Fixed: Tube now fits bumps, the ad hold and the up-next card to the selected Aspect ratio instead of covering the whole player.

## 0.43.27 - 2026-11-29
- Added: Tube has a Glass tab with Diffusion, Halation, Tint (Smoked grey, Green, Bronze or Blue) and Scratches with a Scratch count. All are off until raised.

## 0.43.26 - 2026-11-29
- Added: Tube has a Tuner choice, TV or VCR. The VCR shows a blue screen between channels, tears the picture with tracking noise for a second when a channel arrives, and draws its own status line (PLAY, PAUSE, FF, RW) and channel number at the top left.

## 0.43.25 - 2026-11-29
- Changed: With Tube on, the Watermark is drawn under the tube's scanlines, mask, vignette and frame, so the tube covers it like the rest of the picture.

## 0.43.24 - 2026-11-29
- Fixed: The letters Tube draws for the channel number, channel info and tuning text no longer show thin gaps between their dots.

## 0.43.23 - 2026-11-29
- Added: Tube has a Mask type choice under Mask: Grille (the default), Shadow or Slot.

## 0.43.22 - 2026-11-29
- Changed: Tube now draws the picture with 480 scan lines and 640 pixels per line, like a real TV, instead of following the video's size. Small players get fewer lines.

## 0.43.21 - 2026-11-29
- Changed: Tube's Aspect ratio now offers Off, 4:3, 5:4 and 16:9; 21:9 is gone. A saved 21:9 becomes 16:9.

## 0.43.20 - 2026-11-29
- Changed: Tube no longer redraws faster than the video's frame rate, including the static between channels.

## 0.43.19 - 2026-11-29
- Added: With Tube on, the channel number, channel info and tuning text are drawn on the tube in a dot-matrix font, and the site's own copies are hidden.
- Added: With Tube on, captions are drawn on the tube.
- Changed: With Tube on, the tuning screen and the no-signal screen show Tube's static with text instead of the site's screens. The up-next card is covered by the Tube overlay.

## 0.43.18 - 2026-11-29
- Added: With Tube on, the static between channels is drawn inside the tube, so the scanlines, mask and curve apply to it.
- Added: Tube now covers bumps and ad breaks with its scanlines, mask, vignette and frame.

## 0.43.17 - 2026-11-29
- Changed: The Tube popup is split into two tabs, Look and Picture, and scrolls when the window is short.

## 0.43.16 - 2026-11-29
- Fixed: Tube now covers the whole edge of the video picture, so narrow slivers of the video no longer show at the top and bottom.

## 0.43.15 - 2026-11-29
- Changed: Tube's Crop and Crop fit are now Aspect ratio and Picture fit. Aspect ratio (Off, 4:3, 16:9, 21:9) sets the shape of the whole tube, and Off matches the video. Picture fit chooses whether the video fills the tube or fits inside it.

## 0.43.14 - 2026-11-29
- Fixed: Tube's picture settings now move, zoom, stretch and crop only the picture; the scanlines, mask, vignette and frame stay in place.

## 0.43.13 - 2026-11-29
- Added: Tube has its own picture settings: Brightness, Contrast, Saturation, Dim, Zoom, Width, Height, Left / right, Up / down, Crop and Crop fit. They are saved separately from Picture tweaks.
- Fixed: Restoring the saved volume could move a slider in a Delve panel instead of the site's volume slider.

## 0.43.12 - 2026-11-29
- Added: A Tube switch in the Delve menu (off by default) puts a TUBE button on the video controls. It gives the video a CRT television look with sliders for Scanlines, Beam width, Mask, Curvature, Corners and Vignette.
- Changed: Tube and Picture tweaks cannot be on at the same time; switching one on turns the other off.

## 0.43.11 - 2026-11-29
- Changed: The Dark palette is now called Graphite.
- Added: A light version of Graphite: warm bone paper with graphite text and a deep brass highlight. Mode Light shows it, Dark shows the existing near-black and gold look, and Auto follows your system setting.
- Added: A Matinee option in the Palette drop-down: a near-black wine look with amber highlights, and a blush-cream light version with deep oxblood text and highlights.
- Added: A Lichen option in the Palette drop-down: a green-black look with a cream highlight, and a pale sage light version with deep forest text.

## 0.43.10 - 2026-11-29
- Changed: The light Coastal palette is reworked: the same cream, mint, steel blue and orange, with darker text and highlights so everything reads clearly.
- Added: A dark version of the Coastal palette: deep sea-blue surfaces with orange highlights. Mode Dark shows it, Light shows the light Coastal, and Auto follows your system setting.

## 0.43.9 - 2026-11-29
- Added: A light version of the Pink palette: bright hot-pink surfaces and buttons with dark plum text and a deep violet highlight. Mode Light shows it, Dark shows the existing Pink, and Auto follows your system setting.

## 0.43.8 - 2026-11-29
- Fixed: In the dark Teal palette, text on the buttons, the selected toggle and the header (logo, active tab) is easier to read; those surfaces are now a darker teal.
- Fixed: In the dark Teal palette, the small print in the home page offer panel is darker and easier to read.

## 0.43.7 - 2026-11-29
- Added: A light version of the Teal palette: pale teal surfaces with dark text and a dark amber highlight. Mode Light shows it, Dark shows the existing Teal, and Auto follows your system setting.

## 0.43.6 - 2026-11-29
- Added: A Stormy Morning option in the Palette drop-down: blue-gray surfaces with amber highlights, in a dark version and a light version.
- Changed: Mode now has a visible effect for Stormy Morning: Light shows the light version, Dark the dark one, and Auto follows your system setting.

## 0.43.5 - 2026-11-29
- Added: A Theme section in the Delve menu, below Layout, holding Skin, Palette and a new Mode drop-down.
- Changed: The Color palette drop-down is now called Palette and sits in Theme, below Skin.
- Added: Mode (Auto, Light or Dark) picks the light or dark version of a palette. Auto follows your system setting. No palette has both versions yet, so Mode changes nothing for now.

## 0.43.4 - 2026-11-28
- Fixed: In the Coastal palette the Delve menu's buttons and drop-downs are readable: dark text instead of white on light blue, and the selected On, Left and Right buttons are filled orange.

## 0.43.3 - 2026-11-28
- Added: A Coastal option in the Color palette drop-down: a light palette with cream and mint surfaces, steel blue frames and orange buttons, and dark text. It also works with the Minimalist skin.

## 0.43.2 - 2026-11-28
- Fixed: In the Extended guide the scrollbars no longer run alongside the toolbar and hour row or under the channel column. The track starts below the hour row and right of the channel column, and only the thumb shows.

## 0.43.1 - 2026-11-28
- Added: A Skin drop-down under Color palette in the Delve menu. Minimalist restyles the site's default look with a plain sans-serif, flat fills and thin frames, and hides the small channel logos in the guide. Classic (Default) is the site's own look.
- Added: In Minimalist every border is 1 px, and the video, info and guide cards touch with their edges lined up, in every layout and on a phone.
- Added: Minimalist takes its colors from the Color palette, so it works with Blue, Teal, Pink and Dark.

## 0.43.0 - 2026-11-28
- Added: A Color palette drop-down under Layout in the Delve menu recolors the site's default look: Teal, Pink or Dark. Blue (Default), the site's own colors, stays the default.
- Added: The palettes cover every page of the site and Delve's own panels. Channel logos, the Schedule page's channel number badges and the pictures in Updates keep their own colors.

## 0.42.17 - 2026-11-28
- Added: The extended guide shows the break between two programs as a pale strip, instead of empty space.

## 0.42.16 - 2026-11-28
- Fixed: The extended guide keeps its place when you switch to Tapes and back, instead of returning at the earliest time.

## 0.42.15 - 2026-11-28
- Changed: Audio tweaks now also apply to sound a channel plays apart from its video, such as the music and projector hum on Vacation Slides. Leveling still measures only the video and bumps.

## 0.42.14 - 2026-11-28
- Added: Each checked-out tape in the TAPES list shows a Due in countdown (hours and minutes, then minutes and seconds in the last hour). The tape is returned when it reaches zero.

## 0.42.13 - 2026-11-28
- Changed: The TAPES tab is now one list of your checked-out tapes. The Checked out and Stack views are merged: every tape is in the list, with drag to reorder, Play, On / Off and Return. A new tape is added On at the end. Tapes that were checked out but not in the stack are now in the list, Off, after the others. The Add, In stack and Remove buttons are gone, and the tab shows how many of the 5 are used.

## 0.42.12 - 2026-11-28
- Added: A tape is now on loan: at most 5 tapes can be checked out at once, and each is returned (removed, along with its place in the stack) 48 hours after it was checked out. Tapes checked out before this version start their 48 hours the first time it loads.
- Changed: With 5 tapes checked out, the Check out tape button is disabled and its tooltip says why.
- Changed: Save tape is now Check out tape, Saved is Checked out, and Delete is Return. The Saved view is the Checked out view and shows how many of the 5 are used.

## 0.42.11 - 2026-11-28
- Added: Audio tweaks now also apply to the bumps and up-next cards between shows (boost, Night mode, Hiss reduction, Mono and Leveling).
- Added: Bumps match tape in the AUDIO panel. With Leveling on, it brings bumps to the show's loudness instead of the site's lower bump level. Off by default.
- Changed: On iPhone and iPad, where the site already handles bump sound itself, Audio tweaks do not reach bumps.

## 0.42.10 - 2026-11-28
- Changed: The TAPES channel icon is now a VHS tape.

## 0.42.9 - 2026-11-28
- Added: A marathon block's card now has a Save tape button on each show in its list, so the shows can be saved as tapes one by one.

## 0.42.8 - 2026-11-28
- Changed: The Save tape button no longer has a star, and reads Save tape or Saved.
- Changed: With Program information off, Save tape also works in the guide, and in watch mode it sits under the description in the player info.
- Changed: Click a tape in Saved or Stack to show its program information in the info card (needs Program information on).
- Changed: The two ✕ buttons are now labelled: Delete in Saved, Remove in Stack.
- Removed: The Normal, Broken and Quiet flag and the note on each tape.
- Fixed: The TAPES channel now appears, updates and goes away as soon as you change the stack, without reloading the page. With no tape On, it is hidden.

## 0.42.7 - 2026-11-28
- Saved tapes now keep their program details (description, director, stars, season and episode, IMDb link). The TAPES channel shows them under the player and on the guide's info card. Tapes you saved earlier get their details after one page load, and show them from the next reload.

## 0.42.10 - 2026-11-28
- Fixed: Changing the tape stack now changes what the TAPES channel plays. Before, it kept playing the first stack it had loaded.

## 0.42.5 - 2026-11-28
- Changed: The TAPES channel has a new cassette icon, drawn at the same size and in the same style as the other channels.

## 0.42.4 - 2026-11-28
- Fixed: In watch mode, switching between GUIDE and TAPES no longer changes the size of the guide panel.

## 0.42.3 - 2026-11-28
- Changed: Play in the tape stack keeps you in the view you were in, guide or watch, instead of always opening the guide.

## 0.42.2 - 2026-11-28
- Added: The TAPES channel has its own cassette icon in the guide and on the channel page.

## 0.42.1 - 2026-11-28
- Changed: Commenting and reacting are switched off on the TAPES channel.

## 0.42.0 - 2026-11-28
- Added: The TAPES tab now has two views, Saved and Stack.
- Added: Saved lists every tape you saved, where you edit the flag and note, remove a tape, or add it to the stack.
- Added: Stack is the playlist of the TAPES channel. Drag the handle to reorder tapes, switch each one On or Off, press Play to start the channel at a tape, or take a tape out of the stack without un-saving it.
- Changed: The TAPES channel plays only the tapes in the stack that are On, in stack order. Broken tapes are always Off.
- Changed: Saved tapes are no longer in the stack until you add them.
- Fixed: On a phone the tape rows now fit the screen.

## 0.41.1 - 2026-11-28
- Changed: The TAPES channel now has the channel number -1. The site shows it as -- and lists it last in the guide.

## 0.41.0 - 2026-11-28
- Changed: Tape stack is now a mode of the guide. The guide panel has two tabs, GUIDE and TAPES. TAPES hides the guide and shows your tapes as a table with Play, title, length, a Normal / Broken / Quiet flag, a note and a remove button.
- Added: Play tunes the TAPES channel in the guide's preview, starting at that tape, and keeps you on the TAPES tab.
- Removed: The INFO | TAPES tabs in the guide's info card. Save tape stays in the card's WATCH / VIEW CHANNEL row.

## 0.40.2 - 2026-11-28
- Added: The Save tape button now also shows for the program in the guide's Now playing block when no program card is open (needs Program information on).
- Fixed: Saving one episode of a series no longer marks every episode of it as saved, and each episode can be saved as its own tape.

## 0.40.1 - 2026-11-28
- Fixed: In the Wide and Split layouts the guide's WATCH / VIEW CHANNEL bar now sits at the bottom of the info panel, with no empty band under it, and the panel's left, right and bottom borders keep their gradient behind it.

## 0.40.0 - 2026-11-28
- Added: Tape stack (Guide group in the menu, off by default). Save programs from the program card with the Save tape button in the guide's WATCH / VIEW CHANNEL row.
- Added: A TAPES tab beside INFO in the guide lists your tapes. Each tape has a note, a Normal, Broken or Quiet flag, Play from here and Remove.
- Added: Your saved tapes play on a TAPES channel added to the guide after a reload. It loops your tapes, leaves out Broken ones, and Play from here starts it at that tape.

## 0.39.19 - 2026-11-28
- Added: A channel that moves up in the sort now flashes briefly in yellow.

## 0.39.18 - 2026-11-28
- Fixed: The chosen sort is now applied after refreshing the page.
- Fixed: Most watched now re-sorts the guide when channel watcher counts change.

## 0.39.17 - 2026-11-27
- Fixed: Clicking the X to hide a channel in the wider guide no longer tunes that channel.

## 0.39.16 - 2026-11-27
- Fixed: In watch mode the Internet Archive and IMDb links are no longer shown twice when the site already shows them.

## 0.39.15 - 2026-11-27
- Fixed: The header clock no longer stops when 24-hour time is on.

## 0.39.14 - 2026-11-26
- Changed: Mono Auto now picks Mix when the left and right sides differ by 1 dB or more (was 1.5 dB). Mildly uneven files are now caught.

## 0.39.13 - 2026-11-26
- Fixed: The Audio sync slider no longer restarts the stream on every small step. The stream reloads once when you let go of the slider, or after a short pause.

## 0.39.12 - 2026-11-26
- Fixed: Hide channels now also applies to the guide's small video. It no longer plays a hidden channel, and Channel Up/Down (including W, S and R) skip hidden channels there.

## 0.39.11 - 2026-11-26
- Fixed: Picture tweaks in the guide no longer let a zoomed or shifted picture spill over the channel title and description.

## 0.39.10 - 2026-11-26
- Changed: Hide options "Reactions" and "Both" now also hide the hearts floating over the video.

## 0.39.9 - 2026-11-26
- Fixed: Theater mode on a phone no longer pushes SPELUNK and MORE off the bottom of the screen, and the page's Guide / Watch / Channel bar is hidden in Theater.

## 0.39.8 - 2026-11-26
- Fixed: The Audio panel on a phone is no longer cut off at the top. It now opens centered, like the other panels.

## 0.39.7 - 2026-11-26
- Fixed: The Watermark and Picture panels are no longer cut off at the left edge of the video on narrow windows. The Picture panel scrolls when there is little room.

## 0.39.6 - 2026-11-26
- Fixed: Audio tweaks now retries a failed video download up to three times, about three seconds apart, instead of falling straight to a silent video.

## 0.39.5 - 2026-11-25
- Fixed: Audio tweaks no longer grows in memory each time you rewind around a long video.

## 0.39.4 - 2026-11-25
- Fixed: In the Extended guide, hour labels are no longer hidden by the playhead when it is close to the hour.

## 0.39.3 - 2026-11-25
- Fixed: The page no longer shifts a few pixels sideways when switching between Guide, Watch and Channel. The Guide now shows a thin empty strip where the scrollbar would be.

## 0.39.2 - 2026-11-25
- Fixed: On a phone, the SCHEDULE page's top links no longer leave APP and DELVE stuck at the left edge when they wrap to a second row.

## 0.39.1 - 2026-11-25
- Added: FAVORITE and HIDE CHANNEL buttons on channel pages, shown while Favorites or Hide channels is on.

## 0.39.0 - 2026-11-25
- Added: Hide channels (Guide switch). A ✕ beside each channel's star hides it, and the ⊘ Hidden toolbar button lists hidden channels so you can restore them with ↺.
- Added: Hidden channels are left out of Search and skipped by Channel Up/Down, SPELUNK, R and Auto spelunk. Landing on one anyway removes its stream.

## 0.38.1 - 2026-11-25
- Added: Auto spelunk can jump to ★ Favorites only. A new "Spelunk among" row in the AUTO popup shows while the Favorites switch is on.

## 0.38.0 - 2026-11-25
- Added: Auto spelunk (Player switch). An AUTO button next to SPELUNK presses it for you every 15 s, 30 s, 1 min or 5 min, with a countdown on the button.

## 0.37.0 - 2026-11-25
- Added: Volume slider (Player switch). Hover the mute button in the guide to get a volume slider.

## 0.36.2 - 2026-11-24
- Changed: The watermark now sits in the corner of the visible picture, following Zoom, Width, Height and alignment. Its size is a percentage of the picture's height.

## 0.36.1 - 2026-11-24
- Added: The Extended guide toolbar shows the time range of the schedule that is loaded.

## 0.36.0 - 2026-11-24
- Added: What's new button in the menu footer, which opens this changelog.

## 0.35.3 - 2026-11-24
- Fixed: Extended guide watch counts and the header total no longer go missing after a reload.

## 0.35.2 - 2026-11-24
- Added: Watcher count (Guide switch), a total-watchers badge beside the header clock and a card on the home page.

## 0.35.1 - 2026-11-24
- Changed: Theater mode now stays on when the channel changes.
- Fixed: Theater's exit button and key row are no longer hidden behind the site's bumper and tuning screens, and the exit button shows while there is no picture.

## 0.35.0 - 2026-11-24
- Added: Tag tooltips (Guide switch), hover text on the guide's REWIND tag.

## 0.34.9 - 2026-11-24
- Added: Hiss reduction in the Audio popup.
- Fixed: Leveling no longer pushes quiet scenes to maximum boost.

## 0.34.8 - 2026-11-24
- Fixed: Buttons in the Audio, Picture, Hide and Watermark popups were too tall.

## 0.34.6 - 2026-11-24
- Changed: The drawer is reorganized into collapsible Layout, Guide and Player sections that remember their state, with a pinned header and footer.
- Added: Reset all settings.

## 0.34.4 - 2026-11-24
- Added: Picture tweaks Width and Height scaling, and Zoom down to 50%.
- Changed: Lights-out is now part of Theater, whose key row now overlays the picture and slides away when idle.

## 0.34.3 - 2026-11-24
- Added: Picture tweaks Saturation, Dim, Zoom, Left/right and Up/down alignment, Crop with Fill/Fit, and Lights-out.

## 0.34.2 - 2026-11-24
- Changed: Watermark opacity now runs 1% to 20% in 1% steps. Saved values above 20 load as 20.

## 0.34.1 - 2026-11-24
- Added: Watermark B&W logo, which removes the logo background and draws the rest in stepped grays.

## 0.34.0 - 2026-11-24
- Added: Watermark, with a popup for On/Off, Size, Opacity, Corner and Logo (Original, B&W).

## 0.33.4 - 2026-11-23
- Added: Hide options, with a HIDE popup for Off, Both, Comments and Reactions.

## 0.33.2 - 2026-11-23
- Changed: Audio popup entries are regrouped by purpose.

## 0.33.1 - 2026-11-23
- Added: Mono row with Auto channel detection in the Audio popup.
- Changed: The Audio popup is wider.

## 0.33.0 - 2026-11-23
- Added: Audio tweaks, with an AUDIO popup for volume boost, sync, mono, leveling and night mode.

## 0.32.3 - 2026-11-23
- Changed: The Picture popup and Search modal use the site's popup styling, and sliders match the volume slider.
- Fixed: Search input text and placeholder are no longer clipped.

## 0.32.1 - 2026-11-23
- Changed: The Picture tweaks sliders now look like the site's volume slider.
- Removed: The play icon next to the active channel number in Watch mode's guide.

## 0.32.0 - 2026-11-23
- Added: Picture tweaks, with a PICTURE button in the player's key row for brightness and contrast.

## 0.31.4 - 2026-11-23
- Changed: Search shows the channel header and a Tune to channel button above the program information.

## 0.31.3 - 2026-11-23
- Added: Search, a SEARCH button that opens a popup with results on the left and the chosen program or channel on the right.

## 0.31.2 - 2026-11-23
- Added: 24-hour clock for the header, guide labels, Up Next, tooltips and program card.

## 0.31.1 - 2026-11-23
- Added: Theater mode, a THEATER button that shows the video alone on a full window. The exit button and pointer hide after 3 s idle.

## 0.31.0 - 2026-11-23
- Added: Split in Watch mode, with the video on one half and the guide on the other, plus a program info card with an X button.

## 0.30.15 - 2026-11-23
- Added: Delve checks GitHub hourly for a newer version. The DELVE button glows and the menu's Update footer turns gold when one is out.

## 0.30.14 - 2026-11-23
- Changed: When a page element Delve needs is missing, that feature is skipped and a warning is written to the console.

## 0.30.13 - 2026-11-23
- Fixed: The guide toolbar and header on a phone. The Wide layout now stays at least 390 px wide.

## 0.30.12 - 2026-11-23
- Changed: Feature switches now default to off.
- Fixed: Guide zoom when the Favorites filter hides the first row.

## 0.30.11 - 2026-11-23
- First public version of the rewrite, with auto-update for Tampermonkey.
