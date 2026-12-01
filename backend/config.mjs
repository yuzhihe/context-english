export function configuration(env=process.env) {
  const number = (name, fallback) => { const value=Number(env[name] || fallback); if(!Number.isFinite(value)||value<=0)throw new Error(`Invalid ${name}`);return value; };
  const origins = String(env.ALLOWED_ORIGINS || 'http://127.0.0.1:4174,http://localhost:4174').split(',').map(s=>s.trim()).filter(Boolean);
  const userPoolId = env.ZYULUX_AUTH_POOL_ID;
  const clientId = env.ZYULUX_AUTH_CLIENT_ID;
  const ownerSub = env.ZYULUX_LEGACY_OWNER_SUB;
  if ([userPoolId,clientId,ownerSub].some(Boolean) && ![userPoolId,clientId,ownerSub].every(Boolean)) {
    throw new Error('Configure Zyulux pool, client and legacy owner together');
  }
  return { userPoolId, clientId, ownerSub, origins, admin:env.ADMIN_EMAIL || 'hezhiyuu@hotmail.com', model:'deepseek-v4.1-flash', apiKey:env.CMD_API_KEY || '', secretArn:env.CMD_SECRET_ARN || '', production:!!env.CONTEXT_TABLE,
    sessionDays:14, rememberedSessionDays:30, userCalls:number('USER_DAILY_CALLS',200), globalCalls:number('GLOBAL_DAILY_CALLS',500), globalTokens:number('GLOBAL_DAILY_TOKENS',10000000), dailyMicroUSD:Math.round(number('DAILY_BUDGET_USD',5)*1e6), monthlyMicroUSD:Math.round(number('MONTHLY_BUDGET_USD',155)*1e6), inputUSD:number('INPUT_USD_PER_MILLION',0.30), outputUSD:number('OUTPUT_USD_PER_MILLION',1.20) };
}
