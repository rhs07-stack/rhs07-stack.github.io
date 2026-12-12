const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');

if (menu && nav) {
  document.documentElement.classList.add('js');

  function closeMenu() {
    menu.setAttribute('aria-expanded', 'false');
  }

  menu.addEventListener('click', () => {
    const wasOpen = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!wasOpen));
  });

  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  window.matchMedia('(min-width: 701px)').addEventListener('change', closeMenu);
}

const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
if ('IntersectionObserver' in window && motion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: .06 });
  const sections = document.querySelectorAll('.section-intro, .feature, .inset, .credential, .visits, .education, .resumes');
  sections.forEach((section) => {
    if (!section.closest('#ai, #merchandising, #credentials') && section.getBoundingClientRect().top >= window.innerHeight) observer.observe(section);
  });
}

const figure = document.querySelector('.hero-figure');
const pad = figure.querySelector('.glass-pad');

function resetTilt() {
  pad.classList.remove('is-lit');
  for (const property of ['--rx', '--ry', '--gx', '--gy']) {
    pad.style.removeProperty(property);
  }
}

function lightCard(event) {
  if (event.pointerType === 'touch') {
    resetTilt();
    return;
  }
  const bounds = pad.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
    resetTilt();
    return;
  }
  const horizontal = (event.clientX - bounds.left) / bounds.width;
  const vertical = (event.clientY - bounds.top) / bounds.height;
  pad.style.setProperty('--gx', horizontal * 100 + '%');
  pad.style.setProperty('--gy', vertical * 100 + '%');
  pad.classList.add('is-lit');
  if (motion.matches) {
    pad.style.setProperty('--rx', (0.5 - vertical) * 5 + 'deg');
    pad.style.setProperty('--ry', (horizontal - 0.5) * 6 + 'deg');
  }
}
pad.addEventListener('pointerenter', lightCard);
pad.addEventListener('pointermove', lightCard, { passive: true });
pad.addEventListener('pointercancel', resetTilt);
pad.addEventListener('pointerleave', resetTilt);
window.addEventListener('blur', resetTilt);
motion.addEventListener('change', resetTilt);

document.querySelectorAll('.certificate-link, [data-cv]').forEach((link) => {
  const viewer = document.getElementById(link.hash.slice(1));
  if (typeof viewer?.showModal !== 'function') return;

  link.addEventListener('click', (event) => {
    event.preventDefault();
    viewer.showModal();
  });
  const dismissTarget = link.matches('.certificate-link') ? viewer : viewer.querySelector('.viewer-close');
  dismissTarget.addEventListener('click', (event) => {
    event.preventDefault();
    viewer.close();
  });
  if (link.hasAttribute('data-cv')) {
    const onBackdrop = (event) => {
      if (event.target !== viewer) return false;
      const { left, right, top, bottom } = viewer.getBoundingClientRect();
      return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
    };
    let startedOutside = false;
    viewer.addEventListener('pointerdown', (event) => { startedOutside = onBackdrop(event); });
    viewer.addEventListener('pointercancel', () => { startedOutside = false; });
    viewer.addEventListener('click', (event) => {
      if (startedOutside && onBackdrop(event)) viewer.close();
      startedOutside = false;
    });
  }
  viewer.addEventListener('close', () => link.focus({ preventScroll: true }));
});

const pageHandle = pad.querySelector('.page-handle');
const hint = figure.querySelector('.deck-hint');
const photoTools = figure.querySelector('.photo-tools');
const photoCopy = photoTools.querySelector('.photo-copy');
const downloadPhoto = photoTools.querySelector('.photo-download');
const imageBytes = Uint8Array.from(atob(photoCopy.src.split(',')[1]), (byte) => byte.charCodeAt(0));
const passportFile = new File([imageBytes], downloadPhoto.download, { type: 'image/jpeg' });
const downloadURL = URL.createObjectURL(passportFile);
downloadPhoto.href = downloadURL;
const mainPhoto = pad.querySelector('.hero-portrait');
const mousePortrait = window.matchMedia('(hover: hover) and (pointer: fine)');

function dragPassportPhoto(event) {
  const transfer = event.dataTransfer;
  if (!transfer) return;
  transfer.effectAllowed = 'copy';
  transfer.setData('text/html', '<img alt="Rakibul Hasan Cium" src="' + photoCopy.src + '">');
  transfer.setData('text/uri-list', photoTools.querySelector('.photo-open').href);
  transfer.setData('DownloadURL', 'image/jpeg:' + passportFile.name + ':' + downloadURL);
  if (transfer.items) transfer.items.add(passportFile);
  transfer.setDragImage(photoCopy, 20, 25);
}
const fullPhoto = document.querySelector('.passport-viewer');
const fullPhotoImage = fullPhoto.querySelector('img');
const openPhoto = photoTools.querySelector('.photo-open');
fullPhotoImage.src = photoCopy.src;
fullPhotoImage.addEventListener('dragstart', dragPassportPhoto);
openPhoto.addEventListener('click', (event) => {
  if (typeof fullPhoto.showModal !== 'function') return;
  event.preventDefault();
  fullPhoto.showModal();
});
photoCopy.addEventListener('dragstart', dragPassportPhoto);
mainPhoto.draggable = true;
mainPhoto.addEventListener('dragstart', dragPassportPhoto);
mainPhoto.addEventListener('click', () => {
  if (portraitShowing && mousePortrait.matches) selectPage(false);
});

async function clipboardPNG() {
  await photoCopy.decode();
  const canvas = document.createElement('canvas');
  canvas.width = photoCopy.naturalWidth;
  canvas.height = photoCopy.naturalHeight;
  canvas.getContext('2d').drawImage(photoCopy, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => blob ? resolve(blob) : reject(new Error('Image conversion failed')), 'image/png'
  ));
}
photoTools.querySelector('.photo-clipboard').addEventListener('click', async () => {
  const status = photoTools.querySelector('.photo-status');
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': clipboardPNG() })]);
    status.textContent = 'Photo copied. Paste it into your document.';
  } catch {
    status.textContent = 'Open photo, then right-click or hold the image to copy or save it.';
  }
});
pageHandle.hidden = false;
hint.hidden = false;
let portraitShowing = false;
let gesture = null;
let skipPointerClick = false;
let settling = null;

function selectPage(portrait, animate = true) {
  portraitShowing = portrait;
  pad.toggleAttribute('data-portrait', portrait);
  photoTools.hidden = !portrait;
  pad.style.setProperty('--page-progress', portrait ? '1' : '0');
  pageHandle.setAttribute('aria-label', portrait ? 'Turn page to signature' : 'Turn page to portrait');
  hint.querySelector('span').textContent = portrait ? 'Tap to return to signature' : 'Tap or swipe to see portrait';
  pad.querySelector('.signature-slide').setAttribute('aria-hidden', String(portrait));
  pad.querySelector('.portrait-slide').setAttribute('aria-hidden', String(!portrait));
  if (animate && motion.matches) {
    settling?.cancel();
    settling = figure.animate([{rotate:'0deg'}, {rotate:portrait ? '-1.1deg' : '1.1deg',offset:.32}, {rotate:'0deg'}], {duration:420,easing:'ease-out'});
  }
}
function releaseGesture() {
  gesture = null;
  pad.classList.remove('turning');
  pad.style.setProperty('--page-progress', portraitShowing ? '1' : '0');
}
selectPage(false, false);

pageHandle.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  skipPointerClick = false;
  if (portraitShowing && event.pointerType === 'mouse') return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, width: pad.clientWidth, portrait: portraitShowing };
  pageHandle.setPointerCapture(event.pointerId);
});
pageHandle.addEventListener('pointermove', (event) => {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (!motion.matches || Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return;
  const progress = Math.max(0, Math.min(1, Number(gesture.portrait) - dx / gesture.width));
  pad.classList.add('turning');
  pad.style.setProperty('--page-progress', String(progress));
});
pageHandle.addEventListener('pointerup', (event) => {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  skipPointerClick = Math.max(Math.abs(dx), Math.abs(dy)) > 9;
  if (Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy) * 1.2) selectPage(dx < 0);
  releaseGesture();
});
pageHandle.addEventListener('lostpointercapture', releaseGesture);
pageHandle.addEventListener('pointercancel', releaseGesture);
pageHandle.addEventListener('click', (event) => {
  if (!skipPointerClick || event.detail === 0) selectPage(!portraitShowing);
  skipPointerClick = false;
});

const tooltip = document.getElementById('org-tooltip');
let activeName = null;
let closeTimer = 0;
function hideNote() {
  clearTimeout(closeTimer);
  activeName?.removeAttribute('aria-describedby');
  activeName = null;
  tooltip.hidden = true;
}
function positionNote() {
  if (!activeName) return;
  const anchor = activeName.getBoundingClientRect();
  const box = tooltip.getBoundingClientRect();
  const left = Math.max(8, Math.min(innerWidth - box.width - 8, anchor.left + (anchor.width - box.width) / 2));
  const top = anchor.top >= box.height + 16 ? anchor.top - box.height - 6 : anchor.bottom + 6;
  tooltip.style.left = left + 'px';
  tooltip.style.top = Math.max(8, Math.min(innerHeight - box.height - 8, top)) + 'px';
}
function showNote(name) {
  hideNote();
  activeName = name;
  name.setAttribute('aria-describedby', tooltip.id);
  tooltip.textContent = name.dataset.note;
  tooltip.hidden = false;
  positionNote();
}
function scheduleHide() {
  clearTimeout(closeTimer);
  closeTimer = setTimeout(hideNote, 180);
}
document.querySelectorAll('.org-note, [data-org-link]').forEach((name) => {
  name.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') showNote(name); });
  name.addEventListener('focus', () => showNote(name));
  name.addEventListener('click', () => showNote(name));
  name.addEventListener('pointerleave', scheduleHide);
  name.addEventListener('blur', scheduleHide);
});
tooltip.addEventListener('pointerenter', () => clearTimeout(closeTimer));
tooltip.addEventListener('pointerleave', scheduleHide);
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.org-note, [data-org-link], #org-tooltip')) hideNote(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideNote(); });
window.addEventListener('scroll', hideNote, {passive:true});
window.addEventListener('resize', positionNote);

const litSurfaces = document.querySelectorAll('.at-a-glance, .work-grid article, .dataset-credit, .visit-grid article, .credential, .skills-panel, #resumes .button, .contact-links a, .book-card');
function clearSurfaceLight(event) {
  event.currentTarget.classList.remove('is-lit');
}
function positionSurfaceLight(event) {
  const card = event.currentTarget;
  if (event.pointerType === 'touch') {
    clearSurfaceLight(event);
    return;
  }
  const box = card.getBoundingClientRect();
  card.style.setProperty('--light-x', (event.clientX - box.left) + 'px');
  card.style.setProperty('--light-y', (event.clientY - box.top) + 'px');
  card.classList.add('is-lit');
}
const cover = document.querySelector('.intro-scene');
const lightTargets = [cover, ...litSurfaces].filter(Boolean);
litSurfaces.forEach((card) => card.classList.add('lit-surface'));
lightTargets.forEach((target) => {
  target.addEventListener('pointerenter', positionSurfaceLight);
  target.addEventListener('pointermove', positionSurfaceLight, {passive:true});
  target.addEventListener('pointerleave', clearSurfaceLight);
  target.addEventListener('pointercancel', clearSurfaceLight);
});
window.addEventListener('blur', () => lightTargets.forEach((target) => target.classList.remove('is-lit')));

const sectionLinks = Array.from(nav.querySelectorAll('a[href^="#"]'));
const destinations = sectionLinks.map((link) => document.querySelector(link.hash));
let navFrame = 0;
function updateCurrentSection() {
  navFrame = 0;
  const marker = Math.max(100, innerHeight * .24);
  let current = -1;
  destinations.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= marker) current = index;
  });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) current = destinations.length - 1;
  sectionLinks.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function queueNavUpdate() {
  if (!navFrame) navFrame = requestAnimationFrame(updateCurrentSection);
}
window.addEventListener('scroll', queueNavUpdate, {passive:true});
window.addEventListener('resize', queueNavUpdate);
window.addEventListener('load', queueNavUpdate);
updateCurrentSection();

const shelfFilters = document.querySelector('.shelf-filters');
const shelfBooks = document.querySelectorAll('.book-grid li');
shelfFilters.hidden = false;
shelfFilters.addEventListener('click', (event) => {
  const selected = event.target.closest('button[data-filter]');
  if (!selected) return;
  shelfFilters.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button === selected));
  });
  let visible = 0;
  shelfBooks.forEach((book) => {
    book.hidden = selected.dataset.filter !== 'all' && selected.dataset.filter !== book.dataset.genre;
    if (!book.hidden) visible++;
  });
  document.getElementById('shelf-count').textContent = visible + (visible === 1 ? ' completed book shown.' : ' completed books shown.');
});

const contactFooter = document.getElementById('contact');
if ('IntersectionObserver' in window) {
  const contactObserver = new IntersectionObserver(([entry]) => {
    contactFooter.classList.toggle('contact-in-view', entry.isIntersecting);
  });
  contactObserver.observe(contactFooter);
} else {
  contactFooter.classList.add('contact-in-view');
}
