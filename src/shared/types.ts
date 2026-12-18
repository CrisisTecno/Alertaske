export interface Territory {
  id: string;
  name: string;
  demonstration: boolean;
}
export interface IncidentType {
  id: string;
  code: string;
  name: string;
}
export interface Assignment {
  user_id: string;
  role_id: string;
  territory_id: string;
}
export interface Me {
  id: string;
  capabilities: string[];
  assignments: Assignment[];
  subscriptions: {
    territory_id: string;
    community: boolean;
    alerts: boolean;
  }[];
}
export interface Report {
  id: string;
  author_id: string;
  territory_id: string;
  incident_type_id: string;
  description: string;
  location_reference: string;
  status: string;
  version: number;
  created_at: string;
  publication?: {
    id: string;
    state: string;
    reviewed_version: number;
    reviewed_at: string;
    corroborations_received: number;
  } | null;
  history: {
    status: string;
    reason?: string;
    version: number;
    created_at: string;
  }[];
}
export interface Publication {
  id: string;
  territory_id: string;
  reviewed_version: number;
  public_content: string;
  public_location_reference: string;
  reviewed_at: string;
  version: number;
}
export interface Alert {
  id: string;
  territory_id: string;
  title: string;
  instructions: string;
  severity: string;
  valid_until: string;
  state: string;
  version: number;
  issuer: string;
  history: { version: number; reason: string; created_at: string }[];
}
export interface InboxItem {
  id: string;
  sequence: number;
  kind: string;
  entity_id: string;
  version: number;
  created_at: string;
}
export interface Weather {
  status: string;
  provider?: string;
  demonstration?: boolean;
  fetched_at?: string;
  age_seconds?: number;
  stale?: boolean;
  payload?: {
    source: string;
    units: Record<string, string>;
    hourly: Record<string, (string | number)[]>;
    daily: Record<string, (string | number)[]>;
  };
}
