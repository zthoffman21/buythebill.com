export type Filer = {
  id: number; name: string; chamber: 'house'|'senate'|null;
  party?: string|null; state?: string|null; district?: string|null;
  bioguide_id?: string|null; source_url?: string|null;
};
export type Trade = {
  id: number; disclosure_id: number; filer_id: number;
  ticker: string|null; company_name?: string|null;
  asset_type?: string|null; transaction_date: string;
  transaction_type: 'purchase'|'sale'|'exchange'|'unknown';
  amount_range?: string|null; amount_min?: number|null; amount_max?: number|null;
  owner?: string|null; comments?: string|null;
};
export type Alert = {
  id: number; trade_id: number; score: number; reasons_json: string;
  relevant: 0|1; status: 'new'|'emailed'|'suppressed'; alerted_at?: string|null;
};
export type ApiListAlerts = { alerts: Array<{id:number; score:number; ticker:string|null; member:string; transaction_date:string; reasons:string[]; status:string}> };