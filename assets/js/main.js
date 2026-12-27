/* Mobile navigation */
const toggle = document.getElementById('nav-toggle');
const menu = document.getElementById('nav-menu');

if (toggle && menu) {
    toggle.addEventListener('click', () => {
        const isOpen = menu.classList.toggle('show');
        toggle.setAttribute('aria-expanded', String(isOpen));
        toggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
        toggle.innerHTML = isOpen ? '<i class="bx bx-x"></i>' : '<i class="bx bx-menu"></i>';
    });

    document.querySelectorAll('.nav__link').forEach(link => {
        link.addEventListener('click', () => {
            menu.classList.remove('show');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-label', 'Open navigation');
            toggle.innerHTML = '<i class="bx bx-menu"></i>';
        });
    });
}

/* Highlight the current section in the navigation */
const sections = document.querySelectorAll('main section[id]');
const navLinks = document.querySelectorAll('.nav__link');

const updateActiveLink = () => {
    let current = 'home';
    sections.forEach(section => {
        if (window.scrollY >= section.offsetTop - 150) current = section.id;
    });
    navLinks.forEach(link => {
        link.classList.toggle('active-link', link.getAttribute('href') === '#' + current);
    });
};
window.addEventListener('scroll', updateActiveLink, { passive: true });
updateActiveLink();

/* Header border and current year */
const header = document.querySelector('.l-header');
window.addEventListener('scroll', () => {
    if (header) header.style.borderBottomColor = window.scrollY > 20 ? 'rgba(190,211,230,.13)' : 'transparent';
}, { passive: true });
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

/* Respect reduced-motion preferences */
if (window.ScrollReveal && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const sr = ScrollReveal({ origin: 'bottom', distance: '24px', duration: 850, delay: 100, interval: 100 });
    sr.reveal('.home__content, .hero-panel, .section-heading, .about__copy, .about__facts, .project-card, .timeline__item, .skill-group, .contact__inner');
}
