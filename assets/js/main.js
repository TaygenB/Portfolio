/* Mobile navigation */
const toggle = document.getElementById('nav-toggle');
const menu = document.getElementById('nav-menu');
const closeMenu = () => {
    if (!toggle || !menu) return;
    menu.classList.remove('show');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation');
    toggle.textContent = '☰';
};
toggle?.addEventListener('click', () => {
    if (!menu) return;
    if (menu.classList.contains('show')) return closeMenu();
    menu.classList.add('show');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close navigation');
    toggle.textContent = '×';
});
document.querySelectorAll('.nav__link').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('click', event => {
    if (menu?.classList.contains('show') && !event.target.closest('.nav')) closeMenu();
});
window.matchMedia('(max-width: 1040px)').addEventListener?.('change', closeMenu);
document.querySelector('.nav__logo')?.addEventListener('click', closeMenu);
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu?.classList.contains('show')) {
        closeMenu();
        toggle?.focus();
    }
});

/* Highlight the current section in the navigation */
const sections = document.querySelectorAll('main section[id]');
const navLinks = document.querySelectorAll('.nav__link');

const updateActiveLink = () => {
    let current = 'home';
    let lastTop = -Infinity;
    sections.forEach(section => {
        const top = section.getBoundingClientRect().top;
        if (top <= 110 && (Math.abs(top - lastTop) > 1 || location.hash === '#' + section.id)) {
            current = section.id;
            lastTop = top;
        }
    });
    if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) current = 'contact';
    navLinks.forEach(link => {
        const active = link.getAttribute('href') === '#' + current;
        link.classList.toggle('active-link', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    });
};
window.addEventListener('scroll', updateActiveLink, { passive: true });
window.addEventListener('hashchange', updateActiveLink);
window.addEventListener('resize', updateActiveLink);
updateActiveLink();

/* Current year */
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

/* Photo galleries: each project has an independent carousel and image viewer. */
const photoDialog = document.getElementById('photo-dialog');
const dialogImage = photoDialog?.querySelector('.photo-dialog__image');
const dialogCaption = photoDialog?.querySelector('.photo-dialog__caption');
const dialogPrev = photoDialog?.querySelector('[data-dialog-prev]');
const dialogNext = photoDialog?.querySelector('[data-dialog-next]');
let openGallery = null;
let lastExpand = null;

function renderDialog() {
    if (!openGallery || !dialogImage || !dialogCaption) return;
    const current = openGallery.currentImage();
    if (!current) {
        photoDialog.close();
        return;
    }
    dialogImage.src = current.currentSrc || current.src;
    dialogImage.alt = current.alt;
    dialogCaption.textContent = `${current.alt} · ${openGallery.index() + 1} / ${openGallery.length}`;
    dialogPrev.hidden = dialogNext.hidden = openGallery.availableCount() < 2;
}

photoDialog?.querySelector('.photo-dialog__close')?.addEventListener('click', () => photoDialog.close());
dialogPrev?.addEventListener('click', () => openGallery?.step(-1, true));
dialogNext?.addEventListener('click', () => openGallery?.step(1, true));
photoDialog?.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        openGallery?.step(event.key === 'ArrowLeft' ? -1 : 1, true);
    }
});
photoDialog?.addEventListener('click', event => {
    if (event.target === photoDialog) photoDialog.close();
});
photoDialog?.addEventListener('close', () => {
    document.body.classList.remove('photo-viewer-open');
    openGallery = null;
    dialogImage?.removeAttribute('src');
    if (lastExpand && !lastExpand.hidden) lastExpand.focus();
    lastExpand = null;
});

document.querySelectorAll('[data-carousel]').forEach(carousel => {
    const slides = Array.from(carousel.querySelectorAll('.project-gallery__slide'));
    // Generate one navigation dot per slide, so adding pictures only requires editing the HTML slides.
    const dotContainer = carousel.querySelector('.gallery-dots');
    const dots = slides.map((slide, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.dataset.slide = String(index);
        dot.setAttribute('aria-label', 'Show photo ' + (index + 1));
        return dot;
    });
    dotContainer?.replaceChildren(...dots);
    const prev = carousel.querySelector('[data-prev]');
    const next = carousel.querySelector('[data-next]');
    const expand = carousel.querySelector('[data-expand]');
    const track = carousel.querySelector('.project-gallery__track');
    if (!slides.length) return;
    let active = 0;

    const currentImage = () => slides[active].querySelector('img');
    const updateExpand = () => {
        if (expand) expand.hidden = !currentImage() || typeof photoDialog?.showModal !== 'function';
    };
    const showSlide = index => {
        const previous = active;
        active = (index + slides.length) % slides.length;
        slides.forEach((slide, i) => slide.classList.toggle('is-active', i === active));
        dots.forEach((dot, i) => {
            dot.classList.toggle('is-active', i === active);
            dot.setAttribute('aria-current', i === active ? 'true' : 'false');
        });
        updateExpand();
        if (photoDialog?.open && openGallery === gallery) renderDialog();
        if (previous !== active) carousel.dispatchEvent(new CustomEvent('portfolio:gallery', {bubbles:true, detail:{interaction:'slide', slide:active + 1}}));
    };
    const gallery = {
        currentImage,
        index: () => active,
        length: slides.length,
        availableCount: () => slides.filter(slide => slide.querySelector('img')).length,
        step(direction, skipUnavailable = false) {
            for (let count = 1; count <= slides.length; count++) {
                const index = (active + direction * count + slides.length) % slides.length;
                if (!skipUnavailable || slides[index].querySelector('img')) {
                    showSlide(index);
                    return;
                }
            }
        }
    };

    const showViewer = () => {
        if (!currentImage() || !photoDialog || typeof photoDialog.showModal !== 'function') return;
        openGallery = gallery;
        lastExpand = expand;
        renderDialog();
        photoDialog.showModal();
        carousel.dispatchEvent(new CustomEvent('portfolio:gallery', {bubbles:true, detail:{interaction:'enlarge', slide:active + 1}}));
        document.body.classList.add('photo-viewer-open');
        photoDialog.querySelector('.photo-dialog__close')?.focus();
    };
    expand?.addEventListener('click', showViewer);
    track?.addEventListener('click', event => {
        if (event.target === currentImage()) showViewer();
    });
    carousel.addEventListener('photo-error', updateExpand);
    if (prev) prev.disabled = slides.length < 2;
    if (next) next.disabled = slides.length < 2;
    carousel.querySelector('.project-gallery__controls')?.toggleAttribute('hidden', slides.length < 2);
    showSlide(0);

    // Swipe horizontally on touchscreens; vertical scrolling and pinch zoom remain native.
    let touchStart = null;
    let lastSwipe = 0;
    track?.addEventListener('touchstart', event => {
        if (event.touches.length !== 1 || event.target.closest('button')) { touchStart = null; return; }
        touchStart = {x: event.touches[0].clientX, y: event.touches[0].clientY};
    }, {passive: true});
    track?.addEventListener('touchcancel', () => { touchStart = null; }, {passive: true});
    track?.addEventListener('touchend', event => {
        if (!touchStart || !event.changedTouches.length) return;
        const dx = event.changedTouches[0].clientX - touchStart.x;
        const dy = event.changedTouches[0].clientY - touchStart.y;
        touchStart = null;
        if (slides.length > 1 && Math.abs(dx) > 55 && Math.abs(dx) > 1.4 * Math.abs(dy)) {
            gallery.step(dx < 0 ? 1 : -1);
            lastSwipe = Date.now();
        }
    }, {passive: true});
    track?.addEventListener('click', event => {
        if (Date.now() - lastSwipe < 400) { event.stopImmediatePropagation(); event.preventDefault(); }
    }, true);

    prev?.addEventListener('click', () => gallery.step(-1));
    next?.addEventListener('click', () => gallery.step(1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => showSlide(i)));
});

/* Keep the layout intact when a temporary external photo link expires. */
document.querySelectorAll('.project-gallery__slide img, .about__portrait img, .hero__image').forEach(img => {
    const showFallback = () => {
        if (!img.isConnected) return;
        const carousel = img.closest('[data-carousel]');
        const fallback = document.createElement('div');
        fallback.className = 'image-fallback';
        if (img.classList.contains('hero__image')) {
            fallback.setAttribute('aria-hidden', 'true');
        } else if (img.closest('.about__portrait')) {
            fallback.textContent = 'Portrait';
            fallback.setAttribute('role', 'img');
            fallback.setAttribute('aria-label', 'Portrait placeholder');
        } else {
            fallback.textContent = 'Project photo';
            fallback.setAttribute('role', 'img');
            fallback.setAttribute('aria-label', 'Placeholder for ' + img.alt);
        }
        img.replaceWith(fallback);
        carousel?.dispatchEvent(new Event('photo-error'));
        if (photoDialog?.open && openGallery) renderDialog();
    };
    img.addEventListener('error', showFallback, { once: true });
    if (img.complete && !img.naturalWidth) showFallback();
});


/* Scroll progress, gentle hero parallax and one-time section entrances. */
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const siteHeader = document.querySelector('.site-header');
const heroSection = document.querySelector('.hero');
let scrollFrame = 0;
function updatePageMotion() {
    scrollFrame = 0;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    siteHeader?.style.setProperty('--reading-progress', progress.toFixed(4));
    siteHeader?.classList.toggle('has-scrolled', window.scrollY > 12);
    if (heroSection) {
        const shift = motionPreference.matches ? 0 : Math.min(20, Math.max(0, window.scrollY * .05));
        heroSection.style.setProperty('--hero-shift', shift + 'px');
    }
}
function queuePageMotion() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updatePageMotion);
}
window.addEventListener('scroll', queuePageMotion, {passive: true});
window.addEventListener('resize', queuePageMotion);
window.addEventListener('load', queuePageMotion, {once: true});
motionPreference.addEventListener?.('change', queuePageMotion);
updatePageMotion();

if ('IntersectionObserver' in window && !motionPreference.matches) {
    const entranceObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('is-revealed');
            entranceObserver.unobserve(entry.target);
        }
    }, {threshold: .12});
    document.querySelectorAll('.about__grid, .section-heading, .project-row, .skill-group').forEach(element => {
        const bounds = element.getBoundingClientRect();
        if (bounds.top < window.innerHeight && bounds.bottom >= 0) return;
        element.classList.add('motion-reveal');
        entranceObserver.observe(element);
    });
}


/* Show the CV download only when its public PDF has been uploaded. */
const cvDownload = document.querySelector('[data-cv-download]');
if (cvDownload) {
    fetch(cvDownload.href, { method: 'HEAD', cache: 'no-cache' })
        .then(response => {
            if (response.ok && /application\/pdf/i.test(response.headers.get('content-type') || '')) {
                cvDownload.hidden = false;
            }
        })
        .catch(() => { /* Keep the link hidden if the file is unavailable. */ });
}

/* Expand long project narratives automatically, with no extra markup needed for new projects. */
document.querySelectorAll('.project-description').forEach((description, index) => {
    const heading = description.closest('.project-row')?.querySelector('.project-heading h3')?.textContent.trim() || 'project';
    if (!description.id) description.id = 'project-description-' + (index + 1);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'project-read-more';
    button.hidden = true;
    button.setAttribute('aria-controls', description.id);
    button.innerHTML = '<span class="project-read-more__label">Read more</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    description.after(button);
    const label = button.querySelector('.project-read-more__label');
    let expanded = false;

    function updatePreview() {
        const style = getComputedStyle(description);
        const lineHeight = parseFloat(style.lineHeight);
        const previewLines = Number(style.getPropertyValue('--project-preview-lines')) || 9;
        const previewHeight = Math.ceil(lineHeight * previewLines);
        if (!Number.isFinite(previewHeight) || !description.clientWidth) return;

        description.style.setProperty('--project-preview-height', previewHeight + 'px');
        // Avoid hiding just one short line at the end of an otherwise readable description.
        const needsToggle = description.scrollHeight > previewHeight + lineHeight;
        const collapsed = needsToggle && !expanded;
        description.classList.toggle('is-collapsed', collapsed);
        button.hidden = !needsToggle;
        button.setAttribute('aria-expanded', String(!collapsed));
        label.textContent = collapsed ? 'Read more' : 'Read less';
        button.setAttribute('aria-label', label.textContent + ' about ' + heading);
    }

    button.addEventListener('click', () => {
        expanded = description.classList.contains('is-collapsed');
        updatePreview();
        if (!expanded && button.getBoundingClientRect().top < 80) {
            button.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
    });
    // If a future description contains links or other focusable elements, reveal them on keyboard focus.
    description.addEventListener('focusin', () => {
        if (!description.classList.contains('is-collapsed')) return;
        expanded = true;
        updatePreview();
    });
    window.addEventListener('resize', updatePreview, { passive: true });
    window.addEventListener('load', updatePreview, { once: true });
    document.fonts?.ready.then(updatePreview);
    updatePreview();
});
