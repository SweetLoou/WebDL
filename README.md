# Web Archiver 🕸️

A powerful web archiving tool that captures **everything** from a webpage - just like what you see in your browser's Developer Tools Network tab. Unlike simple `curl` commands that only fetch the initial HTML, this tool uses a headless browser to execute JavaScript and capture all the resources that make modern websites work.

## What This Tool Does

- 🌐 **Complete Page Capture**: Downloads all resources including HTML, CSS, JavaScript, images, fonts, and API responses
- 📊 **Network Monitoring**: Intercepts and logs every network request the page makes
- 🤖 **JavaScript Execution**: Runs the page's JavaScript to capture dynamically loaded content
- 📁 **Organized Storage**: Saves files with proper names and extensions in organized directories
- 📈 **Detailed Reporting**: Provides statistics and logs of the archiving process

## Why Use This Instead of curl?

When you run `curl https://example.com`, you only get the initial HTML skeleton. Modern websites load most of their content through JavaScript, making additional requests for:

- CSS stylesheets for visual appearance
- JavaScript files for functionality
- Images, fonts, and media files
- API calls for data
- Third-party resources and analytics

This tool captures **all** of these resources, giving you a complete snapshot of what users actually see.

## Installation

### Prerequisites

1. **Node.js** (version 14 or higher)
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify installation: `node --version`

### Setup

1. Clone or download this project
2. Navigate to the project directory:
   ```bash
   cd web-archiver
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

## Usage

### Basic Usage

Archive a simple website:
```bash
node archive.js https://example.com
```

Archive a more complex site:
```bash
node archive.js https://www.wikipedia.org
```

### Command Line Options

```bash
node archive.js <url> [options]

Options:
  --headful     Run browser with GUI (useful for debugging)
  --timeout     Timeout in milliseconds (default: 60000)
  --output      Custom output directory path
```

### Examples

**Archive with visible browser window:**
```bash
node archive.js https://news.ycombinator.com --headful
```

**Archive with custom timeout (2 minutes):**
```bash
node archive.js https://heavy-site.com --timeout 120000
```

**Save to specific directory:**
```bash
node archive.js https://example.com --output ./my-archives/example-site
```

## Output Structure

The tool creates a timestamped directory for each archive:

```
archives/
└── example.com-2024-01-15T10-30-00-000Z/
    ├── _main-page.html           # Final rendered HTML
    ├── _request-log.json         # Complete log of all requests
    ├── _archive-summary.json     # Statistics and metadata
    ├── example.com_index.html    # Individual resource files...
    ├── cdn.example.com_style.css
    ├── api.example.com_data.json
    └── ...
```

### Special Files

- **`_main-page.html`**: The complete rendered HTML after JavaScript execution
- **`_request-log.json`**: Detailed log of every network request with timestamps and metadata
- **`_archive-summary.json`**: Archive statistics including file counts and any errors
- **`_error-log.json`**: Created only if errors occur during archiving

## Understanding the Output

### What Gets Captured

✅ **HTML documents** - The main page and any sub-pages  
✅ **CSS stylesheets** - All styling information  
✅ **JavaScript files** - Application logic and libraries  
✅ **Images** - JPEG, PNG, GIF, SVG, WebP formats  
✅ **Fonts** - WOFF, WOFF2, and other font files  
✅ **API responses** - JSON data from backend services  
✅ **Media files** - Audio and video content  

### What Doesn't Get Captured

❌ **Data URLs** - Inline base64 encoded content (already embedded)  
❌ **Failed requests** - Resources that returned HTTP error codes  
❌ **Blocked resources** - Content blocked by CORS or other policies  

## Programmatic Usage

You can also use this tool as a module in your own Node.js projects:

```javascript
const { archivePage } = require('./archive.js');

async function example() {
    await archivePage('https://example.com', {
        outputDir: './custom-output',
        headless: false,
        timeout: 30000
    });
}

example().catch(console.error);
```

## Comparison with Other Tools

| Tool | Initial HTML | JavaScript Execution | All Resources | Use Case |
|------|-------------|---------------------|---------------|----------|
| `curl` | ✅ | ❌ | ❌ | API calls, simple pages |
| `wget` | ✅ | ❌ | ⚠️ (limited) | Static site mirroring |
| **Web Archiver** | ✅ | ✅ | ✅ | Complete modern websites |

## Ethical and Legal Guidelines ⚠️

### Use Responsibly

This is a powerful tool that can generate significant server load. Please use it ethically:

1. **Respect robots.txt**: Check `https://example.com/robots.txt` before archiving
2. **Read Terms of Service**: Ensure your use complies with the website's ToS
3. **Avoid Overloading**: Don't archive the same site repeatedly in short periods
4. **Respect Copyright**: Archived content belongs to its creators

### Rate Limiting

For production use, consider adding delays between requests:

```javascript
// Add this to the response handler for politeness
await new Promise(resolve => setTimeout(resolve, 100)); // 100ms delay
```

### Legal Considerations

- **Personal Use**: Generally acceptable for research and offline viewing
- **Commercial Use**: May require permission from content owners
- **Redistribution**: Almost always requires explicit permission
- **Academic Research**: Often covered under fair use, but verify with your institution

## Troubleshooting

### Common Issues

**"Error: Failed to launch browser"**
- Make sure you have sufficient permissions
- On Linux, install required dependencies: `sudo apt-get install -y libnss3 libatk-bridge2.0-0 libgtk-3-0`

**"Timeout waiting for page load"**
- Increase timeout with `--timeout 120000`
- Some sites load very slowly or have infinite loading

**"Permission denied" when saving files**
- Make sure you have write permissions in the current directory
- Try using `--output` to specify a different directory

**Empty or incomplete archives**
- Some sites detect automation and serve different content
- Try using `--headful` to see what's happening in the browser

### Performance Tips

- Use `--timeout` to set appropriate limits for slow sites
- For very large sites, consider archiving specific sections instead
- Monitor disk space - some sites can generate gigabytes of content

## Advanced Features

### Custom User Agents

The tool uses a realistic Chrome user agent by default, but you can modify it in the code:

```javascript
await page.setUserAgent('Your-Custom-User-Agent');
```

### Additional Wait Strategies

For sites with complex loading patterns, you can modify the wait strategy:

```javascript
// Wait for specific elements
await page.waitForSelector('.main-content');

// Wait for network activity to settle
await page.goto(url, { waitUntil: 'networkidle2' });
```

## Contributing

Feel free to improve this tool! Some ideas for enhancements:

- Add support for authentication (cookies, login forms)
- Implement more sophisticated filename generation
- Add filtering options (only images, only text files, etc.)
- Support for archiving multiple pages/sitemaps
- Integration with web archive formats (WARC)

## License

MIT License - Feel free to use and modify for your projects.

---

**Remember**: With great power comes great responsibility. Use this tool ethically and respect the websites you archive. Happy archiving! 🚀