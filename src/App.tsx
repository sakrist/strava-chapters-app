import { useState, useRef, useEffect } from 'react'
import './App.css'
import type { AuthInfo, StravaActivity } from './types/StravaTypes'
import { AuthForm } from './components/AuthForm'
import { ActivityList } from './components/ActivityList'
import { ChapterGenerator } from './components/ChapterGenerator'
import { StravaService } from './services/StravaService'
import './components/StravaChapters.css'

function App() {
  const [authInfo, setAuthInfo] = useState<AuthInfo | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activities, setActivities] = useState<StravaActivity[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<StravaActivity | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Initialize Strava service with useRef to keep it persistent between renders
  const stravaServiceRef = useRef(new StravaService());
  const stravaService = stravaServiceRef.current;
  
  // Check for persistent credentials on app startup
  useEffect(() => {
    // Try to restore access token if it exists in localStorage
    const persistentAccessToken = localStorage.getItem('strava_access_token');
    const persistentRefreshToken = localStorage.getItem('strava_refresh_token');
    const persistentClientId = localStorage.getItem('strava_client_id_persistent');
    const persistentClientSecret = localStorage.getItem('strava_client_secret_persistent');
    
    if (persistentAccessToken) {
      stravaService.setAccessToken(persistentAccessToken);
      
      if (persistentRefreshToken) {
        stravaService.setRefreshToken(persistentRefreshToken);
      }
      
      if (persistentClientId && persistentClientSecret) {
        setAuthInfo({
          clientId: persistentClientId,
          clientSecret: persistentClientSecret,
          accessToken: persistentAccessToken,
          refreshToken: persistentRefreshToken || undefined
        });
        setIsAuthenticated(true);
      }
    }
  }, []);

  // Handle authentication
  const handleAuthenticate = async (info: AuthInfo, authCode?: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Use provided auth code or check URL
      let code = authCode;
      
      // If no code was provided, try to get it from the URL
      if (!code) {
        const urlParams = new URLSearchParams(window.location.search);
        code = urlParams.get('code') || '';
      }
      
      if (!code) {
        setError('Authorization code is required. Please complete the authorization process.');
        setIsLoading(false);
        return;
      }
      
      const updatedAuthInfo = await stravaService.authenticate(info, code);
      setAuthInfo(updatedAuthInfo);
      setIsAuthenticated(true);
      
      // Ensure the access token is set in the service for future API calls
      if (updatedAuthInfo.accessToken) {
        stravaService.setAccessToken(updatedAuthInfo.accessToken);
        localStorage.setItem('strava_access_token', updatedAuthInfo.accessToken);
      }
      if (updatedAuthInfo.refreshToken) {
        stravaService.setRefreshToken(updatedAuthInfo.refreshToken);
        localStorage.setItem('strava_refresh_token', updatedAuthInfo.refreshToken);
      }
      
      // Clear the code from URL if it exists
      window.history.replaceState({}, document.title, window.location.pathname);
      
      // Store credentials in local storage for future sessions (optional, more persistent than sessionStorage)
      if (info.clientId && info.clientSecret) {
        localStorage.setItem('strava_client_id_persistent', info.clientId);
        localStorage.setItem('strava_client_secret_persistent', info.clientSecret);
      }
    } catch (err) {
      console.error('Authentication error:', err);
      setError(err instanceof Error ? err.message : 'Failed to authenticate with Strava');
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch activities
  const fetchActivities = async () => {
    if (!isAuthenticated) {
      setError('Please authenticate with Strava first');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const recentActivities = await stravaService.getRecentActivities();
      setActivities(recentActivities);
      setSelectedActivity(null);
    } catch (err) {
      console.error('Error fetching activities:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch activities');
      
      // If unauthorized, try to refresh the token
      if (err instanceof Error && err.message.includes('Unauthorized') && authInfo) {
        try {
          const refreshedAuthInfo = await stravaService.refreshAccessToken(authInfo);
          setAuthInfo(refreshedAuthInfo);
          
          // Ensure the refreshed token is set in the service
          if (refreshedAuthInfo.accessToken) {
            stravaService.setAccessToken(refreshedAuthInfo.accessToken);
            localStorage.setItem('strava_access_token', refreshedAuthInfo.accessToken);
          }
          if (refreshedAuthInfo.refreshToken) {
            stravaService.setRefreshToken(refreshedAuthInfo.refreshToken);
            localStorage.setItem('strava_refresh_token', refreshedAuthInfo.refreshToken);
          }
          
          // Try fetching activities again
          const recentActivities = await stravaService.getRecentActivities();
          setActivities(recentActivities);
          setError(null);
        } catch (refreshErr) {
          console.error('Failed to refresh token:', refreshErr);
          setError('Your session has expired. Please authenticate again.');
          setIsAuthenticated(false);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Handle activity selection
  const handleSelectActivity = async (activity: StravaActivity) => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch detailed activity data
      const activityDetails = await stravaService.getActivityDetails(activity.id);
      setSelectedActivity(activityDetails);
    } catch (err) {
      console.error('Error fetching activity details:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch activity details');
    } finally {
      setIsLoading(false);
    }
  };

  // Update auth code from input (currently not used but kept for future functionality)
  // const handleAuthCodeChange = (code: string) => {
  //   setAuthCode(code);
  // };

  // Handle logout
  const handleLogout = () => {
    // Clear authentication state
    setIsAuthenticated(false);
    setAuthInfo(null);
    setActivities([]);
    setSelectedActivity(null);
    
    // Clear service tokens
    stravaService.setAccessToken('');
    stravaService.setRefreshToken('');
    
    // Clear stored tokens and credentials
    localStorage.removeItem('strava_access_token');
    localStorage.removeItem('strava_refresh_token');
    localStorage.removeItem('strava_client_id');
    localStorage.removeItem('strava_client_secret');
    localStorage.removeItem('strava_client_id_persistent');
    localStorage.removeItem('strava_client_secret_persistent');
  };

  return (
    <div className="strava-chapters-container">
      <header className="app-header">
        <h1 className="app-title">Strava Chapters Generator</h1>
        <p className="app-description">
          Generate chapter markers for your Strava activities based on segments.
          Perfect for video editing and highlighting key moments in your activities.
        </p>
        {isAuthenticated && (
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        )}
      </header>

      {error && (
        <div className="error-message">
          <p>{error}</p>
        </div>
      )}

      <AuthForm 
        onAuthenticate={handleAuthenticate} 
        isAuthenticated={isAuthenticated} 
      />

      <div className="app-content">
        <ActivityList 
          activities={activities} 
          onSelectActivity={handleSelectActivity} 
          isLoading={isLoading} 
          onFetchActivities={fetchActivities} 
        />
        
        <ChapterGenerator 
          activity={selectedActivity} 
          timeThreshold={5} 
        />
      </div>
    </div>
  )
}

export default App
