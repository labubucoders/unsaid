UNSAID. — Updated website package

Open index.html in a modern browser to start. All pages are standalone HTML and use embedded CSS and JavaScript.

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
