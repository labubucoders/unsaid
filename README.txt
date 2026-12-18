UNSAID. — Cloudflare Workers and D1

Unsaid is a multi-page static HTML/CSS/JavaScript website served by a Cloudflare Worker. Account, mood, story, and private journal APIs use Cloudflare D1. No database credential or provider secret is sent to browser code.

Create a D1 database in Cloudflare. In the Worker dashboard, add it as the `DB` binding and run `cloudflare/migrations/0001_initial.sql` in the D1 SQL console. Set `ADMIN_EMAILS` as a Worker variable before registering the administrator account. Signup verification and password-reset emails require the `RESEND_API_KEY` and `MAIL_FROM` Worker secret/variable. Google/Facebook login requires the matching client ID and secret Worker variables plus provider callback URLs ending in `/api/auth/oauth/google/callback` or `/api/auth/oauth/facebook/callback`. Keep `.dev.vars` private and never commit credentials. The checked-in `wrangler.jsonc` intentionally contains no account ID or real D1 database identifier.

For local development, install Wrangler, copy `.dev.vars.example` to `.dev.vars`, configure a local D1 binding in a private local Wrangler config, then run `npm run dev`. Open the local URL printed by Wrangler. Deploy with `npm run deploy` only after configuring the production D1 binding and secrets in Cloudflare.

Opening index.html directly is suitable only for a static preview; account and cloud-synced features require the Worker. The AI companion intentionally returns an unavailable message until an approved provider and privacy configuration are added.

Pages included:
- index.html — main homepage
- mood-tracker.html — mood, sleep and hydration tracker with combined chart dashboard
- resources.html — wellbeing resources
- quiet-room.html — Virtual Quiet Room
- wellbeing-checkin.html — guided wellbeing check-in
- unsaid.html — Unsaid content page
- blog.html — blog page

Updates in this build:
- Mood, Sleep and Hydration are displayed together in a chart dashboard beside the mood tracker questions; users no longer need to switch between metric tabs.
- A single chart-design selector changes all three charts between Bar, Line, Progress Rings and Dot Matrix designs.
- Virtual Quiet Room no longer has Mood Tracker as a top-level navigation item; Mood Tracker is available in the Tools dropdown.
- Virtual Quiet Room's breathing orb, soundscape icon tiles and related decorative surfaces have dark-mode styling to avoid bright white circles/tiles in dark mode.
- The resources/check-in popup uses a consistent dark overlay, dark panel and close control, with a generic accessible dialog label.
- Unsaid wordmark/navigation links route to index.html.
- Dark-mode styles and persisted theme handling are retained across all pages and popup content.

Notes:
- Mood history and private Quiet Room reflections are stored locally in the browser on the user's device.
- The website is a wellbeing reflection and signposting tool, not a diagnostic or emergency service.
- Some imagery/fonts may load from external services and therefore require an internet connection.

Mood Tracker update:
- Dark-mode chart cards and plotting surfaces now match the Unsaid. palette.
- Graph styles can be switched between vertical bars, trend line, area chart,
  horizontal bars, segmented bars, progress rings, and dot matrix.
- The chosen graph style is remembered in this browser.
- Mood, sleep, and hydration graphs remain visible together.

Mood Tracker deletion and graph update:
- The mood-entry X button uses a transparent, theme-matched control.
- Deleting an individual entry opens a confirmation dialog with a red Delete entry
  button and a Cancel button; nothing is deleted until confirmation.
- Clear history also uses a confirmation dialog with Clear all and Cancel.
- Graph styles are limited to Vertical bars, Progress rings, and Dot matrix.

Navigation update:
- All non-logo navigation/footer links labelled Unsaid now open blog.html.
- The Unsaid. brand/logo links continue to open index.html.
- All Resource/Resources links open resources.html.
- Virtual Quiet Room Tools now contains one Mood Tracker option, linked to mood-tracker.html.

Resources appearance update:
- Removed the standalone theme-toggle control from resources.html. It follows the site's global theme instead.
- The Resources/check-in popup close button now uses a dark surface and light icon in dark mode.

Resources popup visual update:
- In dark mode, the popup close control uses a near-black background and coral-red X.
  Light mode keeps the original light close control.
- Added a local study-desk image to the middle "Break a task down" resource card.

Popup theme update:
- Removed the local dark/light switch from the embedded wellbeing check-in page.
- Resources already uses the parent website theme and has no local theme switch.
- The check-in popup close X is a coral-red glyph on a transparent surface in dark mode.
- The site-level theme control remains in the main navigation.

Virtual Quiet Room and popup theme update:
- Virtual Quiet Room Find help links go to index.html#support.
- Check-in popup close controls use a near-black button surface and coral-red X
  whenever dark mode is active; light-mode close styling remains unchanged.
- Resources and Wellbeing Check-in pages do not expose their own local
  dark/light theme toggle; they inherit the global site theme.
- The Blog/Unsaid top navigation remains without a standalone Mood Tracker link.

Blog replacement:
- The uploaded redesigned community page is installed as blog.html (the Unsaid
  navigation destination).
- The Mood Tracker item is removed from the Blog page's full navigation menu,
  including its Tools dropdown. The dedicated Mood Tracker page remains intact.
- Blog page logo still leads to index.html; the Unsaid navigation text leads
  to blog.html.

Resources image update:
- Added a locally stored sunset-bedroom image to the third "Make room for rest"
  card in resources.html.
- The card uses a responsive cover crop and descriptive alt text.
- The existing breathing image and local study-desk image are preserved.

Visual saturation refresh:
- Updated the eight HTML pages with a more saturated coral primary accent,
  richer violet and teal secondary accents, stronger gradients, and clearer
  hover/selected states.
- Added complementary light and dark theme values.
- Preserved existing page layouts, content, navigation, AI planning placeholders,
  Mood Tracker features, local resource images and other functionality.


Student tools added:
- energy-planner.html — Energy-Based Planner with energy selection, task entry, priority-aware plan generation, flexible breaks and locally saved task lists.
- hostel-survival.html — Hostel Survival Space with situation-specific guidance, a roommate conversation helper, a self-paced adjustment journey and support-navigation signposting.
- Both tools are linked from the Tools dropdown across the site's main pages and the standalone Schedule Maker page.
- The tools provide reflection and practical planning, not diagnosis or professional care.


Student Rights section added:
- rights.html — India-focused student rights and safety guide covering school students, college/university students, hostel residents, bullying/harassment, disability/accessibility, complaint steps and official support links.
- Added a Rights link to the shared site navigation and available page footers.
- Legal content is general educational information and should be checked against current official rules before publication.


Installable app:
- The site includes a web app manifest, app icons and a service worker for Chrome installation and a basic offline app shell.
- Deploy over HTTPS, then use Chrome's Install Unsaid button when it appears or the browser's Install option. Local development on localhost is also supported.
- Pages and the app shell are cached after they are visited; account, community and other server-backed features still require a network connection.
- On mobile, the homepage hero is sized so its title and photo grid fit together in the initial viewport.
- Signup offers a cryptographically generated 18-character password with mixed case, numbers and symbols, plus a copy action.

Development notes:
- `npm run build:seo` requires the verified production HTTPS origin in seo-site.json. It updates source page metadata and generates sitemap/discovery files.
- Anonymous mood check-ins remain local; signed-in mood history is scoped to the authenticated account in D1.
- Cloudflare Worker authorization is enforced server-side using HttpOnly session cookies and per-user D1 queries.
