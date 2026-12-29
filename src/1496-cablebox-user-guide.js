  // ---------------------------------------------------------------------------
  // Cable Box User Guide: the quick menu and the Main Menu open the PDF in a new browser tab.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function openCableUserGuide() {
    // This wrapper serves the repo's PDF as a normal PDF; GitHub's raw file would only download.
    window.open('https://pdfgithub.com/tau-samsara/delve/blob/main/documents/cablebox-user-guide.pdf', '_blank', 'noopener,noreferrer');
  }
  // An open book with lines of text, on a 24-unit square. The lines run against their page's direction, which cuts them out.
  function cableUserGuidePath() {
    const pages = 'M1 4.2C4.6 3 8.4 3.3 11.3 5.2V20.8C8.4 18.9 4.6 18.6 1 19.8zM23 4.2C19.4 3 15.6 3.3 12.7 5.2V20.8C15.6 18.9 19.4 18.6 23 19.8z';
    const lines = [7.6, 11, 14.4].map(y => `M3.2 ${y}v1.5h5.9v-1.5zM14.9 ${y}h5.9v1.5h-5.9z`).join('');
    return pages + lines;
  }
