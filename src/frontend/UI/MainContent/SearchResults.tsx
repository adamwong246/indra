import React from "react";
import { ListGroup, Badge } from "react-bootstrap";

interface SearchResultItem {
  type: string;
  data: {
    uid?: string;
    id?: string;
    name?: string;
    text?: string;
  };
}

interface SearchResultsProps {
  results: SearchResultItem[];
  onItemClick: (item: any) => void;
}

export const SearchResults: React.FC<SearchResultsProps> = ({
  results,
  onItemClick,
}) => {
  if (results.length === 0) {
    return null;
  }

  return (
    <div style={{ marginTop: "30px" }}>
      <h4>Search Results ({results.length})</h4>
      <ListGroup>
        {results.map((result, index) => (
          <ListGroup.Item
            key={index}
            action
            onClick={() => onItemClick(result)}
            style={{
              cursor: "pointer",
              padding: "15px 20px",
              borderLeft: "4px solid #611f69",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h5 style={{ margin: 0, color: "#333" }}>
                  {result.type === "user"
                    ? "👤 "
                    : result.type === "subject"
                    ? "📚 "
                    : "📝 "}
                  {result.data.name || result.data.text?.substring(0, 50)}
                </h5>
                <p
                  style={{
                    margin: "5px 0 0 0",
                    color: "#666",
                    fontSize: "14px",
                  }}
                >
                  Type: {result.type}
                </p>
              </div>
              <Badge bg="secondary" style={{ fontSize: "12px" }}>
                {result.type}
              </Badge>
            </div>
          </ListGroup.Item>
        ))}
      </ListGroup>
    </div>
  );
};
