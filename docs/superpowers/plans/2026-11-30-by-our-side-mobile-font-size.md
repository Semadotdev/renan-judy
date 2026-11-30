# By Our Side Mobile Font Size Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the By Our Side member names slightly larger on small screens without changing the two-column layout or causing overflow.

**Architecture:** One Tailwind utility-class change in the existing `WeddingParty` component; browser-level verification reads computed font sizes and overflow at responsive widths. No component structure, config, or data changes.

**Tech Stack:** React 18, TypeScript, Vite 5, Tailwind CSS, Playwright (Node), ESLint

---

### Task 1: Add failing browser check for responsive name sizes

**Files:**
- Create: `/tmp/opencode/verify_party_font_sizes.js`
- Test: `/tmp/opencode/verify_party_font_sizes.js`

- [ ] **Step 1: Write the failing check**

```javascript
const { chromium } = require('/tmp/opencode/node_modules/playwright');

const BASE = 'http://localhost:5173';
const failures = [];

function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

const expectations = [
  { width: 320, min: 12.5, max: 13.5 },
  { width: 375, min: 15, max: 17 },
  { width: 414, min: 15, max: 17 },
  { width: 640, min: 16, max: 21 },
  { width: 768, min: 18, max: 21 },
  { width: 1024, min: 19.5, max: 20.5 },
  { width: 1440, min: 19.5, max: 20.5 },
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(BASE);
  await page.getByRole('button', { name: /SKIP INTRO/i }).click();
  await page.waitForTimeout(900);

  for (const { width, min, max } of expectations) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(200);
    const info = await page.evaluate(() => {
      const elements = Array.from(document.querySelectorAll('#party p.grid'));
      let smallest = Infinity;
      let largest = 0;
      let overflow = 0;
      for (const element of elements) {
        const size = parseFloat(getComputedStyle(element).fontSize);
        smallest = Math.min(smallest, size);
        largest = Math.max(largest, size);
        overflow = Math.max(overflow, element.scrollWidth - element.clientWidth);
      }
      return { count: elements.length, smallest, largest, overflow };
    });
    check(
      `name font at ${width}px in ${min}-${max}px`,
      info.count > 0 && info.smallest >= min && info.largest <= max,
      JSON.stringify(info),
    );
    check(`name row has no overflow at ${width}px`, info.overflow <= 1, JSON.stringify(info));
  }

  await browser.close();
  console.log(failures.length ? `FAILED: ${failures.length}` : 'ALL PASS');
  if (failures.length) process.exit(1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

- [ ] **Step 2: Run the check and verify it fails**

Run (start `npm run dev -- --host 127.0.0.1 --port 5173` first if needed):

```bash
node /tmp/opencode/verify_party_font_sizes.js
```

Expected: FAIL at 320, 375, and 414px with computed font size around `12.8px`.

---

### Task 2: Increase small-screen font sizes

**Files:**
- Modify: `src/components/WeddingParty.tsx:51`
- Test: `/tmp/opencode/verify_party_font_sizes.js`

- [ ] **Step 1: Replace the responsive font-size classes**

Find this exact `className` on the names `<p>`:

```tsx
className="mt-1 grid grid-cols-2 gap-x-2 whitespace-nowrap font-body text-[clamp(0.8rem,.4vw,1.55rem)] leading-snug text-charcoal sm:text-[clamp(0.9rem,1.55vw,2.95rem)] lg:text-xl"
```

Replace it with:

```tsx
className="mt-1 grid grid-cols-2 gap-x-2 whitespace-nowrap font-body text-[clamp(0.8rem,4vw,1.15rem)] leading-snug text-charcoal sm:text-[clamp(1.05rem,2.6vw,1.25rem)] lg:text-xl"
```

- [ ] **Step 2: Run the browser check**

```bash
node /tmp/opencode/verify_party_font_sizes.js
```

Expected: `ALL PASS` with roughly `12.8px` at 320px to prevent overflow, `15px` at 375px, `16.6px` at 414px, `16.8px` at 640px, `20px` at 768px+, and zero overflow at every width.

- [ ] **Step 3: Run lint and build**

```bash
npm run lint && npm run build
```

Expected: lint exits `0`; build exits `0`. The existing Vite chunk-size warning is acceptable.

- [ ] **Step 4: No commit step**

Do not commit; the user has not requested a commit.
