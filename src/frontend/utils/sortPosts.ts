/**
 * Sort posts based on scroll direction
 * @param posts Array of posts to sort
 * @param scrollDirection "up" or "down"
 * @returns Sorted array of posts
 */
export function sortPosts(posts: any[], scrollDirection: string): any[] {
  if (scrollDirection === "down") {
    // For downscrolling, most recent at the top (reverse chronological)
    return [...posts].sort((a, b) => a.timestamp - b.timestamp);
  } else {
    // For upscrolling, most recent at the bottom (chronological)
    return [...posts].sort((a, b) => b.timestamp - a.timestamp);
  }
}

/**
 * Sort children posts based on scroll direction
 * @param children Array of child posts
 * @param scrollDirection "up" or "down"
 * @returns Sorted array of children
 */
export function sortChildren(children: any[], scrollDirection: string): any[] {
  return sortPosts(children, scrollDirection);
}
