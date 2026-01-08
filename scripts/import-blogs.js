/**
 * Blog Import Script for Supabase
 * 
 * This script imports all blog posts from the data folder into Supabase
 * 
 * Prerequisites:
 * 1. Supabase project set up
 * 2. Environment variables configured (SUPABASE_URL, SUPABASE_SERVICE_KEY)
 * 3. Blog tables created in Supabase
 * 4. At least one user in the users table (for author_id)
 * 
 * Usage:
 * npm install @supabase/supabase-js
 * node scripts/import-blogs.js
 */

import { createClient } from '@supabase/supabase-js';
import { blogPosts } from '../src/data/blogs.ts';
import 'dotenv/config';

// Supabase configuration
const SUPABASE_URL = process.env.SUPABASE_URL || 'YOUR_SUPABASE_URL';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'YOUR_SUPABASE_SERVICE_KEY';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Helper function to convert date string to ISO format
function convertDateToISO(dateStr) {
    try {
        // Parse dates like "Dec 16, 2025"
        const date = new Date(dateStr);
        return date.toISOString();
    } catch (error) {
        console.error(`Error parsing date: ${dateStr}`, error);
        return new Date().toISOString();
    }
}

// Helper function to generate slug from title if needed
function generateSlug(title) {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

// Helper function to create or get author
async function getOrCreateAuthor(authorData) {
    try {
        // First, try to find existing user by email (using author name as email base)
        const email = `${authorData.name.toLowerCase().replace(/\s+/g, '.')}@joblet.ai`;

        const { data: existingUser, error: findError } = await supabase
            .from('users')
            .select('user_id')
            .eq('email', email)
            .single();

        if (existingUser) {
            return existingUser.user_id;
        }

        // If not found, create a new user for the author
        const { data: newUser, error: createError } = await supabase
            .from('users')
            .insert({
                username: authorData.name.toLowerCase().replace(/\s+/g, '_'),
                email: email,
                first_name: authorData.name.split(' ')[0] || 'Joblet',
                last_name: authorData.name.split(' ').slice(1).join(' ') || 'AI Team',
                account_type: 'employer',
                email_verified: true,
                password_hash: 'placeholder_hash_for_blog_author', // This should be properly hashed in production
            })
            .select('user_id')
            .single();

        if (createError) {
            console.error('Error creating author:', createError);
            throw createError;
        }

        return newUser.user_id;
    } catch (error) {
        console.error('Error in getOrCreateAuthor:', error);
        throw error;
    }
}

// Helper function to create or get tags
async function getOrCreateTags(tagNames) {
    const tagIds = [];

    for (const tagName of tagNames) {
        try {
            const slug = generateSlug(tagName);

            // Try to find existing tag
            const { data: existingTag, error: findError } = await supabase
                .from('blog_tags')
                .select('tag_id')
                .eq('slug', slug)
                .single();

            if (existingTag) {
                tagIds.push(existingTag.tag_id);
                continue;
            }

            // Create new tag
            const { data: newTag, error: createError } = await supabase
                .from('blog_tags')
                .insert({
                    name: tagName,
                    slug: slug,
                })
                .select('tag_id')
                .single();

            if (createError) {
                console.error(`Error creating tag ${tagName}:`, createError);
                continue;
            }

            tagIds.push(newTag.tag_id);
        } catch (error) {
            console.error(`Error processing tag ${tagName}:`, error);
        }
    }

    return tagIds;
}

// Main import function
async function importBlogPosts() {
    console.log(`Starting import of ${blogPosts.length} blog posts...`);

    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    for (const [index, post] of blogPosts.entries()) {
        try {
            console.log(`\n[${index + 1}/${blogPosts.length}] Processing: ${post.title}`);

            // Get or create author
            const authorId = await getOrCreateAuthor(post.author);
            console.log(`  ✓ Author ID: ${authorId}`);

            // Get or create tags
            const tagIds = await getOrCreateTags(post.tags);
            console.log(`  ✓ Tags created/found: ${tagIds.length}`);

            // Prepare blog post data
            const blogPostData = {
                title: post.title,
                slug: post.slug || generateSlug(post.title),
                excerpt: post.subtitle,
                content: post.content,
                featured_image_url: post.image || null,
                author_id: authorId,
                status: 'published',
                published_at: convertDateToISO(post.publishedAt),
                view_count: 0,
                like_count: post.claps || 0,
                comment_count: post.comments || 0,
            };

            // Check if post already exists
            const { data: existingPost, error: findError } = await supabase
                .from('blog_posts')
                .select('post_id')
                .eq('slug', blogPostData.slug)
                .single();

            let postId;

            if (existingPost) {
                // Update existing post
                console.log(`  ⚠ Post already exists, updating...`);
                const { data: updatedPost, error: updateError } = await supabase
                    .from('blog_posts')
                    .update(blogPostData)
                    .eq('post_id', existingPost.post_id)
                    .select('post_id')
                    .single();

                if (updateError) {
                    throw updateError;
                }

                postId = updatedPost.post_id;
            } else {
                // Insert new post
                const { data: newPost, error: insertError } = await supabase
                    .from('blog_posts')
                    .insert(blogPostData)
                    .select('post_id')
                    .single();

                if (insertError) {
                    throw insertError;
                }

                postId = newPost.post_id;
            }

            console.log(`  ✓ Blog post saved with ID: ${postId}`);

            // Link tags to post
            if (tagIds.length > 0) {
                // First, delete existing tag associations
                await supabase
                    .from('blog_post_tags')
                    .delete()
                    .eq('post_id', postId);

                // Then insert new associations
                const tagAssociations = tagIds.map(tagId => ({
                    post_id: postId,
                    tag_id: tagId,
                }));

                const { error: tagError } = await supabase
                    .from('blog_post_tags')
                    .insert(tagAssociations);

                if (tagError) {
                    console.error(`  ⚠ Error linking tags:`, tagError);
                } else {
                    console.log(`  ✓ Tags linked successfully`);
                }
            }

            successCount++;
            console.log(`  ✅ Successfully imported: ${post.title}`);

        } catch (error) {
            errorCount++;
            const errorMsg = `Error importing "${post.title}": ${error.message}`;
            console.error(`  ❌ ${errorMsg}`);
            errors.push({ post: post.title, error: error.message });
        }
    }

    // Print summary
    console.log('\n' + '='.repeat(80));
    console.log('IMPORT SUMMARY');
    console.log('='.repeat(80));
    console.log(`Total posts processed: ${blogPosts.length}`);
    console.log(`✅ Successfully imported: ${successCount}`);
    console.log(`❌ Failed: ${errorCount}`);

    if (errors.length > 0) {
        console.log('\nErrors:');
        errors.forEach((err, idx) => {
            console.log(`${idx + 1}. ${err.post}: ${err.error}`);
        });
    }

    console.log('='.repeat(80));
}

// Run the import
importBlogPosts()
    .then(() => {
        console.log('\n✨ Import process completed!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Fatal error during import:', error);
        process.exit(1);
    });
