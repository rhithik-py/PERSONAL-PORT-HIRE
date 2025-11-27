/* script.js — Premium Portfolio — Glass White
   Vanilla JS, modular, accessible, performant.
   Implements: navigation toggle, scroll-spy, lazy reveal, sticky header,
   read-more toggle, contact form handling (simulated), data injection (skills/projects),
   and utility helpers.

   Drop this file in the site root as /script.js and it will wire the HTML created earlier.
*/

(() => {
  'use strict';

  /* ----------------------------
     Configuration & sample data
     ----------------------------*/
  const CFG = {
    WHATSAPP_NUMBER: '+917907614861', // replace at build-time or via env
    WHATSAPP_PREFILL: "Hi, I'm RHITHIK. I found your portfolio and would like to discuss a project.",
    COPY_EMAIL: 'rhithikc@gmail.com',
    ANIMATE_IN_CLASS: 'animate-in',
    SECTION_ANIM_THRESHOLD: 0.12,
    STICKY_HEADER_SCROLL: 50,
    SKILLS_SAMPLE: [
      { name: 'HTML', level: 'Expert', years: 8 },
      { name: 'CSS', level: 'Expert', years: 8 },
      { name: 'JavaScript', level: 'Advanced', years: 7 },
      { name: 'React', level: 'Advanced', years: 5 },
      { name: 'Tailwind', level: 'Advanced', years: 3 },
      { name: 'Framer Motion', level: 'Intermediate', years: 2 }
    ],
    PROJECTS_SAMPLE: [
      { id: 'p1', title: 'Booking Dashboard', excerpt: 'Reduced load time by 35%.', tech: ['React','Tailwind'], liveUrl:'#', repoUrl:'#', featured:true },
      { id: 'p2', title: 'E-commerce Landing', excerpt: 'High-converting landing page.', tech: ['HTML','CSS','JS'], liveUrl:'#', repoUrl:'#' },
      { id: 'p3', title: 'Design System', excerpt: 'Reusable component library.', tech: ['React','Storybook'], liveUrl:'#', repoUrl:'#' },
      { id: 'p4', title: 'Grably', excerpt: 'Affiliate dealer.', tech: ['Instagram','Facebook'], liveUrl:'https://www.instagram.com/grably_com/',  featured:true }
    ]
  };

  /* ----------------------------
     Utility helpers
     ----------------------------*/
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));

  function qsWithin(root, sel){ return root.querySelector(sel); }

  function setAttr(el, name, value){ if (el) el.setAttribute(name, value); }
  function removeAttr(el, name){ if (el) el.removeAttribute(name); }

  function urlEncodeWhatsApp(number, text){
    const n = String(number).replace(/\s+/g,'').replace(/^\+/, '');
    return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
  }

  /* debounce utility */
  function debounce(fn, wait = 100){
    let t; return (...args)=>{ clearTimeout(t); t = setTimeout(()=>fn.apply(this,args), wait); };
  }

  /* ----------------------------
     Module: Navigation & Accessibility
     ----------------------------*/
  function initNavigation(){
    const hamburger = $('#hamburger');
    const mobileMenu = $('#mobile-menu');
    const body = document.body;
    if (!hamburger || !mobileMenu) return;

    function openMenu(){
      hamburger.classList.add('is-active');
      setAttr(hamburger, 'aria-expanded', 'true');
      mobileMenu.classList.add('open');
      mobileMenu.setAttribute('aria-hidden', 'false');
      body.classList.add('no-scroll');
      // trap focus could be added here for full accessibility
    }
    function closeMenu(){
      hamburger.classList.remove('is-active');
      setAttr(hamburger, 'aria-expanded', 'false');
      mobileMenu.classList.remove('open');
      mobileMenu.setAttribute('aria-hidden', 'true');
      body.classList.remove('no-scroll');
    }

    hamburger.addEventListener('click', () => {
      const expanded = hamburger.getAttribute('aria-expanded') === 'true';
      if (expanded) closeMenu(); else openMenu();
    });

    // Close when a link inside mobile menu is clicked
    mobileMenu.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      // allow external links to behave normally
      if (a.getAttribute('href') && a.getAttribute('href').startsWith('#')){
        closeMenu();
      }
    });

    // Close on Escape key when open
    document.addEventListener('keydown', (e)=>{
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) closeMenu();
    });

    // Wire WhatsApp header/hero/floating links with prefill if placeholders found
    const waLinks = $$('#whatsapp-header, #whatsapp-hero, #whatsapp-cta, #floating-whatsapp');
    waLinks.forEach(a => {
      try{
        const href = a.getAttribute('href') || '';
        if (href.includes('E164_NUMBER')){
          a.href = urlEncodeWhatsApp(CFG.WHATSAPP_NUMBER, CFG.WHATSAPP_PREFILL);
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
      }catch(err){console.warn('wa link error',err)}
    });
  }

  /* ----------------------------
     Module: Scroll Spy & Lazy Reveal
     ----------------------------*/
  function initScrollSpyAndReveal(){
    const sections = $$('main > section[id]');
    const navLinks = $$('#primary-nav a[data-nav]');
    const header = document.querySelector('.nav-glass');

    // IntersectionObserver for reveal animations and active section
    const ioOptions = { root: null, rootMargin: '0px', threshold: CFG.SECTION_ANIM_THRESHOLD };
    const visibleSections = new Set();

    const io = new IntersectionObserver((entries)=>{
      entries.forEach(entry => {
        const id = entry.target.id;
        if (entry.isIntersecting){
          entry.target.classList.add(CFG.ANIMATE_IN_CLASS);
          visibleSections.add(id);
        } else {
          visibleSections.delete(id);
        }
      });

      // determine the most visible section to highlight nav
      if (visibleSections.size){
        // choose the section nearest to top among visible
        const candidates = Array.from(visibleSections).map(id => document.getElementById(id));
        candidates.sort((a,b)=>a.getBoundingClientRect().top - b.getBoundingClientRect().top);
        const active = candidates[0];
        if (active){
          navLinks.forEach(a=>a.classList.toggle('active', a.getAttribute('href') === `#${active.id}`));
        }
      }
    }, ioOptions);

    sections.forEach(s => io.observe(s));

    // Sticky header threshold
    const onScroll = debounce(()=>{
      const scrolled = window.scrollY > CFG.STICKY_HEADER_SCROLL;
      if (header) header.classList.toggle('scrolled', scrolled);
    }, 50);
    window.addEventListener('scroll', onScroll, { passive:true });

    // Also update active state on load
    window.addEventListener('load', ()=>{
      // force check
      sections.forEach(s=>{ const rect = s.getBoundingClientRect(); if (rect.top < window.innerHeight && rect.bottom > 0) s.classList.add(CFG.ANIMATE_IN_CLASS); });
      onScroll();
    });

    // Smooth scroll for nav links
    navLinks.forEach(a=>{
      a.addEventListener('click', (e)=>{
        const href = a.getAttribute('href');
        if (!href || !href.startsWith('#')) return;
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // update focus for accessibility
        setTimeout(()=>{ target.setAttribute('tabindex','-1'); target.focus({preventScroll:true}); target.removeAttribute('tabindex'); }, 600);
      });
    });
  }

  /* ----------------------------
     Module: Read More Toggle
     ----------------------------*/
  function initReadMore(){
    const btn = $('#read-more-btn');
    const more = $('#bio-more');
    if (!btn || !more) return;
    btn.addEventListener('click', ()=>{
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      if (expanded){
        more.hidden = true; btn.setAttribute('aria-expanded','false'); btn.textContent = 'Read more';
      } else {
        more.hidden = false; btn.setAttribute('aria-expanded','true'); btn.textContent = 'Read less';
      }
    });
  }

  /* ----------------------------
     Module: Contact Form Handling
     ----------------------------*/
  function initContactForm(){
    const form = $('#contact-form');
    if (!form) return;
    const status = $('#form-status');
    const honeypot = form.querySelector('.honeypot');
    const submitBtn = form.querySelector('[type="submit"]');
    const copyBtn = $('#contact-email-copy');

    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      if (honeypot && honeypot.value){
        // bot detected
        return;
      }

      // basic validation
      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const message = form.message.value.trim();
      if (!name || !email || !message){
        status.textContent = 'Please complete all required fields.';
        status.style.color = 'crimson';
        return;
      }

      // disable UI & show processing
      submitBtn.disabled = true;
      const prevText = submitBtn.textContent;
      submitBtn.textContent = 'Sending…';
      status.textContent = 'Sending message…';

      try{
        // Simulate network delay for demo. Replace with actual EmailJS/fetch integration.
        await new Promise(res => setTimeout(res, 900));
        // success
        form.reset();
        status.textContent = 'Message sent! I will reply soon.';
        status.style.color = '';
      } catch(err){
        console.error(err);
        status.textContent = 'Failed to send message — please try WhatsApp.';
        status.style.color = 'crimson';
      } finally{
        submitBtn.disabled = false;
        submitBtn.textContent = prevText;
      }
    });

    // Copy email button
    if (copyBtn){
      copyBtn.addEventListener('click', async ()=>{
        try{
          await navigator.clipboard.writeText(CFG.COPY_EMAIL);
          const old = copyBtn.textContent;
          copyBtn.textContent = 'Copied!';
          setTimeout(()=>copyBtn.textContent = old, 1400);
        }catch(err){
          console.warn('Clipboard failed', err);
        }
      });
    }
  }

  /* ----------------------------
     Module: Data Loading (skills & projects)
     ----------------------------*/
  function loadData(containerId, data){
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    const frag = document.createDocumentFragment();
    data.forEach(item => {
      const card = document.createElement('div');
      card.className = 'glass-card skill-card';
      card.innerHTML = `<h4>${escapeHtml(item.name)}</h4><div class="skill-meta">${escapeHtml(item.level)} · ${escapeHtml(String(item.years))} yrs</div>`;
      frag.appendChild(card);
    });
    container.appendChild(frag);
  }

  function renderProjects(projects){
    const grid = $('#projects-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const frag = document.createDocumentFragment();
    projects.forEach(p => {
      const art = document.createElement('article');
      art.className = 'glass-card project-card';
      // store tech as data attribute for filtering
      art.dataset.tech = (p.tech || []).join(',').toLowerCase();
      art.innerHTML = `
        <h3>${escapeHtml(p.title)}</h3>
        <p class="excerpt">${escapeHtml(p.excerpt || '')}</p>
        <div class="meta">${(p.tech||[]).map(t=>`<span class="badge">${escapeHtml(t)}</span>`).join(' ')}</div>
        <div class="project-actions"><a class="btn btn-outline" href="${escapeHtml(p.liveUrl||'#')}">Live</a><a class="btn btn-ghost" href="${escapeHtml(p.repoUrl||'#')}">Repo</a></div>
      `;
      frag.appendChild(art);
    });
    grid.appendChild(frag);
  }

  function initProjectFilter(){
    const filter = $('#filter-tech');
    const projects = CFG.PROJECTS_SAMPLE;
    // populate filter options from projects tech
    const techSet = new Set();
    projects.forEach(p => (p.tech||[]).forEach(t=>techSet.add(t)));
    techSet.forEach(t=>{
      const opt = document.createElement('option'); opt.value = t.toLowerCase(); opt.textContent = t; filter.appendChild(opt);
    });

    // render projects initially
    renderProjects(projects);

    filter.addEventListener('change', ()=>{
      const val = filter.value; // 'all' or tech
      const cards = $$('#projects-grid .project-card');
      cards.forEach(card => {
        const techs = (card.dataset.tech || '').split(',').map(s=>s.trim()).filter(Boolean);
        const show = (val === 'all') || techs.includes(val);
        card.style.display = show ? '' : 'none';
      });
    });
  }

  /* ----------------------------
     Module: Misc / Initialization
     ----------------------------*/
  function setCopyrightYear(){
    const el = $('#year'); if (el) el.textContent = new Date().getFullYear();
  }

  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  /* Entry point */
  document.addEventListener('DOMContentLoaded', ()=>{
    initNavigation();
    initScrollSpyAndReveal();
    initReadMore();
    initContactForm();
    setCopyrightYear();
    loadData('skills-grid', CFG.SKILLS_SAMPLE);
    initProjectFilter();

    // Add reduced-motion class if user prefers
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      document.documentElement.classList.add('reduced-motion');
    }

    // Add no-backdrop if backdrop-filter unsupported to allow CSS fallback
    const supportsBackdrop = CSS.supports('backdrop-filter','blur(2px)') || CSS.supports('-webkit-backdrop-filter','blur(2px)');
    if (!supportsBackdrop) document.body.classList.add('no-backdrop');
  });

})();
