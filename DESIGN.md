---
name: GBU GEC019F Final Presentation Course Hub
description: A bilingual course exhibition grounded in the instructor's Final presentation identity.
colors:
  paper: "#ffffff"
  ink: "#171b40"
  muted: "#51567b"
  line: "#c5c6ed"
  accent: "#0d00b2"
  orange: "#ff4c00"
  navy: "#171b40"
  soft: "#f2f3ff"
  lavender: "#c5c6ed"
  publish-copy: "#e2e3f8"
  step-marker: "#ffb596"
  publish-divider: "#62668f"
typography:
  display:
    fontFamily: "\"Microsoft YaHei\", \"PingFang SC\", Arial, sans-serif"
    fontSize: "clamp(44px, 4.7vw, 66px)"
    fontWeight: 750
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  display-zh:
    fontFamily: "\"Microsoft YaHei\", \"PingFang SC\", Arial, sans-serif"
    fontSize: "clamp(38px, 4.1vw, 58px)"
    fontWeight: 750
    lineHeight: 1.35
    letterSpacing: "0"
  headline:
    fontFamily: "\"Microsoft YaHei\", \"PingFang SC\", Arial, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  project-title:
    fontFamily: "\"Microsoft YaHei\", \"PingFang SC\", Arial, sans-serif"
    fontSize: "26px"
    fontWeight: 650
    lineHeight: 1.3
  body:
    fontFamily: "\"Microsoft YaHei\", \"PingFang SC\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "16px"
    lineHeight: 1.7
  body-zh:
    fontFamily: "\"Microsoft YaHei\", \"PingFang SC\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "16px"
    lineHeight: 1.8
  label:
    fontFamily: "\"Microsoft YaHei\", \"PingFang SC\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
    fontSize: "12px"
    fontWeight: 650
rounded:
  control: "4px"
spacing:
  filter-gap: "7px"
  link-gap: "12px"
  compact: "20px"
  row: "24px"
  column: "28px"
  section: "40px"
components:
  filter:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "7px 12px"
  filter-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "7px 12px"
  language-current:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.paper}"
    padding: "10px 12px"
  search:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
  publication-action:
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "13px 18px"
  publication-action-hover:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
  empty-collection:
    backgroundColor: "{colors.soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "39px 32px"
  retry-button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.accent}"
    rounded: "{rounded.control}"
    padding: "9px 16px"
---
# Design System: GBU GEC019F Final Presentation Course Hub

## Overview

**Creative North Star: "Final presentation course exhibition"**

The instructor's Final presentation identity becomes a bilingual course exhibition: authentic GBU wordmark and curved artwork, white ground, indigo actions, lavender divisions and a navy publication section. Microsoft YaHei leads both languages, with platform fallbacks rather than an external font service. This explicitly replaces the previous paper, olive and Newsreader system.

This records the shipped sources in `index.html`, `zh.html`, `styles.css` and `app.js`. Visual authority is `1 课程16周方案/Week 14 - Final Project Presentation and Showcase/Final_Presentation_Template_CN.pptx`; extracted-media provenance lives in `assets/gbu/PROVENANCE.json`. Source inspection establishes these rules; browser rendering and interactive visual review were unavailable in this documentation pass.

**Key Characteristics:**
- Authentic GBU identity assets, preserved in proportion.
- Indigo actions on white and pale lavender; navy publication close.
- Compatible sans typography across English and Simplified Chinese.
- Flat ruled collections, visible language choice and honest empty states.

## Colors

The template's cool institutional palette anchors the interface; orange remains in the supplied artwork rather than becoming a new action color. Frontmatter values are normative. Duplicate `ink`/`navy` and `line`/`lavender` roles preserve actual source naming. Sidecar tonal ramps are synthesized preview metadata, not additional source palette tokens.

### Primary

- **Presentation indigo** (`accent`): title emphasis, active filters and language choice, actionable links, caret and light-surface focus outline.

### Secondary

- **Presentation navy** (`navy`): publication background, with pale copy and lavender emphasis.
- **Presentation lavender** (`lavender`): selected text and dark-section emphasis. `line` uses the same color for borders.

### Tertiary

- **Artwork orange** (`orange`): supplied curved artwork. The CSS declares the token; controls do not currently consume it.

### Neutral

- **White** (`paper`): page, controls and reversed text; browser theme color also matches white.
- **Navy ink** (`ink`): primary reading text.
- **Muted blue** (`muted`): supporting copy and metadata.
- **Lavender wash** (`soft`): collection empty state, highlights panel and unselected-control hover.
- **Publication copy, step marker and divider**: high-key text, warm ordered-step numerals and subdued rules on navy.

**The Reference Identity Rule.** Reuse the supplied GBU artwork and logo; do not invent or redraw institutional branding.

## Typography

**Display Font:** Microsoft YaHei, PingFang SC, Arial, sans-serif.

**Body Font:** Microsoft YaHei, PingFang SC, system UI, Apple system and Segoe UI fallbacks. No font files are requested by these pages; availability depends on the visitor's platform. Intermediate requested weights can be synthesized by the platform.

Large sans headings follow the approved presentation. Chinese has a more open line rhythm; colored emphasis is upright. Inline code uses UI monospace, Consolas and monospace at (0.9em).

- **Display:** language-specific ramps are in frontmatter. English becomes (55px), (46px) and (39px) at the three responsive breakpoints. Chinese retains its dedicated ramp until the smallest breakpoint, becoming (35px). The Chinese heading has no character-width cap, avoiding an artificial break inside 智能体; the surrounding hero container still controls available width.
- **Headline:** section headings become (30px) at the first breakpoint and (28px) at the smallest. Publication headings use `clamp(42px, 4.5vw, 62px)`, line height (1.15), with Chinese line height (1.4).
- **Title:** project names use the project-title role, becoming (23px) on mobile. Portfolio names use (24px), weight (650). Empty-state headings use (29px), line height (1.3), with dedicated Chinese variants.
- **Body:** language-specific base roles are in frontmatter. Supporting copy generally uses (13–15px), with reading lines commonly capped at (55–65ch).
- **Label:** search labels and small metadata use (12px); navigation uses (13px), weight (600). Group identifiers and ordered-step markers use tabular numerals.

**The Language Parity Rule.** Keep both language choices visible, preserve selection context, and adjust Chinese text rhythm without replacing the visual identity.

## Layout

The centered container caps at (1328px), with width equal to viewport minus (112px). At max-width (1100px) the total gutter becomes (64px); at max-width (540px), (40px). The intermediate max-width (760px) breakpoint reorganizes header and section headings. The desktop masthead has minimum height (114px), a (288px) wordmark and navigation plus language controls. The smallest breakpoint stacks the header with language choice above navigation.

The desktop introduction places text beside absolutely positioned decorative artwork: title caps at (17ch), intro note at (620px), and artwork at (46%) width with height (430px). At (540px), text and artwork stack, with a compact image window. Supplied images are positioned and clipped with CSS, not redrawn.

Highlights use columns (1.3fr / 1fr), then stack at (760px). The section uses a thin indigo top rule, with the actual edition context below its heading. Gallery heading and search share a row; search starts at minimum width (285px), becoming full width at (760px). Filters wrap. Empty states use (1fr / 1.1fr), gap (56px), then stack at (540px).

Prepared project rows use (80px / 1.2fr / 1fr), gap (28px); the first breakpoint places summary below the title, and the smallest stacks all content. Portfolio rows also stack on small screens. These record styles exist while the current catalog remains empty.

Publication columns use (1fr / 1.15fr), gap (95px), reduced to (55px) and (36px), then one column at (540px). Ordered numbers indicate actual instruction steps, not section titles. Campus artwork is right aligned above the footer; footer columns stack on small screens.

## Elevation & Depth

No shadows or gradients appear in the source stylesheet. White, lavender wash and navy create tonal depth. Thin borders and spacing organize collections. Curved original artwork supplies visual movement. Hover states change color or border without transforming controls. Native smooth anchor scrolling switches off for reduced-motion preferences.

**The Flat Collection Rule.** Use thin rules, spacing and tonal fills to separate collections; keep controls still during state changes.

## Shapes

Controls and filled collection panels share subtly softened corners from `rounded.control`. Open collection rows use straight thin dividers. The original cover's curves do not establish a rounded-card vocabulary. Inline SVGs are normally (20px), stroke width (1.7), with smaller navigation and search variants. Preserve supplied image aspect ratios, including the wordmark.

## Components

- **Navigation:** compact visible links with indigo hover. Small screens hide icons while retaining links. The skip link becomes visible on focus.
- **Language choice:** adjacent English and 简体中文 links in a bordered control; `aria-current="page"` identifies indigo-filled selection. Generated links preserve group, search query and fragment. Focus outline offset is (-3px).
- **Search:** associated visible label, rounded white bordered shell, inline SVG and transparent input. It starts disabled until catalog load. Search and group combine and synchronize URL query parameters.
- **Group filters:** native buttons for All groups and G01–G17, using `aria-pressed`. White default, lavender hover with indigo border, indigo selection with white text. Minimum height is (38px), becoming (40px) on small screens; it is not fixed height.
- **Collection containers:** lavender-wash bordered empty state and open ruled project/portfolio rows. Public sample records are not invented.
- **Publication action:** transparent lavender-bordered link on navy; hover reverses to white with navy text. Ordered instructions carry warm number markers and a subdued portfolio-guide divider.
- **Loading/error:** localized honest status, retry and GitHub-record fallback. No matches supplies an action that clears search and group and focuses the input.

Two static language pages share one stylesheet, runtime and catalog. Original student text remains original unless reviewed `title_zh` or `summary_zh` fields exist. Existing highlights retain 15 students, 20 creations and 9 excerpts; these differ from the seventeen project groups. Linked highlights remain their own archive.

Source-confirmed accessibility includes semantic landmarks, labeled controls, language/selection state and polite result announcements. Keyboard focus uses a (3px) indigo outline with offset (5px), changing to white inside publication. These provisions are not a completed accessibility audit.

## Do's and Don'ts

### Do:

- **Do** reuse the authentic GBU assets with their provenance.
- **Do** keep visible language selection, keyboard focus and reduced-motion behavior.
- **Do** retain wrapping group controls and stacked mobile collection layouts.
- **Do** show honest empty, loading and unavailable states.

### Don't:

- **Don't** revive the superseded paper, olive or Newsreader identity on these language pages.
- **Don't** fabricate projects, student identities or university branding.
- **Don't** silently translate student-authored records or mistake homework-highlight counts for the number of project groups.

Not canonized or repaired: no unresolved code defects were established by this documentation pass. Rendering, artwork clipping, legibility and interactive behavior remain unverified here; no visual QA is claimed. Earlier theme-color and pre-heading-context drift were corrected in the implementation and rechecked in source.
