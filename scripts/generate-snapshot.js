const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

const XML_URL = 'https://joveo-e30ca98e.s3-accelerate.amazonaws.com/6072781b/80b07119-aab8-48e0-9606-d04b031cb0cb.xml';
const OUTPUT_FILE = path.join(__dirname, '../src/lib/jobSnapshot.ts');

async function generate() {
    console.log('Fetching XML feed for snapshot...');
    try {
        const response = await fetch(XML_URL);
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const text = await response.text();

        // Find start of first job
        const startTag = '<job>';
        const endTag = '</job>';

        const firstJobIndex = text.indexOf(startTag);
        if (firstJobIndex === -1) {
            console.warn('No jobs found in XML');
            return;
        }

        // Find end of 50th job
        let currentEndIndex = firstJobIndex;
        let count = 0;
        const LIMIT = 50;

        while (count < LIMIT) {
            const nextEnd = text.indexOf(endTag, currentEndIndex);
            if (nextEnd === -1) break;
            currentEndIndex = nextEnd + endTag.length;
            count++;
        }

        // Extract the substring containing the jobs
        const jobsXml = text.substring(firstJobIndex, currentEndIndex);

        // Wrap in a root element to valid XML
        const validXml = `<snapshot>${jobsXml}</snapshot>`;

        // Escape backticks and standard JS string escapes for the template literal
        const escapedXml = validXml.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');

        const fileContent = `// Auto-generated snapshot for instant loading
// Generated on ${new Date().toISOString()}

export const jobSnapshotXml = \`${escapedXml}\`;
`;

        fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
        fs.writeFileSync(OUTPUT_FILE, fileContent);
        console.log(`✅ Snapshot generated at ${OUTPUT_FILE} with ${count} jobs`);

    } catch (error) {
        console.error('Failed to generate snapshot:', error);
        process.exit(1);
    }
}

generate();
