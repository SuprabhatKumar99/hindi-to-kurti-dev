# Publish HindiType on GitHub Pages

## Recommended path • GitHub Actions

1. Extract the source ZIP. Open the HindiType folder in VS Code. The repository root must contain package.json, index.html, src, public and the hidden .github folder. Do not upload the ZIP itself.
2. Create an empty GitHub repository, for example HindiType. Use a public repository if required by your plan. Check that publishing the code, corpus and included licences is appropriate for your account. Never add backups or personal documents.
3. Open Git Bash in that folder. Replace YOUR_USERNAME and use your repository name if you chose another one. These commands are for a new empty repository.

```bash
git init -b main
git add .
git status
git commit -m "Release HindiType offline MVP 2.0 Beta"
git remote add origin https://github.com/YOUR_USERNAME/HindiType.git
git push -u origin main
```

4. In the repository select Settings → Pages → Build and deployment → Source → GitHub Actions. Enable Actions if disabled. If the first run started before Pages was enabled, select Actions → HindiType Pages → Run workflow → main. You can also rerun the failed deployment job.
5. The workflow installs dependencies with npm ci, runs lint and tests, type-checks, builds, verifies the site under a nested path in Chromium, then publishes dist through the github-pages environment. Pull requests only verify. Later pushes to main deploy automatically.
6. Open the URL shown in the deployment summary. The usual project URL is https://YOUR_USERNAME.github.io/HindiType/ with a trailing slash. No secret, backend or API key is required. Do not put secrets into public assets.

## Existing repository

Create a branch in a fresh clone of your existing repository. Copy the source files into its root including .github/workflows/ci.yml. Remove obsolete deployment workflows and old noncommercial model assets from the release tree. Review the diff and use a pull request. Change main in the workflow if you deploy from a different default branch. Avoid force pushes.

## Prebuilt alternative

The static ZIP has index.html at its root. Extract its contents to the root of a separate gh-pages branch and select Settings → Pages → Deploy from a branch → gh-pages → /(root). Keep .nojekyll and every asset folder. Choose one deployment method. The static branch does not rebuild when source files change.

## Launch check

Visit the live URL once online. Check that the status says Offline assets ready. Reload, turn the network off and reopen the same URL. Test Hindi entry, OCR, PDF, Word and backup restoration with sample text. If updating, save first and accept Update available. If assets are missing, check the Actions logs and the path of the deployed artifact before clearing anything. Clearing site data can erase your work.

Localhost and the published domain use separate storage. Download a backup on the earlier site and import it on the new one. Use a dedicated origin for sensitive data. Other project pages on the same hostname may share browser storage. The host serves static assets and receives ordinary web requests.

Official documentation https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
