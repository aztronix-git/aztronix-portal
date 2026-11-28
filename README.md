# Aztronix Technologies website

Static, single-page marketing site for Aztronix Technologies. No build step: open `index.html` through any static web server.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Page content: hero, process, services (Build / Modernise / Operate), products, about, DevOps reel, FAQ, contact |
| `assets/css/styles.css` | Design tokens, layout, components and responsive rules |
| `assets/js/main.js` | jQuery interactions: mega menus, mobile menu, service and product switching, FAQ accordion, project brief form |
| `assets/js/motion.js` | Lenis smooth scroll and GSAP ScrollTrigger animations, hero video control |
| `assets/images`, `assets/video` | Brand mark, artwork and self-hosted silent MP4 clips |

## Libraries (loaded from CDNs, pinned versions)

- jQuery 3.7.1
- GSAP 3.12.5 + ScrollTrigger
- Lenis 1.1.13
- Google Fonts: Plus Jakarta Sans, Inter, Caveat

If the animation libraries fail to load, or the visitor has *reduce motion* turned on, the page falls back to a static, fully readable layout.

## Run locally

```bash
npx serve .
```

## Notes

- The contact form creates a plain-text project brief and downloads it on the visitor's device. Connect an approved email or submission endpoint before relying on it for enquiries.
- Product screens in the Products section are illustrations.

## Branches

- `development`: ongoing work.
- `main`: only receives changes once they are reviewed and finalised.
