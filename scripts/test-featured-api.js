// Test the featured jobs API endpoint
const http = require('http');

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/jobs?sort=featured&limit=20',
    method: 'GET',
    headers: {
        'Accept': 'application/json'
    }
};

const req = http.request(options, (res) => {
    let data = '';

    res.on('data', (chunk) => {
        data += chunk;
    });

    res.on('end', () => {
        try {
            const result = JSON.parse(data);
            console.log('Status:', res.statusCode);
            console.log('Success:', result.success);
            console.log('Jobs returned:', result.data?.jobs?.length);

            if (result.data?.jobs) {
                console.log('\nFeatured Jobs (First Page):');
                console.log('='.repeat(70));
                result.data.jobs.forEach((j, i) => {
                    console.log(`${i + 1}. ${j.company} - ${j.title}`);
                    console.log(`   Industry: ${j.industry} | Location: ${j.location}`);
                });
                console.log('='.repeat(70));

                // Check company diversity
                const companies = {};
                result.data.jobs.forEach(j => {
                    companies[j.company] = (companies[j.company] || 0) + 1;
                });

                console.log('\nCompany Distribution:');
                Object.entries(companies).forEach(([company, count]) => {
                    console.log(`  ${company}: ${count} jobs`);
                });
            }
        } catch (e) {
            console.error('Error parsing response:', e.message);
            console.log('Raw data:', data);
        }
    });
});

req.on('error', (e) => {
    console.error('Request error:', e.message);
    console.log('\n⚠️  Make sure the dev server is running: npm run dev');
});

req.end();
