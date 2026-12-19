import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createService, hash } from '../service.mjs';

test('progress precedes completion, stays private to a session and is removed afterwards', async () => {
  const origin='https://example.test', streamId=crypto.randomUUID();
  const records=new Map(['a','b'].map(c=>[`session:${hash(c.repeat(43))}`,{email:'reader@example.test'}]));
  const published=Promise.withResolvers();
  const store={
    get:async key=>records.get(key),
    put:async (key,value)=>{
      records.set(key,value);
      if(key.startsWith('ai-progress:'))published.resolve();
    },
    remove:async key=>records.delete(key),
    count:async ()=>true, reserve:async ()=>true
  };
  let controller;
  const body=new ReadableStream({start(c){controller=c;}});
  const handle=createService({
    config:{origins:[origin],apiKey:'test'},store,catalog:{22:{parts:[]}},
    fetchImpl:async (_,options)=>{
      assert.equal(JSON.parse(options.body).stream,true);
      return new Response(body,{headers:{'Content-Type':'text/event-stream'}});
    }
  });
  const request=(path,token='a')=>handle({path:'/api/'+path,method:'POST',
    headers:{origin,authorization:`Bearer ${token.repeat(43)}`},
    body:{streamId,action:'chat',article:'22',question:'intuitive?'}});
  const answer=request('ai');
  function send(content,finish_reason=null) {
    const event={choices:[{delta:{content,reasoning_content:'private'},finish_reason}]};
    const bytes=Buffer.from(`data: ${JSON.stringify(event)}\r\n\r\n`);
    const cut=bytes.indexOf('凭')+1;
    if(cut)controller.enqueue(bytes.subarray(0,cut));
    controller.enqueue(bytes.subarray(cut));
  }
  send('{"reply":"凭直觉\\u');
  await published.promise;
  const progress=async token=>JSON.parse((await request('ai-progress',token)).body);
  assert.deepEqual(await progress('a'),{reply:'凭直觉'});
  assert.deepEqual(await progress('b'),{reply:''});
  send('7684\\n\\n“直观”"}','stop');
  controller.close();
  const response=await answer;
  assert.equal(JSON.parse(response.body).result.reply,'凭直觉的\n\n“直观”');
  assert.deepEqual(await progress('a'),{reply:''});
  assert.equal(JSON.parse((await request('ai')).body).cached,true);
});
