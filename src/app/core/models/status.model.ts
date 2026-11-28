/** Shapes returned by StatusService / ChartsService (services themselves are unchanged). */

export interface ChoiceStatistic {
  choiceOrder: number;
  choice: string;
  publicVisible: boolean;
  error?: boolean;
  status?: string;
  total: number;
  quota: number; // -1 = unlimited
  displayTill?: string | Date;
}

export interface EventChoiceStatus {
  ascii_char: string;
  eventId: number;
  name: string;
  error?: boolean;
  eventStatus: string;
  active_finish_date: string | Date;
  dayCount: number;
  statistics: ChoiceStatistic[];
  mostRecentCreatedAt?: string | Date;
  mostRecentpId?: number | string;
}

export interface EventChoicesResponse {
  eventChoiceStatus: EventChoiceStatus[];
  underQuotaDisabledChoiceFound: boolean;
}

export interface ServerStatus {
  error?: boolean;
  Message?: string;
  serverVersion?: string;
  deployedAs?: string;
  Database?: string;
  ServerMB?: number | string;
  serverTime?: string;
  dbTime?: string;
}

export interface ServerInfoResponse {
  serverStatus: ServerStatus;
}

export interface EventChart {
  traces: unknown[];
  layout: Record<string, unknown>;
}