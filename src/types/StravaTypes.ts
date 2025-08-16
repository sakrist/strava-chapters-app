export interface StravaActivity {
  id: number;
  name: string;
  type: string;
  start_date: string;
  start_date_local: string;
  distance: number;
  elapsed_time: number;
  moving_time?: number;
  total_elevation_gain?: number;
  calories?: number;
  average_watts?: number;
  average_heartrate?: number;
  max_heartrate?: number;
  average_speed?: number;
  max_speed?: number;
  segment_efforts?: SegmentEffort[];
}

export interface SegmentEffort {
  id: number;
  name: string;
  start_date: string;
  elapsed_time: number;
}

export interface Chapter {
  time: number;
  title: string;
  formatted_time: string;
}

export interface AuthInfo {
  clientId: string;
  clientSecret: string;
  accessToken?: string;
  refreshToken?: string;
}
