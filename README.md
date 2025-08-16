# Strava Chapters Generator

A React application that generates chapter markers for Strava activities based on segments. Perfect for video editing and highlighting key moments in your activities.

## Features

- Connect to Strava API using your own client credentials
- Fetch your recent activities
- Generate chapter markers based on segments in your activities
- Copy chapters to clipboard for use in video editing software

## Getting Started

### Prerequisites

Before using this application, you need to create a Strava API application to get your client ID and client secret:

1. Go to [Strava API Settings](https://www.strava.com/settings/api)
2. Create a new application
   - Give it a name (e.g., "My Chapters Generator")
   - Set the website to http://localhost:5173
   - Set the authorization callback domain to `localhost`
3. After creating the application, you'll see your Client ID and Client Secret

### Installation

```bash
# Navigate to the project directory
cd strava-chapters-app

# Install dependencies
npm install

# Start the development server
npm run dev
```

### Usage

1. Enter your Strava Client ID and Client Secret
2. Follow the authorization flow to connect to your Strava account
3. Click "Fetch Activities" to load your recent activities
4. Select an activity from the list
5. Click "Generate Chapters" to create chapter markers based on segments
6. Use the "Copy to Clipboard" button to copy the chapter markers

## How It Works

The application uses the Strava API to:
1. Authenticate with your Strava account
2. Fetch your recent activities
3. Retrieve detailed activity data including segments
4. Generate chapter markers based on segment start times

The chapter generation algorithm:
- Creates a "Start" chapter at 0:00
- Adds a chapter for each segment in the activity
- Adds an "End" chapter at the end of the activity
- Deduplicates chapters that are close in time
- Formats chapter titles with proper capitalization

## Technologies Used

- React with TypeScript
- Vite for build tooling
- Strava API for activity data

## Original Vite Template Info

This project was built using the React + TypeScript + Vite template, which provides a minimal setup to get React working in Vite with HMR and some ESLint rules.
