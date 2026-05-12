# CSharp Reviewer

An AI-powered C# code review tool. Upload your entire project, Claude analyzes every file for issues (security, performance, style, null safety, etc.), you approve which fixes to apply, then Claude implements them all — and you download the updated files.

## Features

- Multi-file project upload (drag & drop or file picker)
- Automated review with severity levels: critical / warning / suggestion
- Per-issue triage: enable/disable/edit/delete before implementing
- Diff view to inspect every change
- Download individual files or all at once

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Deploy to GitHub Pages

See DEPLOY.md for step-by-step instructions.
