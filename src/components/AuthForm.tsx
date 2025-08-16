import { useState, useEffect } from 'react';
import type { AuthInfo } from '../types/StravaTypes';

interface AuthFormProps {
  onAuthenticate: (authInfo: AuthInfo, authCode?: string) => void;
  isAuthenticated: boolean;
}

export const AuthForm = ({ onAuthenticate, isAuthenticated }: AuthFormProps) => {
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [authCode, setAuthCode] = useState('');
  const [showAuthCodeInput, setShowAuthCodeInput] = useState(false);

  // Check for code in URL on component mount and when authenticated status changes
  useEffect(() => {
    if (!isAuthenticated) {
      // Try to restore client ID and secret from localStorage
      const savedClientId = localStorage.getItem('strava_client_id');
      const savedClientSecret = localStorage.getItem('strava_client_secret');
      
      if (savedClientId) setClientId(savedClientId);
      if (savedClientSecret) setClientSecret(savedClientSecret);
      
      // Check for auth code in URL
      const urlParams = new URLSearchParams(window.location.search);
      const codeFromUrl = urlParams.get('code');
      
      if (codeFromUrl) {
        setAuthCode(codeFromUrl);
        if (savedClientId && savedClientSecret) {
          // Auto-submit if we have credentials
          onAuthenticate({ 
            clientId: savedClientId, 
            clientSecret: savedClientSecret 
          }, codeFromUrl);
          
          // Clear the URL
          window.history.replaceState({}, document.title, window.location.pathname);
        } else {
          // If we don't have credentials yet, just show the form with the code filled in
          setShowAuthCodeInput(true);
        }
      }
    }
  }, [isAuthenticated]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Save credentials to localStorage
    localStorage.setItem('strava_client_id', clientId);
    localStorage.setItem('strava_client_secret', clientSecret);
    
    if (!showAuthCodeInput) {
      // Generate the authorization URL and show the auth code input
      setShowAuthCodeInput(true);
      return;
    }
    
    // Submit with the auth code
    onAuthenticate({ clientId, clientSecret }, authCode);
  };

  const handleOpenAuthUrl = () => {
    // Save credentials before redirect
    localStorage.setItem('strava_client_id', clientId);
    localStorage.setItem('strava_client_secret', clientSecret);
    
    // Open Strava authorization in the same window
    window.location.href = authUrl;
  };

  const authUrl = `https://www.strava.com/oauth/authorize?client_id=${clientId}&redirect_uri=http://localhost:5173&response_type=code&scope=activity:read_all`;

  if (isAuthenticated) {
    // Clear credentials from localStorage once authenticated
    localStorage.removeItem('strava_client_id');
    localStorage.removeItem('strava_client_secret');
    
    return (
      <div className="auth-status">
        <p className="success">✅ Successfully authenticated with Strava</p>
      </div>
    );
  }

  return (
    <div className="auth-form-container">
      <h2>Connect to Strava</h2>
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label htmlFor="clientId">Client ID:</label>
          <input
            id="clientId"
            type="text"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            required
            placeholder="Enter your Strava Client ID"
          />
        </div>
        <div className="form-group">
          <label htmlFor="clientSecret">Client Secret:</label>
          <input
            id="clientSecret"
            type="password"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
            required
            placeholder="Enter your Strava Client Secret"
          />
        </div>
        
        {showAuthCodeInput ? (
          <>
            <div className="auth-instructions">
              <p>Click the button below to authorize with Strava. You'll be redirected back to this page automatically.</p>
              <button 
                type="button" 
                className="auth-button auth-strava-button" 
                onClick={handleOpenAuthUrl}
              >
                Authorize with Strava
              </button>
              <p>Alternatively, if you've already authorized, enter the code from the URL:</p>
              <code>http://localhost:5173/?state=&code=AUTHORIZATION_CODE&scope=read,activity:read_all</code>
            </div>
            <div className="form-group">
              <label htmlFor="authCode">Authorization Code:</label>
              <input
                id="authCode"
                type="text"
                value={authCode}
                onChange={(e) => setAuthCode(e.target.value)}
                required
                placeholder="Paste the authorization code here"
              />
            </div>
            <button type="submit" className="auth-button">
              Complete Authentication
            </button>
          </>
        ) : (
          <button type="submit" className="auth-button">
            Start Authentication
          </button>
        )}
      </form>
    </div>
  );
};
