/**
 * Determine effective scroll direction based on whether we're focused on a post
 * @param focusedPostId Whether a post is focused
 * @param scrollDirection The base scroll direction
 * @returns Effective scroll direction
 */
export function getEffectiveScrollDirection(
    focusedPostId: string | null,
    scrollDirection: string
): string {
    // For focused posts (replies), we want chronological order (oldest first)
    // which matches upscrolling (most recent at bottom)
    // So keep it as "up"
    return focusedPostId ? "up" : scrollDirection;
}
