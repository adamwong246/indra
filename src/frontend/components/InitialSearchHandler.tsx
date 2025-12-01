import React from 'react';

/**
 * Perform initial search for search context when component mounts
 */
export async function performInitialSearch(
    context: string,
    searchResults: any[] | null,
    currentUser: any,
    backend: any,
    handleSearch: (results: any[]) => void
) {
    if (context === "search" && !searchResults && currentUser) {
        const [userResults, postResults, subjectResults] = await Promise.all([
            backend.searchUsers('', currentUser.uid),
            backend.searchPosts(''),
            backend.searchSubjects('')
        ]);
        
        const allResults = [
            ...userResults.map(user => ({ type: 'user', data: user })),
            ...postResults.map(post => ({ type: 'post', data: post })),
            ...subjectResults.map(subject => ({ type: 'subject', data: subject }))
        ];
        
        console.log("Initial search results:", allResults);
        handleSearch(allResults);
    }
}
