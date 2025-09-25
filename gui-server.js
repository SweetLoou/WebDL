// gui-server.js - Express server with Socket.IO for the Web Archiver GUI

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const { spawn } = require('child_process');
const { archivePage } = require('./archive.js');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = process.env.PORT || 3000;

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Active jobs tracking
const activeJobs = new Map();

// Generate unique job ID
function generateJobId() {
    return 'job_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Handle archive start request
    socket.on('start-archive', async (data) => {
        const jobId = generateJobId();
        console.log(`🚀 Starting archive job: ${jobId}`);
        console.log(`   URL: ${data.url}`);
        console.log(`   Extensions: ${data.extensions?.join(', ') || 'all'}`);

        // Store job info
        activeJobs.set(jobId, {
            jobId,
            socketId: socket.id,
            url: data.url,
            extensions: data.extensions,
            startTime: Date.now(),
            cancelled: false
        });

        // Emit job started event
        socket.emit('job-started', { jobId });

        try {
            // Prepare archiver options
            const options = {
                ...data.options,
                includeExtensions: data.extensions?.length > 0 ? data.extensions : null,
                createZip: data.createZip !== undefined ? data.createZip : true, // Default to ZIP
                onProgress: (event) => {
                    // Forward progress events to the client
                    const job = activeJobs.get(jobId);
                    if (job && !job.cancelled) {
                        socket.emit('progress', event);
                    }
                }
            };

            // Run the archiver
            const result = await archivePage(data.url, options);
            
            // Clean up job
            activeJobs.delete(jobId);
            
            console.log(`✅ Archive job completed: ${jobId}`);

        } catch (error) {
            console.error(`❌ Archive job failed: ${jobId}`, error.message);
            
            // Send error to client
            socket.emit('job-error', { 
                jobId, 
                message: error.message,
                stack: error.stack 
            });
            
            // Clean up job
            activeJobs.delete(jobId);
        }
    });

    // Handle cancel request
    socket.on('cancel-archive', ({ jobId }) => {
        console.log(`🛑 Cancel requested for job: ${jobId}`);
        
        const job = activeJobs.get(jobId);
        if (job && job.socketId === socket.id) {
            job.cancelled = true;
            activeJobs.delete(jobId);
            
            socket.emit('progress', {
                type: 'error',
                message: 'Archive cancelled by user'
            });
            
            console.log(`🛑 Job cancelled: ${jobId}`);
        }
    });

    // Handle open folder request
    socket.on('open-folder', ({ path: folderPath }) => {
        console.log(`📁 Opening folder: ${folderPath}`);
        
        try {
            // Open folder in Windows Explorer
            if (process.platform === 'win32') {
                spawn('explorer', [folderPath.replace(/\//g, '\\')], { detached: true });
            } else if (process.platform === 'darwin') {
                spawn('open', [folderPath], { detached: true });
            } else {
                spawn('xdg-open', [folderPath], { detached: true });
            }
        } catch (error) {
            console.error('Failed to open folder:', error.message);
            socket.emit('progress', {
                type: 'error',
                message: `Failed to open folder: ${error.message}`
            });
        }
    });

    // Handle client disconnect
    socket.on('disconnect', () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
        
        // Cancel any active jobs for this client
        for (const [jobId, job] of activeJobs.entries()) {
            if (job.socketId === socket.id) {
                console.log(`🛑 Cancelling orphaned job: ${jobId}`);
                job.cancelled = true;
                activeJobs.delete(jobId);
            }
        }
    });
});

// Root route - serve the GUI
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API endpoints
app.get('/api/status', (req, res) => {
    res.json({
        status: 'running',
        activeJobs: activeJobs.size,
        uptime: process.uptime(),
        version: require('./package.json').version
    });
});

app.get('/api/jobs', (req, res) => {
    const jobs = Array.from(activeJobs.values()).map(job => ({
        jobId: job.jobId,
        url: job.url,
        extensions: job.extensions,
        startTime: job.startTime,
        duration: Date.now() - job.startTime
    }));
    
    res.json({ jobs });
});

// Start server
server.listen(PORT, () => {
    console.log('🕸️  Web Archiver GUI Server');
    console.log('================================');
    console.log(`🌐 Server running on: http://localhost:${PORT}`);
    console.log(`📁 Serving GUI from: ${path.join(__dirname, 'public')}`);
    console.log(`🔌 Socket.IO enabled for real-time updates`);
    console.log('================================');
    console.log('✨ Ready to archive websites with extension filtering!');
    console.log('');
    console.log('💡 Pro tip: Open http://localhost:' + PORT + ' in your browser to get started!');
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down gracefully...');
    
    // Cancel all active jobs
    for (const [jobId, job] of activeJobs.entries()) {
        console.log(`🛑 Cancelling job: ${jobId}`);
        job.cancelled = true;
    }
    
    activeJobs.clear();
    
    server.close(() => {
        console.log('👋 Server closed. Goodbye!');
        process.exit(0);
    });
});

// Error handling
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});

module.exports = { app, server, io };