import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { blogPosts, BlogPost as BlogPostType } from '../data/blogs';
import { MessageCircle, ThumbsUp, Bookmark, MoreHorizontal } from 'lucide-react';
import SEO from '../components/SEO';
import SharePopup from '../components/SharePopup';

export default function BlogPost() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const [post, setPost] = useState<BlogPostType | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Simulate API fetch delay
        setLoading(true);
        const foundPost = blogPosts.find(p => p.slug === slug);

        setTimeout(() => {
            setPost(foundPost || null);
            setLoading(false);
            window.scrollTo(0, 0);
        }, 300);
    }, [slug]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <div className="animate-pulse flex flex-col items-center">
                    <div className="h-4 w-32 bg-gray-200 rounded mb-4"></div>
                    <div className="h-4 w-48 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    if (!post) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center text-center px-4">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">404</h1>
                <p className="text-gray-600 mb-8">The story you are looking for does not exist.</p>
                <button
                    onClick={() => navigate('/blog')}
                    className="px-6 py-2 bg-black text-white rounded-full hover:bg-gray-800 transition-colors"
                >
                    Back to Blog
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white font-serif"> {/* Using serif for reading experience */}
            <SEO
                title={post.title}
                description={post.subtitle}
                image={post.image}
                type="article"
            />
            <article className="max-w-3xl mx-auto px-5 pt-12 pb-24">

                {/* Title & Subtitle */}
                <h1 className="text-3xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-4 font-sans tracking-tight">
                    {post.title}
                </h1>
                <h2 className="text-xl md:text-2xl text-gray-500 font-medium mb-8 font-sans leading-snug">
                    {post.subtitle}
                </h2>

                {/* Author Metadata Header */}
                <div className="flex items-center justify-between mb-8 border-b border-gray-100 pb-8 font-sans">
                    <div className="flex items-center gap-4">
                        <img
                            src={post.author.avatar}
                            alt={post.author.name}
                            className="w-12 h-12 rounded-full object-cover"
                        />
                        <div>
                            <div className="flex items-center gap-2 mb-0.5">
                                <span className="font-medium text-gray-900">{post.author.name}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <span>{post.readTime}</span>
                                <span>•</span>
                                <span>{post.publishedAt}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 text-gray-500">
                        <SharePopup
                            url={window.location.href}
                            iconOnly={true}
                        />
                        <div className="flex items-center gap-1 cursor-pointer hover:text-gray-900">
                            <Bookmark className="w-5 h-5" />
                        </div>
                        <MoreHorizontal className="w-5 h-5 cursor-pointer hover:text-gray-900" />
                    </div>
                </div>

                {/* Hero Image */}
                {post.image && (
                    <figure className="mb-12 -mx-5 md:mx-0">
                        <img
                            src={post.image}
                            alt={post.title}
                            className="w-full h-auto md:rounded-lg max-h-[500px] object-cover"
                        />
                        <figcaption className="text-center text-sm text-gray-500 mt-3 font-sans">
                            Photo by Unsplash
                        </figcaption>
                    </figure>
                )}

                {/* Content Body */}
                {/* We use a safe HTML renderer for the mock content. In production, sanitize this! */}
                <div
                    className="prose prose-lg prose-gray max-w-none prose-headings:font-sans prose-p:font-serif prose-p:text-lg prose-p:leading-relaxed prose-img:rounded-lg first-letter:text-5xl first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-[-5px] first-letter:font-sans"
                    dangerouslySetInnerHTML={{ __html: post.content }}
                />

                {/* Categories / Tags */}
                <div className="mt-16 mb-12 flex flex-wrap gap-2 font-sans">
                    {post.tags.map(tag => (
                        <span key={tag} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-full text-sm hover:bg-gray-200 cursor-pointer transition-colors">
                            {tag}
                        </span>
                    ))}
                </div>

                {/* Footer Actions (Claps / Comments) */}
                <div className="flex items-center justify-between py-6 border-t border-b border-gray-100 font-sans bg-white sticky bottom-0 z-10 md:static md:bg-transparent">
                    <div className="flex items-center gap-6">
                        <button className="flex items-center gap-2 text-gray-500 hover:text-black transition-colors">
                            <ThumbsUp className="w-6 h-6" />
                            <span className="text-sm font-medium">{post.claps}</span>
                        </button>
                        <button className="flex items-center gap-2 text-gray-500 hover:text-black transition-colors">
                            <MessageCircle className="w-6 h-6" />
                            <span className="text-sm font-medium">{post.comments}</span>
                        </button>
                    </div>

                    <div className="flex items-center gap-4">
                        <SharePopup
                            url={window.location.href}
                            iconOnly={true}
                        />
                        <button className="text-gray-500 hover:text-black transition-colors">
                            <Bookmark className="w-5 h-5" />
                        </button>
                    </div>
                </div>



            </article>
        </div>
    );
}
