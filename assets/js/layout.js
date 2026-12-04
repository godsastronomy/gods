/*
 * GODS shared layout loader
 * GitHub Pages is static: it does not include HTML partials automatically.
 * This script fetches header.html and footer.html, then loads site.js.
 * The main site.js MUST run after the shared elements have been inserted:
 * it initializes the mobile menu, active-year footer, and GitHub link.
 *
 * Use Phoenix Code Live Preview (http://localhost/...) rather than opening
 * an HTML file directly with file://, where fetch() is often blocked.
 */
(() => {
  'use strict';

  // Resolve paths from this script, not from the page URL. Works under
  // GitHub Pages project sites such as /gods/ and on local preview servers.
  const siteRoot = new URL('../../', document.currentScript.src);
  const localFile = (path) => new URL(path, siteRoot);

  async function insertSharedHTML(elementId, filename) {
    const target = document.getElementById(elementId);
    if (!target) {
      throw new Error(`Missing placeholder: #${elementId}`);
    }

    const response = await fetch(localFile(`components/${filename}`));
    if (!response.ok) {
      throw new Error(`Could not load ${filename} (HTTP ${response.status})`);
    }

    // Resolve relative paths to the site root, even on nested pages such as /wps/.
    // This preserves one editable shared header/footer for the entire site.
    const fragment = document.createElement('template');
    fragment.innerHTML = await response.text();
    fragment.content.querySelectorAll('[href], [src]').forEach((element) => {
      for (const attribute of ['href', 'src']) {
        const value = element.getAttribute(attribute);
        if (!value || /^(?:#|[a-z][a-z0-9+.-]*:|\/\/|\/)/i.test(value)) continue;
        element.setAttribute(attribute, localFile(value).pathname + localFile(value).search + localFile(value).hash);
      }
    });
    target.before(fragment.content);
    target.remove();
  }

  function highlightCurrentPage() {
    // / and /index.html are equivalent, as are /wps/ and /wps/index.html.
    const normalized = (pathname) => pathname.replace(/\/index\.html$/, '/');
    const currentPath = normalized(window.location.pathname);

    document.querySelectorAll('#primary-nav a').forEach((link) => {
      const destination = new URL(link.href, siteRoot);
      if (normalized(destination.pathname) === currentPath) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  async function initializeLayout() {
    const parts = await Promise.allSettled([
      insertSharedHTML('site-header-placeholder', 'header.html'),
      insertSharedHTML('site-footer-placeholder', 'footer.html')
    ]);

    parts.forEach((part) => {
      if (part.status === 'rejected') {
        console.error('GODS shared layout:', part.reason);
      }
    });

    highlightCurrentPage();

    // site.js must execute after the shared header and footer exist.
    const siteScript = document.createElement('script');
    siteScript.src = localFile('assets/js/site.js').href;
    document.body.appendChild(siteScript);
  }

  // "defer" means the page has already been parsed when we reach here.
  initializeLayout();
})();
