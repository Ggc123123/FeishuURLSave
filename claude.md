# Chrome Extension: Web Page Bookmark Sync to Feishu Bitable

## Project Overview
Chrome browser extension for saving web pages to Feishu multidimensional tables with one-click functionality.

## Tech Stack
- Chrome Extension (Manifest V3)
- Frontend: HTML, CSS, JavaScript
- API: Feishu Open Platform bitable/v1
- Storage: chrome.storage.local
- Icons: SVG files in icons directory

## Core Features

### 1. Web Page Bookmarking
- Click extension icon to show bookmark interface
- Auto-populate current page URL (url) and title (description)
- Manual remarks field optional
- One-click submit to sync to Feishu bitable

### 2. Feishu Configuration
- Configure and save Feishu App ID, App Secret, bitable URL
- Separate configuration interface from main interface
- Local encrypted storage for security
- Test connection functionality

### 3. Data Synchronization
- Auto-get table field IDs via Feishu API
- Support text fields only: url, description, remarks
- Success/failure feedback with detailed error messages

## File Structure
```
/
├── manifest.json          # Extension manifest
├── popup.html            # Main popup interface
├── popup.js              # Main popup logic
├── popup.css             # Main popup styles
├── config.html           # Configuration interface
├── config.js             # Configuration logic
├── config.css            # Configuration styles
├── background.js         # Background service worker
├── content.js            # Content script (if needed)
├── icons/                # Extension icons
│   ├── icon16.svg
│   ├── icon32.svg
│   ├── icon48.svg
│   └── icon128.svg
└── claude.md             # This file
```

## Required Feishu Bitable Fields
- url: Text type for website URL
- description: Text type for website description
- remarks: Text type for additional notes

## Development Notes
- Use Manifest V3 for Chrome extension
- Implement proper error handling and user feedback
- Store configuration locally using chrome.storage.local
- Handle API authentication with Feishu platform
- Validate configuration before allowing bookmark operations
- Provide clear success/error feedback to users

## Security Considerations
- Configuration data stored locally only
- No server uploads for configuration
- API calls used solely for data synchronization
- Implement proper input validation and sanitization

## API Integration Points
- Feishu authentication (App ID + App Secret)
- Bitable field discovery
- Record creation in bitable
- Error handling and logging

## Testing Checklist
- Configuration save/load functionality
- Feishu API connection testing
- Web page data extraction
- Data synchronization to Feishu
- Error scenarios handling
- User interface responsiveness