## **RSI Enhanced** ##

RSI Enhanced is an extension for Cloud Imperium Games RSI website. It gives you more control over Spectrum’s appearance and adds practical tools to the RSI pages you already use.
This extension covers these areas;
- Spectrum
- Roadmap (Release view)
- Dev Tracker
- Comm-link
- Patch notes
- Funding
- Organisations (both main page and org pages)
- Pledge store
- Ship matrix
- My Hangar
- Terms of Service

RSI Website and Spectrum functions can be turned off if you do not like them. For example you can turn off forum enhancements.

For detailed functionality and features please read the Detailed User guide.

This only currently supports chromium based browsers. Non-chromium support will be looked at in the future.

This GitHub serves as a location for the source files for the extension. As per licensing you have permission to download and modify the source code. I only ask that you credit me when feasible.

Chrome version is available at: https://chromewebstore.google.com/detail/rsi-enhanced/dhpcnkklknjpbncbebljoefdnkikgcmi

Firefox version is available at: https://addons.mozilla.org/en-GB/firefox/addon/rsi-enhanced/

**Disclaimer:**
This extension was made using AI. I do not claim to be a programmer or know how to code. I, as a backer, just wanted better functionality and experience while using CIG's website. This was meant to be a personal extension but it grew over time and I thought it would be more beneficial to release it to everyone.
If you do not like that AI was used, I do encourage you to use other extensions that adds some functionality like HangerXPLOR or CCU Game. They are very good and informative extensions.

RSI Enhanced does not rewrite or permanently modify the RSI website’s source code. It uses CSS to change the appearance of supported page elements in your browser. Some interactive features also use browser-side scripts; these do not alter RSI’s website files or server code.

**Data and permissions:**
Your preferences and saved items are kept in your browser’s local extension storage. RSI Enhanced has no analytics or telemetry. The funding history feature reads a public Google Sheet (Thank you to CCUGame for the sheet); Google receives the usual request details, such as your IP address and request time. That request does not include RSI account or Hangar information. The extension does not include analytics or telemetry and does not upload your settings or Hangar details to an extension developer service. Conversation expansion and Hangar page tools make read-only requests to RSI on the same site when you use them. No user information is gathered for external use or to be sold to third parties. Everything is stored locally.

---

## Screenshots ##

<img width="2539" height="1166" alt="image" src="https://github.com/user-attachments/assets/9d7fd666-93bd-49a6-a663-43d10da6c05b" />

<img width="1154" height="1150" alt="image" src="https://github.com/user-attachments/assets/94b93900-3ac5-4e7d-ba6f-0f9b40448506" />

<img width="2553" height="1143" alt="image" src="https://github.com/user-attachments/assets/2b4d5d4f-a875-4416-89f5-cc0a0ad59ce2" />

<img width="2548" height="1168" alt="image" src="https://github.com/user-attachments/assets/32284a27-544b-46bb-b574-9a5b66fb611d" />

There are many other areas of the site that has been redesigned I would invite you to explore the site and see how different it looks.

Star Citizen , Squadron 42 , Roberts Space Industries , and Cloud Imperium  are registered trademarks of Cloud Imperium Rights LLC


### Project website content

The website uses GitHub Pages and Jekyll. Pages CMS edits the content files below; page layouts, section order, styling and components remain in the templates.

- **News articles:** `_news/*.md` — article title, date, category, summary, body, featured state, `meta_note` and visibility.
- **Roadmap:** `_data/roadmap.json` — generations, milestones, technologies and the roadmap note.
- **Site settings:** `_data/site_settings.json` — public version/status and News/Roadmap headings and explanatory copy.
- **Homepage content:** `_data/homepage.json` — homepage wording, quick facts, feature descriptions, setup steps, privacy copy and calls to action.
- **Screenshot gallery:** `_data/gallery.json` — ordered cards, captions, alt text and descriptions. The Website images library stores uploads in `website/assets/`.
- **FAQs:** `_data/faq.json` — questions, answers and optional related links.
- **Navigation and shared links:** `_data/site_links.json` — labels and destinations for navigation, store buttons and the footer.
- **Release notes:** `_release_notes/*.md` — versioned summaries and grouped changes, displayed newest first.

Pages CMS saves changes as GitHub commits, then GitHub Pages rebuilds the site. This repository is public: setting a News article or release note to unpublished hides it from the generated site, but its source file and Git history remain publicly readable. Do not use draft flags for private material. Pages CMS does not schedule a later rebuild, so publication changes take effect after the next site build. Keep the current public version set to the released version.
