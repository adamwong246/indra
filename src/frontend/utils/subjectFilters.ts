interface Subject {
    id: string;
    name: string;
    description?: string;
}

export const filterSubjects = (subjects: Subject[], searchTerm: string): Subject[] => {
    if (!searchTerm.trim()) {
        return subjects;
    }
    
    const lowercasedTerm = searchTerm.toLowerCase();
    
    return subjects.filter(subject =>
        subject.name.toLowerCase().includes(lowercasedTerm) ||
        (subject.description && subject.description.toLowerCase().includes(lowercasedTerm))
    );
};
