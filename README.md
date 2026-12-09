<p align="center">
  <img src="assets/img/bots.svg" alt="Developer and hacker bots animation" width="200">
</p>

<h1 align="center">crackthehack.in</h1>

<p align="center">
  <strong>Portfolio and security writeups of Utkarsh Barethiya - Security Consultant &amp; Penetration Tester</strong>
</p>

<p align="center">
  <a href="https://crackthehack.in"><img src="https://img.shields.io/badge/LIVE%20SITE-crackthehack.in-18d26e?style=flat-square" alt="Live Site"></a>
  <img src="https://img.shields.io/badge/Stack-HTML%20%7C%20CSS%20%7C%20JS-18d26e?style=flat-square" alt="Stack">
  <img src="https://img.shields.io/badge/Writeups-Python%20build-3776ab?style=flat-square" alt="Writeups build">
  <img src="https://img.shields.io/badge/Deploy-GitHub%20Pages-22272e?style=flat-square" alt="Deploy">
  <img src="https://img.shields.io/badge/license-All%20Rights%20Reserved-informational?style=flat-square" alt="License">
</p>

---

A hand-built personal site: a single-page professional profile plus a writeups hub for
exam experiences, lab walkthroughs and offensive security research. No front-end
framework and no client-side build step - the pages are plain HTML, CSS and JavaScript.
A small Python generator turns Markdown writeups into styled, syntax-highlighted pages,
and a Cloudflare Worker backs the shared like counters.

---

## Features

| Area | Highlights |
|------|-----------|
| **Profile** | Hero, about, experience timeline, skills and tooling, certifications, contact |
| **Certifications** | CRTO (in progress), CRTP, eJPT, CEH v11, TryHackMe paths and diplomas, with verification links |
| **Writeups hub** | Category browse tree with counts, in-page filtering, tags and reading time |
| **Writeup pages** | Table of contents rail, previous/next navigation, related writeups, syntax-highlighted code |
| **Shared likes** | Real cross-visitor counts via Cloudflare Workers + KV, one like per browser (remembered in `localStorage`) |
| **Contact** | Web3Forms submission with inline success/error feedback |
| **Responsive layout** | Sticky sidebar on desktop; collapsible sidebar menu on mobile (homepage and writeups) |
| **Extras** | CV download, animated sidebar bots, crawler rules in `robots.txt`, CSP and related security meta tags |

---

## Tech stack

- **HTML5 / CSS3** - custom dark design system, no Bootstrap or CSS framework
- **Vanilla JavaScript** - mobile menu, scroll reveal, typing effect, writeup filtering, likes, contact form
- **Python 3** - `build.py` generates the writeup pages (`markdown`, `pygments`, `pyyaml`)
- **Cloudflare Workers + KV** - like counter backend in `like-counter/`
- **Web3Forms** - contact form delivery
- **Google Fonts** - Inter and JetBrains Mono
- **GitHub Pages** - hosting, with `crackthehack.in` served through the `CNAME` file

---

## Project structure

```text
.
├── index.html                  # Homepage / profile
├── CNAME                       # Custom domain: crackthehack.in
├── robots.txt                  # Crawler rules
├── build.py                    # Writeup generator (Markdown -> HTML)
├── README.md
├── assets/
│   ├── css/portfolio.css       # Site styles (layout, sidebar, components, media queries)
│   ├── js/portfolio.js         # All interactions
│   ├── img/                    # Certificates, writeup screenshots, icons, memes
│   └── UtkarshCV.pdf           # Downloadable CV
├── writeups/
│   ├── index.html              # Writeups listing (generated)
│   ├── style.css               # Article/index styles (generated)
│   ├── posts/                  # Markdown sources with YAML frontmatter
│   ├── <slug>.html             # One generated page per post
│   ├── ceh-exam-experience.html  # Standalone HTML writeup (not generated)
│   └── README.md               # Short notes on the writeup workflow
└── like-counter/
    ├── worker.js               # Cloudflare Worker (GET /get/<slug>, GET|POST /hit/<slug>)
    ├── wrangler.toml           # Worker config and KV binding
    └── SETUP.md                # Deployment walkthrough
```

---

## Local development

The site is fully static, so any static server works. From the project root:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000/>. A normal XAMPP/Apache setup works too - just serve
this folder and browse to it.

There is no watcher or bundler: edit `index.html`, `assets/css/portfolio.css` or
`assets/js/portfolio.js` and refresh. Asset URLs carry a `?v=` cache-busting query;
`build.py` stamps a fresh value into generated pages, while `index.html` is bumped by
hand when you ship CSS or JS changes.

---

## Adding a writeup

One-time setup:

```bash
pip install markdown pygments pyyaml
```

1. Create `writeups/posts/my-slug.md`. The filename (minus `.md`) becomes the URL slug.
2. Add frontmatter and write the body in Markdown:

   ```markdown
   ---
   title: "My Writeup Title"
   date: 2026-12-20
   category: CRTO
   tags: [CRTO, Red Team, Kerberos]
   excerpt: "One or two sentences shown on cards and the index."
   status: published        # use 'draft' to exclude it from the build
   ---

   # Body starts here
   ```

3. Run the build from the project root:

   ```bash
   python build.py
   ```

The generator writes `writeups/<slug>.html`, rebuilds `writeups/index.html`, regenerates
`writeups/style.css`, and updates the sidebar Browse tree. Fenced code blocks are
syntax-highlighted with Pygments.

**Note:** `build.py` overwrites the generated HTML pages and `writeups/style.css`.
Manual edits made directly to generated files are lost on the next build. Style changes
belong in `build.py` (`STYLE_CSS`) or `assets/css/portfolio.css`. The CEH writeup
(`writeups/ceh-exam-experience.html`) is maintained as standalone HTML.

---

## Like counter backend

The like buttons read and write a shared count through the Worker in `like-counter/`:

- `GET /get/<slug>` - read the current value, no increment
- `GET|POST /hit/<slug>` - increment by one and return the new total
- Counts live in a KV namespace bound as `LIKES`, under `like:<slug>`
- The front end calls the Worker from `assets/js/portfolio.js` (`LIKES_BASE`) and the
  Worker host is allow-listed in each page's CSP `connect-src`

To redeploy or point it at a new namespace, follow `like-counter/SETUP.md`. If you change
the Worker URL, update `LIKES_BASE` and the CSP `connect-src` entries together.

---

## Deployment

Hosted on **GitHub Pages** with a custom domain:

1. Push the repository to GitHub.
2. In **Settings -> Pages**, publish from the branch root (`/`).
3. `CNAME` keeps `crackthehack.in` attached to the Pages site.
4. Point DNS (apex `A`/`AAAA` or a `CNAME`) at GitHub Pages.

All internal links are relative, so the site also works from a subdirectory (for example
`http://localhost:8080/Website/Open/New/`).

---

## Content & license

All rights reserved. The content, writeups, images and design are the property of
Utkarsh Barethiya. The lab walkthroughs are published for educational purposes only.

---

## Connect

<p align="center">
  <a href="https://github.com/Utkarsh-Barethiya">GitHub</a> ·
  <a href="https://www.linkedin.com/in/utkarsh-barethiya-2562b5220">LinkedIn</a> ·
  <a href="https://tryhackme.com/p/CrackTheHack">TryHackMe</a> ·
  <a href="https://t.me/Utkarsh1_01">Telegram</a>
</p>
