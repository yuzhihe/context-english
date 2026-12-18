import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { test } from 'node:test';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { configuration } from '../config.mjs';
import { createService } from '../service.mjs';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {modulusLength: 2048});
const pool = 'us-west-2_example';
const client = 'contextclient';
const legacy = 'owner@example.test';
const owner = '11111111-1111-4111-8111-111111111111';
const reader = '22222222-2222-4222-8222-222222222222';
const issuer = 'https://cognito-idp.us-west-2.amazonaws.com/' + pool;
const encode = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');

function token(claims) {
  const data = encode({alg:'RS256', kid:'test'}) + '.' + encode({
    token_use:'id', iss:issuer, aud:client, exp:Math.floor(Date.now()/1000) + 600,
    email:legacy, sub:owner, email_verified:true, ...claims
  });
  return data + '.' + sign('sha256', Buffer.from(data), privateKey).toString('base64url');
}

function service(auth = true) {
  const records = new Map();
  const store = {
    get: async k => records.get(k),
    put: async (k, v) => records.set(k, v),
    count: async () => true,
    remove: async k => records.delete(k),
    mutate: async (k, edit) => {
      const value = edit(records.get(k));
      records.set(k, value);
      return value;
    }
  };
  const config = {...configuration({ADMIN_EMAIL:legacy}), ownerSub:owner};
  const verifier = CognitoJwtVerifier.create({userPoolId:pool, tokenUse:'id', clientId:client});
  verifier.cacheJwks({keys:[{...publicKey.export({format:'jwk'}), kid:'test', alg:'RS256'}]});
  const handle = createService({store, config, catalog:{}, verifyIdentity:auth ? jwt => verifier.verify(jwt) : undefined});
  return { records, async call(route, body, session) {
    const response = await handle({
      path:'/api/' + route,
      method:body === undefined ? 'GET' : 'POST',
      body,
      headers:{origin:config.origins[0], ...(session ? {authorization:'Bearer ' + session} : {})}
    });
    return {status:response.status, ...JSON.parse(response.body)};
  }};
}

test('only the configured, verified Cognito identity inherits the English records', async () => {
  const {call, records} = service();
  const saved = {progress:{}, preferences:{theme:'dark'}, lastArticle:null};
  const words = {test:{term:'test',updatedAt:100}};
  records.set('state:' + legacy, saved);
  records.set('favorites:' + legacy, words);
  const login = await call('zyulux-session', {idToken:token({email:'new-address@example.test'})});
  assert.equal(login.status, 200);
  assert.deepEqual(login.state, saved);
  assert.deepEqual(login.favorites, words);
  assert.equal(login.user.admin, true);
  assert.equal(login.user.email, 'new-address@example.test');
  assert.deepEqual((await call('session', undefined, login.token)).favorites, words);

  const other = await call('zyulux-session', {idToken:token({sub:reader})});
  assert.equal(other.status, 200);
  assert.equal(other.user.admin, false);
  assert.deepEqual(other.favorites, {});
  const write = await call('state', {progress:{}, preferences:{theme:'light',size:'normal',updatedAt:150}}, other.token);
  assert.equal(write.status, 200);
  assert.equal(records.get('state:cognito:' + reader).preferences.theme, 'light');
  const saveSize = sizeOffset => call('state', {progress:{}, preferences:{theme:'light',size:'large',sizeOffset,updatedAt:160}}, other.token);
  assert.equal((await saveSize(6)).status, 200);
  assert.equal(records.get('state:cognito:' + reader).preferences.sizeOffset, 6);
  for (const invalid of [7,-4,1.5,'2']) assert.equal((await saveSize(invalid)).status, 400);
  assert.deepEqual(records.get('state:' + legacy), saved);
  await call('logout', {}, login.token);
  assert.equal((await call('session', undefined, login.token)).user, null);
});

test('unverified, expired, wrong issuer, wrong client and non-ID tokens are rejected', async () => {
  const {call} = service();
  for (const claims of [
    {email_verified:false}, {exp:1}, {iss:issuer + 'other'},
    {aud:'other-client'}, {token_use:'access'}, {}
  ]) {
    const jwt = token(claims);
    const altered = Object.keys(claims).length ? jwt : jwt.replace(/\.[^.]+$/, '.invalid');
    assert.equal((await call('zyulux-session', {idToken:altered})).status, 401);
  }
  assert.equal((await call('register', {})).status, 410);
  assert.equal((await call('login', {})).status, 410);
});

test('the fallback build accepts a sixth registration during deployment', async () => {
  const {call} = service(false);
  for (let n = 0; n < 6; n++) {
    assert.equal((await call('register', {email:n + '@example.test', password:'A test passphrase'})).status, 200);
  }
});
