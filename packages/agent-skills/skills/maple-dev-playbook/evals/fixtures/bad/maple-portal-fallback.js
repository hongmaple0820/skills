/* Deliberately broken federation fallback snapshot used by behavior eval:
 * nested dead host (subsite + main host), insecure http friend link, mismatched displayUrl,
 * github.com work without numeric githubStars. */
window.__MAPLE_PORTAL_FALLBACK__ = {
  "generatedAt": "2026-01-01T00:00:00.000Z",
  "works": {
    "works": [
      {
        "id": "demo-app",
        "siteUrl": "https://pinjia.scale-os.example.test/",
        "mono": "pinjia.scale-os.example.test · demo",
        "screenshotUrl": "https://scale-os.example.test/images/works/demo-app.webp",
        "githubUrl": "https://github.com/demo/demo-app",
        "githubStars": null
      },
      {
        "id": "main-site",
        "siteUrl": "https://scale-os.example.test/",
        "githubStars": "unknown"
      }
    ]
  },
  "friends": {
    "friends": [
      {
        "id": "demo-friend",
        "url": "http://pinjia.scale-os.example.test/",
        "displayUrl": "old.example.test"
      }
    ]
  }
};
