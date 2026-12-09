/**
 * Dr. Öğr. Üyesi Sevgi KANSIZ — Çok Sayfalı Akademik Web & Profesyonel Blog Uygulama Mantığı
 */

(function () {
  "use strict";

  const DATA = window.SITE_DATA;
  if (!DATA) return;

  const PAGE_LABELS = {
    "index.html": "Ana Sayfa Yükleniyor...",
    "hakkimda.html": "Akademik Özgeçmiş Yükleniyor...",
    "kose-yazilari.html": "Köşe Yazıları & Bilim Blogu Yükleniyor...",
    "tezler-projeler.html": "Tezler, Projeler & Dersler Yükleniyor...",
    "makaleler.html": "Makaleler & Yayın Arşivi Yükleniyor...",
    "iletisim.html": "İletişim & Ballıca Kampüsü Yükleniyor..."
  };

  // Uygulama Durumu
  const state = {
    theme: localStorage.getItem("sk_theme") || "light",
    blogCategory: "Tümü",
    blogSearch: "",
    pubYear: "Tümü",
    pubType: "Tümü",
    pubSearch: "",
    activePostId: null,
    readerFontSize: 1.06
  };

  // DOM Yardımcıları
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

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
      showToast("Kopyalama desteklenmiyor; metni manuel seçebilirsiniz.");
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

    const hidePreloader = () => {
      preloader.classList.add("is-hidden");
    };

    // Sayfa açılışında kısa ve akıcı bir kapanış
    setTimeout(hidePreloader, 240);

    // Tarayıcı geri/ileri önbelleğinden dönüşlerde preloader'ın açık kalmasını önle
    window.addEventListener("pageshow", () => {
      hidePreloader();
    });

    // İç sayfalar arası geçişte preloader'ı tetikle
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

      const currentFile = window.location.pathname.split("/").pop() || "index.html";
      if (targetFile === currentFile && !rawHref.includes("?")) {
        return;
      }

      e.preventDefault();
      if (statusEl) {
        statusEl.textContent = PAGE_LABELS[targetFile] || "Sayfa Yükleniyor...";
      }
      preloader.classList.remove("is-hidden");

      setTimeout(() => {
        window.location.href = rawHref;
      }, 320);
    });
  }

  // ------------------------------------------------------------------------
  // 2. Tema Sistemi (Açık / Gece / Sepya)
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
        const labels = { light: "Açık Akademik", dark: "Karanlık Laboratuvar", sepia: "Sepya Okuma" };
        showToast(`${labels[btn.dataset.themeTarget] || ""} teması etkinleştirildi.`);
      });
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

    // Bulunulan sayfaya göre aktif menü bağlantısını işaretle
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
    const duration = 1200;
    const start = performance.now();
    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * target);
      el.textContent = current.toLocaleString("tr-TR") + (suffix || "");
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
        el.textContent = Number(el.dataset.counter).toLocaleString("tr-TR") + (el.dataset.suffix || "");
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
              <div class="metric-card__label">${escapeHTML(m.label)}</div>
              <div class="metric-card__sub">${escapeHTML(m.sub)}</div>
            </div>
          </article>
        `
        )
        .join("");
    }

    const specHost = $("#specialties-list");
    if (specHost) {
      specHost.innerHTML = DATA.specialties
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
            <span class="physics-ribbon__name">${escapeHTML(item.name)}</span>
          </div>
        `
        )
        .join("");
    }
  }

  // ------------------------------------------------------------------------
  // 6. Ana Sayfa Özet Kartları (Son Köşe Yazıları & Seçilmiş Yayınlar)
  // ------------------------------------------------------------------------
  function renderBlogCardHTML(post) {
    return `
      <div class="blog-card-wrapper">
        <article class="blog-card">
          <div class="blog-card__meta-row">
            <span class="badge badge--teal">${escapeHTML(post.category)}</span>
            <span>${escapeHTML(post.date)} • ${escapeHTML(post.readTime)}</span>
          </div>
          <h3 class="blog-card__title font-serif">${escapeHTML(post.title)}</h3>
          <p class="blog-card__excerpt">${escapeHTML(post.excerpt)}</p>
          <div class="blog-card__footer">
            <div class="flex-wrap">
              ${post.tags
                .slice(0, 2)
                .map((t) => `<span class="badge badge--neutral">${escapeHTML(t)}</span>`)
                .join("")}
            </div>
            <button type="button" class="btn btn--ghost btn--sm" data-open-post="${post.id}">
              Yazıyı Oku →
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
                <span class="badge badge--teal">${escapeHTML(pub.type)}</span>
                <span class="badge badge--amber">${escapeHTML(pub.topic)}</span>
              </div>
              <h3 class="pub-title">${escapeHTML(pub.title)}</h3>
              <div class="pub-authors">${highlightAuthor(pub.authors)}</div>
              <div class="pub-journal">${escapeHTML(pub.journal)}</div>
            </div>
            <div class="pub-actions">
              <button type="button" class="btn btn--secondary btn--sm" data-toggle-abs="${pub.id}">Özet</button>
              <button type="button" class="btn btn--ghost btn--sm" data-copy-apa="${pub.id}">APA Kopyala</button>
              <button type="button" class="btn btn--ghost btn--sm" data-copy-bib="${pub.id}">BibTeX</button>
            </div>
          </div>
          <div class="pub-abstract hidden" id="abs-${pub.id}">
            <strong>Çalışma Özeti:</strong> ${escapeHTML(pub.abstract)}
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
      const qOk =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }

  function renderBlogSection() {
    const featuredHost = $("#featured-post-host");
    const gridHost = $("#blog-grid");
    const categoryHost = $("#blog-categories");
    const countLabel = $("#blog-count");

    if (categoryHost && !categoryHost.dataset.ready) {
      const cats = ["Tümü", ...new Set(DATA.blogPosts.map((p) => p.category))];
      categoryHost.innerHTML = cats
        .map(
          (cat) => `
          <button type="button" class="filter-pill ${cat === state.blogCategory ? "is-active" : ""}" data-blog-cat="${escapeHTML(cat)}">
            ${escapeHTML(cat)}
          </button>
        `
        )
        .join("");
      categoryHost.dataset.ready = "true";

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

    const featured = DATA.blogPosts.find((p) => p.featured) || DATA.blogPosts[0];
    const isDefaultView = state.blogCategory === "Tümü" && !state.blogSearch.trim();

    if (featuredHost && featured) {
      featuredHost.classList.toggle("hidden", !isDefaultView);
      if (isDefaultView) {
        featuredHost.innerHTML = `
          <article class="featured-post">
            <div>
              <div class="flex-wrap">
                <span class="badge badge--amber">Öne Çıkan Köşe Yazısı</span>
                <span class="badge badge--teal">${escapeHTML(featured.category)}</span>
              </div>
              <h3 class="font-serif" style="font-size: var(--text-2xl); margin-block: 0.75rem;">
                ${escapeHTML(featured.title)}
              </h3>
              <p style="margin-bottom: 1rem;">${escapeHTML(featured.excerpt)}</p>
              <div class="flex-wrap" style="align-items: center; justify-content: space-between; margin-top: 1.25rem;">
                <span style="font-size: var(--text-xs); color: var(--text-muted);">
                  ${escapeHTML(featured.date)} • ${escapeHTML(featured.readTime)}
                </span>
                <button type="button" class="btn btn--primary" data-open-post="${featured.id}">
                  Tam Metni Oku →
                </button>
              </div>
            </div>
            <div class="featured-post__visual">
              <div style="color: var(--brand-teal); font-weight: 700;">KRİSTALOGRAFİ REFERANS DENKLEMİ</div>
              <div class="formula-box">${escapeHTML(featured.formula)}</div>
              <div class="flex-wrap">
                ${featured.tags.map((t) => `<span class="badge badge--neutral">#${escapeHTML(t)}</span>`).join("")}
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
      countLabel.textContent = `${allMatches.length} köşe yazısı listeleniyor`;
    }

    if (gridHost) {
      if (!allMatches.length) {
        gridHost.innerHTML = `
          <div class="card" style="grid-column: 1 / -1; text-align: center;">
            <p>Aradığınız kritere uygun köşe yazısı bulunamadı. Filtreleri sıfırlamayı deneyebilirsiniz.</p>
          </div>
        `;
        return;
      }

      gridHost.innerHTML = gridPosts.map(renderBlogCardHTML).join("");
    }
  }

  // Okuyucu Modalı Yönetimi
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
    if (categoryBadge) categoryBadge.textContent = post.category;
    if (metaInfo) metaInfo.textContent = `${post.date} • ${post.readTime}`;

    contentHost.innerHTML = `
      <article class="reader-article">
        <div class="author-mini">
          <div class="author-mini__avatar">
            <span>SK</span>
            <img src="${escapeHTML(DATA.profile.photoUrl)}" alt="Dr. Öğr. Üyesi Sevgi KANSIZ" loading="lazy" onerror="this.style.display='none'" />
          </div>
          <div>
            <div style="font-weight: 700; color: var(--text-primary); font-size: var(--text-sm);">Dr. Öğr. Üyesi Sevgi KANSIZ</div>
            <div style="font-size: var(--text-xs); color: var(--text-muted);">Samsun Üniversitesi • Temel Bilimler Bölümü</div>
          </div>
        </div>
        <h2 class="reader-article__title font-serif">${escapeHTML(post.title)}</h2>
        ${post.content}
        <div class="flex-wrap mt-lg">
          ${post.tags.map((t) => `<span class="badge badge--teal">#${escapeHTML(t)}</span>`).join("")}
        </div>
      </article>
    `;

    const idx = DATA.blogPosts.findIndex((p) => p.id === postId);
    if (prevBtn) {
      const prevPost = DATA.blogPosts[(idx - 1 + DATA.blogPosts.length) % DATA.blogPosts.length];
      prevBtn.dataset.targetPost = prevPost.id;
      prevBtn.textContent = `← ${prevPost.title.slice(0, 26)}...`;
    }
    if (nextBtn) {
      const nextPost = DATA.blogPosts[(idx + 1) % DATA.blogPosts.length];
      nextBtn.dataset.targetPost = nextPost.id;
      nextBtn.textContent = `${nextPost.title.slice(0, 26)}... →`;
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
        const text = `${post.title} — Dr. Öğr. Üyesi Sevgi KANSIZ (Samsun Üniversitesi)`;
        copyText(text, "Yazı başlığı ve yazar bilgisi panoya kopyalandı.");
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
            <div class="timeline-item__period">${escapeHTML(item.period)}</div>
            <h3 class="timeline-item__role">${escapeHTML(item.role)}</h3>
            <div class="timeline-item__org">${escapeHTML(item.org)}</div>
            <p style="font-size: var(--text-sm);">${escapeHTML(item.desc)}</p>
          </article>
        `
        )
        .join("");
    }

    const thesesHost = $("#theses-grid");
    if (thesesHost) {
      thesesHost.innerHTML = DATA.theses
        .map(
          (t) => `
          <article class="card thesis-card ${t.id === "phd-thesis" ? "thesis-card--phd" : ""}">
            <div>
              <div class="flex-wrap" style="justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
                <span class="badge ${t.id === "phd-thesis" ? "badge--amber" : "badge--teal"}">${escapeHTML(t.level)}</span>
                <span class="pub-year-badge">${escapeHTML(t.year)}</span>
              </div>
              <h3 class="font-serif" style="font-size: var(--text-xl); margin-bottom: 0.5rem;">
                “${escapeHTML(t.title)}”
              </h3>
              <p style="font-size: var(--text-xs); color: var(--brand-teal); font-weight: 600; margin-bottom: 0.85rem;">
                ${escapeHTML(t.institution)} • Danışman / Birim: ${escapeHTML(t.advisor)}
              </p>
              <p style="font-size: var(--text-sm); margin-bottom: 1rem;">${escapeHTML(t.summary)}</p>
              <ul style="display: grid; gap: 0.4rem; margin-bottom: 1rem;">
                ${t.findings
                  .map(
                    (f) => `<li style="font-size: var(--text-xs); color: var(--text-secondary);">✦ ${escapeHTML(f)}</li>`
                  )
                  .join("")}
              </ul>
            </div>
            <div class="flex-wrap">
              ${t.keywords.map((k) => `<span class="badge badge--neutral">${escapeHTML(k)}</span>`).join("")}
            </div>
          </article>
        `
        )
        .join("");
    }

    const projectsHost = $("#projects-grid");
    if (projectsHost) {
      projectsHost.innerHTML = DATA.projects
        .map(
          (pr) => `
          <article class="card">
            <div class="flex-wrap" style="justify-content: space-between; margin-bottom: 0.65rem;">
              <span class="badge badge--teal">${escapeHTML(pr.type)}</span>
              <span class="badge badge--amber">${escapeHTML(pr.status)}</span>
            </div>
            <h3 class="font-serif" style="font-size: 1.25rem; margin-bottom: 0.5rem;">${escapeHTML(pr.title)}</h3>
            <p style="font-size: var(--text-xs); font-weight: 600; color: var(--text-primary); margin-bottom: 0.25rem;">
              ${escapeHTML(pr.role)}
            </p>
            <p style="font-size: var(--text-xs); color: var(--text-muted); margin-bottom: 0.75rem;">
              ${escapeHTML(pr.team)}
            </p>
            <p style="font-size: var(--text-sm);">${escapeHTML(pr.desc)}</p>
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
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.authors.toLowerCase().includes(q) ||
        p.journal.toLowerCase().includes(q) ||
        p.abstract.toLowerCase().includes(q);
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
            ${yr}
          </button>
        `
        )
        .join("");
      yearFilterHost.dataset.ready = "true";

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

    if (typeFilterSelect && !typeFilterSelect.dataset.ready) {
      typeFilterSelect.dataset.ready = "true";
      typeFilterSelect.addEventListener("change", (e) => {
        state.pubType = e.target.value;
        renderPublications();
      });
    }

    const filtered = getFilteredPublications();
    if (countHost) {
      countHost.textContent = `${filtered.length} seçilmiş yayın gösteriliyor (Toplam AVESİS kaydı: 149+)`;
    }

    if (!listHost) return;

    if (!filtered.length) {
      listHost.innerHTML = `
        <div class="card" style="text-align: center;">
          <p>Seçilen yıl veya arama kriteriyle eşleşen yayın bulunamadı.</p>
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

    // Sayfa genelindeki yayın aksiyonlarını (Özet, APA, BibTeX) yakala — Ana sayfa dahil
    document.addEventListener("click", (e) => {
      const absBtn = e.target.closest("[data-toggle-abs]");
      if (absBtn) {
        const absEl = $(`#abs-${absBtn.dataset.toggleAbs}`);
        if (absEl) {
          const isHidden = absEl.classList.toggle("hidden");
          absBtn.textContent = isHidden ? "Özet" : "Özeti Gizle";
        }
        return;
      }

      const apaBtn = e.target.closest("[data-copy-apa]");
      if (apaBtn) {
        const pub = DATA.publications.find((p) => p.id === apaBtn.dataset.copyApa);
        if (pub) {
          copyText(pub.apa, "APA 7. baskı kaynakça metni panoya kopyalandı.");
        }
        return;
      }

      const bibBtn = e.target.closest("[data-copy-bib]");
      if (bibBtn) {
        const pub = DATA.publications.find((p) => p.id === bibBtn.dataset.copyBib);
        if (pub) {
          copyText(buildBibtex(pub), "BibTeX kaydı panoya kopyalandı.");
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
              <span style="font-size: var(--text-xs); color: var(--text-muted);">${escapeHTML(c.level)}</span>
            </div>
            <h3 class="font-serif" style="font-size: 1.25rem;">${escapeHTML(c.name)}</h3>
            <p style="font-size: var(--text-sm);">${escapeHTML(c.desc)}</p>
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
        copyText(DATA.profile.email, `E-posta kopyalandı: ${DATA.profile.email}`);
      });
    }

    const contactForm = $("#contact-form");
    if (contactForm) {
      contactForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const senderName = $("#sender-name")?.value.trim() || "Ziyaretçi";
        const subject = $("#sender-subject")?.value.trim() || "Akademik İletişim";
        showToast(`Teşekkürler ${senderName}. "${subject}" konulu mesajınız hazırlandı.`);
        contactForm.reset();
      });
    }
  }

  // ------------------------------------------------------------------------
  // Başlatma
  // ------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    initPreloader();
    initTheme();
    initScrollAndNav();
    renderMetricsAndSpecialties();
    renderHomeHighlights();
    renderBlogSection();
    initBlogEvents();
    renderTimelineThesesProjects();
    renderPublications();
    initPublicationsEvents();
    renderCourses();
    initContactAndPrint();
    initRevealObservers();
  });
})();
