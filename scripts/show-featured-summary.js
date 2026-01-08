const data = require('../api/featured-jobs.json');

console.log('='.repeat(70));
console.log('FEATURED JOBS SUMMARY');
console.log('='.repeat(70));
console.log(`Total Companies in Database: ${data.totalCompanies}`);
console.log(`Total Jobs Scanned: ${data.totalJobsScanned.toLocaleString()}`);
console.log(`Featured Jobs Selected: ${data.count}`);
console.log(`Last Updated: ${new Date(data.lastUpdated).toLocaleString()}`);

console.log('\n' + '='.repeat(70));
console.log('COMPANY DISTRIBUTION:');
console.log('='.repeat(70));

const counts = {};
data.jobs.forEach(j => counts[j.company] = (counts[j.company] || 0) + 1);

Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([company, count]) => {
        console.log(`  ${company}: ${count} jobs`);
    });

console.log('\n' + '='.repeat(70));
console.log('ALL 20 FEATURED JOBS:');
console.log('='.repeat(70));

data.jobs.forEach((j, i) => {
    console.log(`\n${i + 1}. ${j.company}`);
    console.log(`   Title: ${j.title}`);
    console.log(`   Industry: ${j.industry}`);
    console.log(`   Location: ${j.location}`);
});

console.log('\n' + '='.repeat(70));
