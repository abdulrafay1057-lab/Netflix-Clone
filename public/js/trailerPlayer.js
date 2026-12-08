(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.setupTrailerModal = api.setupTrailerModal;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DEFAULT_TIMEOUTS = { api: 12000, ready: 15000, start: 15000, buffering: 20000, progress: 3000 };
  const errorMessages = {
    2: 'YouTube rejected this trailer reference (error 2). Open the official trailer page instead.',
    5: 'YouTube could not play this video in the embedded player (error 5). Open the official trailer page instead.',
    100: 'This video is unavailable or private (error 100). Open the official trailer page to check availability.',
    101: 'The rights holder does not allow this video to play in an embedded player (error 101). Open the official trailer page instead.',
    150: 'The rights holder does not allow this video to play in an embedded player (error 150). Open the official trailer page instead.',
    153: 'YouTube could not identify this page (error 153). Open the official trailer page instead.'
  };

  function setupTrailerModal(doc = globalThis.document, win = globalThis.window, timeoutOverrides = {}) {
    const modal = doc?.querySelector('[data-trailer-modal]');
    if (!modal) return null;
    const host = modal.querySelector('[data-trailer-player]');
    const status = modal.querySelector('[data-trailer-status]');
    const closeButton = modal.querySelector('[data-trailer-close]');
    const fallback = modal.querySelector('[data-trailer-fallback]');
    const title = modal.querySelector('[data-trailer-title]');
    if (!host || !status || !closeButton || !fallback || !title) return null;

    const timeouts = { ...DEFAULT_TIMEOUTS, ...timeoutOverrides };
    let generation = 0;
    let player = null;
    let opener = null;
    let inertBackground = [];
    let timers = new Set();

    const isCurrent = token => token === generation && !modal.hidden;
    const clearTimers = () => { timers.forEach(timer => win.clearTimeout(timer)); timers.clear(); };
    const later = (callback, delay, token = generation) => {
      const timer = win.setTimeout(() => {
        timers.delete(timer);
        if (isCurrent(token)) callback();
      }, delay);
      timers.add(timer);
      return timer;
    };
    const setStatus = (state, message) => {
      status.dataset.state = state;
      status.textContent = message;
    };

    function loadApi(token) {
      if (win.YT?.Player) return Promise.resolve(win.YT);
      if (!win.__netflixCloneYouTubeApiPromise) {
        win.__netflixCloneYouTubeApiPromise = new Promise((resolve, reject) => {
          let settled = false;
          const finish = (error) => {
            if (settled) return;
            settled = true;
            win.clearTimeout(apiTimer);
            if (error) {
              win.__netflixCloneYouTubeApiPromise = null;
              reject(error);
            } else resolve(win.YT);
          };
          const previousReady = win.onYouTubeIframeAPIReady;
          win.onYouTubeIframeAPIReady = () => {
            try { previousReady?.(); } finally { finish(win.YT?.Player ? null : new Error('YouTube player API did not initialize.')); }
          };
          const script = doc.createElement('script');
          script.src = 'https://www.youtube.com/iframe_api';
          script.async = true;
          script.onerror = () => finish(new Error('The YouTube player API could not be loaded.'));
          const apiTimer = win.setTimeout(() => finish(new Error('The YouTube player API timed out.')), timeouts.api);
          doc.head.appendChild(script);
        });
      }
      return win.__netflixCloneYouTubeApiPromise.then(api => {
        if (!api?.Player) throw new Error('The YouTube player API did not initialize.');
        return api;
      });
    }

    function destroyPlayer() {
      if (player) {
        try { player.stopVideo?.(); } catch {}
        try { player.destroy?.(); } catch {}
        player = null;
      }
      host.replaceChildren();
    }

    function close() {
      if (modal.hidden) return;
      generation += 1;
      clearTimers();
      destroyPlayer();
      modal.hidden = true;
      inertBackground.forEach(([element, wasInert]) => { element.inert = wasInert; });
      inertBackground = [];
      const returnTarget = opener;
      opener = null;
      setStatus('idle', 'Choose a trailer to play.');
      if (returnTarget?.isConnected) returnTarget.focus();
    }

    function handlePlayerError(token, code) {
      if (!isCurrent(token)) return;
      clearTimers();
      setStatus('error', errorMessages[code] || `The YouTube player returned error ${code}. Open the official trailer page instead.`);
    }

    function open(button) {
      const id = button.dataset.videoId || '';
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
      if (!modal.hidden) close();
      generation += 1;
      const token = generation;
      opener = button;
      inertBackground = [...doc.body.children].filter(element => element !== modal).map(element => [element, element.inert]);
      inertBackground.forEach(([element]) => { element.inert = true; });
      title.textContent = `${button.dataset.titleLabel || 'Title'} — official trailer`;
      fallback.href = `https://www.youtube.com/watch?v=${id}`;
      modal.hidden = false;
      setStatus('loading', 'Loading the official trailer…');
      closeButton.focus();

      const frame = doc.createElement('iframe');
      frame.className = 'trailer-frame';
      frame.title = `${button.dataset.titleLabel || 'Official'} trailer player`;
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      const source = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
      source.searchParams.set('enablejsapi', '1');
      source.searchParams.set('origin', win.location.origin);
      source.searchParams.set('playsinline', '1');
      source.searchParams.set('rel', '0');
      frame.src = source.href;
      host.appendChild(frame);

      later(() => setStatus('unavailable', 'The player did not become ready. Try the official YouTube link below.'), timeouts.ready, token);
      loadApi(token).then(api => {
        if (!isCurrent(token)) return;
        try {
          player = new api.Player(frame, {
            events: {
              onReady(event) {
                if (!isCurrent(token)) { event.target.destroy?.(); return; }
                clearTimers();
                player = event.target;
                setStatus('ready', 'Trailer ready. Starting playback… If autoplay is blocked, press Play in the player.');
                later(() => setStatus('unavailable', 'Playback did not start. Press Play in the player or open the official trailer link.'), timeouts.start, token);
                try { player.playVideo(); } catch { setStatus('ready', 'Trailer ready. Press Play in the player or use the official trailer link.'); }
              },
              onStateChange(event) {
                if (!isCurrent(token)) return;
                if (event.data === api.PlayerState?.PLAYING || event.data === 1) {
                  clearTimers();
                  setStatus('playing', 'Playback started. Checking that the video is advancing…');
                  const initialTime = Number(event.target.getCurrentTime?.() || 0);
                  later(() => {
                    if (!isCurrent(token)) return;
                    const currentTime = Number(event.target.getCurrentTime?.() || 0);
                    if (currentTime > initialTime + 0.1) setStatus('playing', 'Trailer is playing.');
                    else setStatus('unavailable', 'The player has not advanced. Check the player or open the official trailer link.');
                  }, timeouts.progress, token);
                } else if (event.data === api.PlayerState?.BUFFERING || event.data === 3) {
                  clearTimers();
                  setStatus('loading', 'Buffering the trailer…');
                  later(() => setStatus('unavailable', 'The trailer is taking too long to buffer. Open the official trailer link.'), timeouts.buffering, token);
                } else if (event.data === api.PlayerState?.PAUSED || event.data === 2) {
                  clearTimers();
                  setStatus('ready', 'Trailer paused.');
                } else if (event.data === api.PlayerState?.ENDED || event.data === 0) {
                  clearTimers();
                  setStatus('ready', 'Trailer ended.');
                } else if (event.data === api.PlayerState?.CUED || event.data === 5) {
                  setStatus('ready', 'Trailer ready. Press Play if it does not start automatically.');
                }
              },
              onAutoplayBlocked() {
                if (isCurrent(token)) {
                  clearTimers();
                  setStatus('ready', 'Autoplay was blocked. Press Play in the player or use the official trailer link.');
                }
              },
              onError(event) { handlePlayerError(token, event.data); }
            }
          });
        } catch {
          handlePlayerError(token, 'initialization');
        }
      }).catch(error => {
        if (isCurrent(token)) {
          clearTimers();
          setStatus('error', `${error.message} Use the official trailer link below.`);
        }
      });
    }

    doc.querySelectorAll('[data-trailer-open]').forEach(button => button.addEventListener('click', () => open(button)));
    closeButton.addEventListener('click', close);
    modal.addEventListener('click', event => { if (event.target === modal) close(); });
    modal.addEventListener('keydown', event => {
      if (event.key === 'Tab') {
        const focusable = [...modal.querySelectorAll('button:not([disabled]), a[href], iframe')];
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    doc.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
    return { open, close, get generation() { return generation; } };
  }

  return { setupTrailerModal, errorMessages };
});
