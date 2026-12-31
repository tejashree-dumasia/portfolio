# Tejashree Dumasia

Static Astro portfolio for [tejashreedumasia.me](https://tejashreedumasia.me). Use Node 24 and npm.

- Run `npm ci`, then `npm run dev` for a local preview.
- Edit `src/data/portfolio.json` to update profile details, projects, education and links. The first two projects have custom covers in `src/pages/index.astro`. Keep Draftly and GoLocal first when using these covers.
- Put public images in `public/media/` and public PDFs in `public/documents/`. Everything in public is served directly. Keep private information outside this repository.
- Run `npm run build` followed by `npm run preview` to check the production build.

## Deployment

Merging to main runs the Deploy portfolio workflow. It publishes dist to the site branch. Only the workflow should write to site. There is no test or pull-request workflow.

Nginx serves /var/www/portfolio/current. A systemd timer checks the public site branch about every two minutes and swaps the symlink after a successful download. No GitHub or SSH secrets are required on the server. The public repository must stay readable.

For a fresh Ubuntu host with Git, Nginx and systemd, copy both scripts from deploy/ together. Once the site branch exists, run `bash install.sh` in that directory with sudo access. This targets the existing upstream HTTPS proxy. Changes to the system scripts require a separate manual update.

Check `systemctl status portfolio-sync.timer` or `journalctl -u portfolio-sync.service`. Trigger an immediate update with `sudo systemctl start portfolio-sync.service`. To roll back, revert the relevant source commit on main and let deployment run again. For an emergency rollback stop the timer and point current to a retained folder under releases. The original Nginx default site is unchanged.
