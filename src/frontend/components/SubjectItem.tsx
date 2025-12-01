import { ListGroup, Badge } from "react-bootstrap";

interface Subject {
    id: string;
    name: string;
    description?: string;
}

interface SubjectItemProps {
    subject: Subject;
    onClick: () => void;
}

export const SubjectItem: React.FC<SubjectItemProps> = ({ subject, onClick }) => {
    return (
        <ListGroup.Item 
            action
            onClick={onClick}
            style={{
                cursor: 'pointer',
                padding: '15px 20px',
                borderLeft: '4px solid #611f69'
            }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h5 style={{ margin: 0, color: '#333' }}>{subject.name}</h5>
                    {subject.description && (
                        <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '14px' }}>
                            {subject.description}
                        </p>
                    )}
                </div>
                <Badge bg="secondary" style={{ fontSize: '12px' }}>
                    ID: {subject.id}
                </Badge>
            </div>
        </ListGroup.Item>
    );
};
