import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { readFile } from 'node:fs/promises';
import { configuration } from './config.mjs';
import { CloudStore } from './store.mjs';
import { createService } from './service.mjs';
const config=configuration(),store=await CloudStore.open(process.env.CONTEXT_TABLE);
const catalog=JSON.parse(await readFile(new URL('./content.json',import.meta.url),'utf8'));
const verifier = config.userPoolId && CognitoJwtVerifier.create({
  userPoolId:config.userPoolId, clientId:config.clientId, tokenUse:'id'
});
const handle=createService({store,config,catalog,verifyIdentity:verifier ? token => verifier.verify(token) : undefined});
export async function handler(event) {
  if(event.body&&Buffer.byteLength(event.body)>24000)return {statusCode:413,headers:{'content-type':'application/json'},body:JSON.stringify({error:'请求过大。'})};
  const response=await handle({method:event.requestContext.http.method,path:event.rawPath,headers:event.headers,body:event.isBase64Encoded?Buffer.from(event.body,'base64').toString():event.body,ip:event.requestContext.http.sourceIp});
  // Function URL supplies CORS headers; returning them twice breaks browser requests.
  const headers=Object.fromEntries(Object.entries(response.headers).filter(([name])=>!name.toLowerCase().startsWith('access-control-')));
  return {statusCode:response.status,headers,body:response.body};
}
