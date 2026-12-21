/**
 * Minimalist AI/ML Researcher Personal Website
 * Zero-build static site supporting:
 *   - data/profile.json        (personal details, links, bio, news)
 *   - research/*.md + index    (Current Research blog-style write-ups)
 *   - data/research.json       (Selected Research papers / preprints)
 *   - posts/*.md + index       (Recent Writing blog posts)
 * Empty sections are hidden automatically on both Home and Research pages.
 */

const state = {
  profile: null,
  researchNotes: [],
  papers: [],
  posts: [],
  activeTab: "home",
  activePostSlug: null,
  activeResearchSlug: null,
  researchFilter: "All",
  researchQuery: "",
  postTag: "All",
  postQuery: "",
  openAbstracts: new Set(),
};

const appRoot = document.getElementById("app-root");
const toastEl = document.getElementById("toast");
const themeToggleBtn = document.getElementById("theme-toggle");

/* --------------------------------------------------------------------------
   Utilities
   -------------------------------------------------------------------------- */
function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function copyText(text, successMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(successMsg),
      () => fallbackCopy(text, successMsg)
    );
  } else {
    fallbackCopy(text, successMsg);
  }
}

function fallbackCopy(text, successMsg) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    showToast(successMsg);
  } catch (_) {
    showToast("Could not copy automatically.");
  }
  document.body.removeChild(ta);
}

function getInitials(name = "") {
  const clean = name.replace(/[\[\]]/g, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "YN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function stripFrontmatter(md) {
  return md.replace(/^---\s*\n[\s\S]*?\n---\s*\n?/, "");
}

function renderMarkdownSafe(mdText) {
  const body = stripFrontmatter(mdText);
  if (window.marked && typeof window.marked.parse === "function") {
    return window.marked.parse(body);
  }
  return body
    .split(/\n\s*\n/)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("");
}

function renderMathIn(container) {
  if (typeof window.renderMathInElement === "function") {
    window.renderMathInElement(container, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
      ],
      throwOnError: false,
    });
  }
}

/* --------------------------------------------------------------------------
   Minimalist Theme Toggle (Button + "D" Keyboard Shortcut)
   -------------------------------------------------------------------------- */
function toggleTheme() {
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const next = isDark ? "light" : "dark";
  if (next === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  try {
    localStorage.setItem("site-theme", next);
  } catch (_) {}
}

function initThemeToggle() {
  themeToggleBtn.addEventListener("click", toggleTheme);
  document.addEventListener("keydown", (e) => {
    if (e.key === "d" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA") toggleTheme();
    }
  });
}

/* --------------------------------------------------------------------------
   SVG Icons
   -------------------------------------------------------------------------- */
const ICONS = {
  resume: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  linkedin: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`,
  github: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>`,
  scholar: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zm0 13.73L4.74 12.8 4 13.2V17c0 2.21 3.58 4 8 4s8-1.79 8-4v-3.8l-.74-.4L12 16.73z"/></svg>`,
  mail: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 7L2 7"/></svg>`,
};

/* --------------------------------------------------------------------------
   Card Renderers
   -------------------------------------------------------------------------- */
function buildResearchNoteChips(links = {}) {
  const chips = [];
  if (links.project) chips.push(`<a class="chip-btn" href="${escapeHtml(links.project)}" target="_blank" rel="noopener">Interactive Report ↗</a>`);
  if (links.code) chips.push(`<a class="chip-btn" href="${escapeHtml(links.code)}" target="_blank" rel="noopener">Code ↗</a>`);
  if (links.arxiv) chips.push(`<a class="chip-btn" href="${escapeHtml(links.arxiv)}" target="_blank" rel="noopener">arXiv ↗</a>`);
  if (links.pdf) chips.push(`<a class="chip-btn" href="${escapeHtml(links.pdf)}" target="_blank" rel="noopener">PDF ↗</a>`);
  return chips;
}

function renderResearchNoteCard(note) {
  const chips = buildResearchNoteChips(note.links);
  const isActive = (note.status || "").toLowerCase() === "active";

  return `
    <article class="card research-note-card" data-open-research="${escapeHtml(note.slug)}" tabindex="0" role="button">
      <div class="card-meta-row">
        <span class="badge">
          ${isActive ? '<span class="status-dot" aria-hidden="true"></span>' : ""}
          ${escapeHtml(note.status || "Active")}
        </span>
        <span>${escapeHtml(note.date)}</span>
        <span>·</span>
        <span>${escapeHtml(note.readTime || "3 min read")}</span>
        ${(note.tags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("")}
      </div>
      <h3 class="paper-title">${escapeHtml(note.title)}</h3>
      <p class="paper-tldr" ${chips.length ? "" : 'style="margin-bottom:0"'}>${escapeHtml(note.summary || "")}</p>
      ${chips.length ? `<div class="paper-actions">${chips.join("")}</div>` : ""}
    </article>
  `;
}

function renderPaperCard(paper) {
  const isOpen = state.openAbstracts.has(paper.id);
  const myName = (state.profile?.name || "").toLowerCase();
  const authorsHtml = (paper.authors || [])
    .map((author) => {
      const clean = author.replace(/\*$/, "").trim().toLowerCase();
      return clean === myName || author.includes("[Your Name]")
        ? `<span class="author-me">${escapeHtml(author)}</span>`
        : escapeHtml(author);
    })
    .join(", ");

  const links = paper.links || {};
  const actionChips = [];
  if (links.arxiv) actionChips.push(`<a class="chip-btn" href="${escapeHtml(links.arxiv)}" target="_blank" rel="noopener">arXiv ↗</a>`);
  if (links.pdf) actionChips.push(`<a class="chip-btn" href="${escapeHtml(links.pdf)}" target="_blank" rel="noopener">PDF ↗</a>`);
  if (links.code) actionChips.push(`<a class="chip-btn" href="${escapeHtml(links.code)}" target="_blank" rel="noopener">Code ↗</a>`);
  if (links.project) actionChips.push(`<a class="chip-btn" href="${escapeHtml(links.project)}" target="_blank" rel="noopener">Project ↗</a>`);
  if (paper.abstract) {
    actionChips.push(`<button class="chip-btn" type="button" data-toggle-abstract="${escapeHtml(paper.id)}">${isOpen ? "Hide Abstract" : "Abstract"}</button>`);
  }
  if (paper.bibtex) {
    actionChips.push(`<button class="chip-btn" type="button" data-copy-bib="${escapeHtml(paper.id)}">Copy BibTeX</button>`);
  }

  return `
    <article class="card">
      <div class="card-meta-row">
        <span class="badge">${escapeHtml(paper.status || "Paper")}</span>
        <span>${escapeHtml(paper.venue || "")}</span>
        <span>·</span>
        <span>${escapeHtml(paper.year || "")}</span>
        ${(paper.tags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("")}
      </div>
      <h3 class="paper-title">${escapeHtml(paper.title)}</h3>
      <p class="paper-authors">${authorsHtml}</p>
      ${paper.tldr ? `<p class="paper-tldr">${escapeHtml(paper.tldr)}</p>` : ""}
      <div class="paper-actions">${actionChips.join("")}</div>
      ${isOpen && paper.abstract ? `<div class="abstract-box">${escapeHtml(paper.abstract)}</div>` : ""}
    </article>
  `;
}

function renderPostCard(post) {
  return `
    <article class="card post-card" data-open-post="${escapeHtml(post.slug)}" tabindex="0" role="button">
      <div class="card-meta-row">
        <span>${escapeHtml(post.date)}</span>
        <span>·</span>
        <span>${escapeHtml(post.readTime || "3 min read")}</span>
        ${(post.tags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("")}
      </div>
      <h3 class="paper-title">${escapeHtml(post.title)}</h3>
      <p class="paper-tldr" style="margin-bottom:0">${escapeHtml(post.summary || "")}</p>
    </article>
  `;
}

/* --------------------------------------------------------------------------
   Views: Home, About, Research, Single Research Note, Posts, Single Post
   -------------------------------------------------------------------------- */
function renderHome() {
  const p = state.profile;
  const initials = getInitials(p.name);

  const featuredNotes = state.researchNotes.filter((item) => item.featured).slice(0, 2);
  const shownCurrentResearch = featuredNotes.length ? featuredNotes : state.researchNotes.slice(0, 2);

  const featuredPapers = state.papers.filter((item) => item.featured).slice(0, 2);
  const shownSelectedResearch = featuredPapers.length ? featuredPapers : state.papers.slice(0, 2);

  const recentWriting = state.posts.slice(0, 2);
  const newsItems = p.news || [];

  const newsSection = newsItems.length
    ? `
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">Recent Updates</h2>
        </div>
        <ul class="news-list">
          ${newsItems
            .map(
              (item) => `
            <li class="news-item">
              <span class="news-date">${escapeHtml(item.date)}</span>
              <span>
                ${item.tag ? `<span class="news-tag">${escapeHtml(item.tag)}</span>` : ""}
                ${escapeHtml(item.text)}
              </span>
            </li>`
            )
            .join("")}
        </ul>
      </section>`
    : "";

  const currentResearchSection = shownCurrentResearch.length
    ? `
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">Current Research</h2>
          <button class="section-link" type="button" data-nav="research">View all →</button>
        </div>
        <div class="card-stack">
          ${shownCurrentResearch.map(renderResearchNoteCard).join("")}
        </div>
      </section>`
    : "";

  const selectedResearchSection = shownSelectedResearch.length
    ? `
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">Selected Research</h2>
          <button class="section-link" type="button" data-nav="research">View all →</button>
        </div>
        <div class="card-stack">
          ${shownSelectedResearch.map(renderPaperCard).join("")}
        </div>
      </section>`
    : "";

  const recentWritingSection = recentWriting.length
    ? `
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">Recent Writing</h2>
          <button class="section-link" type="button" data-nav="posts">All posts →</button>
        </div>
        <div class="card-stack">
          ${recentWriting.map(renderPostCard).join("")}
        </div>
      </section>`
    : "";

  appRoot.innerHTML = `
    <div class="view-fade">
      <section class="hero">
        <div class="hero-text">
          <p class="hero-eyebrow">${escapeHtml(p.role)} · ${escapeHtml(p.affiliation)}</p>
          <h1 class="hero-name">${escapeHtml(p.name)}</h1>
          <p class="hero-tagline">${escapeHtml(p.tagline)}</p>
          <div class="action-row">
            <a class="btn btn-primary" href="${escapeHtml(p.links.resume)}" target="_blank" rel="noopener">
              ${ICONS.resume} Resume / CV
            </a>
            <a class="btn btn-linkedin" href="${escapeHtml(p.links.linkedin)}" target="_blank" rel="noopener">
              ${ICONS.linkedin} LinkedIn
            </a>
            <a class="btn btn-subtle" href="${escapeHtml(p.links.github)}" target="_blank" rel="noopener">
              ${ICONS.github} GitHub
            </a>
            <a class="btn btn-subtle" href="${escapeHtml(p.links.scholar)}" target="_blank" rel="noopener">
              ${ICONS.scholar} Scholar
            </a>
            <button class="btn btn-subtle" type="button" id="copy-email-btn">
              ${ICONS.mail} Email
            </button>
          </div>
        </div>
        <div class="avatar-wrap">
          <img
            class="avatar-img"
            src="${escapeHtml(p.avatar)}"
            alt="Portrait of ${escapeHtml(p.name)}"
            onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
          />
          <div class="avatar-fallback" style="display:none;">
            ${escapeHtml(initials)}
            <span>avatar.jpg</span>
          </div>
        </div>
      </section>

      ${newsSection}
      ${currentResearchSection}
      ${selectedResearchSection}
      ${recentWritingSection}
    </div>
  `;
}

function renderAbout() {
  const { about } = state.profile;
  appRoot.innerHTML = `
    <div class="view-fade">
      <section class="section">
        <div class="section-head">
          <h1 class="section-title" style="font-size:1.85rem;">About Me</h1>
        </div>
        <div class="prose">
          ${(about.bio || []).map((para) => `<p>${escapeHtml(para)}</p>`).join("")}
        </div>
      </section>

      ${
        (about.interests || []).length
          ? `<section class="section">
              <div class="section-head"><h2 class="section-title">Research Interests</h2></div>
              <div class="pill-grid">
                ${about.interests.map((item) => `<span class="interest-pill">${escapeHtml(item)}</span>`).join("")}
              </div>
            </section>`
          : ""
      }

      ${
        (about.education || []).length
          ? `<section class="section">
              <div class="section-head"><h2 class="section-title">Education</h2></div>
              <div class="timeline">
                ${about.education
                  .map(
                    (edu) => `
                  <div class="timeline-item">
                    <div class="timeline-head">
                      <span class="timeline-role">${escapeHtml(edu.degree)}</span>
                      <span class="timeline-period">${escapeHtml(edu.period)}</span>
                    </div>
                    <div class="timeline-org">${escapeHtml(edu.institution)}</div>
                    <p class="timeline-desc">${escapeHtml(edu.details)}</p>
                  </div>`
                  )
                  .join("")}
              </div>
            </section>`
          : ""
      }

      ${
        (about.experience || []).length
          ? `<section class="section">
              <div class="section-head"><h2 class="section-title">Research &amp; Experience</h2></div>
              <div class="timeline">
                ${about.experience
                  .map(
                    (exp) => `
                  <div class="timeline-item">
                    <div class="timeline-head">
                      <span class="timeline-role">${escapeHtml(exp.role)}</span>
                      <span class="timeline-period">${escapeHtml(exp.period)}</span>
                    </div>
                    <div class="timeline-org">${escapeHtml(exp.organization)}</div>
                    <p class="timeline-desc">${escapeHtml(exp.details)}</p>
                  </div>`
                  )
                  .join("")}
              </div>
            </section>`
          : ""
      }

      ${
        (about.awards || []).length
          ? `<section class="section">
              <div class="section-head"><h2 class="section-title">Selected Honors &amp; Awards</h2></div>
              <ul class="news-list">
                ${about.awards.map((award) => `<li style="color:var(--text-secondary);font-size:0.95rem;">${escapeHtml(award)}</li>`).join("")}
              </ul>
            </section>`
          : ""
      }
    </div>
  `;
}

function renderResearch() {
  const allStatuses = [
    "All",
    ...new Set([
      ...state.researchNotes.map((n) => n.status).filter(Boolean),
      ...state.papers.map((p) => p.status).filter(Boolean),
    ]),
  ];

  const q = state.researchQuery.trim().toLowerCase();

  const filteredNotes = state.researchNotes.filter((note) => {
    const matchStatus = state.researchFilter === "All" || note.status === state.researchFilter;
    const haystack = `${note.title} ${note.summary} ${(note.tags || []).join(" ")} ${note.status}`.toLowerCase();
    return matchStatus && (!q || haystack.includes(q));
  });

  const filteredPapers = state.papers.filter((paper) => {
    const matchStatus = state.researchFilter === "All" || paper.status === state.researchFilter;
    const haystack = `${paper.title} ${(paper.authors || []).join(" ")} ${(paper.tags || []).join(" ")} ${paper.venue}`.toLowerCase();
    return matchStatus && (!q || haystack.includes(q));
  });

  const totalItems = state.researchNotes.length + state.papers.length;
  const shownCount = filteredNotes.length + filteredPapers.length;

  const currentSectionHtml = filteredNotes.length
    ? `
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">Current Research</h2>
          <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);">${filteredNotes.length}</span>
        </div>
        <div class="card-stack">
          ${filteredNotes.map(renderResearchNoteCard).join("")}
        </div>
      </section>`
    : "";

  const selectedSectionHtml = filteredPapers.length
    ? `
      <section class="section">
        <div class="section-head">
          <h2 class="section-title">Selected Research</h2>
          <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);">${filteredPapers.length}</span>
        </div>
        <div class="card-stack">
          ${filteredPapers.map(renderPaperCard).join("")}
        </div>
      </section>`
    : "";

  appRoot.innerHTML = `
    <div class="view-fade">
      <div class="section-head" style="margin-bottom:18px;">
        <h1 class="section-title" style="font-size:1.85rem;">Research</h1>
        ${
          totalItems > 0
            ? `<span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);">${shownCount} item${shownCount === 1 ? "" : "s"}</span>`
            : ""
        }
      </div>

      ${
        totalItems > 0
          ? `<div class="toolbar">
              <div class="filter-pills">
                ${allStatuses
                  .map(
                    (s) =>
                      `<button class="filter-pill ${state.researchFilter === s ? "active" : ""}" type="button" data-research-filter="${escapeHtml(s)}">${escapeHtml(s)}</button>`
                  )
                  .join("")}
              </div>
              <input
                class="search-input"
                id="research-search"
                type="search"
                placeholder="Filter research or tags..."
                value="${escapeHtml(state.researchQuery)}"
              />
            </div>`
          : ""
      }

      ${currentSectionHtml}
      ${selectedSectionHtml}

      ${
        shownCount === 0
          ? `<p style="color:var(--text-muted);">${totalItems === 0 ? "No research items published yet." : "No matching research items found."}</p>`
          : ""
      }
    </div>
  `;
}

async function renderSingleResearchNote(slug) {
  const note = state.researchNotes.find((n) => n.slug === slug);
  if (!note) {
    renderResearch();
    return;
  }

  appRoot.innerHTML = `<p style="color:var(--text-muted);">Loading research note...</p>`;
  try {
    const res = await fetch(note.file);
    if (!res.ok) throw new Error("Failed to load Markdown file");
    const md = await res.text();
    const html = renderMarkdownSafe(md);
    const chips = buildResearchNoteChips(note.links);
    const isActive = (note.status || "").toLowerCase() === "active";

    appRoot.innerHTML = `
      <article class="view-fade">
        <button class="article-back" type="button" data-nav="research">← Back to Research</button>
        <header class="article-header">
          <div class="card-meta-row">
            <span class="badge">
              ${isActive ? '<span class="status-dot" aria-hidden="true"></span>' : ""}
              ${escapeHtml(note.status || "Active")}
            </span>
            <span>${escapeHtml(note.date)}</span>
            <span>·</span>
            <span>${escapeHtml(note.readTime || "")}</span>
            ${(note.tags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("")}
          </div>
          <h1 class="article-title">${escapeHtml(note.title)}</h1>
          ${chips.length ? `<div class="paper-actions" style="margin-top:14px;">${chips.join("")}</div>` : ""}
        </header>
        <div class="prose" id="research-prose">${html}</div>
      </article>
    `;
    renderMathIn(document.getElementById("research-prose"));
  } catch (_) {
    appRoot.innerHTML = `
      <div class="view-fade">
        <button class="article-back" type="button" data-nav="research">← Back to Research</button>
        <p style="color:var(--text-secondary);">Could not load <code>${escapeHtml(note.file)}</code>. If previewing locally, run <code>python3 -m http.server 8000</code>.</p>
      </div>
    `;
  }
}

function renderPostsList() {
  const tags = ["All", ...new Set(state.posts.flatMap((p) => p.tags || []))];
  const q = state.postQuery.trim().toLowerCase();
  const filtered = state.posts.filter((post) => {
    const matchTag = state.postTag === "All" || (post.tags || []).includes(state.postTag);
    const haystack = `${post.title} ${post.summary} ${(post.tags || []).join(" ")}`.toLowerCase();
    return matchTag && (!q || haystack.includes(q));
  });

  appRoot.innerHTML = `
    <div class="view-fade">
      <div class="section-head" style="margin-bottom:18px;">
        <h1 class="section-title" style="font-size:1.85rem;">Posts &amp; Notes</h1>
        <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted);">${filtered.length} post${filtered.length === 1 ? "" : "s"}</span>
      </div>

      ${
        state.posts.length > 0
          ? `<div class="toolbar">
              <div class="filter-pills">
                ${tags
                  .map(
                    (t) =>
                      `<button class="filter-pill ${state.postTag === t ? "active" : ""}" type="button" data-post-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`
                  )
                  .join("")}
              </div>
              <input
                class="search-input"
                id="post-search"
                type="search"
                placeholder="Search posts..."
                value="${escapeHtml(state.postQuery)}"
              />
            </div>`
          : ""
      }

      <div class="card-stack">
        ${filtered.length ? filtered.map(renderPostCard).join("") : `<p style="color:var(--text-muted);">${state.posts.length === 0 ? "No posts published yet." : "No matching posts found."}</p>`}
      </div>
    </div>
  `;
}

async function renderSinglePost(slug) {
  const post = state.posts.find((p) => p.slug === slug);
  if (!post) {
    renderPostsList();
    return;
  }

  appRoot.innerHTML = `<p style="color:var(--text-muted);">Loading post...</p>`;
  try {
    const res = await fetch(post.file);
    if (!res.ok) throw new Error("Failed to load Markdown file");
    const md = await res.text();
    const html = renderMarkdownSafe(md);

    appRoot.innerHTML = `
      <article class="view-fade">
        <button class="article-back" type="button" data-nav="posts">← Back to all posts</button>
        <header class="article-header">
          <div class="card-meta-row">
            <span>${escapeHtml(post.date)}</span>
            <span>·</span>
            <span>${escapeHtml(post.readTime || "")}</span>
            ${(post.tags || []).map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("")}
          </div>
          <h1 class="article-title">${escapeHtml(post.title)}</h1>
        </header>
        <div class="prose" id="post-prose">${html}</div>
      </article>
    `;
    renderMathIn(document.getElementById("post-prose"));
  } catch (_) {
    appRoot.innerHTML = `
      <div class="view-fade">
        <button class="article-back" type="button" data-nav="posts">← Back to all posts</button>
        <p style="color:var(--text-secondary);">Could not load <code>${escapeHtml(post.file)}</code>. If previewing locally, run <code>python3 -m http.server 8000</code>.</p>
      </div>
    `;
  }
}

/* --------------------------------------------------------------------------
   Router & Event Delegation
   -------------------------------------------------------------------------- */
function updateNavActive() {
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === state.activeTab);
  });
}

function renderCurrentRoute() {
  updateNavActive();
  if (state.activeTab === "home") renderHome();
  else if (state.activeTab === "about") renderAbout();
  else if (state.activeTab === "research") {
    if (state.activeResearchSlug) renderSingleResearchNote(state.activeResearchSlug);
    else renderResearch();
  } else if (state.activeTab === "posts") {
    if (state.activePostSlug) renderSinglePost(state.activePostSlug);
    else renderPostsList();
  }
}

function syncRouteFromHash() {
  const hash = (window.location.hash || "#home").replace(/^#/, "");
  if (hash.startsWith("research/")) {
    state.activeTab = "research";
    state.activeResearchSlug = decodeURIComponent(hash.slice(9));
    state.activePostSlug = null;
  } else if (hash.startsWith("post/")) {
    state.activeTab = "posts";
    state.activePostSlug = decodeURIComponent(hash.slice(5));
    state.activeResearchSlug = null;
  } else if (["home", "about", "research", "posts"].includes(hash)) {
    state.activeTab = hash;
    state.activePostSlug = null;
    state.activeResearchSlug = null;
  } else {
    state.activeTab = "home";
    state.activePostSlug = null;
    state.activeResearchSlug = null;
  }
  renderCurrentRoute();
}

function navigateTo(hash) {
  window.location.hash = hash;
}

function bindEvents() {
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(`#${btn.dataset.tab}`));
  });

  appRoot.addEventListener("click", (e) => {
    const navBtn = e.target.closest("[data-nav]");
    if (navBtn) {
      navigateTo(`#${navBtn.dataset.nav}`);
      return;
    }

    const emailBtn = e.target.closest("#copy-email-btn");
    if (emailBtn && state.profile?.email) {
      copyText(state.profile.email, `Copied ${state.profile.email}`);
      return;
    }

    const absBtn = e.target.closest("[data-toggle-abstract]");
    if (absBtn) {
      const id = absBtn.dataset.toggleAbstract;
      if (state.openAbstracts.has(id)) state.openAbstracts.delete(id);
      else state.openAbstracts.add(id);
      renderCurrentRoute();
      return;
    }

    const bibBtn = e.target.closest("[data-copy-bib]");
    if (bibBtn) {
      const paper = state.papers.find((p) => p.id === bibBtn.dataset.copyBib);
      if (paper?.bibtex) copyText(paper.bibtex, "BibTeX copied to clipboard");
      return;
    }

    const resFilter = e.target.closest("[data-research-filter]");
    if (resFilter) {
      state.researchFilter = resFilter.dataset.researchFilter;
      renderResearch();
      return;
    }

    const postTag = e.target.closest("[data-post-tag]");
    if (postTag) {
      state.postTag = postTag.dataset.postTag;
      renderPostsList();
      return;
    }

    const researchCard = e.target.closest("[data-open-research]");
    if (researchCard && !e.target.closest("a")) {
      navigateTo(`#research/${encodeURIComponent(researchCard.dataset.openResearch)}`);
      return;
    }

    const postCard = e.target.closest("[data-open-post]");
    if (postCard) {
      navigateTo(`#post/${encodeURIComponent(postCard.dataset.openPost)}`);
    }
  });

  appRoot.addEventListener("input", (e) => {
    if (e.target.id === "research-search") {
      state.researchQuery = e.target.value;
      renderResearch();
      const input = document.getElementById("research-search");
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    } else if (e.target.id === "post-search") {
      state.postQuery = e.target.value;
      renderPostsList();
      const input = document.getElementById("post-search");
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    }
  });

  window.addEventListener("hashchange", syncRouteFromHash);
}

/* --------------------------------------------------------------------------
   Bootstrap
   -------------------------------------------------------------------------- */
async function fetchJsonOrEmpty(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (_) {
    return [];
  }
}

async function init() {
  initThemeToggle();
  bindEvents();

  try {
    const profileRes = await fetch("data/profile.json");
    if (!profileRes.ok) throw new Error("Missing profile.json");
    state.profile = await profileRes.json();

    const [researchNotes, papers, posts] = await Promise.all([
      fetchJsonOrEmpty("research/index.json"),
      fetchJsonOrEmpty("data/research.json"),
      fetchJsonOrEmpty("posts/index.json"),
    ]);

    state.researchNotes = researchNotes;
    state.papers = papers;
    state.posts = posts;

    document.title = `${state.profile.name} — Applied Math & AI/ML Research`;
    document.getElementById("brand-name").textContent = state.profile.name;
    document.getElementById("footer-copy").textContent = `© ${new Date().getFullYear()} ${state.profile.name}`;

    syncRouteFromHash();
  } catch (_) {
    appRoot.innerHTML = `
      <div class="card">
        <h2 class="paper-title">Local Preview Tip</h2>
        <p class="paper-tldr">Browsers block loading local JSON/Markdown files via <code>file://</code>. Run <code>python3 -m http.server 8000</code> in this folder and open <code>http://localhost:8000</code>. On GitHub Pages, everything loads automatically.</p>
      </div>
    `;
  }
}

init();
