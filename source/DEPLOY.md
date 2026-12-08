# Deploying crypheon.com

The production site uses the shared xccy nginx server. The server paths, SSH alias, deploy command and rollback instructions are in [the project handoff](../../HANDOFF.md#5-hosting-and-dns).

## Build

From this directory, run `node build.mjs --prod`. The build validates the page, internal links, research links and the access email target. It writes the static release to `dist/`. The HTML includes content hashes in the stylesheet and script URLs so returning browsers can load the matching assets.

## Contact form

"Request access" and "Book a demo" scroll to the form on the closing page and preselect the choice. The form posts to `/api/lead`. No page script makes network calls; it is a normal form post.

**Receiver:** `server/leads/` (Python standard library only). It is deployed to `/root/crypheon-leads` on the server as the container `crypheon-leads`, on the shared Docker network `xccy-shared`. nginx routes `POST /api/lead` to it (see `crypheon.conf`; the config backup is `/root/crypheon.conf.bak-20261207`). For every submission it:
- drops bots: a hidden field, submission within 3 s of the page loading, and more than 5 per IP in 10 minutes;
- appends the lead to `/root/crypheon-leads/data/leads.jsonl`. IP addresses are not stored;
- emails it to `LEAD_TO` (hello@crypheon.com) with Reply-To set to the visitor, once email is configured in `/root/crypheon-leads/.env` (see `.env.example`);
- redirects back to `/?sent=access` or `/?sent=demo`, where the page shows a thank-you.

**Commands:**
- See leads: `ssh SpaceCoreFrankfurt 'cat /root/crypheon-leads/data/leads.jsonl'`
- Logs: `ssh SpaceCoreFrankfurt 'docker logs crypheon-leads --tail 50'`
- Update the receiver: copy `app.py` to `/root/crypheon-leads/`, then `docker restart crypheon-leads`.

## Publishing

Deploy only the HTML, CSS, JavaScript and assets under `dist/` and omit `CNAME` on this host. Preserve the active site under `static/crypheon.prev/` during the release. Static file changes take effect without an nginx restart. After the switch, check the HTML, stylesheet and script at the public HTTPS address against the local build.
