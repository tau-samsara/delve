  // ---------------------------------------------------------------------------
  // Color palettes: the site's own rules that write a blue, purple or orange straight into their CSS (the site's color
  // variables cannot reach these), as one template. @N is the Nth color of PALETTE_SOURCE_COLORS, @N/A the same with
  // opacity A, @P the palette's switch on the page root. Generated from the site's stylesheets (index, App, Directory,
  // Schedule, SubmitBump, Updates, about): regenerate when a site update brings a blue back.
  // ---------------------------------------------------------------------------
  const PALETTE_SOURCE_COLORS = ('33,40,90 0,10,48 38,82,178 255,255,0 10,22,96 16,32,128 226,133,58 10,22,40 26,16,64 42,32,64 58,48,80 42,32,80 90,80,112 6,11,30 136,153,204 11,47,196 255,40,80 205,217,255 223,230,255 4,10,46 212,168,67 11,15,38 10,4,40 28,10,87 214,220,255 168,168,255 128,128,255 255,48,48 32,0,87 0,16,64 230,232,255 47,18,80 75,33,65 104,47,49 132,61,34 161,76,19 190,90,3 58,24,73 122,54,40 188,89,4 163,77,17 139,66,29 114,54,41 78,36,60 151,71,23 90,85,200 42,38,200 2,2,200 217,180,0 38,76,167 37,70,155 37,64,143 36,58,131 36,52,120 35,48,110 35,44,100 133,123,190 35,50,112 163,163,188 92,92,118 70,70,95 52,52,77 122,122,147 232,184,58 201,148,24 0,8,48 255,140,140 10,14,42 124,128,184 124,134,174 26,46,160 10,10,58 0,10,64')
    .split(' ').map(color => color.split(',').map(Number));
  const PALETTE_TEMPLATE = `
html.theme-8s@P.tv .sign-off-card{background:@0/0.97}
html.theme-8s@P .scard-notice{background:@1/0.55;box-shadow:inset 0 0 0 1px @2}
html.theme-8s:where(@P) .grid-axis-tick:before{border-left:1px solid @3/.35}
html.theme-8s@P .tv-grid--tiles .grid-row .grid-programs{background:@4}
html.theme-8s@P .tv-grid--tiles .grid-row:nth-child(2n) .grid-programs{background:@5}
html.theme-8s@P .tv-grid--tiles.tv-grid--tiles .grid-program{background-color:@2/0.32;box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .tv-grid--tiles.tv-grid--tiles .grid-program.current{background-color:@2/0.50}
html.theme-8s@P .cv-chat{background:@0}
html.theme-8s@P .stage-sound-prompt{box-shadow:inset 0 2px @6,0 0 0 2px #141414}
html.theme-8s:where(@P) .hp-tv-still-play{color:@7;border:2px solid @7}
html.theme-8s:where(@P) .hp-ad-header{color:@8}
html.theme-8s:where(@P) .hp-ad-body{color:@9}
html.theme-8s:where(@P) .hp-ad-benefits{color:@10}
html.theme-8s:where(@P) .hp-ad-benefits li:before{color:@8}
html.theme-8s:where(@P) .hp-ad-btn{background:@8;border:2px solid @8}
html.theme-8s:where(@P) .hp-ad-btn:hover{background:@11}
html.theme-8s:where(@P) .hp-ad-fine{color:@12}
html.theme-8s:where(@P) .hp-ad-checkbox{color:@10}
html.theme-8s:where(@P) .boot-slate{background:@13}
html.theme-8s:where(@P) .boot-slate-note{color:@14}
html.theme-8s:where(@P) .route-blank{background:@13}
html.theme-8s:where(@P) .tuning-slate{background:@15}
html.theme-8s:where(@P) .tuning-slate-title{text-shadow:-2px 0 @16/.75,2px 0 rgba(0,210,255,.75)}
html.theme-8s:where(@P) .tuning-slate-sub{color:@17}
html.theme-8s:where(@P) .tuning-slate-notice{color:@18}
html.theme-8s:where(@P) .tuning-slate-still~.tuning-slate-inner:before{background:radial-gradient(ellipse closest-side,@19/0.80,@19/0.66 55%,@19/0.00)}
html.theme-8s:where(@P) .channel-overlay{background:@13/0.85}
html.theme-8s:where(@P) .grid-row.active .grid-channel-rewind{border-color:@13/0.30;background:@13/0.10}
html.theme-8s:where(@P) .grid-row.active .grid-program{border-left-color:@13/0.15}
html.theme-8s:where(@P) .grid-row.active .grid-channel-viewers{border-color:@13/0.45}
html.theme-8s:where(@P) .grid-row.active .grid-program-year{border-color:@13/0.30}
html.theme-8s:where(@P) .bump-attribution{color:@20/0.50}
html.theme-8s:where(@P) .up-next-card--scene{background:@21}
html.theme-8s:where(@P) .still-watching{background:@22/0.86}
html.theme-8s:where(@P) .onboarding-backdrop{background:@13/0.78}
html.theme-8s:where(@P) .release-backdrop{background:@13/0.78}
html.theme-8s:where(@P) .auth-modal-backdrop{background:@13/0.85}
html.theme-8s:where(@P) .clip-mode-overlay{background:@13/0.88}
html.theme-8s@P{--bg-deep:@23;--bg-base:@23;--bg-panel:@0;--border-color:@2;--border-bold:@2;--text-mid:@24;--text-dim:@25;--gold:@3;--gold-bg:@26/.16;--red:@27;--8s-strip:@23;--8s-box:@0;--8s-head:@28;--8s-line:@1;--8s-deep:@29;--8s-yellow:@3;--8s-soft:@30;--8s-blue-1:@25;--8s-blue-2:@26;--8s-sunset:linear-gradient(180deg, @31 0%, @32 18%, @33 40%, @34 62%, @35 82%, @36 100%);--8s-dusk:linear-gradient(180deg, @31 0%, @37 46%, @32 68%, @33 88%, @38 100%);--8s-orange:linear-gradient(180deg, @39 0%, @40 25%, @41 50%, @42 75%, @43 100%);--8s-orange-btn:linear-gradient(180deg, @39 0%, @44 45%, @43 100%);--8s-blue-btn:linear-gradient(180deg, @45 0%, @46 60%, @47 100%);--8s-rows:repeating-linear-gradient(0deg, @29 0px, @5 136px, @5 202px, @29 338px);--8s-fill:linear-gradient(180deg, @3, @48);--8s-ring:inset 0 0 0 1px @2, inset 0 0 0 2px @49, inset 0 0 0 3px @50, inset 0 0 0 4px @51, inset 0 0 0 5px @52, inset 0 0 0 6px @53, inset 0 0 0 7px @54, inset 0 0 0 8px @55;--8s-ring-hero:inset 0 0 0 2px @2, inset 0 0 0 4px @49, inset 0 0 0 6px @50, inset 0 0 0 8px @51, inset 0 0 0 10px @52, inset 0 0 0 12px @53, inset 0 0 0 14px @54, inset 0 0 0 16px @55;--8s-ring-out:0 0 0 1px @55, 0 0 0 2px @54, 0 0 0 3px @53, 0 0 0 4px @52, 0 0 0 5px @51, 0 0 0 6px @50, 0 0 0 7px @49, 0 0 0 8px @2;--8s-ring-thin:inset 0 0 0 1px @2, inset 0 0 0 2px @50, inset 0 0 0 3px @52, inset 0 0 0 4px @54;--8s-ring-thin-out:0 0 0 1px @54, 0 0 0 2px @52, 0 0 0 3px @50, 0 0 0 4px @2;--8s-ring-btn:inset 0 0 0 1px @56, inset 0 0 0 2px #141414}
html.theme-8s@P .bbtn-gold,html.theme-8s@P .bbtn-gold:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .si-divider{border-top:1px solid @2}
html.theme-8s@P .header-nav-item,html.theme-8s@P .header-nav-item.bbtn{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .header-nav-item.active,html.theme-8s@P .header-nav-item.active:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .statusbar,html.theme-8s@P .app-footer{background:@57}
html.theme-8s@P .skin-switch-opt,html.theme-8s@P .skin-switch-opt:hover{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .skin-switch-opt--on,html.theme-8s@P .skin-switch-opt--on:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .menu-skin{border-top:1px solid @2}
html.theme-8s@P .popup-toggle-btn:not(.popup-toggle-btn--on){color:@58;background:linear-gradient(180deg,@59,@60 60%,@61);box-shadow:inset 0 0 0 1px @62,inset 0 0 0 2px #141414}
html.theme-8s@P .stage-volume-bar--social-hidden .comment-btn,html.theme-8s@P .stage-volume-bar--social-hidden .react-toggle,html.theme-8s@P .stage-volume-bar--social-hidden .reaction-btn-inline{color:@58;background:linear-gradient(180deg,@59,@60 60%,@61);box-shadow:inset 0 0 0 1px @62,inset 0 0 0 2px #141414}
html.theme-8s@P .guide-info-now{border-top:1px solid @2}
html.theme-8s@P .vcr-bar{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .vcr-bar-live-marker{background:@27}
html.theme-8s@P .vcr-hover-time{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .player-live-dot{background:@27}
html.theme-8s@P .player-volume-slider{background:linear-gradient(to right,@3 0%,@48 var(--volume-pct, 50%),@29 var(--volume-pct, 50%),@29 100%);box-shadow:0 0 0 1px @2}
html.theme-8s@P .reaction-bar-inline--cooling .reaction-btn-inline:after{background:@39}
html.theme-8s@P .dvr-pause-btn.bbtn,html.theme-8s@P .dvr-pause-btn.bbtn:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .view-switch .view-switch-key--on.bbtn,html.theme-8s@P .view-switch .view-switch-key--on.bbtn:hover{background:linear-gradient(180deg,#f6d980,@63 60%,@64)}
html.theme-8s@P .stage--watch .stage-player-info{border-top:1px solid @2}
html.theme-8s@P .player-upcoming{border-top:1px solid @2}
html.theme-8s@P .player-upcoming-item+.player-upcoming-item{border-left:1px solid @2}
html.theme-8s@P .audio-overlay-now-playing{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .audio-overlay-np-link{border:1px solid @2}
html.theme-8s@P .tuning-slate{background:linear-gradient(180deg,@5,@29)}
html.theme-8s@P .tuning-slate-still~.tuning-slate-inner:before{background:radial-gradient(ellipse closest-side,@65/0.80,@65/0.62 55%,@65/0.00)}
html.theme-8s@P .tuning-slate-retune{box-shadow:inset 0 2px @6}
html.theme-8s@P .channel-overlay{background:@0/0.94}
html.theme-8s@P .tv-grid::-webkit-scrollbar-thumb{box-shadow:inset 0 0 0 1px @56}
html.theme-8s@P .grid-row.active .grid-program.current{background:@26/0.16}
html.theme-8s@P .grid-program.current{background:@26/0.16}
html.theme-8s@P .tvma-tag{color:@66}
html.theme-8s@P .bump-renderer{background:@67;box-shadow:inset 0 0 0 2px @2,inset 0 0 0 4px @50,inset 0 0 0 6px @52,inset 0 0 0 8px @55}
html.theme-8s@P .bump-text{color:@3}
html.theme-8s@P .bump-channel-tag{box-shadow:inset 0 0 0 2px @26}
html.theme-8s@P .up-next-card{background:@67;box-shadow:inset 0 0 0 2px @2,inset 0 0 0 4px @50,inset 0 0 0 6px @52,inset 0 0 0 8px @55}
html.theme-8s@P .up-next-card--scene{background:@21}
html.theme-8s@P .up-next-header,html.theme-8s@P .up-next-when{color:var(--ch-color, @3)}
html.theme-8s@P .up-next-title{color:@3}
html.theme-8s@P .comment-popover-item{border-bottom:1px solid @2}
html.theme-8s@P .popup-bubble-blip{background:@27}
html.theme-8s@P .comment-input-field{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .comment-input-field::placeholder{color:@68}
html.theme-8s@P .comment-input-submit{box-shadow:inset 0 2px @6}
html.theme-8s@P .onboarding-backdrop,html.theme-8s@P .auth-modal-backdrop{background:@22/0.78}
html.theme-8s@P .onboarding-dot{background:@2}
html.theme-8s@P .release-backdrop{background:@22/0.78}
html.theme-8s@P .release-banner-frame{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .auth-modal-header{border-bottom:1px solid @2}
html.theme-8s@P .hp-about-link,html.theme-8s@P .hp-directory-link{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .hp-live-dot{background:@27}
html.theme-8s@P .hp-tunein-btn.bbtn{box-shadow:inset 0 2px @6,0 0 0 2px #141414}
html.theme-8s@P .hp-ad-btn.bbtn,html.theme-8s@P .hp-ad-btn.bbtn:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .about-list li{border-left:3px solid @2}
html.theme-8s@P .about-copy .about-last{border-top:1px solid @2}
html.theme-8s@P .updates-entry{border-top:1px solid @2}
html.theme-8s@P .updates-picture{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .updates-pages{border-top:1px solid @2}
html.theme-8s@P .gs-scroll::-webkit-scrollbar-thumb{box-shadow:inset 0 0 0 1px @56}
html.theme-8s@P .gs-row--now .gs-cell{background:@26/0.16}
html.theme-8s@P .gs-progress{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .page-menu--open .page-menu-key.header-nav-item{box-shadow:inset 0 2px @6}
html.theme-8s@P .page-menu-item,html.theme-8s@P a.page-menu-item{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .page-menu-item.page-menu-item--here,html.theme-8s@P .page-menu-item.page-menu-item--here:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P.tv .leave-card{background:@0/0.97;box-shadow:var(--8s-ring-thin),0 0 0 calc(var(--u) * 540) @13/0.60}
html.theme-8s@P.tv .still-watching-card{background:@0/0.97}
html.theme-8s@P.tv .stage--watch .stage-video-col:before{background:@0/0.94}
html.theme-8s@P.tv .tv-live-dot{background:@69}
html.theme-8s@P.tv .dvr-return-live--lit .tv-live-dot{background:@27}
html.theme-8s@P.tv .stage--watch .audio-overlay-now-playing{background:@0/0.94}
html.theme-8s@P.tv.crt .grid-time-header{background:@70}
html.theme-8s@P .cast-remote-backdrop{background:@22/0.78}
html.theme-8s@P .cast-remote-foot{border-top:1px solid @2}
html.theme-8s@P .cast-remote-now{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .cast-remote-channels{background:@71;box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .cast-remote-ch{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .cast-remote-ch--on,html.theme-8s@P .cast-remote-ch--on:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .cast-remote-sheet{border-top:1px solid @2;background:@71}
html.theme-8s@P .app-box{border-left:3px solid @2}
html.theme-8s:where(@P) .sgrid-tick:before{border-left:1px solid @3/.35}
html.theme-8s@P .sgrid-row:nth-child(2n) .sgrid-cells{background:@5}
html.theme-8s@P .sgrid-row:nth-child(odd):not(.sgrid-row--head) .sgrid-cells{background:@4}
html.theme-8s@P .sgrid-cell{background:@2/0.32;box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .sgrid-cell--sel{background:@3/0.12}
html.theme-8s@P .sgrid-past{background:@1/0.62}
html.theme-8s@P .ssearch-input{box-shadow:inset 0 0 0 2px @2}
html.theme-8s@P .ssearch-res:nth-child(odd){background:@5}
html.theme-8s@P .ssearch-res:nth-child(2n){background:@4}
html.theme-8s@P .sched-clock{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .sched-soon{background:@72}
html.theme-8s@P .sched-box-body{background:@26/0.16}
html.theme-8s@P .sched-bar{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .sched-row:nth-child(odd) td{background:@5}
html.theme-8s@P .sched-pick-select{box-shadow:inset 0 0 0 1px @2}
@media(max-width:480px){
html.theme-8s@P .stage-video-col{box-shadow:inset 0 -1px @2}
html.theme-8s@P .stage-info-col{box-shadow:inset 0 -1px @2}
html.theme-8s@P .react-toggle--open{box-shadow:inset 0 2px @6}
html.theme-8s@P .about-page .header-nav-item.header-nav-schedule{box-shadow:inset 0 2px @6}
html.theme-8s@P .about-page .header-nav-item.active,html.theme-8s@P .about-page .header-nav-item.active:hover{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .keys-more-btn--open{box-shadow:inset 0 2px @6}
}
@media(min-width:481px)and (hover:hover)and (pointer:fine),(min-width:481px)and (max-height:500px)and (orientation:landscape){
html.theme-8s@P .stage-volume-bar:not(.stage-volume-bar--social-hidden) .react-toggle--open{box-shadow:inset 0 2px @6}
}
`;
