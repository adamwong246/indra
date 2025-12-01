/**
 * Find a post by ID in a tree of posts
 * @param posts Array of posts (can have children)
 * @param postId ID of the post to find
 * @returns The found post or null
 */
export function findPostById(posts: any[], postId: string): any | null {
    for (const post of posts) {
        if (post.id === postId) {
            return post;
        }
        if (post.children) {
            const found = findPostById(post.children, postId);
            if (found) return found;
        }
    }
    return null;
}
