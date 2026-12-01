# backend — Lambda `context-english-api`

The ce backend (login/accounts, AI Q&A with budget limits, favourites/生词本 sync). AWS us-west-2, account 102001484447.
Served through the Lambda function URL used by `runtime-config.js`; data in DynamoDB (`CONTEXT_TABLE`), API key in Secrets Manager (`CMD_SECRET_ARN`).
Infrastructure (function, role, table, URL) was created by CloudFormation stack `context-english-backend`.

- Files: `lambda.mjs` (handler), `service.mjs` (routes/logic), `store.mjs` (DynamoDB), `config.mjs` (reads env vars), `content.json` (article catalogue used by the AI), `package*.json` (deps; `node_modules` is installed at deploy time from the lock file).
- This folder is not published to the website (amplify.yml copies an explicit file list).

## Deploy
Merging to `master` with changes under `backend/` runs `.github/workflows/deploy-backend.yml`: `npm ci`, zip, `update-function-code`, then `publish-version` (description `git <sha>`). It can also be run by hand from the Actions tab (workflow_dispatch).
GitHub signs in to AWS with OIDC as role `gh-deploy-context-english-api` (can only update/publish/read this one function, only from master). No AWS keys are stored in GitHub.

**Not in git, change manually in Lambda:** environment variables, secrets, memory/timeout/runtime, function URL/CORS. Never commit keys.

## Roll back
- Quickest: `git revert` the change and merge — the workflow redeploys the old code.
- Or point Lambda back to a previous version's code: find it with `aws lambda list-versions-by-function --function-name context-english-api`, download it (`aws lambda get-function --function-name context-english-api --qualifier <N>` → `Code.Location`) and `aws lambda update-function-code --zip-file fileb://<that zip>`.

## Zyulux login rollout

CanJournal's `canjournal-backend` stack owns the shared Cognito user pool and both web app clients. Deploy both repositories' code before enabling unified sign-in. The Amplify build injects the public client ID from `ZYULUX_AUTH_CLIENT_ID`. A build with that variable unset shows the existing account form.

Before cutover, verify the owner's existing, confirmed Cognito account and take DynamoDB backups of the English and CanJournal tables. Record the owner account's Cognito `sub`. The English backend binds that exact subject to the existing `state:<ADMIN_EMAIL>` and `favorites:<ADMIN_EMAIL>` keys. Existing browser caches use the same storage ID. Future accounts get their own keys based on their Cognito subject. The association requires no rewrite of the English learning records.

Set these Lambda environment variables together while retaining the existing entries.

- `ZYULUX_AUTH_POOL_ID` from the CanJournal stack's `UserPoolId` output.
- `ZYULUX_AUTH_CLIENT_ID` from `ContextEnglishClientId`.
- `ZYULUX_LEGACY_OWNER_SUB` to the verified owner subject.

Set the Amplify production branch's `ZYULUX_AUTH_CLIENT_ID` to the same public app client ID and rebuild. Confirm sign-in on both production domains in one browser and verify the owner's existing notebook and progress in both sites. To revert the switch, remove the three Lambda variables together, remove the Amplify variable and rebuild. The original English keys are also used by the fallback login.
