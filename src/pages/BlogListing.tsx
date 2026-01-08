import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { blogPosts } from '../data/blogs';
import { Bookmark, MoreHorizontal, Search } from 'lucide-react';
import SEO from '../components/SEO';
import { api } from '../lib/api';

export default function BlogListing() {
    const [activeTab, setActiveTab] = useState<'foryou' | 'featured'>('foryou');
    const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
    const [searchKeyword, setSearchKeyword] = useState('');
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const navigate = useNavigate();

    // Get all unique tags and sort by frequency
    const allTags = useMemo(() => {
        const tagCounts: Record<string, number> = {};
        blogPosts.forEach(post => {
            post.tags.forEach(tag => {
                tagCounts[tag] = (tagCounts[tag] || 0) + 1;
            });
        });
        return Object.entries(tagCounts)
            .sort((a, b) => b[1] - a[1]) // Sort by count descending
            .map(([tag]) => tag);
    }, []);

    // Fetch suggestions when searchKeyword changes
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchKeyword.trim().length >= 2) {
                api.getBlogSuggestions(searchKeyword).then(response => {
                    if (response.success && response.data) {
                        setSuggestions(response.data.suggestions);
                    }
                });
            } else {
                setSuggestions([]);
            }
        }, 200); // 200ms debounce
        return () => clearTimeout(timer);
    }, [searchKeyword]);

    const displayPosts = useMemo(() => {
        let posts = [...blogPosts];

        // 0. Filter by Search Query
        if (searchKeyword) {
            const lowerQuery = searchKeyword.toLowerCase();
            posts = posts.filter(post =>
                post.title.toLowerCase().includes(lowerQuery) ||
                post.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
            );
        }

        // 1. Filter by topic/tag if selected
        if (selectedTopic) {
            posts = posts.filter(post => post.tags.includes(selectedTopic));
        }

        // 2. Tab logic (only applies if no topic is selected, or we can combine them. 
        // Usually specific tag filter overrides "For You" vs "Featured" broad buckets, 
        // or fits within them. Let's make Tag filter override tabs for clarity, or work within "For You")
        // Implementation decision: If a tag is selected, ignore tabs. If no tag, use tabs.
        if (selectedTopic) {
            return posts;
        }

        return activeTab === 'foryou'
            ? posts
            : posts.sort((a, b) => b.claps - a.claps);
    }, [activeTab, selectedTopic, searchKeyword]);

    const suggestedPosts = useMemo(() => {
        return [...blogPosts]
            .sort(() => 0.5 - Math.random())
            .slice(0, 3);
    }, []);

    return (
        <div className="min-h-screen bg-white font-sans">
            <SEO
                title="Blog"
                description="Read the latest insights and trends on job searching, career development, and the future of work."
                type="blog"
            />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20">
                <div className="flex flex-col lg:flex-row gap-12">

                    {/* Main Content Feed */}
                    <div className="lg:w-2/3">
                        {/* Search Bar */}
                        <div className="mb-8 relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <input
                                type="text"
                                value={searchKeyword}
                                onChange={(e) => setSearchKeyword(e.target.value)}
                                onFocus={() => setShowSuggestions(true)}
                                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                placeholder="Search articles, topics..."
                                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
                            />
                            {showSuggestions && suggestions.length > 0 && (
                                <div className="absolute z-50 w-full bg-white mt-1 border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                    {suggestions.map((suggestion, index) => (
                                        <div
                                            key={index}
                                            className="px-4 py-2 hover:bg-gray-50 cursor-pointer text-sm text-gray-700"
                                            onMouseDown={() => {
                                                setSearchKeyword(suggestion);
                                                setShowSuggestions(false);
                                            }}
                                        >
                                            {suggestion}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        

                        {/* Tabs */}
                        <div className="flex items-center gap-8 border-b border-gray-200 mb-10 overflow-x-auto no-scrollbar">
                            <button
                                onClick={() => { setActiveTab('foryou'); setSelectedTopic(null); }}
                                className={`pb-4 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'foryou' && !selectedTopic
                                    ? 'text-gray-900 border-b-2 border-gray-900'
                                    : 'text-gray-500 hover:text-gray-900'
                                    }`}
                            >
                                For you
                            </button>
                            <button
                                onClick={() => { setActiveTab('featured'); setSelectedTopic(null); }}
                                className={`pb-4 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'featured' && !selectedTopic
                                    ? 'text-gray-900 border-b-2 border-gray-900'
                                    : 'text-gray-500 hover:text-gray-900'
                                    }`}
                            >
                                Featured
                            </button>
                            {selectedTopic && (
                                <button
                                    className="pb-4 text-sm font-medium text-gray-900 border-b-2 border-gray-900 transition-colors whitespace-nowrap"
                                >
                                    Topic: {selectedTopic}
                                </button>
                            )}
                        </div>

                        {/* Blog List */}
                        <div className="space-y-12">
                            {displayPosts.map((post) => (
                                <article key={post.id} className="group cursor-pointer" onClick={() => navigate(`/blog/${post.slug}`)}>
                                    <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
                                        <div className="flex-1 min-w-0 pr-4">
                                            {/* Author Header */}
                                            <div className="flex items-center gap-2 mb-3">
                                                <img
                                                    src={post.author.avatar}
                                                    alt={post.author.name}
                                                    className="w-6 h-6 rounded-full object-cover"
                                                />
                                                <span className="text-sm font-medium text-gray-900">{post.author.name}</span>
                                                {post.author.bio && (
                                                    <>
                                                        <span className="text-gray-400 text-xs">•</span>
                                                        <span className="text-gray-500 text-sm truncate hidden sm:block max-w-[200px]">{post.author.bio}</span>
                                                    </>
                                                )}
                                                <span className="text-gray-400 text-sm">{post.publishedAt.includes('ago') ? '' : 'in'} {post.tags[0]}</span>
                                            </div>

                                            {/* Content Preview */}
                                            <div className="mb-2">
                                                <h2 className="text-xl md:text-2xl font-bold text-gray-900 group-hover:underline decoration-gray-900 decoration-2 underline-offset-4 mb-2 line-clamp-2 leading-tight">
                                                    {post.title}
                                                </h2>
                                                <p className="text-gray-600 text-base line-clamp-2 md:line-clamp-3 leading-relaxed">
                                                    {post.subtitle}
                                                </p>
                                            </div>

                                            {/* Footer Metadata */}
                                            <div className="flex items-center justify-between mt-6">
                                                <div className="flex items-center gap-4 text-sm text-gray-500">
                                                    <span>{post.publishedAt}</span>
                                                    <span>{post.readTime}</span>
                                                    {post.tags.slice(0, 1).map(tag => (
                                                        <span key={tag} className="bg-gray-100 px-2 py-1 rounded-full text-xs hidden sm:inline-block">
                                                            {tag}
                                                        </span>
                                                    ))}
                                                </div>

                                                <div className="flex items-center gap-4 text-gray-500">
                                                    <button className="hover:text-gray-900 transition-colors" onClick={(e) => { e.stopPropagation(); }}>
                                                        <Bookmark className="w-5 h-5" />
                                                    </button>
                                                    <button className="hover:text-gray-900 transition-colors" onClick={(e) => { e.stopPropagation(); }}>
                                                        <MoreHorizontal className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Thumbnail Image */}
                                        {post.image && (
                                            <div className="w-full md:w-40 md:h-28 h-48 shrink-0 rounded-lg overflow-hidden bg-gray-100">
                                                <img
                                                    src={post.image}
                                                    alt={post.title}
                                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div className="border-b border-gray-100 mt-10"></div>
                                </article>
                            ))}
                        </div>
                    </div>

                    {/* Sidebar (Desktop Only) */}
                    <div className="hidden lg:block lg:w-1/3 pl-8 border-l border-gray-100 min-h-screen">
                        <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 custom-scrollbar">
                            <h3 className="font-bold text-gray-900 mb-6">Suggested</h3>
                            <ul className="space-y-6 mb-10">
                                {suggestedPosts.map((post) => (
                                    <li key={`staff-${post.id}`} className="cursor-pointer group" onClick={() => navigate(`/blog/${post.slug}`)}>
                                        <div className="flex items-center gap-2 mb-2">
                                            <img src={post.author.avatar} className="w-5 h-5 rounded-full" />
                                            <span className="text-xs font-medium text-gray-900">{post.author.name}</span>
                                        </div>
                                        <h4 className="font-bold text-gray-900 text-base leading-snug group-hover:text-gray-700">
                                            {post.title}
                                        </h4>
                                    </li>
                                ))}
                            </ul>

                            <h3 className="font-bold text-gray-900 mb-6">Recommended Topics</h3>
                            <div className="flex flex-wrap gap-2 mb-10">
                                {allTags.slice(0, 20).map(topic => (
                                    <button
                                        key={topic}
                                        onClick={() => setSelectedTopic(topic === selectedTopic ? null : topic)}
                                        className={`px-4 py-2 rounded-full text-sm transition-colors ${selectedTopic === topic
                                            ? 'bg-black text-white'
                                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                            }`}
                                    >
                                        {topic}
                                    </button>
                                ))}
                            </div>


                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
