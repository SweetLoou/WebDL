# 🕸️ Web Archiver GUI

A beautiful, modern web interface for the Web Archiver with advanced extension filtering capabilities.

![Web Archiver GUI](https://img.shields.io/badge/GUI-Available-brightgreen) ![Real--time-Progress](https://img.shields.io/badge/Real--time-Progress-blue) ![Extension--Filtering](https://img.shields.io/badge/Extension--Filtering-orange)

## 🌟 Features

### 🎨 Modern Interface
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Real-time Progress**: Live updates with progress bar and detailed logs
- **Beautiful Styling**: Modern gradient background with clean UI components

### 🔧 Extension Filtering
- **Selective Archiving**: Choose exactly which file types to save
- **Organized Categories**: Files grouped by type (Documents, Styles & Scripts, Images, Fonts & Media)
- **Quick Actions**: Select All, Select None, or Common Files presets
- **Visual Feedback**: Clear checkboxes with descriptions for each file type

### 📊 Live Progress Tracking
- **Real-time Stats**: See files processed, saved, and errors as they happen
- **Progress Bar**: Visual indicator of completion status
- **Detailed Logs**: Timestamped log of every action with file details
- **Job Management**: Start, cancel, and monitor archiving jobs

### ⚡ Advanced Options
- **Custom Timeout**: Set how long to wait for page loading
- **Output Directory**: Choose where to save archived files
- **Browser Visibility**: Option to show/hide browser window during archiving

## 🚀 Getting Started

### 1. Launch the GUI Server

**Option A: Using npm**
```bash
npm start
# or
npm run gui
```

**Option B: Direct execution**
```bash
node gui-server.js
```

**Option C: Windows Batch File**
```bash
./launch-gui.bat
```

### 2. Open in Browser
The server will automatically start on `http://localhost:3000`

You'll see output like:
```
🕸️  Web Archiver GUI Server
================================
🌐 Server running on: http://localhost:3000
📁 Serving GUI from: C:\Users\you\web-archiver\public
🔌 Socket.IO enabled for real-time updates
================================
✨ Ready to archive websites with extension filtering!

💡 Pro tip: Open http://localhost:3000 in your browser to get started!
```

### 3. Start Archiving!
1. **Enter URL**: Type the website URL you want to archive
2. **Select Extensions**: Check the file types you want to include
3. **Configure Options**: Set timeout, output directory, etc.
4. **Click Archive**: Watch the real-time progress!

## 📋 File Type Categories

### 📄 Documents
- **HTML**: Web pages and documents
- **PDF**: Portable Document Format files
- **TXT**: Plain text files

### 🎨 Styles & Scripts
- **CSS**: Stylesheets for website appearance
- **JS**: JavaScript for website functionality
- **JSON**: API data and configuration files

### 🖼️ Images
- **JPG/JPEG**: Photo images
- **PNG**: Portable Network Graphics
- **SVG**: Scalable vector graphics
- **GIF**: Animated images
- **WebP**: Modern image format

### 🔤 Fonts & Media
- **WOFF/WOFF2**: Web fonts
- **MP4**: Video files
- **MP3**: Audio files

## 🎛️ Interface Guide

### Main Form
- **URL Input**: Enter the full website URL (including https://)
- **Extension Checkboxes**: Select which file types to archive
- **Quick Actions**: 
  - *Select All*: Check all file types
  - *Select None*: Uncheck all file types
  - *Common Files*: Select HTML, CSS, JS, and JSON only

### Advanced Options
- **Timeout**: How long to wait for the page to load (10-300 seconds)
- **Output Directory**: Custom save location (leave empty for auto-generated)
- **Show Browser Window**: Display the browser while archiving (useful for debugging)

### Progress Display
- **Progress Bar**: Visual completion indicator
- **Statistics**: Live counts of processed, saved, and error files
- **Real-time Log**: Detailed timestamped activity log
- **Cancel Button**: Stop the current archiving job

### Results Screen
- **Summary Stats**: Total files, output location, and duration
- **Open Folder**: Launch file explorer to view archived files
- **Archive Another**: Start a new archiving job

## 🔍 Example Usage Scenarios

### Scenario 1: Web Development Analysis
**Goal**: Analyze a website's CSS and JavaScript structure
1. Enter the website URL
2. Select only **CSS** and **JS** extensions
3. Archive to see all stylesheets and scripts used

### Scenario 2: Content Research
**Goal**: Save articles and documents for offline reading
1. Enter the news/blog site URL
2. Select **HTML**, **PDF**, and **TXT** extensions
3. Get clean content without images or media

### Scenario 3: Design Assets Collection
**Goal**: Gather images and fonts from a website
1. Enter the website URL
2. Select **JPG**, **PNG**, **SVG**, **WOFF**, **WOFF2**
3. Collect all visual and typography assets

### Scenario 4: Complete Website Backup
**Goal**: Full website archive with everything
1. Enter the website URL
2. Click **Select All** to include all file types
3. Create comprehensive backup

## 🛠️ Technical Details

### Architecture
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Node.js with Express.js
- **Real-time Communication**: Socket.IO
- **Web Scraping**: Puppeteer with Chrome headless browser
- **UI Framework**: Custom CSS with CSS Grid and Flexbox

### File Structure
```
web-archiver/
├── public/              # Frontend GUI files
│   ├── index.html       # Main GUI interface
│   ├── styles.css       # Modern CSS styling
│   └── script.js        # Client-side JavaScript
├── gui-server.js        # Express + Socket.IO server
├── archive.js           # Core archiving logic (updated)
├── launch-gui.bat       # Windows launcher
└── GUI-README.md        # This file
```

### API Endpoints
- `GET /`: Serve the GUI interface
- `GET /api/status`: Server status and active jobs
- `GET /api/jobs`: List of currently running jobs

### Socket.IO Events
**Client → Server:**
- `start-archive`: Begin new archiving job
- `cancel-archive`: Cancel running job
- `open-folder`: Open file explorer

**Server → Client:**
- `job-started`: Job initialization confirmation
- `progress`: Real-time progress updates
- `job-error`: Error notifications

## ⚠️ Important Notes

### Performance Considerations
- **Memory Usage**: Large websites can use significant memory
- **Disk Space**: Some sites generate gigabytes of content
- **Network**: Respects rate limiting to avoid overloading servers

### Filtering Behavior
- **Extension Detection**: Files are identified by URL path and Content-Type headers
- **Fallback Logic**: If extension can't be determined, content-type is used
- **Special Files**: `_main-page.html`, `_request-log.json`, and `_archive-summary.json` are always saved

### Error Handling
- **Network Errors**: Failed requests are logged but don't stop the job
- **File Errors**: Permission or disk space issues are reported
- **Browser Crashes**: Jobs are automatically cleaned up

## 🎯 Troubleshooting

### GUI Won't Load
- Check if port 3000 is available
- Ensure all dependencies are installed (`npm install`)
- Try a different browser

### Archiving Fails
- Verify the URL is correct and accessible
- Check if the website blocks automation
- Try increasing the timeout value
- Use the "Show Browser Window" option to debug

### Performance Issues
- Reduce the number of selected file types
- Use a faster internet connection
- Close other memory-intensive applications

## 🌐 Browser Compatibility

- ✅ Chrome 80+
- ✅ Firefox 75+
- ✅ Safari 13+
- ✅ Edge 80+

## 🔄 Updates from Command Line Version

The GUI version includes all features from the original command line tool plus:

### New Features
- ✨ Visual extension filtering interface
- ✨ Real-time progress monitoring
- ✨ Job cancellation capability
- ✨ Integrated file explorer opening
- ✨ Modern responsive web interface
- ✨ Socket.IO real-time communication

### Enhanced Features
- 🔧 Extension filtering now works with visual checkboxes
- 🔧 Progress reporting with detailed logs
- 🔧 Better error handling and reporting
- 🔧 Multiple concurrent job support
- 🔧 Cross-platform folder opening

Both command line (`node archive.js`) and GUI versions are fully functional and can be used interchangeably based on your preference!

---

**Happy Archiving!** 🚀