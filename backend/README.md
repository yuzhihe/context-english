# backend — Lambda `context-english-api`

The ce backend (login/accounts, AI Q&A with budget limits, favourites/生词本 sync). AWS us-west-2, account 102001484447.
Served through the Lambda function URL used by `runtime-config.js`; data in DynamoDB (`CONTEXT_TABLE`), API key in Secrets Manager (`CMD_SECRET_ARN`).
Infrastructure (function, role, table, URL) was created by CloudFormation stack `context-english-backend`.

- Files: `lambda.mjs` (handler), `service.mjs` (routes/logic), `store.mjs` (DynamoDB), `config.mjs` (reads env vars), `content.json` (article catalogue used by the AI), `package*.json` (deps; `node_modules` is installed at deploy time from the lock file).
- This folder is not published to the website (amplify.yml copies an explicit file list).

## Deploy
> Status 2026-10-27: the workflow file `.github/workflows/deploy-backend.yml` is waiting to be pushed (needs GitHub `workflow` permission). Until it lands, deploy by hand: zip the files as the workflow does and run `aws lambda update-function-code` + `aws lambda publish-version`.

Merging to `master` with changes under `backend/` runs `.github/workflows/deploy-backend.yml`: `npm ci`, zip, `update-function-code`, then `publish-version` (description `git <sha>`). It can also be run by hand from the Actions tab (workflow_dispatch).
GitHub signs in to AWS with OIDC as role `gh-deploy-context-english-api` (can only update/publish/read this one function, only from master). No AWS keys are stored in GitHub.

**Not in git, change manually in Lambda:** environment variables, secrets, memory/timeout/runtime, function URL/CORS. Never commit keys.

## Roll back
- Quickest: `git revert` the change and merge — the workflow redeploys the old code.
- Or point Lambda back to a previous version's code: find it with `aws lambda list-versions-by-function --function-name context-english-api`, download it (`aws lambda get-function --function-name context-english-api --qualifier <N>` → `Code.Location`) and `aws lambda update-function-code --zip-file fileb://<that zip>`.
