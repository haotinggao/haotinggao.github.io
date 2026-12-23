# haotinggao.com

Served by GitHub Pages from this repo (haotinggao.github.io redirects here). DNS is on Cloudflare, DNS only (grey cloud).

Jekyll site. All content lives in `_data/`:

- `profile.yml`: name, links, tagline, callout
- `news.yml`: news items, newest first
- `publications.yml`: papers (set `selected: true` to show one on the home page)
- `research.yml`: research diagram regions and thrusts

Preview locally:

    bundle install
    bundle exec jekyll serve      # http://127.0.0.1:4000
