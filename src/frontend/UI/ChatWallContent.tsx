import React from 'react';
import { Post } from '../Post.jsx';
import { sortChildren } from '../utils/sortPosts.js';

export function ChatWallContent({ 
    isLoading, 
    focusedPostId, 
    focusedPost, 
    displayPosts, 
    sortedPosts, 
    context, 
    onReply, 
    onUserClick,
    scrollDirection = "down"
}: {
    isLoading: boolean;
    focusedPostId: string | null;
    focusedPost: any;
    displayPosts: any[];
    sortedPosts: any[];
    context: string;
    onReply: (postId: string) => void;
    onUserClick: (item: any) => void;
    scrollDirection?: string;
}) {
    if (isLoading) {
        return <div style={{ textAlign: 'center', padding: '20px' }}>Loading...</div>;
    }

    if (focusedPostId) {
        // Show focused post's children (replies)
        if (focusedPost.children && focusedPost.children.length > 0) {
            // Sort children based on scroll direction
            const sortedChildren = sortChildren(focusedPost.children, scrollDirection);
            return sortedChildren.map((post) => (
                <Post 
                    key={post.id} 
                    post={post} 
                    context={context} 
                    onReply={onReply}
                    onUserClick={onUserClick}
                />
            ));
        } else {
            return (
                <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                    No replies yet. Be the first to reply!
                </div>
            );
        }
    }

    if (sortedPosts.length > 0) {
        return sortedPosts.map((post) => (
            <Post 
                key={post.id} 
                post={post} 
                context={context} 
                onReply={onReply}
                onUserClick={onUserClick}
            />
        ));
    } else {
        // Show appropriate message based on context
        let message = "No posts found";
        if (context === 'profile') {
            message = "This user hasn't posted anything yet.";
        }
        return (
            <div style={{ textAlign: 'center', padding: '20px', color: '#666' }}>
                {message}
            </div>
        );
    }
}
