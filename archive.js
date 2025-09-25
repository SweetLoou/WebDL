// archive.js - Web Archiver Tool
// Captures all network resources from a webpage like the browser's Network tab

const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const archiver = require('archiver');

/**
 * Sanitizes a filename by removing or replacing problematic characters
 * @param {string} filename - The original filename
 * @returns {string} - Sanitized filename
 */
function sanitizeFilename(filename) {
    // Replace problematic characters with underscores
    return filename
        .replace(/[<>:"/\\|?*]/g, '_')
        .replace(/\s+/g, '_')
        .substring(0, 200); // Limit length to avoid filesystem issues
}

/**
 * Generates a safe filename from a URL
 * @param {string} url - The URL to convert
 * @returns {string} - Safe filename
 */
function urlToFilename(url) {
    try {
        const urlObj = new URL(url);
        const pathname = urlObj.pathname;
        const search = urlObj.search;
        
        // Create a descriptive filename
        let filename = `${urlObj.hostname}${pathname}${search}`;
        
        // If it ends with a slash, add index
        if (filename.endsWith('/')) {
            filename += 'index.html';
        }
        
        // If no extension, try to guess from content-type or add .html
        if (!path.extname(filename)) {
            filename += '.html';
        }
        
        return sanitizeFilename(filename);
    } catch (error) {
        // Fallback for invalid URLs
        return sanitizeFilename(url.replace(/^https?:\/\//, ''));
    }
}

/**
 * Gets appropriate file extension based on content type
 * @param {string} contentType - The response content-type header
 * @returns {string} - File extension
 */
function getExtensionFromContentType(contentType) {
    if (!contentType) return '';
    
    const typeMap = {
        'text/html': '.html',
        'text/css': '.css',
        'application/javascript': '.js',
        'text/javascript': '.js',
        'application/json': '.json',
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/gif': '.gif',
        'image/svg+xml': '.svg',
        'image/webp': '.webp',
        'font/woff': '.woff',
        'font/woff2': '.woff2',
        'application/pdf': '.pdf'
    };
    
    const mainType = contentType.split(';')[0].toLowerCase();
    return typeMap[mainType] || '';
}

/**
 * Creates a ZIP file from a directory
 * @param {string} sourceDir - Source directory to zip
 * @param {string} outputPath - Output ZIP file path
 * @returns {Promise<void>}
 */
function createZipFromDirectory(sourceDir, outputPath) {
    return new Promise((resolve, reject) => {
        // Create a file to stream archive data to
        const output = fs.createWriteStream(outputPath);
        const archive = archiver('zip', {
            zlib: { level: 9 } // Maximum compression
        });

        // Listen for all archive data to be written
        output.on('close', () => {
            console.log(`✅ ZIP file created: ${path.basename(outputPath)} (${archive.pointer()} bytes)`);
            resolve();
        });

        // Handle warnings (ie stat failures and other non-blocking errors)
        archive.on('warning', (err) => {
            if (err.code === 'ENOENT') {
                console.warn('Warning:', err.message);
            } else {
                reject(err);
            }
        });

        // Handle errors
        archive.on('error', (err) => {
            reject(err);
        });

        // Pipe archive data to the file
        archive.pipe(output);

        // Append files from the source directory
        archive.directory(sourceDir, false);

        // Finalize the archive
        archive.finalize();
    });
}

/**
 * Removes a directory and all its contents
 * @param {string} dirPath - Directory path to remove
 */
function removeDirectory(dirPath) {
    if (fs.existsSync(dirPath)) {
        fs.rmSync(dirPath, { recursive: true, force: true });
    }
}

/**
 * Main function to archive a webpage and all its resources
 * @param {string} targetUrl - The URL to archive
 * @param {Object} options - Configuration options
 */
async function archivePage(targetUrl, options = {}) {
    const {
        outputDir = null,
        headless = true,
        timeout = 60000,
        waitUntil = 'networkidle0',
        viewport = { width: 1920, height: 1080 },
        includeExtensions = null, // e.g., ['html','css','js'] — if provided, only save these
        onProgress = null, // function(event) to report progress
        createZip = true // New option to control ZIP creation
    } = options;

    console.log(`🚀 Starting archive for: ${targetUrl}`);

    // Create temporary and output directories
    const urlObject = new URL(targetUrl);
    const domain = urlObject.hostname;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    // Create a temporary directory for files during processing
    const tempDir = path.join(__dirname, 'temp', `${domain}-${timestamp}`);
    if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
    }
    
    // Determine final output path
    let finalOutputPath;
    if (createZip) {
        const zipFileName = `${domain}-${timestamp}.zip`;
        finalOutputPath = outputDir ? path.join(outputDir, zipFileName) : path.join(__dirname, 'archives', zipFileName);
        // Ensure archives directory exists
        const archivesDir = path.dirname(finalOutputPath);
        if (!fs.existsSync(archivesDir)) {
            fs.mkdirSync(archivesDir, { recursive: true });
        }
    } else {
        // Keep old behavior for folders if ZIP is disabled
        finalOutputPath = outputDir || path.join(__dirname, 'archives', `${domain}-${timestamp}`);
        if (!fs.existsSync(finalOutputPath)) {
            fs.mkdirSync(finalOutputPath, { recursive: true });
        }
    }
    
    const workingDir = createZip ? tempDir : finalOutputPath;
    console.log(`📁 Working directory: ${workingDir}`);
    if (createZip) {
        console.log(`📦 Final ZIP will be created at: ${finalOutputPath}`);
    }

    // Launch browser
    console.log('🌐 Launching browser...');
    const browser = await puppeteer.launch({ 
        headless,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setViewport(viewport);

    // Set up user agent to appear more like a real browser
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');

    // Track statistics
    const stats = {
        totalRequests: 0,
        savedFiles: 0,
        errors: 0,
        skipped: 0
    };

    // Create a log of all captured URLs
    const urlLog = [];

    // Prepare extension allowlist set (normalized to lowercase, without leading dot)
    const extAllow = Array.isArray(includeExtensions) && includeExtensions.length > 0
        ? new Set(includeExtensions.map(e => String(e).toLowerCase().replace(/^\./, '')))
        : null;

    // Listen for all network responses
    page.on('response', async (response) => {
        const responseUrl = response.url();
        const status = response.status();
        const contentType = response.headers()['content-type'] || '';

        stats.totalRequests++;

        // Log the request
        const logEntry = {
            url: responseUrl,
            status: status,
            contentType: contentType,
            timestamp: new Date().toISOString()
        };
        urlLog.push(logEntry);
        if (typeof onProgress === 'function') {
            try { onProgress({ type: 'request', data: logEntry }); } catch {}
        }

        // Only save successful responses
        if (status >= 200 && status < 300 && !responseUrl.startsWith('data:')) {
            try {
                // Get the response content
                const buffer = await response.buffer();
                
                if (buffer.length === 0) {
                    console.log(`⚠️  Empty response: ${responseUrl.substring(0, 60)}...`);
                    stats.skipped++;
                    return;
                }

                // Generate filename
                let filename = urlToFilename(responseUrl);

                // Determine extension from URL path or content-type
                let urlExt = path.extname(new URL(responseUrl).pathname).toLowerCase().replace(/^\./, '');
                let mapExt = getExtensionFromContentType(contentType).replace(/^\./, '');
                let chosenExt = urlExt || mapExt;

                // Filtering: if includeExtensions is provided, skip files not in the allowlist
                if (extAllow && chosenExt && !extAllow.has(chosenExt)) {
                    stats.skipped++;
                    if (typeof onProgress === 'function') {
                        try { onProgress({ type: 'skipped', url: responseUrl, reason: 'filtered', ext: chosenExt }); } catch {}
                    }
                    return;
                }

                // Add proper extension based on content type if not present
                const ext = getExtensionFromContentType(contentType);
                if (ext && !filename.toLowerCase().endsWith(ext)) {
                    filename += ext;
                }

                // Ensure unique filename
                let finalPath = path.join(workingDir, filename);
                let counter = 1;
                while (fs.existsSync(finalPath)) {
                    const parsed = path.parse(filename);
                    const newName = `${parsed.name}_${counter}${parsed.ext}`;
                    finalPath = path.join(workingDir, newName);
                    counter++;
                }

                // Save the file
                fs.writeFileSync(finalPath, buffer);
                console.log(`✅ Saved: ${path.basename(finalPath)} (${buffer.length} bytes)`);
                stats.savedFiles++;
                if (typeof onProgress === 'function') {
                    try { onProgress({ type: 'saved', file: path.basename(finalPath), bytes: buffer.length, url: responseUrl }); } catch {}
                }

            } catch (error) {
                console.log(`❌ Failed to save ${responseUrl.substring(0, 60)}...: ${error.message}`);
                stats.errors++;
            }
        } else if (status >= 400) {
            console.log(`⚠️  HTTP ${status}: ${responseUrl.substring(0, 60)}...`);
            stats.skipped++;
        }
    });

    try {
        // Navigate to the target page
        console.log('🔄 Navigating to page and waiting for resources...');
        await page.goto(targetUrl, { 
            waitUntil: waitUntil, 
            timeout: timeout 
        });

        console.log('⏳ Page loaded, allowing extra time for dynamic content...');
        
        // Wait a bit more for any lazy-loaded content
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Save the final rendered HTML
        const htmlContent = await page.content();
        const htmlPath = path.join(workingDir, '_main-page.html');
        fs.writeFileSync(htmlPath, htmlContent);
        console.log('✅ Saved main page HTML');
        if (!extAllow || extAllow.has('html')) {
            // _main-page.html is always saved; filtered resources affect network responses only
        }

        // Save the request log
        const logPath = path.join(workingDir, '_request-log.json');
        fs.writeFileSync(logPath, JSON.stringify(urlLog, null, 2));
        console.log('✅ Saved request log');

        // Save a summary
        const summary = {
            url: targetUrl,
            timestamp: new Date().toISOString(),
            stats: stats,
            totalFiles: fs.readdirSync(workingDir).length,
            outputType: createZip ? 'zip' : 'folder',
            outputPath: finalOutputPath
        };
        
        const summaryPath = path.join(workingDir, '_archive-summary.json');
        fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
        
        // Create ZIP file if requested
        if (createZip) {
            console.log('📦 Creating ZIP archive...');
            await createZipFromDirectory(workingDir, finalOutputPath);
            
            // Clean up temporary directory
            console.log('🧹 Cleaning up temporary files...');
            removeDirectory(workingDir);
            
            summary.finalSize = fs.statSync(finalOutputPath).size;
        }
        
        if (typeof onProgress === 'function') {
            try { onProgress({ type: 'done', summary, outputPath: finalOutputPath }); } catch {}
        }

        console.log('\n🎉 Archive completed successfully!');
        console.log(`📊 Statistics:`);
        console.log(`   Total requests: ${stats.totalRequests}`);
        console.log(`   Files saved: ${stats.savedFiles}`);
        console.log(`   Errors: ${stats.errors}`);
        console.log(`   Skipped: ${stats.skipped}`);
        console.log(`   Output type: ${createZip ? 'ZIP file' : 'Folder'}`);
        console.log(`   Final location: ${finalOutputPath}`);

    } catch (error) {
        console.error(`💥 Error during archiving: ${error.message}`);
        
        // Save error log
        const errorLog = {
            error: error.message,
            stack: error.stack,
            url: targetUrl,
            timestamp: new Date().toISOString()
        };
        
        const errorPath = path.join(workingDir, '_error-log.json');
        fs.writeFileSync(errorPath, JSON.stringify(errorLog, null, 2));
        
        // If ZIP was requested but failed, clean up temp directory
        if (createZip && fs.existsSync(tempDir)) {
            console.log('🧹 Cleaning up temporary files after error...');
            removeDirectory(tempDir);
        }
        
    } finally {
        await browser.close();
        console.log('🔒 Browser closed');
    }
}

// Command line interface
async function main() {
    const args = process.argv.slice(2);
    
    if (args.length === 0) {
        console.log('🕸️  Web Archiver - Capture everything from a webpage');
        console.log('');
        console.log('Usage:');
        console.log('  node archive.js <url> [options]');
        console.log('');
        console.log('Examples:');
        console.log('  node archive.js https://example.com');
        console.log('  node archive.js https://www.wikipedia.org');
        console.log('  node archive.js https://news.ycombinator.com');
        console.log('');
        console.log('Options:');
        console.log('  --headful     Run browser with GUI (default: headless)');
        console.log('  --timeout     Timeout in milliseconds (default: 60000)');
        console.log('  --output      Custom output directory');
        console.log('  --folder      Create folder instead of ZIP file');
        console.log('  --zip         Create ZIP file (default behavior)');
        console.log('');
        console.log('⚠️  Please use responsibly and respect robots.txt and ToS!');
        return;
    }

    const url = args[0];
    const options = {};

    // Parse simple command line options
    if (args.includes('--headful')) {
        options.headless = false;
    }

    const timeoutIndex = args.indexOf('--timeout');
    if (timeoutIndex !== -1 && args[timeoutIndex + 1]) {
        options.timeout = parseInt(args[timeoutIndex + 1]);
    }

    const outputIndex = args.indexOf('--output');
    if (outputIndex !== -1 && args[outputIndex + 1]) {
        options.outputDir = args[outputIndex + 1];
    }
    
    // Handle ZIP/folder options (default is ZIP)
    if (args.includes('--folder')) {
        options.createZip = false;
    } else if (args.includes('--zip')) {
        options.createZip = true;
    }

    // Validate URL
    try {
        new URL(url);
    } catch (error) {
        console.error('❌ Invalid URL provided');
        return;
    }

    await archivePage(url, options);
}

// Run if called directly
if (require.main === module) {
    main().catch(console.error);
}

module.exports = { archivePage };