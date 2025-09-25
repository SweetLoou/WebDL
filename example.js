// example.js - Demonstrates programmatic usage of the web archiver

const { archivePage } = require('./archive.js');

async function runExamples() {
    console.log('🎯 Running Web Archiver Examples\n');

    try {
        // Example 1: Basic archiving
        console.log('📝 Example 1: Archiving a simple page...');
        await archivePage('https://example.com', {
            outputDir: './examples/example-com',
            timeout: 30000
        });

        console.log('\n✅ Example 1 completed!\n');

        // Example 2: Archive with custom options
        console.log('📝 Example 2: Archiving with custom options...');
        await archivePage('https://httpbin.org/html', {
            outputDir: './examples/httpbin',
            headless: true,
            timeout: 20000,
            viewport: { width: 1280, height: 720 }
        });

        console.log('\n✅ Example 2 completed!\n');

        console.log('🎉 All examples completed successfully!');
        console.log('📁 Check the ./examples/ directory for the archived content.');

    } catch (error) {
        console.error('❌ Error running examples:', error.message);
    }
}

// Run examples if this file is executed directly
if (require.main === module) {
    runExamples();
}