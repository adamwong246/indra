import { useState } from "react";
import { useDB } from "../data/DBContext";
import { Card, ListGroup } from "react-bootstrap";
import { SubjectItem } from "./Subjects/SubjectItem";
import { SearchBar } from "./SearchBar";
import { SubjectsHeader } from "./Subjects/SubjectsHeader";
import { SubjectsInfo } from "./Subjects/SubjectsInfo";
import { filterSubjects } from "../utils/subjectFilters";

interface SubjectsListProps {
    onSubjectClick?: (subject: any) => void;
}

export const SubjectsList: React.FC<SubjectsListProps> = ({ onSubjectClick }) => {
    const { subjects } = useDB();
    const [searchTerm, setSearchTerm] = useState('');
    
    const filteredSubjects = filterSubjects(subjects, searchTerm);
    
    const handleSubjectClick = (subject: any) => {
        if (onSubjectClick) {
            onSubjectClick(subject);
        } else {
            alert(`Subject clicked: ${subject.id}. In a real implementation, this would open the subject's page.`);
        }
    };
    
    return (
        <div style={{ padding: '20px' }}>
            <SubjectsHeader />
            
            <SearchBar 
                searchTerm={searchTerm} 
                onSearchChange={setSearchTerm} 
            />
            
            <Card>
                <Card.Body>
                    <Card.Title>
                        Subjects ({filteredSubjects.length})
                    </Card.Title>
                    <Card.Text className="text-muted">
                        Browse all available subjects. Click on a subject to view related posts.
                    </Card.Text>
                </Card.Body>
                <ListGroup variant="flush">
                    {filteredSubjects.length > 0 ? (
                        filteredSubjects.map((subject) => (
                            <SubjectItem 
                                key={subject.id}
                                subject={subject}
                                onClick={() => handleSubjectClick(subject)}
                            />
                        ))
                    ) : (
                        <ListGroup.Item style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
                            {searchTerm ? 'No subjects match your search.' : 'No subjects available.'}
                        </ListGroup.Item>
                    )}
                </ListGroup>
            </Card>
            
            <SubjectsInfo />
        </div>
    );
};
