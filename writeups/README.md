# Writeups - how to add a post

Your writeups are written in **Markdown** and turned into styled HTML pages by `build.py`.

## One-time setup
```
pip install markdown pygments pyyaml
```

## Add a writeup
1. Create a new file in `writeups/posts/`, e.g. `writeups/posts/crto-review.md`.
2. Start it with frontmatter (the block between the `---` lines):

   ```
   ---
   title: "CRTO: Review and Exam Notes"
   date: 2026-12-20
   category: Red Team Ops
   tags: [CRTO, Red Team, C2]
   excerpt: "One or two sentences shown on the cards and index."
   status: published        # use 'draft' to hide it
   ---

   # Write your post in Markdown below...
   ```
3. Write the body in Markdown (headings, lists, tables, and ```fenced code blocks``` are all supported and syntax-highlighted).
4. Run the build:
   ```
   python build.py
   ```
5. Commit/push. The generator creates `writeups/<slug>.html`, rebuilds `writeups/index.html`, and updates the "Latest Writeups" strip on your homepage automatically.

## Notes
- The **filename** (minus `.md`) becomes the page URL slug.
- **Categories** group posts on the index and create the filter chips. Reuse the same spelling to keep counts correct (e.g. always "Active Directory", not sometimes "AD").
- Set `status: draft` to keep a work-in-progress out of the published site.
- `writeups/style.css` is regenerated on every build - don't edit it by hand; change styles in `build.py` (the `STYLE_CSS` block) instead.
