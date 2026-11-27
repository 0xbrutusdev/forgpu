import { config } from './config.js';
export class IntegrationUnavailable extends Error {
  constructor() { super('The BSC backend is not configured. No payment was requested and no compute job was started.'); this.name='IntegrationUnavailable'; }
}
export async function request(path, {method='GET',body,signal}={}) {
  if (!config.apiBase) throw new IntegrationUnavailable();
  const base = new URL(config.apiBase, location.origin);
  if (base.origin !== location.origin && base.protocol !== 'https:') throw new Error('The API must use HTTPS.');
  const response = await fetch(new URL(path,base), {method,credentials:'include',signal,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  if (!response.ok) throw new Error(`API request failed (${response.status}).`);
  return response.json();
}
export const api = {
  session:()=>request('/v1/session'),
  nonce:address=>request('/v1/auth/nonce',{method:'POST',body:{address,chainId:56}}),
  signIn:body=>request('/v1/auth/verify',{method:'POST',body}),
  balance:()=>request('/v1/balance'),
  quote:body=>request('/v1/credits/quote',{method:'POST',body}),
  createOutput:body=>request('/v1/outputs',{method:'POST',body}),
  rent:body=>request('/v1/instances',{method:'POST',body}),
  stop:id=>request(`/v1/instances/${encodeURIComponent(id)}/stop`,{method:'POST'}),
};
