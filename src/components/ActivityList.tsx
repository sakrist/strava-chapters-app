import { useState } from 'react';
import type { StravaActivity } from '../types/StravaTypes';

interface ActivityListProps {
  activities: StravaActivity[];
  onSelectActivity: (activity: StravaActivity) => void;
  isLoading: boolean;
  onFetchActivities: () => void;
}

export const ActivityList = ({ 
  activities, 
  onSelectActivity, 
  isLoading, 
  onFetchActivities 
}: ActivityListProps) => {
  const [selectedActivityId, setSelectedActivityId] = useState<number | null>(null);

  const handleSelectActivity = (activity: StravaActivity) => {
    setSelectedActivityId(activity.id);
    onSelectActivity(activity);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString();
  };

  const formatDistance = (meters: number) => {
    const kilometers = meters / 1000;
    return `${kilometers.toFixed(2)} km`;
  };

  return (
    <div className="activity-list-container">
      <div className="activity-list-header">
        <h2>Recent Activities</h2>
        <button 
          onClick={onFetchActivities} 
          disabled={isLoading}
          className="fetch-button"
        >
          {isLoading ? 'Loading...' : 'Fetch Activities'}
        </button>
      </div>

      {activities.length === 0 ? (
        <p className="no-activities">No activities found. Click the button above to fetch your recent activities.</p>
      ) : (
        <ul className="activity-list">
          {activities.map((activity) => (
            <li 
              key={activity.id} 
              className={`activity-item ${selectedActivityId === activity.id ? 'selected' : ''}`}
              onClick={() => handleSelectActivity(activity)}
            >
              <div className="activity-info">
                <h3>{activity.name}</h3>
                <div className="activity-details">
                  <span className="activity-date">{formatDate(activity.start_date_local)}</span>
                  <span className="activity-type">{activity.type}</span>
                  <span className="activity-distance">{formatDistance(activity.distance)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
