# GitHub upload guide — Milestone 1

Target repository: `swathipriyapavalla/AIMAPSTUDIO`
Target branch: `milestone-1-agent-platform`

## Recommended method (GitHub Desktop on a computer)

1. Install GitHub Desktop and sign in to the GitHub account that owns `AIMAPSTUDIO`.
2. Choose **File → Clone repository**, select `swathipriyapavalla/AIMAPSTUDIO`, and clone it to your computer.
3. In GitHub Desktop, choose **Current branch → milestone-1-agent-platform**. Confirm the branch name before copying files.
4. Extract this ZIP. Open the folder `WEB_GRAFIX_AI_Interior_Studio_Production` inside it.
5. Copy the *contents* of that folder (including hidden files such as `.env.example`, if your file manager shows them) into the cloned `AIMAPSTUDIO` folder. Do not copy a nested `.git` folder if one is present. Allow files to merge; review any overwrite prompt.
6. In GitHub Desktop, review the changed-file list. Enter summary `Add WEB GRAFIX AI Milestone 1 platform` and choose **Commit to milestone-1-agent-platform**.
7. Click **Push origin**. Wait for GitHub Desktop to confirm the push.
8. Open `https://github.com/swathipriyapavalla/AIMAPSTUDIO/tree/milestone-1-agent-platform` and verify that the source folders and `GITHUB_UPLOAD_GUIDE.md` appear.

## Terminal alternative

After cloning the repository and changing into its local folder:

```bash
git switch milestone-1-agent-platform
# Copy the extracted project folder's CONTENTS into this repository folder.
git status
git add -A
git commit -m "Add WEB GRAFIX AI Milestone 1 platform"
git push -u origin milestone-1-agent-platform
```

Do not run these commands from inside the extracted project folder unless it is the cloned repository. The `.git` directory belongs to the cloned repository.

## Important

- Keep `main` unchanged; commit and push only while `milestone-1-agent-platform` is checked out.
- Never upload your real `.env` file, API keys, service-role keys, or passwords. Use `.env.example` as a template and configure secrets in Render/Supabase separately.
- A successful local commit is not proof of a successful push. Verify the branch on GitHub after pushing.
- The project has not yet been fully validated by dependency installation, typecheck, automated tests, production build, or live service integration. Review `docs/IMPLEMENTATION_STATUS.md` and `docs/PRODUCTION_GAPS.md` before production use.
