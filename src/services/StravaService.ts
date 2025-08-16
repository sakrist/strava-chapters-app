import type { AuthInfo, StravaActivity } from '../types/StravaTypes';

// Strava API endpoints
const AUTH_URL = "https://www.strava.com/oauth/token";
const ATHLETE_ACTIVITIES_URL = "https://www.strava.com/api/v3/athlete/activities";
const ACTIVITY_URL = "https://www.strava.com/api/v3/activities";

export class StravaService {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  /**
   * Get access token using client ID, secret and auth code
   */
  async authenticate(authInfo: AuthInfo, authCode: string): Promise<AuthInfo> {
    const { clientId, clientSecret } = authInfo;
    
    if (!clientId || !clientSecret || !authCode) {
      throw new Error("Client ID, client secret, and authorization code are required");
    }
    
    const authData = {
      client_id: clientId,
      client_secret: clientSecret,
      code: authCode,
      grant_type: "authorization_code"
    };
    
    try {
      const response = await fetch(AUTH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(authData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to authenticate: ${response.status} ${response.statusText}`);
      }
      
      const tokenData = await response.json();
      
      this.accessToken = tokenData.access_token;
      this.refreshToken = tokenData.refresh_token;
      
      return {
        ...authInfo,
        accessToken: this.accessToken || undefined,
        refreshToken: this.refreshToken || undefined
      };
    } catch (error) {
      console.error("Error authenticating with Strava:", error);
      throw error;
    }
  }

  /**
   * Refresh the access token using the refresh token
   */
  async refreshAccessToken(authInfo: AuthInfo): Promise<AuthInfo> {
    const { clientId, clientSecret, refreshToken } = authInfo;
    
    if (!clientId || !clientSecret || !refreshToken) {
      throw new Error("Client ID, client secret, and refresh token are required");
    }
    
    const authData = {
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token"
    };
    
    try {
      const response = await fetch(AUTH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(authData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to refresh token: ${response.status} ${response.statusText}`);
      }
      
      const tokenData = await response.json();
      
      this.accessToken = tokenData.access_token;
      this.refreshToken = tokenData.refresh_token || refreshToken;
      
      return {
        ...authInfo,
        accessToken: this.accessToken || undefined,
        refreshToken: this.refreshToken || undefined
      };
    } catch (error) {
      console.error("Error refreshing token:", error);
      throw error;
    }
  }

  /**
   * Get recent activities from Strava
   */
  async getRecentActivities(days: number = 7, activityType?: string): Promise<StravaActivity[]> {
    if (!this.accessToken) {
      throw new Error("Not authenticated. Please authenticate first.");
    }
    
    // Calculate timestamp for activities since 'days' ago
    const afterTimestamp = Math.floor(Date.now() / 1000) - (days * 24 * 60 * 60);
    
    // Request parameters
    const params = new URLSearchParams({
      after: afterTimestamp.toString(),
      per_page: '30' // Fetch up to 30 activities
    });
    
    try {
      const response = await fetch(`${ATHLETE_ACTIVITIES_URL}?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Unauthorized. Your access token may be invalid or expired.");
        }
        throw new Error(`Failed to fetch activities: ${response.status} ${response.statusText}`);
      }
      
      const activities = await response.json();
      
      // Filter by activity type if specified
      if (activityType) {
        return activities.filter((a: StravaActivity) => a.type === activityType);
      }
      
      return activities;
    } catch (error) {
      console.error("Error fetching activities:", error);
      throw error;
    }
  }

  /**
   * Get detailed information for a specific activity
   */
  async getActivityDetails(activityId: number): Promise<StravaActivity> {
    if (!this.accessToken) {
      throw new Error("Not authenticated. Please authenticate first.");
    }
    
    try {
      const response = await fetch(`${ACTIVITY_URL}/${activityId}?include_all_efforts=true`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Unauthorized. Your access token may be invalid or expired.");
        } else if (response.status === 404) {
          throw new Error(`Activity with ID ${activityId} not found.`);
        }
        throw new Error(`Failed to fetch activity details: ${response.status} ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error("Error fetching activity details:", error);
      throw error;
    }
  }

  /**
   * Check if the service is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  /**
   * Set access token manually
   */
  setAccessToken(token: string): void {
    this.accessToken = token;
  }

  /**
   * Set refresh token manually
   */
  setRefreshToken(token: string): void {
    this.refreshToken = token;
  }
}
