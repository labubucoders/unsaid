# SEO implementation notes

## Before deployment

- Set the real origin in `seo-site.json` (for example `https://unsaid.example`); `npm run build:seo` then replaces the explicit placeholder in canonical, OG and schema URLs and regenerates the discovery files.
- Keep owner-detail draft pages out of the sitemap until their noindex tags are removed after completion. The script discovers top-level HTML routes and writes `sitemap.xml`, `robots.txt`, `llms.txt`, and `llms-full.txt`.
- Configure the chosen host to serve `404.html` with HTTP 404 and add one-hop HTTPS/non-www redirects. The project has no hosting-provider config yet.
- Confirm the intended target phrase per page and review the provisional titles/descriptions.
- Supply the real maintainer/author name, role, credentials (if any), a short approved biography, contact route, and publication/update dates. No author or credentials have been invented.
- Confirm actual data collection, retention, analytics, and contact details before publishing privacy/terms pages. Account and selected user data are handled by the Cloudflare Worker and D1; policies need the operator’s factual deployment and provider details.
- Verify the student rights page’s legal references and all support contact details against current official sources before launch.

## Current constraints

This is a flat static HTML site, not a framework app. Page text is present in the initial HTML response. Search Console, Bing, production redirects/headers, live broken-link crawling and mobile Lighthouse require the production host and account access.

## Link-worthy tool and outreach

The strongest new asset is `conversation-builder.html`: a client-side message drafter for asking a friend, faculty mentor, counsellor or hostel contact for support. Three further linkable assets to consider after owner review: (1) an India campus-support directory with institution-verified entries, (2) a printable hostel adjustment and roommate conversation checklist, and (3) a student study/rest planning worksheet. Do not publish a directory until entries are verified and maintained.

### Roundup prospects found in a preliminary search

- TolKaro’s “Best mental health and wellbeing apps in India” comparison: https://tolkaro.com/en-in/business/mental-health-apps — its current list has eight providers and does not mention Unsaid. It is a candidate only if Unsaid is described accurately as a student reflection/resource prototype, not therapy.
- Edutrion’s “8 Best Mental Health Apps for Students in 2026”: https://www.edutrion.com/blog/best-mental-health-apps-for-students — surfaced in search, but direct page verification was unavailable; recheck before outreach.

### Draft outreach (do not send until the domain and contact are real)

**For a student resource roundup**

Subject: Free student support conversation tool for your resource list

Hello, I found your student wellbeing resources page and wanted to suggest one additional free tool: Unsaid’s Student Support Conversation Builder ([PRODUCTION URL]). It helps students draft an editable message to a friend, mentor or campus support contact; the draft stays in the browser and is not submitted by the tool. Unsaid is a student project prototype, not counselling or emergency care. If it fits your criteria, would you consider adding it? I can send an accessibility and data-handling summary once our project details are published.

**For an app comparison editor**

Subject: A student reflection resource for your India wellbeing guide

Hello, your India mental wellbeing guide compares apps and services. Unsaid is a free, browser-based student wellbeing prototype with check-in, planning, resources and support signposting; it is not a therapy app or diagnostic tool. Here is the live site: [PRODUCTION URL]. Please include it only if that category is useful to readers, and label the distinction clearly.

