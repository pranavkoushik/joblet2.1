const fs = require('fs');
const path = require('path');

const BASE_URL = 'https://joblet.ai';
const OUTPUT_FILE = path.join(__dirname, '../public/sitemap.xml');
const BLOGS_FILE = path.join(__dirname, '../src/data/blogs.ts');

const staticRoutes = [
    '/',
    '/jobs',
    '/about-us',
    '/pricing',
    '/contact',
    '/refer',
    '/employer/dashboard',
    '/blog'
];

function getBlogSlugs() {
    try {
        const content = fs.readFileSync(BLOGS_FILE, 'utf8');
        // Regex to find slug keys in the object
        // Matches: slug: "my-slug" or slug: 'my-slug'
        const regex = /slug:\s*["']([^"']+)["']/g;
        const slugs = [];
        let match;
        while ((match = regex.exec(content)) !== null) {
            slugs.push(match[1]);
        }
        return slugs;
    } catch (err) {
        console.error('Error reading blogs file:', err);
        return [];
    }
}

function generateSitemap() {
    const blogSlugs = getBlogSlugs();
    const today = new Date().toISOString().split('T')[0];

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

    // Add static routes
    staticRoutes.forEach(route => {
        xml += '  <url>\n';
        xml += `    <loc>${BASE_URL}${route === '/' ? '' : route}</loc>\n`;
        xml += `    <lastmod>${today}</lastmod>\n`;
        xml += '    <changefreq>daily</changefreq>\n';
        xml += '    <priority>0.8</priority>\n';
        xml += '  </url>\n';
    });

    // Add blog routes
    blogSlugs.forEach(slug => {
        xml += '  <url>\n';
        xml += `    <loc>${BASE_URL}/blog/${slug}</loc>\n`;
        xml += `    <lastmod>${today}</lastmod>\n`;
        xml += '    <changefreq>weekly</changefreq>\n';
        xml += '    <priority>0.6</priority>\n';
        xml += '  </url>\n';
    });

    xml += '</urlset>';

    fs.writeFileSync(OUTPUT_FILE, xml);
    console.log(`✅ Sitemap generated at ${OUTPUT_FILE} with ${staticRoutes.length + blogSlugs.length} URLs`);
}

generateSitemap();
