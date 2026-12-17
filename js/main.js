(() => {
  'use strict';
  const projects = window.PORTFOLIO_PROJECTS || [];
  const section = document.querySelector('.projects-section');
  const about = document.querySelector('.about-section');
  const dialog = document.querySelector('.project-dialog');
  const modalMedia = dialog.querySelector('.dialog-media');
  const videos = [...document.querySelectorAll('.project-media[data-src]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointer = window.matchMedia('(pointer: coarse)');
  let motionEnabled = !reducedMotion.matches && !coarsePointer.matches && !navigator.connection?.saveData;
  let activeView = 'index';
  let activeProject = -1;
  let modalOpenedHere = false;
  let lastTrigger = null;
  const inView = new Set();

  function pauseAll() { videos.forEach(video => video.pause()); }
  function playVisible() {
    if (!motionEnabled || document.hidden || dialog.open || activeView === 'about') return;
    inView.forEach(video => {
      if (video.dataset.userPaused === 'true') return;
      if (!video.src) video.src = video.dataset.src;
      video.play().catch(() => {});
    });
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
        if (isIntersecting && intersectionRatio >= .25) inView.add(target);
        else { inView.delete(target); target.pause(); }
      });
      playVisible();
    }, { threshold: [0, .25] });
    videos.forEach(video => observer.observe(video));
  }
  // Keep playback controls on the media, without adding a sidebar footer.
  videos.forEach(video => {
    const project = video.closest('.project');
    const title = project.querySelector('h2').textContent;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'preview-control';
    const updateControl = () => {
      button.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} preview: ${title}`);
      button.innerHTML = video.paused ? '<span aria-hidden="true">▶</span>' : '<span aria-hidden="true">Ⅱ</span>';
    };
    updateControl();
    video.addEventListener('play', updateControl);
    video.addEventListener('pause', updateControl);
    button.addEventListener('click', () => {
      if (video.paused) {
        video.dataset.userPaused = 'false';
        if (!video.src) video.src = video.dataset.src;
        video.play().catch(() => {});
      } else {
        video.dataset.userPaused = 'true';
        video.pause();
      }
    });
    project.append(button);
  });
  reducedMotion.addEventListener('change', event => {
    if (event.matches) { motionEnabled = false; pauseAll(); }
  });
  document.addEventListener('visibilitychange', () => document.hidden ? pauseAll() : playVisible());

  function setView(view, scroll = false) {
    activeView = ['index', 'work', 'about'].includes(view) ? view : 'index';
    section.hidden = activeView === 'about';
    about.hidden = activeView !== 'about';
    section.classList.toggle('is-list', activeView === 'work');
    section.querySelector('.work-heading').hidden = activeView !== 'work';
    document.querySelectorAll('[data-view]').forEach(link => {
      const selected = link.dataset.view === activeView;
      link.classList.toggle('is-active', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (activeView === 'about') pauseAll(); else playVisible();
    if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function clearModalMedia() {
    modalMedia.querySelectorAll('video').forEach(video => { video.pause(); video.removeAttribute('src'); video.load(); });
    modalMedia.replaceChildren();
  }
  function showProject(index) {
    const project = projects[index];
    if (!project || (dialog.open && activeProject === index)) return;
    if (typeof dialog.showModal !== 'function') {
      location.href = project.reel ? project.url : project.video ? `img/${project.video}.mp4` : `img/${project.images[0]}`;
      return;
    }
    activeProject = index;
    pauseAll();
    clearModalMedia();
    document.getElementById('dialog-title').textContent = project.title;
    dialog.querySelector('.dialog-counter').textContent = `${String(index + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')} · ${project.category}`;
    dialog.querySelector('.dialog-description').textContent = project.description;
    if (project.reel) {
      const frame = document.createElement('iframe');
      frame.className = 'dialog-reel';
      frame.src = `https://www.instagram.com/reel/${encodeURIComponent(project.reel)}/embed/`;
      frame.title = `${project.title} launch film on Instagram`;
      frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      modalMedia.append(frame);
    } else if (project.video) {
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'metadata';
      video.poster = `img/posters/${project.video}.jpg`;
      video.src = `img/${project.video}.mp4`;
      video.setAttribute('aria-label', `${project.title} project film`);
      modalMedia.append(video);
    } else {
      project.images.forEach((src, i) => {
        const image = document.createElement('img');
        image.src = `img/${src}`;
        image.alt = `${project.title} interface design, view ${i + 1}`;
        image.decoding = 'async';
        if (i) image.loading = 'lazy';
        modalMedia.append(image);
      });
    }
    const visit = dialog.querySelector('.dialog-visit');
    visit.hidden = !project.url;
    visit.textContent = project.reel ? 'Watch on Instagram ↗' : 'Visit project ↗';
    if (project.url) visit.href = project.url;
    else visit.removeAttribute('href');
    dialog.querySelector('.dialog-prev').disabled = index === 0;
    dialog.querySelector('.dialog-next').disabled = index === projects.length - 1;
    document.body.classList.add('dialog-is-open');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function closeDialogUI() {
    if (!dialog.open) return;
    dialog.close();
    clearModalMedia();
    activeProject = -1;
    document.body.classList.remove('dialog-is-open');
    if (lastTrigger?.isConnected) lastTrigger.focus({ preventScroll: true });
    playVisible();
  }
  function closeProject() {
    if (modalOpenedHere) {
      modalOpenedHere = false;
      history.back();
    } else {
      history.replaceState(null, '', `#${activeView}`);
      closeDialogUI();
    }
  }
  function navigateProject(delta) {
    const next = activeProject + delta;
    if (!projects[next]) return;
    history.replaceState(null, '', `#project/${projects[next].id}`);
    showProject(next);
  }
  function renderLocation(scroll = false) {
    const hash = location.hash.slice(1);
    if (hash.startsWith('project/')) {
      const index = projects.findIndex(project => project.id === hash.slice(8));
      if (index !== -1) { showProject(index); return; }
    }
    closeDialogUI();
    setView(hash, scroll);
  }

  document.querySelectorAll('[data-open]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (typeof dialog.showModal !== 'function') return;
    event.preventDefault();
    lastTrigger = link;
    modalOpenedHere = true;
    history.pushState(null, '', `#project/${link.dataset.open}`);
    showProject(projects.findIndex(project => project.id === link.dataset.open));
  }));
  document.querySelectorAll('[data-view], .portrait-card').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    renderLocation(true);
  }));
  dialog.querySelector('.dialog-close').addEventListener('click', closeProject);
  dialog.querySelector('.dialog-prev').addEventListener('click', () => navigateProject(-1));
  dialog.querySelector('.dialog-next').addEventListener('click', () => navigateProject(1));
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeProject(); });
  dialog.addEventListener('keydown', event => {
    if (event.target.tagName === 'VIDEO') return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); navigateProject(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); navigateProject(1); }
  });
  window.addEventListener('hashchange', () => renderLocation());
  window.addEventListener('popstate', () => { modalOpenedHere = false; renderLocation(); });
  document.querySelectorAll('[data-year]').forEach(node => node.textContent = new Date().getFullYear());
  renderLocation();
})();
