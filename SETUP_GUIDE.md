# Personal Academic Website — Setup & Publishing Guide

A zero-build, minimalist personal website designed for `username.github.io` with interactive dark/light mode, arXiv paper import, and Markdown + LaTeX (KaTeX) blogging.

## Folder Structure

```text
.
├── index.html                  # Main page shell
├── css/style.css               # Light/dark themes, typography, layout
├── js/app.js                   # Routing, filters, Markdown & KaTeX rendering
├── data/
│   ├── profile.json            # All personal info, bio, links, education, news
│   └── research.json           # List of papers, preprints, notes & BibTeX
├── posts/
│   ├── index.json              # Auto-generated list of blog posts
│   └── *.md                    # Your Markdown blog posts
├── assets/
│   ├── avatar.jpg              # Your profile photo (you add this)
│   └── resume.pdf              # Your resume/CV PDF (you add this)
├── scripts/
│   ├── add_paper.py            # 1-command arXiv paper importer (stdlib Python)
│   └── sync_posts.py           # Auto-rebuilds posts/index.json (stdlib Python)
└── .github/workflows/
    └── sync-posts.yml          # Optional GitHub Action to auto-index new .md posts
```

---

## 1. Set Up Free Hosting on GitHub Pages (`username.github.io`)

1. Create a free GitHub account (if you don't already have one) and note your exact username.
2. Create a **new public repository** named exactly `<your-username>.github.io` (for example, `jdoe.github.io`).
3. Unzip this template and push all files to the `main` branch of that repository:
   ```bash
   cd github-io-researcher-template
   git init
   git add .
   git commit -m "Initial personal website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-username>.github.io.git
   git push -u origin main
   ```
4. In your GitHub repo, go to **Settings → Pages**:
   - Under **Build and deployment → Source**, choose **Deploy from a branch**.
   - Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait 1–2 minutes and visit `https://<your-username>.github.io`.

> **Previewing locally before pushing:** Because browsers block `fetch()` over `file://`, run `python3 -m http.server 8000` in the repo folder and open `http://localhost:8000`.

---

## 2. Fill In Your Personal Information & Touches

1. **Edit `data/profile.json`**:
   - Replace every `[bracketed placeholder]` with your name, UW tagline, email, LinkedIn URL, GitHub URL, Google Scholar URL, bio paragraphs, research interests, education, experience, awards, and recent news.
2. **Add your photo & resume**:
   - Save your headshot as `assets/avatar.jpg` (square, ~400×400px or larger).
   - Save your CV/resume as `assets/resume.pdf`.
3. **Customize colors or fonts (optional)**:
   - Open `css/style.css` and edit the `:root` (light mode) and `[data-theme="dark"]` (dark mode) variables at the top of the file—changing `--accent` updates buttons, badges, and highlights across the entire site.

---

## 3. Add New Research Papers (1 Command from arXiv)

### Fastest way (automatic from arXiv link)
Run the included zero-dependency Python script with any arXiv URL or ID:

```bash
python3 scripts/add_paper.py https://arxiv.org/abs/2401.12345 --tags "Optimization,Theory" --code https://github.com/you/repo --featured
```

This automatically fetches the title, authors, year, full abstract, arXiv/PDF links, and generates a clean BibTeX entry at the top of `data/research.json`. Then commit and push:

```bash
git add data/research.json
git commit -m "Add new arXiv paper"
git push
```

### Manual way (for class projects, notes, or non-arXiv papers)
Open `data/research.json` and duplicate one object block at the top of the array. Set `"featured": true` on up to 2 papers you want pinned to the Home page.

---

## 4. Add New Blog Posts (`.md` Files with LaTeX Math)

1. Create a new file in `posts/`, e.g. `posts/2026-05-diffusion-notes.md`, with a short frontmatter header:
   ```markdown
   ---
   title: "Notes on Score-Based Diffusion Models"
   date: "2026-05-10"
   tags: ["Generative Models", "Math"]
   summary: "Deriving the reverse-time SDE and score matching objective from scratch."
   ---

   Write normal Markdown here. Inline math like $p(x)$ and display math:

   $$
   \nabla_x \log p_t(x)
   $$

   render automatically via KaTeX.
   ```
2. **Update the post index**:
   - **Option A (Automatic on GitHub — zero local commands!):** Just upload or push your `.md` file to `posts/` on the `main` branch. The included `.github/workflows/sync-posts.yml` GitHub Action automatically runs `scripts/sync_posts.py` and commits the updated `posts/index.json` for you! *(Make sure **Settings → Actions → General → Workflow permissions** is set to **Read and write permissions**.)*
   - **Option B (Local 1-liner):** Run `python3 scripts/sync_posts.py`, then `git add posts/ && git commit -m "New post" && git push`.
