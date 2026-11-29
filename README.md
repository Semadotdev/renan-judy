# Judy & Renan Wedding Invitation

A complete premium animated wedding invitation website for Judy Castillo and Renan Tipactipac, wedding date December 28, 2026.

## Features

- **Cinematic Envelope Reveal** - Interactive opening animation with disappearing wax seal, opening flap, sliding invitation card, and animated ships
- **Elegant Design** - Uses the exact color palette: Milk (#FBF7F4), Oat (#E5DED2), Taupe (#A39382), Mocha (#685D54), Charcoal (#232323)
- **Live Countdown** - Real-time countdown to December 28, 2026 in Asia/Manila timezone
- **All Wedding Sections** - Prologue, hero invitation, our story, countdown, celebration, event details, wedding party, theme overview, dress code, travel notes and accommodation, celebratory gifts, RSVP, wishes wall, FAQ, and closing scene
- **Chapter Navigation** - Desktop progress rail and a compact mobile chapter bar that track the scroll position
- **RSVP Form** - Two-step validated form emailed to the couple via EmailJS, with localStorage backup
- **Guestbook** - Public wishes go to a shared Firestore wall; private wishes go to the couple by email
- **Music Toggle** - Optional background music with user-controlled playback
- **Responsive & Accessible** - Mobile-first design, keyboard navigation, touch friendly, reduced motion support
- **Ships Animation** - Gentle animated ships throughout the site (replacing butterflies as requested)

## Tech Stack

- [React](https://reactjs.org/) 18 with TypeScript
- [Vite](https://vitejs.dev/) for fast development and building
- [Tailwind CSS](https://tailwindcss.com/) for styling
- [Framer Motion](https://www.framer.com/motion/) for animations
- [Lucide React](https://lucide.dev/) for icons
- [Firebase](https://firebase.google.com/) Firestore for the shared wishes wall

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd renan-judy
```

2. Install dependencies
```bash
npm install
```

3. Background music
   - The track lives at `public/audio/background-music.mp3` ("Ikaw at Ako" by Johnoy Danao)
   - See `public/audio/README.md` for details; music starts automatically or on the first interaction if autoplay is blocked

4. Start the development server
```bash
npm run dev
```

5. Open your browser to `http://localhost:5173`

## Configuration

All wedding details are in a single configuration file: `src/config/weddingConfig.ts`

You can easily update:
- Couple names and wedding date
- Event details, schedule, venue, map, and calendar fields
- Story chapters, wedding party, gallery images, and FAQ entries
- Dress code colors and instructions
- Submission email, RSVP deadline, and guestbook settings
- Music settings

Fields left as `null` or empty render designed "to be announced" placeholders instead of breaking the layout.

## Email Delivery

RSVP replies and private wishes are sent with [EmailJS](https://www.emailjs.com/) using two themed HTML templates in `docs/EMAIL_TEMPLATES.md`. The recipient configured in EmailJS is `jiroluismanalo24@gmail.com`.

Copy `.env.example` to `.env.local` and set `VITE_EMAILJS_PUBLIC_KEY`, `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_RSVP_TEMPLATE_ID`, and `VITE_EMAILJS_WISHES_TEMPLATE_ID`. The public key and IDs are safe to ship in the client bundle; EmailJS rate-limits sends (free tier is 1 request per second).

EmailJS requires the Gmail service to be verified once through the dashboard. Until the service and templates are configured, submissions show a clear error but RSVPs are still saved in `localStorage` as a local backup.

## Shared Wish Wall

Guests choose where each wish goes: public wishes are stored in the Firestore collection `wedding_wishes` and appear on every device; private wishes go only to the couple by email. See `docs/FIREBASE_SETUP.md` for the web config and security rules. Old postcards saved in `localStorage` are no longer displayed.

## Quality Checks

```bash
npm run lint
npm run build
```

## Building for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Connect your repository to [Vercel](https://vercel.com)
3. Deploy with default settings

### Netlify
1. Run `npm run build`
2. Drag and drop the `dist/` folder to [Netlify](https://netlify.com)

### Other Platforms
The site is a static SPA and can be deployed to any static hosting service.

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Mobile browsers (iOS Safari, Chrome Mobile)
- Respects `prefers-reduced-motion` for accessibility

## Accessibility Features

- Keyboard navigation support
- ARIA labels on interactive elements
- Focus indicators
- Reduced motion support
- Semantic HTML structure

## Notes

- No venue details, times, or RSVP contact information are hardcoded - they're all configurable
- Secret keys are never exposed in client-side code
- All animations are CSS/Framer Motion based, no external heavy libraries
- Ships are used instead of butterflies throughout the design as requested
