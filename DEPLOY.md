# Deploy to GitHub Pages

## Prerequisites
- Node.js 18+
- A GitHub account
- Git installed

---

## Step 1 — Create a GitHub repository

1. Go to https://github.com/new
2. Name it **csharp-reviewer**
3. Set it to **Public**
4. Do NOT initialize with README (you already have code)
5. Click **Create repository**

---

## Step 2 — Edit package.json

Open `package.json` and replace `YOUR-USERNAME` with your actual GitHub username:

```json
"homepage": "https://YOUR-USERNAME.github.io/csharp-reviewer",
```

Also edit `vite.config.js` if you used a different repo name:

```js
base: '/csharp-reviewer/',  // must match your repo name exactly
```

---

## Step 3 — Push your code

In the project folder, run:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/csharp-reviewer.git
git push -u origin main
```

---

## Step 4 — Deploy to GitHub Pages

```bash
npm run deploy
```

This runs `npm run build` then pushes the `dist/` folder to the `gh-pages` branch automatically.

---

## Step 5 — Enable GitHub Pages in repo settings

1. Go to your repo on GitHub
2. Click **Settings** → **Pages** (left sidebar)
3. Under **Source**, select **Deploy from a branch**
4. Set branch to **gh-pages** and folder to **/ (root)**
5. Click **Save**

---

## Step 6 — Visit your live app

After 1–2 minutes, your app will be live at:

```
https://YOUR-USERNAME.github.io/csharp-reviewer/
```

---

## Updating the app

Any time you make changes, run:

```bash
git add .
git commit -m "Your change description"
git push
npm run deploy
```

The site updates in ~1 minute.
