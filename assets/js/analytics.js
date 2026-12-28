/* Portfolio analytics: opt-in only. No visitor tracking before consent. */
(() => {
    'use strict';
    const measurementId = 'G-S4G8XVEPR5';
    const preferenceKey = 'portfolio_analytics_v1';
    const panel = document.getElementById('analytics-consent');
    const settings = document.getElementById('analytics-settings');
    const disableKey = 'ga-disable-' + measurementId;
    let preference = null;
    let started = false;
    let observer;
    const seen = new Set();

    try { preference = localStorage.getItem(preferenceKey); } catch (_) {}
    if (!panel || !settings) return;
    window[disableKey] = true;

    const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
    const granted = {...denied, analytics_storage:'granted'};
    const save = value => {
        preference = value;
        try { localStorage.setItem(preferenceKey, value); } catch (_) {}
    };
    const projectName = element => element?.closest('.project-row')?.querySelector('h3')?.textContent.trim();
    const track = (name, params = {}) => {
        if (preference !== 'granted' || !started || window[disableKey]) return;
        window.gtag('event', name, params);
    };

    const observeProjects = () => {
        if (!('IntersectionObserver' in window)) return;
        observer?.disconnect();
        observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting || entry.intersectionRatio < .5 || seen.has(entry.target)) continue;
                const project = projectName(entry.target);
                if (project) {
                    seen.add(entry.target);
                    track('project_view', {project_name:project});
                }
                observer.unobserve(entry.target);
            }
        }, {threshold:.5});
        document.querySelectorAll('.project-heading h3').forEach(heading => {
            if (!seen.has(heading)) observer.observe(heading);
        });
    };

    const start = () => {
        if (started) return;
        started = true;
        window[disableKey] = false;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function(){window.dataLayer.push(arguments);};
        window.gtag('consent','default', denied);
        window.gtag('consent','update', granted);
        window.gtag('js',new Date());
        // Avoid sending arbitrary query strings, fragments or full referrer paths.
        let referrer = '';
        try { if (document.referrer) referrer = new URL(document.referrer).origin + '/'; } catch (_) {}
        window.gtag('config', measurementId, {
            allow_google_signals:false,
            allow_ad_personalization_signals:false,
            page_location:location.origin + location.pathname,
            page_referrer:referrer
        });
        const tag = document.createElement('script');
        tag.async = true;
        tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
        document.head.appendChild(tag);
        observeProjects();
    };

    const removeAnalyticsCookies = () => {
        const paths = new Set(['/', location.pathname.replace(/[^/]*$/,'')]);
        for (const cookie of document.cookie.split(';')) {
            const name = cookie.split('=')[0].trim();
            if (!/^_ga(?:_|$)/.test(name)) continue;
            for (const path of paths) {
                document.cookie = name + '=; Max-Age=0; path=' + path;
                document.cookie = name + '=; Max-Age=0; path=' + path + '; domain=' + location.hostname;
            }
        }
    };

    const hide = () => { panel.hidden = true; settings.setAttribute('aria-expanded','false'); };
    const show = () => { panel.hidden = false; settings.setAttribute('aria-expanded','true'); };
    settings.hidden = false;
    settings.addEventListener('click', () => {
        if (panel.hidden) { show(); panel.querySelector('[data-analytics-choice="denied"]').focus(); }
        else hide();
    });
    panel.querySelectorAll('[data-analytics-choice]').forEach(button => {
        button.addEventListener('click', () => {
            const value = button.dataset.analyticsChoice;
            save(value);
            if (value === 'granted') {
                start();
                hide();
            } else {
                window[disableKey] = true;
                observer?.disconnect();
                removeAnalyticsCookies();
                hide();
                if (started) location.reload();
            }
        });
    });

    // Track only known categories, not raw contact URLs, email addresses or phone numbers.
    document.addEventListener('click', event => {
        const link = event.target.closest?.('a');
        if (!link) return;
        if (link.matches('[data-cv-download]')) {
            track('cv_download', {document_type:'cv'});
        } else if (link.matches('.report-download')) {
            const project = projectName(link);
            if (project) track('report_download', {project_name:project});
        } else if (link.matches('.contact__social')) {
            const method = (link.getAttribute('aria-label') || '').toLowerCase();
            if (['email','phone','linkedin','github'].includes(method)) {
                track('contact_click', {contact_method:method, placement:link.closest('.hero')?'hero':'contact'});
            }
        }
    });
    document.addEventListener('portfolio:gallery', event => {
        const project = projectName(event.target);
        const {interaction, slide} = event.detail || {};
        if (project && ['slide','enlarge'].includes(interaction) && Number.isInteger(slide)) {
            track('gallery_interaction', {project_name:project, interaction_type:interaction, slide_number:slide});
        }
    });

    if (preference === 'granted') start();
    else if (preference !== 'denied') show();
})();
