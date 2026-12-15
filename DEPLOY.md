# Deploying on GitHub Pages with your own domain

The site is plain static files at the repository root, so GitHub Pages can serve it directly with no build step on GitHub.

## 1. Publish

1. Push this repository to GitHub (public repository, or private on a paid plan).
2. Repository → **Settings → Pages**.
3. **Source:** *Deploy from a branch*. **Branch:** `main`, folder **`/ (root)`** → **Save**.
4. After a minute the site is live at `https://<username>.github.io/<repository>/`.

`.nojekyll` is included so GitHub serves the files as they are without running Jekyll.

## 2. Add your custom domain

Decide on either a subdomain (`obg.example.com`, recommended) or the apex domain (`example.com`).

### a) Verify the domain first (prevents takeover)

GitHub → your profile **Settings → Pages → Add a domain**. GitHub shows a TXT record:

| Type | Name | Value |
|---|---|---|
| TXT | `_github-pages-challenge-<username>` (on your domain) | the code GitHub gives |

Add it at your DNS provider, then click **Verify**.

### b) DNS records

**Subdomain** (e.g. `obg.example.com`):

| Type | Name | Value |
|---|---|---|
| CNAME | `obg` | `<username>.github.io` |

**Apex domain** (`example.com`): four A records and, for IPv6, four AAAA records:

| Type | Name | Value |
|---|---|---|
| A | `@` | 185.199.108.153 |
| A | `@` | 185.199.109.153 |
| A | `@` | 185.199.110.153 |
| A | `@` | 185.199.111.153 |
| AAAA | `@` | 2606:50c0:8000::153 |
| AAAA | `@` | 2606:50c0:8001::153 |
| AAAA | `@` | 2606:50c0:8002::153 |
| AAAA | `@` | 2606:50c0:8003::153 |

Also add `www` as a CNAME to `<username>.github.io`; GitHub redirects between the apex and `www` automatically.

Do not use wildcard DNS records (`*.example.com`) pointing at GitHub.

### c) Tell GitHub the domain

Repository → **Settings → Pages → Custom domain** → enter the domain → **Save**. This commits a `CNAME` file at the repository root containing the domain (you can also create it yourself: one line, e.g. `obg.example.com`). Keep that file; the build does not delete it.

### d) HTTPS

Once DNS has propagated (minutes to 24 hours), tick **Enforce HTTPS** on the same page. GitHub issues a Let's Encrypt certificate automatically. The service worker (offline mode) only runs over HTTPS.

Check DNS from a terminal:

```bash
dig obg.example.com +noall +answer
```

## 3. Updating the site

```bash
python3 tools/build.py
```

```bash
git add -A && git commit -m "Update content" && git push
```

Pages redeploys in about a minute. The build gives every release a new version string, so returning visitors get fresh files.

Official documentation: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site
