# Performance Report

**Environment:** Local production build (`next start`) at `1440×900` in headless Chromium (`qa-responsive-a11y-perf.json`).  
**Note:** Lighthouse is not configured in `package.json`; actual Navigation Timing and Paint Timing API metrics were captured directly from the browser.

## Measured Browser Metrics

| Metric                                            | Measured Value                               |
| ------------------------------------------------- | -------------------------------------------- |
| Time to First Byte (`responseStart`)              | `9 ms`                                       |
| DOM Content Loaded (`domContentLoadedEventEnd`)   | `28 ms`                                      |
| First Contentful Paint (`first-contentful-paint`) | `128 ms`                                     |
| Load Event Complete (`loadEventEnd`)              | `132 ms`                                     |
| Initial DOM Node Count                            | `451` nodes                                  |
| First Load JS (`/` route from `next build`)       | `194 kB` (`85.1 kB` route + `103 kB` shared) |

## Stability Notes

- Zero runtime `pageerror` exceptions during rapid view switching, theme toggling, and viewport resizing across 13 breakpoints.
