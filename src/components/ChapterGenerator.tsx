import { useState, useEffect } from 'react';
import type { StravaActivity, Chapter } from '../types/StravaTypes';

interface ChapterGeneratorProps {
  activity: StravaActivity | null;
  timeThreshold?: number;
}

export const ChapterGenerator = ({ activity, timeThreshold = 60 }: ChapterGeneratorProps) => {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    // Reset chapters when activity changes
    setChapters([]);
  }, [activity]);

  const generateChapters = () => {
    if (!activity) return;
    
    setIsGenerating(true);
    
    try {
      // Create starting chapter
      const newChapters: Chapter[] = [
        {
          time: 0,
          title: 'Start / Ride out',
          formatted_time: '00:00'
        }
      ];
      
      // Process segment efforts
      if (activity.segment_efforts && activity.segment_efforts.length > 0) {
        for (const effort of activity.segment_efforts) {
          const segmentName = effort.name;
          const segmentStartDate = effort.start_date;
          
          // Skip if missing required data
          if (!segmentName || !segmentStartDate) {
            continue;
          }
          
          // Calculate seconds from start of activity
          try {
            const activityStart = new Date(activity.start_date);
            const segmentStart = new Date(segmentStartDate);
            const secondsFromStart = (segmentStart.getTime() - activityStart.getTime()) / 1000;
            
            // Only include if positive time (after activity start)
            if (secondsFromStart >= 0) {
              newChapters.push({
                time: secondsFromStart,
                title: segmentName,
                formatted_time: formatTime(secondsFromStart)
              });
            }
          } catch (e) {
            console.error(`Error processing time for segment ${segmentName}:`, e);
            continue;
          }
        }
      }
      
      // Add ending chapter
      newChapters.push({
        time: activity.elapsed_time,
        title: 'End / Outro',
        formatted_time: formatTime(activity.elapsed_time)
      });
      
      // Sort chapters by time
      newChapters.sort((a, b) => a.time - b.time);
      
      // Deduplicate chapters
      const deduplicatedChapters = deduplicateChapters(newChapters, timeThreshold);
      
      // Capitalize chapter titles
      const formattedChapters = deduplicatedChapters.map(chapter => ({
        ...chapter,
        title: capitalizeTitle(chapter.title)
      }));
      
      setChapters(formattedChapters);
    } catch (error) {
      console.error('Error generating chapters:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    } else {
      return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
  };

  const deduplicateChapters = (chapters: Chapter[], minTimeDiff: number): Chapter[] => {
    if (!chapters || chapters.length === 0) {
      return [];
    }
    
    // Sort chapters by time
    chapters.sort((a, b) => a.time - b.time);
    
    // Keep the first chapter (Start)
    const result: Chapter[] = [chapters[0]];
    
    // Process the rest of the chapters
    for (let i = 1; i < chapters.length; i++) {
      const current = chapters[i];
      const previous = result[result.length - 1];
      
      // If this chapter is close in time to the previous one, replace the previous one
      if (current.time - previous.time < minTimeDiff) {
        // Special case: never replace the "Start" or "End" chapter
        if (previous.time === 0 || previous.title.includes("End")) {
          // If current is not the end chapter, skip it
          if (!current.title.includes("End")) {
            continue;
          }
        }
        // Replace the previous chapter with this one, since we want to keep the later one
        result[result.length - 1] = current;
      } else {
        // If not close in time, add this chapter
        result.push(current);
      }
    }
    
    // Ensure the end chapter is included
    if (
      result[result.length - 1].title !== "End / Outro" && 
      chapters[chapters.length - 1].title === "End / Outro"
    ) {
      result.push(chapters[chapters.length - 1]);
    }
    
    return result;
  };

  const capitalizeTitle = (title: string): string => {
    if (!title) {
      return "";
    }
    
    // List of words that should not be capitalized unless at the beginning
    const minorWords = ['a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'on', 'at', 
                      'to', 'from', 'by', 'in', 'of', 'with', 'as'];
    
    // List of street-related terms - these get capitalized but words after them don't
    const streetTerms = ['avenue', 'ave', 'street', 'st', 'road', 'rd', 'lane', 'ln', 'drive', 'dr', 
                       'boulevard', 'blvd', 'highway', 'hwy', 'bridge', 'park', 'way', 'place', 'pl',
                       'court', 'ct', 'terrace', 'ter', 'circle', 'cir', 'path', 'route', 'bypass',
                       'hill', 'hills', 'heights', 'manor', 'green', 'gardens', 'square', 'sq'];
    
    // Split the title into words
    const words = title.split(' ');
    const result: string[] = [];
    
    // Process each word
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      
      // Skip words that are already fully capitalized (like "M50")
      if (word === word.toUpperCase()) {
        result.push(word);
        continue;
      }
      
      const wordLower = word.toLowerCase();
      
      // Always capitalize the first word
      if (i === 0) {
        result.push(word.charAt(0).toUpperCase() + word.slice(1));
      }
      // Don't capitalize words after street terms
      else if (i > 0 && streetTerms.includes(words[i-1].toLowerCase())) {
        result.push(wordLower);
      }
      // Don't capitalize minor words unless they're proper nouns
      else if (minorWords.includes(wordLower) && word !== word.charAt(0).toUpperCase() + word.slice(1)) {
        result.push(wordLower);
      }
      // Street terms themselves should be capitalized
      else if (streetTerms.includes(wordLower)) {
        result.push(word.charAt(0).toUpperCase() + word.slice(1));
      }
      // Capitalize cardinal directions
      else if (['north', 'south', 'east', 'west', 'n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].includes(wordLower)) {
        result.push(wordLower.length <= 2 ? wordLower.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1));
      }
      // Keep numeric terms as is
      else if (/\d/.test(word)) {
        result.push(word);
      }
      // Capitalize proper nouns and other important words
      else {
        // Check if the word appears to be a proper noun (was already capitalized in original)
        if (word.charAt(0) === word.charAt(0).toUpperCase()) {
          result.push(word);
        } else {
          result.push(word.charAt(0).toUpperCase() + word.slice(1));
        }
      }
    }
    
    // Special case handling for parenthetical expressions
    for (let i = 0; i < result.length; i++) {
      const word = result[i];
      if (word.includes('(')) {
        result[i] = word.replace('(', '(');
        if (word.length > 1 && /[a-zA-Z]/.test(word.charAt(1))) {
          // Lowercase the first letter after the opening parenthesis
          result[i] = result[i].charAt(0) + result[i].charAt(1).toLowerCase() + result[i].slice(2);
        }
      }
    }
    
    // Rejoin the words
    return result.join(' ');
  };

  const handleCopyToClipboard = () => {
    if (chapters.length === 0) return;
    
    const chaptersText = chapters.map(chapter => `${chapter.formatted_time} ${chapter.title}`).join('\n');
    navigator.clipboard.writeText(chaptersText)
      .then(() => {
        alert('Chapters copied to clipboard!');
      })
      .catch(err => {
        console.error('Failed to copy chapters:', err);
        alert('Failed to copy chapters to clipboard');
      });
  };

  return (
    <div className="chapter-generator">
      <div className="chapter-generator-header">
        <h2>Chapter Generator</h2>
        {activity && (
          <button 
            onClick={generateChapters} 
            disabled={isGenerating || !activity}
            className="generate-button"
          >
            {isGenerating ? 'Generating...' : 'Generate Chapters'}
          </button>
        )}
      </div>

      {!activity ? (
        <p className="no-activity">Select an activity to generate chapters</p>
      ) : (
        <>
          <div className="activity-summary">
            <h3>{activity.name}</h3>
            <div className="activity-details-grid">
              <div className="detail-item">
                <span className="detail-label">Type:</span>
                <span className="detail-value">{activity.type}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Date:</span>
                <span className="detail-value">{new Date(activity.start_date_local).toLocaleDateString()}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Distance:</span>
                <span className="detail-value">{(activity.distance / 1000).toFixed(2)} km</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Duration:</span>
                <span className="detail-value">{formatTime(activity.elapsed_time)}</span>
              </div>
              {activity.total_elevation_gain !== undefined && (
                <div className="detail-item">
                  <span className="detail-label">Elevation Gain:</span>
                  <span className="detail-value">{activity.total_elevation_gain.toFixed(1)} m</span>
                </div>
              )}
              {activity.average_speed !== undefined && (
                <div className="detail-item">
                  <span className="detail-label">Avg Speed:</span>
                  <span className="detail-value">{(activity.average_speed * 3.6).toFixed(1)} km/h</span>
                </div>
              )}
              {activity.average_watts !== undefined && (
                <div className="detail-item">
                  <span className="detail-label">Avg Power:</span>
                  <span className="detail-value">{activity.average_watts.toFixed(1)} watts</span>
                </div>
              )}
              {activity.average_heartrate !== undefined && (
                <div className="detail-item">
                  <span className="detail-label">Avg Heart Rate:</span>
                  <span className="detail-value">{activity.average_heartrate.toFixed(0)} bpm</span>
                </div>
              )}
              {activity.calories !== undefined && (
                <div className="detail-item">
                  <span className="detail-label">Calories:</span>
                  <span className="detail-value">{activity.calories} kcal</span>
                </div>
              )}
            </div>
          </div>

          {chapters.length > 0 && (
            <div className="chapters-result">
              <div className="chapters-header">
                <h3>Generated Chapters</h3>
                <button 
                  onClick={handleCopyToClipboard}
                  className="copy-button"
                >
                  Copy to Clipboard
                </button>
              </div>
              <ul className="chapters-list">
                {chapters.map((chapter, index) => (
                  <li key={index} className="chapter-item">
                    <span className="chapter-time">{chapter.formatted_time}</span>
                    <span className="chapter-title">{chapter.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
};
