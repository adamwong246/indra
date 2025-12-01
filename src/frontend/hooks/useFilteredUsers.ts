import { useState, useEffect, useContext } from 'react';
import { BackendContext } from '../Backend';
import { User } from '../data/store';

export const useFilteredUsers = (users: User[], currentUser: User | null) => {
    const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
    const backend = useContext(BackendContext);

    useEffect(() => {
        const filterUsers = async () => {
            if (!currentUser) {
                setFilteredUsers(users);
                return;
            }
            
            try {
                const filtered = await Promise.all(
                    users.map(async (userItem) => {
                        const relationship = await backend.getRelationship(currentUser.uid, userItem.uid);
                        if (relationship === 'blocked' || relationship === 'blocked-by') {
                            return null;
                        }
                        return userItem;
                    })
                );
                setFilteredUsers(filtered.filter(Boolean) as User[]);
            } catch (error) {
                console.error('Error filtering users:', error);
                setFilteredUsers(users);
            }
        };
        
        filterUsers();
    }, [backend, users, currentUser]);

    return filteredUsers;
};
