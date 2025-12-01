import React from 'react';

/**
 * Format search results from various types (users, posts, subjects) into a consistent format
 */
export async function formatSearchResults(
    results: any[],
    backend: any
): Promise<any[]> {
    const formattedResults = await Promise.all(
        results.map(async (item) => {
            switch (item.type) {
                case 'user':
                    return {
                        id: `search-user-${item.data.uid}`,
                        uid: item.data.uid,
                        user: item.data.name,
                        content: `User: ${item.data.name} - ${item.data.aboutMe || 'No description available'}`,
                        time: 'User',
                        type: 'search-user',
                        timestamp: Date.now(),
                        hasLikability: false
                    };
                case 'post':
                    // Get user for the post
                    let postUser;
                    if (item.data.uid === "0") {
                        postUser = await backend.getCurrentUser();
                    } else {
                        try {
                            postUser = await backend.getUser(item.data.uid);
                        } catch (error) {
                            postUser = { name: 'Unknown User' };
                        }
                    }
                    return {
                        id: `search-post-${item.data.id}`,
                        uid: item.data.uid,
                        user: postUser.name,
                        content: item.data.text,
                        time: new Date(item.data.timestamp).toLocaleDateString(),
                        type: 'search-post',
                        timestamp: item.data.timestamp,
                        hasLikability: !['notification', 'user', 'blocked', 'following'].includes(item.data.type)
                    };
                case 'subject':
                    return {
                        id: `search-subject-${item.data.id}`,
                        uid: item.data.id,
                        user: 'System',
                        content: `Subject: ${item.data.name} - ${item.data.description}`,
                        time: new Date(item.data.createdAt).toLocaleDateString(),
                        type: 'search-subject',
                        timestamp: item.data.createdAt,
                        hasLikability: false,
                        subject: item.data
                    };
                default:
                    return null;
            }
        })
    );
    
    return formattedResults.filter(Boolean);
}
