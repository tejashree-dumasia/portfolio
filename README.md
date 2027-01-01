# Tejashree Dumasia

Static Astro portfolio for [tejashreedumasia.me](https://tejashreedumasia.me). Use Node 24 and npm.

- Run `npm ci`, then `npm run dev` for a local preview.
- Edit `src/data/portfolio.json` to update profile details, projects, education and links. The first two projects have custom covers in `src/pages/index.astro`. Keep Draftly and GoLocal first when using these covers.
- Put public images in `public/media/` and public PDFs in `public/documents/`. Everything in public is served directly. Keep private information outside this repository.
- Run `npm run build` followed by `npm run preview` to check the production build.

## Deployment

Pull requests run the tests and static build. Merging to main runs the Deploy portfolio workflow. It publishes dist to the site branch. Only the workflow should write to site.

Nginx serves /var/www/portfolio/current. A systemd timer checks the public site branch about every two minutes and swaps the symlink after a successful download. No GitHub or SSH secrets are required on the server. The public repository must stay readable.

After publishing, a separate job without repository permissions fetches the
public homepage over HTTPS and compares it with the built HTML. It retries
while the timer catches up. If only verification fails, the site branch has
already been updated. Check the timer and proxy cache before retrying.
Proxies that rewrite HTML can also cause a mismatch.

For a fresh Ubuntu host with Git, Nginx and systemd, copy both scripts from deploy/ together. Once the site branch exists, run `bash install.sh` in that directory with sudo access. This targets the existing upstream HTTPS proxy. Changes to the system scripts require a separate manual update.

Check `systemctl status portfolio-sync.timer` or `journalctl -u portfolio-sync.service`. Trigger an immediate update with `sudo systemctl start portfolio-sync.service`. To roll back, revert the relevant source commit on main and let deployment run again. For an emergency rollback stop the timer and point current to a retained folder under releases. The original Nginx default site is unchanged.

## Optional AdminPort integration

Tracking and the footer count are off while `src/data/adminport.json` has a null
`siteId`. No request goes to AdminPort in that state or in local previews.
Run `node --test` for the browser adapter tests. They use synthetic responses.

Before enabling, verify the following proposed contract against the deployed
AdminPort service over HTTPS. Allow only the portfolio's exact apex and www
origins. Register owner and internal devices and check the exclusions with
synthetic traffic. Then set the public site UUID in a reviewed change.
Keep all credentials out of the static site.

- The tracker at `/tracker/v1/tracker.js` must honor `data-site` and
  `data-consent="required"`, support withdrawal and collect nothing until
  explicit consent. Test opt-out, expiry and deletion end to end. The portfolio
  skips loading the tracker when Global Privacy Control or DNT is set.
- The read-only public endpoint
  `GET /api/v1/public/sites/{siteId}/recognized-browsers` must return only
  `site_id`, `traffic_class` (external), `window_days` (30), `complete` and
  `count`. Allow anonymous CORS reads without credentials or tracking.
  Exclude owner, internal, bot and suspicious traffic on the server. Count
  distinct recognized browsers across the whole rolling window. Session-only
  visits cannot identify distinct browsers. Suppress incomplete or sensitive
  aggregates. Never use the private reporting API for this counter.
- Verify the site remains usable when the service is offline. A missing or
  invalid result leaves the counter hidden. Reset `siteId` to null and publish
  again to disconnect the integration.
