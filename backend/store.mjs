import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
export class LocalStore {
  constructor(db) { this.db = db; db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS records (key TEXT PRIMARY KEY, value TEXT NOT NULL, expires INTEGER)'); }
  static async open(path) { mkdirSync(dirname(path), { recursive: true, mode: 0o700 }); const { DatabaseSync } = await import('node:sqlite'); return new LocalStore(new DatabaseSync(path)); }
  async get(key) { const row = this.db.prepare('SELECT value, expires FROM records WHERE key=?').get(key); if (!row || row.expires && row.expires < Date.now()) return null; return JSON.parse(row.value); }
  async put(key, value, expires = null, absent = false) {
    if (absent) { try { this.db.prepare('INSERT INTO records VALUES (?,?,?)').run(key,JSON.stringify(value),expires); } catch { const e = new Error('Already exists'); e.code = 'EXISTS'; throw e; } }
    else this.db.prepare('INSERT OR REPLACE INTO records VALUES (?,?,?)').run(key,JSON.stringify(value),expires);
  }
  async remove(key) { this.db.prepare('DELETE FROM records WHERE key=?').run(key); }
  async mutate(key, operation) { const row = this.db.prepare('SELECT value FROM records WHERE key=?').get(key); const value = operation(row ? JSON.parse(row.value) : null); this.db.prepare('INSERT OR REPLACE INTO records VALUES (?,?,NULL)').run(key, JSON.stringify(value)); return value; }
  async count(key, limit, expires) {
    const row = this.db.prepare('SELECT value FROM records WHERE key=?').get(key), count = row ? JSON.parse(row.value).count : 0;
    if (count >= limit) return false;
    await this.put(key,{count:count+1},expires); return true;
  }
  async register(userKey, user, dayKey, limit, expires) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      if (this.db.prepare('SELECT key FROM records WHERE key=?').get(userKey)) { this.db.exec('ROLLBACK'); return 'EXISTS'; }
      const row=this.db.prepare('SELECT value FROM records WHERE key=?').get(dayKey), count=row?JSON.parse(row.value).count:0;
      if(count>=limit) { this.db.exec('ROLLBACK'); return 'FULL'; }
      this.db.prepare('INSERT INTO records VALUES (?,?,NULL)').run(userKey,JSON.stringify(user));
      this.db.prepare('INSERT OR REPLACE INTO records VALUES (?,?,?)').run(dayKey,JSON.stringify({count:count+1}),expires);
      this.db.exec('COMMIT');return 'CREATED';
    } catch(error) { this.db.exec('ROLLBACK');throw error; }
  }
  async reserve(entries) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const values = entries.map(entry => { const row = this.db.prepare('SELECT value FROM records WHERE key=?').get(entry.key); const old = row ? JSON.parse(row.value) : {calls:0,tokens:0,cost:0}; return {...entry,value:{calls:old.calls+1,tokens:old.tokens+entry.tokens,cost:old.cost+entry.cost}}; });
      if (values.some(e => e.value.calls > e.callsLimit || e.value.tokens > e.tokensLimit || e.value.cost > e.costLimit)) { this.db.exec('ROLLBACK'); return false; }
      for (const e of values) this.db.prepare('INSERT OR REPLACE INTO records VALUES (?,?,?)').run(e.key,JSON.stringify(e.value),e.expires);
      this.db.exec('COMMIT'); return true;
    } catch(error) { this.db.exec('ROLLBACK'); throw error; }
  }
  cleanup() { this.db.prepare('DELETE FROM records WHERE expires IS NOT NULL AND expires < ?').run(Date.now()); }
}
export class CloudStore {
  constructor(client, sdk, table) { this.client=client; this.sdk=sdk; this.table=table; }
  static async open(table) { const sdk=await import('@aws-sdk/client-dynamodb'); return new CloudStore(new sdk.DynamoDBClient({}),sdk,table); }
  async get(key) { const {Item}=await this.client.send(new this.sdk.GetItemCommand({TableName:this.table,Key:{pk:{S:key}},ConsistentRead:true})); if (!Item || Item.expires && Number(Item.expires.N)*1000 < Date.now()) return null; return Item.value ? JSON.parse(Item.value.S) : Object.fromEntries(['count','calls','tokens','cost'].filter(k=>Item[k]).map(k=>[k,Number(Item[k].N)])); }
  async put(key,value,expires=null,absent=false) { try { await this.client.send(new this.sdk.PutItemCommand({TableName:this.table,Item:{pk:{S:key},value:{S:JSON.stringify(value)},...(expires?{expires:{N:String(Math.ceil(expires/1000))}}:{})},...(absent?{ConditionExpression:'attribute_not_exists(pk)'}:{})})); } catch(error) { if(error.name==='ConditionalCheckFailedException')error.code='EXISTS';throw error; } }
  async remove(key) { await this.client.send(new this.sdk.DeleteItemCommand({TableName:this.table,Key:{pk:{S:key}}})); }
  async mutate(key, operation) {
    for(let attempt=0;attempt<5;attempt++) {
      const {Item}=await this.client.send(new this.sdk.GetItemCommand({TableName:this.table,Key:{pk:{S:key}},ConsistentRead:true}));
      const value=operation(Item?.value?JSON.parse(Item.value.S):null),revision=Number(Item?.revision?.N||0);
      try { await this.client.send(new this.sdk.PutItemCommand({TableName:this.table,Item:{pk:{S:key},value:{S:JSON.stringify(value)},revision:{N:String(revision+1)}},ConditionExpression:!Item?'attribute_not_exists(pk)':Item.revision?'revision = :r':'attribute_not_exists(revision)',...(Item?.revision?{ExpressionAttributeValues:{':r':{N:String(revision)}}}:{})}));return value; }
      catch(error) { if(error.name!=='ConditionalCheckFailedException')throw error; }
    }
    throw new Error('State update conflict');
  }
  async count(key,limit,expires) {
    try { await this.client.send(new this.sdk.UpdateItemCommand({TableName:this.table,Key:{pk:{S:key}},UpdateExpression:'SET expires = :e ADD #n :one',ConditionExpression:'attribute_not_exists(#n) OR #n < :limit',ExpressionAttributeNames:{'#n':'count'},ExpressionAttributeValues:{':e':{N:String(Math.ceil(expires/1000))},':one':{N:'1'},':limit':{N:String(limit)}}}));return true; }
    catch(error) { if(error.name==='ConditionalCheckFailedException')return false;throw error; }
  }
  async register(userKey, user, dayKey, limit, expires) {
    for(let attempt=0;attempt<5;attempt++) {
      try {
        await this.client.send(new this.sdk.TransactWriteItemsCommand({TransactItems:[
          {Put:{TableName:this.table,Item:{pk:{S:userKey},value:{S:JSON.stringify(user)}},ConditionExpression:'attribute_not_exists(pk)'}},
          {Update:{TableName:this.table,Key:{pk:{S:dayKey}},UpdateExpression:'SET expires = :e ADD #n :one',ConditionExpression:'attribute_not_exists(#n) OR #n < :limit',ExpressionAttributeNames:{'#n':'count'},ExpressionAttributeValues:{':e':{N:String(Math.ceil(expires/1000))},':one':{N:'1'},':limit':{N:String(limit)}}}}
        ]}));
        return 'CREATED';
      } catch(error) {
        if(error.name!=='TransactionCanceledException')throw error;
        const reasons=error.CancellationReasons||[];
        if(reasons[0]?.Code==='ConditionalCheckFailed')return 'EXISTS';
        if(reasons[1]?.Code==='ConditionalCheckFailed')return 'FULL';
        if(reasons.some(r=>!['None','TransactionConflict'].includes(r.Code)))throw error;
        if(await this.get(userKey))return 'EXISTS';
        if((await this.get(dayKey))?.count>=limit)return 'FULL';
        if(attempt===4)throw error;
        await new Promise(resolve=>setTimeout(resolve,20*(attempt+1)));
      }
    }
  }
  async reserve(entries) {
    if(entries.some(e=>e.tokens>e.tokensLimit||e.cost>e.costLimit))return false;
    try { await this.client.send(new this.sdk.TransactWriteItemsCommand({TransactItems:entries.map(e=>({Update:{TableName:this.table,Key:{pk:{S:e.key}},UpdateExpression:'SET expires = :e ADD calls :one, tokens :tokens, #cost :cost',ConditionExpression:'(attribute_not_exists(calls) OR calls < :cl) AND (attribute_not_exists(tokens) OR tokens <= :tl) AND (attribute_not_exists(#cost) OR #cost <= :ml)',ExpressionAttributeNames:{'#cost':'cost'},ExpressionAttributeValues:{':e':{N:String(Math.ceil(e.expires/1000))},':one':{N:'1'},':tokens':{N:String(e.tokens)},':cost':{N:String(e.cost)},':cl':{N:String(e.callsLimit)},':tl':{N:String(e.tokensLimit-e.tokens)},':ml':{N:String(e.costLimit-e.cost)}}}}))}));return true; }
    catch(error) { if(error.name==='TransactionCanceledException')return false;throw error; }
  }
}
