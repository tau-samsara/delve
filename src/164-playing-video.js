  // ---------------------------------------------------------------------------
  // Playing video: on channels with paired commercials the site plays every second one in a second video, over the first.
  // Tube, Picture tweaks' crop, the mute button and the volume popup follow it. The normal site only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  let followedVideo = null;
  const secondVideoClassWatcher = new MutationObserver(followPlayingVideo);
  function playingVideo(area = document) {
    return area.querySelector('.stage-video-second--on') || area.querySelector('video');
  }
  function followPlayingVideo() {
    const secondVideo = document.querySelector('.stage-video-second');
    if (secondVideo) secondVideoClassWatcher.observe(secondVideo, { attributes: true, attributeFilter: ['class'] });
    const video = playingVideo();
    if (video === followedVideo) return;
    followedVideo = video;
    ensurePicture();
    if (settings.pictureOn) updatePictureCrop();
    ensureCrt();
    ensureMute();
    if (video && volumePopup && !volumePopup.hidden) showVolumeInPopup(video.volume);
  }

