export interface BlogPost {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    content: string; // HTML string for rich text
    author: {
        name: string;
        avatar: string;
        bio: string;
    };
    publishedAt: string;
    readTime: string; // e.g., "4 min read"
    tags: string[];
    image?: string;
    claps: number;
    comments: number;
}
