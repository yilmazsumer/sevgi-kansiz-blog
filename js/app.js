/**
 * Dr. Öğr. Üyesi Sevgi KANSIZ — Çok Sayfalı & Çift Dilli (TR/EN) Akademik Web Uygulaması
 */

(function () {
  "use strict";

  const DATA = window.SITE_DATA;
  const I18N = window.I18N;
  if (!DATA || !I18N) return;

  // Uygulama Durumu
  const state = {
    lang: localStorage.getItem("sk_lang") || "tr",
    theme: localStorage.getItem("sk_theme") || "light",
    blogCategory: "Tümü",
    blogSearch: "",
    pubYear: "Tümü",
    pubType: "Tümü",
    pubSearch: "",
    activePostId: null,
    readerFontSize: 1.06
  };

  // DOM & Çeviri Yardımcıları
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  function t(key) {
    const dict = I18N[state.lang] || I18N.tr;
    return dict[key] ?? I18N.tr[key] ?? key;
  }

  function pick(obj, field) {
    if (!obj) return "";
    if (state.lang === "en" && obj[`${field}En`] !== undefined) {
      return obj[`${field}En`];
    }
    return obj[field];
  }

  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2800);
  }

  function copyText(text, successMessage) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(successMessage))
        .catch(() => fallbackCopy(text, successMessage));
      return;
    }
    fallbackCopy(text, successMessage);
  }

  function fallbackCopy(text, successMessage) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      showToast(successMessage);
    } catch (_) {
      showToast("Kopyalama desteklenmiyor.");
    }
    document.body.removeChild(area);
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function highlightAuthor(authorsText) {
    return escapeHTML(authorsText).replace(
      /(S\.?\s*Kans[ıi]z|Sevgi\s*Kans[ıi]z)/gi,
      "<mark>$1</mark>"
    );
  }

  function buildBibtex(pub) {
    const firstAuthor = pub.authors.split(",")[0].trim().replace(/[^a-zA-Z]/g, "");
    const key = `${firstAuthor || "Kansiz"}${pub.year}_${pub.id.replace(/[^a-zA-Z0-9]/g, "")}`;
    const entryType = pub.type.includes("Bildiri") ? "inproceedings" : "article";
    const venueField = pub.type.includes("Bildiri") ? "booktitle" : "journal";
    return `@${entryType}{${key},\n  author = {${pub.authors}},\n  title = {${pub.title}},\n  ${venueField} = {${pub.journal}},\n  year = {${pub.year}}\n}`;
  }

  // ------------------------------------------------------------------------
  // 1. Fizik Temalı Sayfa Geçiş Preloader'ı
  // ------------------------------------------------------------------------
  function initPreloader() {
    const preloader = $("#page-preloader");
    const statusEl = $("#preloader-status");
    if (!preloader) return;

    const currentFile = window.location.pathname.split("/").pop() || "index.html";
    const dict = I18N[state.lang] || I18N.tr;
    if (statusEl && dict.preloader) {
      statusEl.textContent = dict.preloader[currentFile] || dict.preloader.default;
    }

    const hidePreloader = () => {
      preloader.classList.add("is-hidden");
    };

    setTimeout(hidePreloader, 240);

    window.addEventListener("pageshow", () => {
      hidePreloader();
    });

    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[href]");
      if (!link) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.target === "_blank" || link.hasAttribute("download")) return;

      const rawHref = link.getAttribute("href") || "";
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("http://") ||
        rawHref.startsWith("https://")
      ) {
        return;
      }

      const targetFile = rawHref.split("#")[0].split("?")[0].split("/").pop();
      if (!targetFile || !targetFile.endsWith(".html")) return;

      const activeFile = window.location.pathname.split("/").pop() || "index.html";
      if (targetFile === activeFile && !rawHref.includes("?")) {
        return;
      }

      e.preventDefault();
      const activeDict = I18N[state.lang] || I18N.tr;
      if (statusEl && activeDict.preloader) {
        statusEl.textContent = activeDict.preloader[targetFile] || activeDict.preloader.default;
      }
      preloader.classList.remove("is-hidden");

      setTimeout(() => {
        window.location.href = rawHref;
      }, 320);
    });
  }

  // ------------------------------------------------------------------------
  // 2. Tema & Dil Seçici (TR / EN)
  // ------------------------------------------------------------------------
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("sk_theme", theme);
    $$(".theme-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.themeTarget === theme));
    });
  }

  function initTheme() {
    applyTheme(state.theme);
    $$(".theme-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.themeTarget);
        const label = t(`theme.${btn.dataset.themeTarget}`);
        showToast(state.lang === "en" ? `${label} theme activated.` : `${label} teması etkinleştirildi.`);
      });
    });
  }

  function applyLanguage(lang, notify = false) {
    state.lang = lang === "en" ? "en" : "tr";
    localStorage.setItem("sk_lang", state.lang);
    document.documentElement.lang = state.lang;

    $$(".lang-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.langTarget === state.lang));
    });

    // Sayfa <title> güncelleme
    const currentFile = window.location.pathname.split("/").pop() || "index.html";
    const titles = I18N[state.lang]?.pageTitles;
    if (titles && titles[currentFile]) {
      document.title = titles[currentFile];
    }

    // Statik metinler & HTML içerikleri & placeholder'lar
    $$("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    $$("[data-i18n-html]").forEach((el) => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    $$("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
    });

    // Dinamik bölümleri yeniden render et
    renderMetricsAndSpecialties();
    renderHomeHighlights();

    const blogCatHost = $("#blog-categories");
    if (blogCatHost) delete blogCatHost.dataset.ready;
    renderBlogSection();

    renderTimelineThesesProjects();

    const pubYearHost = $("#pub-year-filters");
    if (pubYearHost) delete pubYearHost.dataset.ready;
    renderPublications();

    renderCourses();

    if (state.activePostId) {
      openPostModal(state.activePostId);
    }

    if (notify) {
      showToast(t("toast.langSwitched"));
    }
  }

  function initLanguage() {
    applyLanguage(state.lang, false);
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".lang-btn[data-lang-target]");
      if (!btn) return;
      if (btn.dataset.langTarget === state.lang) return;
      applyLanguage(btn.dataset.langTarget, true);
    });
  }

  // ------------------------------------------------------------------------
  // 3. Çok Sayfalı Navigasyon, Okuma İlerleme Çubuğu & Mobil Menü
  // ------------------------------------------------------------------------
  function initScrollAndNav() {
    const header = $("#site-header");
    const progressBar = $("#reading-progress-bar");
    const mobileBtn = $("#mobile-menu-btn");
    const mobileDrawer = $("#mobile-nav-drawer");

    function onScroll() {
      const scrollY = window.scrollY;
      if (header) {
        header.classList.toggle("is-scrolled", scrollY > 24);
      }
      if (progressBar) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
        progressBar.style.width = `${pct.toFixed(1)}%`;
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const currentFile = window.location.pathname.split("/").pop() || "index.html";
    $$(".nav-links .nav-link, .mobile-nav-drawer .nav-link").forEach((link) => {
      const hrefFile = (link.getAttribute("href") || "").split("#")[0].split("/").pop();
      const isActive = hrefFile === currentFile;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    if (mobileBtn && mobileDrawer) {
      mobileBtn.addEventListener("click", () => {
        const isOpen = mobileDrawer.classList.toggle("is-open");
        mobileBtn.setAttribute("aria-expanded", String(isOpen));
      });

      $$("a", mobileDrawer).forEach((link) => {
        link.addEventListener("click", () => {
          mobileDrawer.classList.remove("is-open");
          mobileBtn.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  // ------------------------------------------------------------------------
  // 4. Scroll Reveal & Animasyonlu Metrik Sayaçları
  // ------------------------------------------------------------------------
  function animateCounter(el, target, suffix) {
    const duration = 1100;
    const start = performance.now();
    const locale = state.lang === "en" ? "en-US" : "tr-TR";
    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * target);
      el.textContent = current.toLocaleString(locale) + (suffix || "");
      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  }

  function initRevealObservers() {
    const revealEls = $$("[data-reveal]");
    const counterEls = $$("[data-counter]");

    if (!("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      counterEls.forEach((el) => {
        el.textContent = Number(el.dataset.counter).toLocaleString(state.lang === "en" ? "en-US" : "tr-TR") + (el.dataset.suffix || "");
      });
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry, idx) => {
          if (entry.isIntersecting) {
            entry.target.style.setProperty("--reveal-delay", `${Math.min(idx, 4) * 55}ms`);
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));

    const counterObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const target = Number(entry.target.dataset.counter || 0);
            const suffix = entry.target.dataset.suffix || "";
            animateCounter(entry.target, target, suffix);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );
    counterEls.forEach((el) => counterObserver.observe(el));
  }

  // ------------------------------------------------------------------------
  // 5. Bento Metrikleri, Uzmanlık Alanları & Fizik Şeridi
  // ------------------------------------------------------------------------
  function renderMetricsAndSpecialties() {
    const metricsHost = $("#metrics-grid");
    if (metricsHost) {
      metricsHost.innerHTML = DATA.metrics
        .map(
          (m) => `
          <article class="card metric-card">
            <span class="metric-card__value" data-counter="${m.value}" data-suffix="${m.suffix}">${m.value}${m.suffix}</span>
            <div>
              <div class="metric-card__label">${escapeHTML(pick(m, "label"))}</div>
              <div class="metric-card__sub">${escapeHTML(pick(m, "sub"))}</div>
            </div>
          </article>
        `
        )
        .join("");
    }

    const specHost = $("#specialties-list");
    if (specHost) {
      const specs = state.lang === "en" && DATA.specialtiesEn ? DATA.specialtiesEn : DATA.specialties;
      specHost.innerHTML = specs
        .map((sp) => `<span class="badge badge--teal">${escapeHTML(sp)}</span>`)
        .join("");
    }

    const ribbonHost = $("#physics-ribbon");
    if (ribbonHost && DATA.physicsHighlights) {
      ribbonHost.innerHTML = DATA.physicsHighlights
        .map(
          (item) => `
          <div class="physics-ribbon__item">
            <span class="physics-ribbon__eq">${escapeHTML(item.eq)}</span>
            <span class="physics-ribbon__name">${escapeHTML(pick(item, "name"))}</span>
          </div>
        `
        )
        .join("");
    }
  }

  // ------------------------------------------------------------------------
  // 6. Ana Sayfa & Blog Kartı Şablonları
  // ------------------------------------------------------------------------
  function renderBlogCardHTML(post) {
    return `
      <div class="blog-card-wrapper">
        <article class="blog-card">
          <div class="blog-card__meta-row">
            <span class="badge badge--teal">${escapeHTML(pick(post, "category"))}</span>
            <span>${escapeHTML(pick(post, "date"))} • ${escapeHTML(pick(post, "readTime"))}</span>
          </div>
          <h3 class="blog-card__title font-serif">${escapeHTML(pick(post, "title"))}</h3>
          <p class="blog-card__excerpt">${escapeHTML(pick(post, "excerpt"))}</p>
          <div class="blog-card__footer">
            <div class="flex-wrap">
              ${(state.lang === "en" && post.tagsEn ? post.tagsEn : post.tags)
                .slice(0, 2)
                .map((tag) => `<span class="badge badge--neutral">${escapeHTML(tag)}</span>`)
                .join("")}
            </div>
            <button type="button" class="btn btn--ghost btn--sm" data-open-post="${post.id}">
              ${escapeHTML(t("blog.readShort"))}
            </button>
          </div>
        </article>
      </div>
    `;
  }

  function renderPublicationCardHTML(pub) {
    return `
      <div class="pub-item-container">
        <article class="pub-card">
          <div class="pub-card__header">
            <div>
              <span class="pub-year-badge">${pub.year}</span>
            </div>
            <div>
              <div class="flex-wrap" style="margin-bottom: 0.35rem;">
                <span class="badge badge--teal">${escapeHTML(pick(pub, "type"))}</span>
                <span class="badge badge--amber">${escapeHTML(pick(pub, "topic"))}</span>
              </div>
              <h3 class="pub-title">${escapeHTML(pub.title)}</h3>
              <div class="pub-authors">${highlightAuthor(pub.authors)}</div>
              <div class="pub-journal">${escapeHTML(pub.journal)}</div>
            </div>
            <div class="pub-actions">
              <button type="button" class="btn btn--secondary btn--sm" data-toggle-abs="${pub.id}">${escapeHTML(t("pubs.abstractBtn"))}</button>
              <button type="button" class="btn btn--ghost btn--sm" data-copy-apa="${pub.id}">${escapeHTML(t("pubs.copyApa"))}</button>
              <button type="button" class="btn btn--ghost btn--sm" data-copy-bib="${pub.id}">BibTeX</button>
            </div>
          </div>
          <div class="pub-abstract hidden" id="abs-${pub.id}">
            <strong>${escapeHTML(t("pubs.abstractPrefix"))}</strong> ${escapeHTML(pick(pub, "abstract"))}
          </div>
        </article>
      </div>
    `;
  }

  function renderHomeHighlights() {
    const homePostsHost = $("#home-latest-posts");
    if (homePostsHost) {
      homePostsHost.innerHTML = DATA.blogPosts.slice(0, 3).map(renderBlogCardHTML).join("");
    }
  }

  // ------------------------------------------------------------------------
  // 7. Köşe Yazıları Sayfası Render, Filtreleme & Okuyucu Modalı
  // ------------------------------------------------------------------------
  function getFilteredPosts() {
    const q = state.blogSearch.trim().toLowerCase();
    return DATA.blogPosts.filter((post) => {
      const catOk = state.blogCategory === "Tümü" || post.category === state.blogCategory;
      const titleText = pick(post, "title").toLowerCase();
      const excerptText = pick(post, "excerpt").toLowerCase();
      const tagsList = state.lang === "en" && post.tagsEn ? post.tagsEn : post.tags;
      const qOk =
        !q ||
        titleText.includes(q) ||
        excerptText.includes(q) ||
        tagsList.some((tag) => tag.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }

  function renderBlogSection() {
    const featuredHost = $("#featured-post-host");
    const gridHost = $("#blog-grid");
    const categoryHost = $("#blog-categories");
    const countLabel = $("#blog-count");

    if (categoryHost && !categoryHost.dataset.ready) {
      const rawCats = ["Tümü", ...new Set(DATA.blogPosts.map((p) => p.category))];
      categoryHost.innerHTML = rawCats
        .map((cat) => {
          let label = cat;
          if (cat === "Tümü") {
            label = t("allLabel");
          } else if (state.lang === "en") {
            const match = DATA.blogPosts.find((p) => p.category === cat);
            if (match && match.categoryEn) label = match.categoryEn;
          }
          return `
            <button type="button" class="filter-pill ${cat === state.blogCategory ? "is-active" : ""}" data-blog-cat="${escapeHTML(cat)}">
              ${escapeHTML(label)}
            </button>
          `;
        })
        .join("");
      categoryHost.dataset.ready = "true";

      if (!categoryHost.dataset.bound) {
        categoryHost.dataset.bound = "true";
        categoryHost.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-blog-cat]");
          if (!btn) return;
          state.blogCategory = btn.dataset.blogCat;
          $$("[data-blog-cat]", categoryHost).forEach((b) =>
            b.classList.toggle("is-active", b.dataset.blogCat === state.blogCategory)
          );
          renderBlogSection();
        });
      }
    }

    const featured = DATA.blogPosts.find((p) => p.featured) || DATA.blogPosts[0];
    const isDefaultView = state.blogCategory === "Tümü" && !state.blogSearch.trim();

    if (featuredHost && featured) {
      featuredHost.classList.toggle("hidden", !isDefaultView);
      if (isDefaultView) {
        const fTags = state.lang === "en" && featured.tagsEn ? featured.tagsEn : featured.tags;
        featuredHost.innerHTML = `
          <article class="featured-post">
            <div>
              <div class="flex-wrap">
                <span class="badge badge--amber">${escapeHTML(t("blog.featuredBadge"))}</span>
                <span class="badge badge--teal">${escapeHTML(pick(featured, "category"))}</span>
              </div>
              <h3 class="font-serif" style="font-size: var(--text-2xl); margin-block: 0.75rem;">
                ${escapeHTML(pick(featured, "title"))}
              </h3>
              <p style="margin-bottom: 1rem;">${escapeHTML(pick(featured, "excerpt"))}</p>
              <div class="flex-wrap" style="align-items: center; justify-content: space-between; margin-top: 1.25rem;">
                <span style="font-size: var(--text-xs); color: var(--text-muted);">
                  ${escapeHTML(pick(featured, "date"))} • ${escapeHTML(pick(featured, "readTime"))}
                </span>
                <button type="button" class="btn btn--primary" data-open-post="${featured.id}">
                  ${escapeHTML(t("blog.readFull"))}
                </button>
              </div>
            </div>
            <div class="featured-post__visual">
              <div style="color: var(--brand-teal); font-weight: 700;">${escapeHTML(t("blog.formulaLabel"))}</div>
              <div class="formula-box">${escapeHTML(featured.formula)}</div>
              <div class="flex-wrap">
                ${fTags.map((tag) => `<span class="badge badge--neutral">#${escapeHTML(tag)}</span>`).join("")}
              </div>
            </div>
          </article>
        `;
      }
    }

    const allMatches = getFilteredPosts();
    const gridPosts = isDefaultView && featured
      ? allMatches.filter((p) => p.id !== featured.id)
      : allMatches;

    if (countLabel) {
      countLabel.textContent = `${allMatches.length} ${t("blog.countSuffix")}`;
    }

    if (gridHost) {
      if (!allMatches.length) {
        gridHost.innerHTML = `
          <div class="card" style="grid-column: 1 / -1; text-align: center;">
            <p>${escapeHTML(t("blog.empty"))}</p>
          </div>
        `;
        return;
      }

      gridHost.innerHTML = gridPosts.map(renderBlogCardHTML).join("");
    }
  }

  function openPostModal(postId) {
    const post = DATA.blogPosts.find((p) => p.id === postId);
    const backdrop = $("#reader-modal-backdrop");
    const contentHost = $("#reader-modal-content");
    const categoryBadge = $("#reader-modal-category");
    const metaInfo = $("#reader-modal-meta");
    const prevBtn = $("#reader-prev-btn");
    const nextBtn = $("#reader-next-btn");

    if (!post || !backdrop || !contentHost) return;

    state.activePostId = postId;
    if (categoryBadge) categoryBadge.textContent = pick(post, "category");
    if (metaInfo) metaInfo.textContent = `${pick(post, "date")} • ${pick(post, "readTime")}`;

    const tags = state.lang === "en" && post.tagsEn ? post.tagsEn : post.tags;
    contentHost.innerHTML = `
      <article class="reader-article">
        <div class="author-mini">
          <div class="author-mini__avatar">
            <span>SK</span>
            <img src="${escapeHTML(DATA.profile.photoUrl)}" alt="${escapeHTML(t("brand.name"))}" loading="lazy" onerror="this.style.display='none'" />
          </div>
          <div>
            <div style="font-weight: 700; color: var(--text-primary); font-size: var(--text-sm);">${escapeHTML(t("brand.name"))}</div>
            <div style="font-size: var(--text-xs); color: var(--text-muted);">${escapeHTML(t("reader.dept"))}</div>
          </div>
        </div>
        <h2 class="reader-article__title font-serif">${escapeHTML(pick(post, "title"))}</h2>
        ${pick(post, "content")}
        <div class="flex-wrap mt-lg">
          ${tags.map((tag) => `<span class="badge badge--teal">#${escapeHTML(tag)}</span>`).join("")}
        </div>
      </article>
    `;

    const idx = DATA.blogPosts.findIndex((p) => p.id === postId);
    if (prevBtn) {
      const prevPost = DATA.blogPosts[(idx - 1 + DATA.blogPosts.length) % DATA.blogPosts.length];
      prevBtn.dataset.targetPost = prevPost.id;
      prevBtn.textContent = `← ${pick(prevPost, "title").slice(0, 26)}...`;
    }
    if (nextBtn) {
      const nextPost = DATA.blogPosts[(idx + 1) % DATA.blogPosts.length];
      nextBtn.dataset.targetPost = nextPost.id;
      nextBtn.textContent = `${pick(nextPost, "title").slice(0, 26)}... →`;
    }

    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const modalBody = $("#reader-modal-body");
    if (modalBody) modalBody.scrollTop = 0;
  }

  function closePostModal() {
    const backdrop = $("#reader-modal-backdrop");
    if (!backdrop) return;
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    state.activePostId = null;
  }

  function initBlogEvents() {
    const searchInput = $("#blog-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.blogSearch = e.target.value;
        renderBlogSection();
      });
    }

    document.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-post]");
      if (openBtn) {
        openPostModal(openBtn.dataset.openPost);
      }
    });

    const backdrop = $("#reader-modal-backdrop");
    const closeBtn = $("#reader-close-btn");
    const fontInc = $("#reader-font-inc");
    const fontDec = $("#reader-font-dec");
    const modalBody = $("#reader-modal-body");
    const prevBtn = $("#reader-prev-btn");
    const nextBtn = $("#reader-next-btn");
    const shareBtn = $("#reader-share-btn");

    if (closeBtn) closeBtn.addEventListener("click", closePostModal);
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closePostModal();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.activePostId) closePostModal();
    });

    if (fontInc && modalBody) {
      fontInc.addEventListener("click", () => {
        state.readerFontSize = Math.min(1.36, +(state.readerFontSize + 0.08).toFixed(2));
        modalBody.style.setProperty("--reader-font-size", `${state.readerFontSize}rem`);
      });
    }
    if (fontDec && modalBody) {
      fontDec.addEventListener("click", () => {
        state.readerFontSize = Math.max(0.9, +(state.readerFontSize - 0.08).toFixed(2));
        modalBody.style.setProperty("--reader-font-size", `${state.readerFontSize}rem`);
      });
    }
    if (prevBtn) prevBtn.addEventListener("click", () => openPostModal(prevBtn.dataset.targetPost));
    if (nextBtn) nextBtn.addEventListener("click", () => openPostModal(nextBtn.dataset.targetPost));
    if (shareBtn) {
      shareBtn.addEventListener("click", () => {
        const post = DATA.blogPosts.find((p) => p.id === state.activePostId);
        if (!post) return;
        const text = `${pick(post, "title")} — ${t("brand.name")}`;
        copyText(text, t("toast.postCopied"));
      });
    }
  }

  // ------------------------------------------------------------------------
  // 8. Akademik Geçmiş, Tezler & Projeler Render
  // ------------------------------------------------------------------------
  function renderTimelineThesesProjects() {
    const timelineHost = $("#academic-timeline");
    if (timelineHost) {
      timelineHost.innerHTML = DATA.timeline
        .map(
          (item) => `
          <article class="timeline-item">
            <div class="timeline-item__period">${escapeHTML(pick(item, "period"))}</div>
            <h3 class="timeline-item__role">${escapeHTML(pick(item, "role"))}</h3>
            <div class="timeline-item__org">${escapeHTML(pick(item, "org"))}</div>
            <p style="font-size: var(--text-sm);">${escapeHTML(pick(item, "desc"))}</p>
          </article>
        `
        )
        .join("");
    }

    const thesesHost = $("#theses-grid");
    if (thesesHost) {
      thesesHost.innerHTML = DATA.theses
        .map((th) => {
          const findings = state.lang === "en" && th.findingsEn ? th.findingsEn : th.findings;
          const keywords = state.lang === "en" && th.keywordsEn ? th.keywordsEn : th.keywords;
          return `
          <article class="card thesis-card ${th.id === "phd-thesis" ? "thesis-card--phd" : ""}">
            <div>
              <div class="flex-wrap" style="justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                <span class="badge ${th.id === "phd-thesis" ? "badge--amber" : "badge--teal"}">${escapeHTML(pick(th, "level"))}</span>
                <span class="pub-year-badge">${escapeHTML(th.year)}</span>
              </div>
              <h3 class="font-serif" style="font-size: var(--text-xl); margin-bottom: 0.5rem;">
                “${escapeHTML(pick(th, "title"))}”
              </h3>
              <p style="font-size: var(--text-xs); color: var(--brand-teal); font-weight: 600; margin-bottom: 0.85rem;">
                ${escapeHTML(pick(th, "institution"))} • ${escapeHTML(t("theses.advisorLabel"))} ${escapeHTML(pick(th, "advisor"))}
              </p>
              <p style="font-size: var(--text-sm); margin-bottom: 1rem;">${escapeHTML(pick(th, "summary"))}</p>
              <ul style="display: grid; gap: 0.4rem; margin-bottom: 1rem;">
                ${findings
                  .map(
                    (f) => `<li style="font-size: var(--text-xs); color: var(--text-secondary);">✦ ${escapeHTML(f)}</li>`
                  )
                  .join("")}
              </ul>
            </div>
            <div class="flex-wrap">
              ${keywords.map((k) => `<span class="badge badge--neutral">${escapeHTML(k)}</span>`).join("")}
            </div>
          </article>
        `;
        })
        .join("");
    }

    const projectsHost = $("#projects-grid");
    if (projectsHost) {
      projectsHost.innerHTML = DATA.projects
        .map(
          (pr) => `
          <article class="card">
            <div class="flex-wrap" style="justify-content: space-between; margin-bottom: 0.65rem;">
              <span class="badge badge--teal">${escapeHTML(pick(pr, "type"))}</span>
              <span class="badge badge--amber">${escapeHTML(pick(pr, "status"))}</span>
            </div>
            <h3 class="font-serif" style="font-size: 1.25rem; margin-bottom: 0.5rem;">${escapeHTML(pick(pr, "title"))}</h3>
            <p style="font-size: var(--text-xs); font-weight: 600; color: var(--text-primary); margin-bottom: 0.25rem;">
              ${escapeHTML(pick(pr, "role"))}
            </p>
            <p style="font-size: var(--text-xs); color: var(--text-muted); margin-bottom: 0.75rem;">
              ${escapeHTML(pick(pr, "team"))}
            </p>
            <p style="font-size: var(--text-sm);">${escapeHTML(pick(pr, "desc"))}</p>
          </article>
        `
        )
        .join("");
    }
  }

  // ------------------------------------------------------------------------
  // 9. Makaleler & Yayın Kütüphanesi (Arama, Filtreleme, APA & BibTeX Kopyala)
  // ------------------------------------------------------------------------
  function getFilteredPublications() {
    const q = state.pubSearch.trim().toLowerCase();
    return DATA.publications.filter((p) => {
      const yearOk = state.pubYear === "Tümü" || String(p.year) === String(state.pubYear);
      const typeOk =
        state.pubType === "Tümü" ||
        (state.pubType === "Makale" && p.type.includes("Makale")) ||
        (state.pubType === "Bildiri" && p.type.includes("Bildiri")) ||
        p.topic === state.pubType;
      const absText = pick(p, "abstract").toLowerCase();
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.authors.toLowerCase().includes(q) ||
        p.journal.toLowerCase().includes(q) ||
        absText.includes(q);
      return yearOk && typeOk && qOk;
    });
  }

  function renderPublications() {
    const yearFilterHost = $("#pub-year-filters");
    const typeFilterSelect = $("#pub-type-select");
    const listHost = $("#publications-list");
    const countHost = $("#pub-count");

    if (yearFilterHost && !yearFilterHost.dataset.ready) {
      const years = ["Tümü", ...new Set(DATA.publications.map((p) => String(p.year)))];
      yearFilterHost.innerHTML = years
        .map(
          (yr) => `
          <button type="button" class="filter-pill ${yr === state.pubYear ? "is-active" : ""}" data-pub-year="${yr}">
            ${yr === "Tümü" ? escapeHTML(t("allLabel")) : yr}
          </button>
        `
        )
        .join("");
      yearFilterHost.dataset.ready = "true";

      if (!yearFilterHost.dataset.bound) {
        yearFilterHost.dataset.bound = "true";
        yearFilterHost.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-pub-year]");
          if (!btn) return;
          state.pubYear = btn.dataset.pubYear;
          $$("[data-pub-year]", yearFilterHost).forEach((b) =>
            b.classList.toggle("is-active", b.dataset.pubYear === state.pubYear)
          );
          renderPublications();
        });
      }
    }

    if (typeFilterSelect && !typeFilterSelect.dataset.ready) {
      typeFilterSelect.dataset.ready = "true";
      typeFilterSelect.addEventListener("change", (e) => {
        state.pubType = e.target.value;
        renderPublications();
      });
    }

    const filtered = getFilteredPublications();
    if (countHost) {
      countHost.textContent =
        state.lang === "en"
          ? `${filtered.length} selected works shown (Total AVESİS: 149+)`
          : `${filtered.length} seçilmiş yayın gösteriliyor (Toplam AVESİS kaydı: 149+)`;
    }

    if (!listHost) return;

    if (!filtered.length) {
      listHost.innerHTML = `
        <div class="card" style="text-align: center;">
          <p>${escapeHTML(t("pubs.empty"))}</p>
        </div>
      `;
      return;
    }

    listHost.innerHTML = filtered.map(renderPublicationCardHTML).join("");
  }

  function initPublicationsEvents() {
    const searchInput = $("#pub-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        state.pubSearch = e.target.value;
        renderPublications();
      });
    }

    document.addEventListener("click", (e) => {
      const absBtn = e.target.closest("[data-toggle-abs]");
      if (absBtn) {
        const absEl = $(`#abs-${absBtn.dataset.toggleAbs}`);
        if (absEl) {
          const isHidden = absEl.classList.toggle("hidden");
          absBtn.textContent = isHidden ? t("pubs.abstractBtn") : t("pubs.hideAbstractBtn");
        }
        return;
      }

      const apaBtn = e.target.closest("[data-copy-apa]");
      if (apaBtn) {
        const pub = DATA.publications.find((p) => p.id === apaBtn.dataset.copyApa);
        if (pub) {
          copyText(pub.apa, t("toast.apaCopied"));
        }
        return;
      }

      const bibBtn = e.target.closest("[data-copy-bib]");
      if (bibBtn) {
        const pub = DATA.publications.find((p) => p.id === bibBtn.dataset.copyBib);
        if (pub) {
          copyText(buildBibtex(pub), t("toast.bibCopied"));
        }
      }
    });
  }

  // ------------------------------------------------------------------------
  // 10. Dersler + İletişim Formu + Yazdırma
  // ------------------------------------------------------------------------
  function renderCourses() {
    const coursesHost = $("#courses-grid");
    if (coursesHost) {
      coursesHost.innerHTML = DATA.courses
        .map(
          (c) => `
          <article class="card" style="display: flex; flex-direction: column; gap: 0.45rem;">
            <div class="flex-wrap" style="justify-content: space-between;">
              <span class="badge badge--teal font-mono">${escapeHTML(c.code)}</span>
              <span style="font-size: var(--text-xs); color: var(--text-muted);">${escapeHTML(pick(c, "level"))}</span>
            </div>
            <h3 class="font-serif" style="font-size: 1.25rem;">${escapeHTML(pick(c, "name"))}</h3>
            <p style="font-size: var(--text-sm);">${escapeHTML(pick(c, "desc"))}</p>
            ${c.formula ? `<div class="course-formula">${escapeHTML(c.formula)}</div>` : ""}
          </article>
        `
        )
        .join("");
    }
  }

  function initContactAndPrint() {
    const printBtn = $("#print-cv-btn");
    if (printBtn) {
      printBtn.addEventListener("click", () => {
        window.print();
      });
    }

    const copyEmailBtn = $("#copy-email-btn");
    if (copyEmailBtn) {
      copyEmailBtn.addEventListener("click", () => {
        copyText(DATA.profile.email, `${t("toast.emailCopied")} ${DATA.profile.email}`);
      });
    }

    const contactForm = $("#contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const senderName = $("#sender-name")?.value.trim() || (state.lang === "en" ? "Visitor" : "Ziyaretçi");
        const subjectEl = $("#sender-subject");
        const subject = subjectEl?.selectedOptions?.[0]?.textContent?.trim() || subjectEl?.value.trim() || "";
        const msg =
          state.lang === "en"
            ? `Thank you, ${senderName}. Your message regarding "${subject}" is ready.`
            : `Teşekkürler ${senderName}. "${subject}" konulu mesajınız hazırlandı.`;
        showToast(msg);
        contactForm.reset();
      });
    }
  }

  // ------------------------------------------------------------------------
  // Başlatma
  // ------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initLanguage();
    initPreloader();
    initScrollAndNav();
    initBlogEvents();
    initPublicationsEvents();
    initContactAndPrint();
    initRevealObservers();
  });
})();
