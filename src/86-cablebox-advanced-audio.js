  // ---------------------------------------------------------------------------
  // Cable box Advanced Audio (a page opened from Audio Setup): the rest of the Audio tweaks, shared with the normal site.
  // 14-cablebox.js returns before this file runs; 85-cablebox-audio-setup.js calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function cableAdvancedAudioSettings({ change, aboutWith }) {
    // options are [key, name] pairs.
    const choice = (name, about, options, chosenKey, choose) => ({
      name, choices: options.map(([, label]) => label),
      get about() { return aboutWith(about); },
      get chosen() { return options.findIndex(([key]) => key === chosenKey()); },
      change: index => choose(options[index][0]),
    });
    const offOrOn = (name, about, savedAs) =>
      choice(name, about, [[false, 'Off'], [true, 'On']], () => settings[savedAs], isOn => change({ [savedAs]: isOn }));
    const number = (name, about, savedAs, { min, max, step }, label, changed = () => {}) => {
      const values = Array.from({ length: (max - min) / step + 1 }, (_, index) => min + index * step);
      return {
        name, choices: values.map(label), repeats: true,
        get about() { return aboutWith(about); },
        get chosen() { return Math.round((settings[savedAs] - min) / step); },
        change: index => { change({ [savedAs]: values[index] }); changed(); },
      };
    };
    const signed = unit => value => (value > 0 ? '+' : '') + value + unit;

    const hum = choice('Hum Filter', 'Cut a low, steady buzz. Auto tests each new tape.', HUM_CHOICES,
      () => (settings.hum ? String(settings.hum) : 'off'), key => {
        if (key === 'auto') startHumDetection();
        change({ hum: savedHum(key) });
      });
    const mono = choice('Mono', 'Play one side, or both mixed, in both speakers. Auto tests each new tape.', [['off', 'Off'], ...MONO_SOURCES],
      () => (settings.mono ? settings.monoSource : 'off'), key => {
        if (key === 'auto') startMonoDetection();
        change(key === 'off' ? { mono: false } : { mono: true, monoSource: key });
      });
    return [
      number('Target Loudness', 'Set how loud Volume Leveling makes every channel.', 'levelTarget', LEVEL_RANGE, value => value + ' LUFS'),
      offOrOn('Bumps Match Tape', 'Play bumps as loud as the program.', 'bumpMatch'),
      choice('Hiss Reduction', 'Soften tape hiss, cut it off, or learn and remove it.', HISS_CHOICES, () => settings.hiss, key => change({ hiss: key })),
      hum,
      mono,
      number('Bass Boost', 'Lift quiet bass most and loud bass little.', 'bassBoost', BASS_BOOST_RANGE, bassBoostLabel),
      ...EQ_BANDS.map(([key, name]) => number(name.replace('mids', 'Mids'), 'Turn this part of the equalizer up or down.', key, EQ_RANGE, signed(' dB'))),
      number('Stereo Width', 'Spread the sound between the speakers. 100% is as recorded.', 'stereoWidth', STEREO_WIDTH_RANGE, value => value + '%'),
      offOrOn('Pseudo-Stereo', 'Spread a mono tape across both speakers.', 'pseudoStereo'),
      number('Audio Sync', 'Move the sound earlier (-) or later (+) to match the picture.', 'syncMs', SYNC_RANGE, signed(' ms'), () => resyncAudioStream(SYNC_IDLE_MS)),
      choice('Sound Effect', 'Make the program sound like FM, AM or a small speaker.', SOUND_EFFECTS.map(([key, name]) => [key, name.replace('speaker', 'Speaker')]), () => settings.soundEffect, key => change({ soundEffect: key })),
      choice('Digital Compression', 'Make the program sound like a low-quality download.', DIGITAL_COMPRESSIONS.map(([key, name]) => [key, name.replace('video', 'Video')]), () => settings.digitalCompression, key => change({ digitalCompression: key })),
      choice('Reverb', 'Add the echo of a room, a theater or a hall.', REVERB_CHOICES, () => settings.reverb, key => change({ reverb: key })),
      number('Reverb Amount', 'Set how loud the echo is.', 'reverbAmount', REVERB_AMOUNT_RANGE, value => value + '%'),
      offOrOn('Music Overlay', 'The music over silent films. Off plays the tape\'s own sound.', 'musicOverlay'),
      offOrOn('Projector Hum', 'The faint projector sound on silent film channels.', 'projectorHum'),
      offOrOn('Preload Favorites', 'Favorite channels start faster. Uses more data.', 'preloadFavorites'),
    ];
  }
