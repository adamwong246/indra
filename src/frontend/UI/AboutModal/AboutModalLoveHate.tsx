import React from "react";
import { Form, Button } from "react-bootstrap";
import { BaseColor } from "../../style/style.js";

interface Subject {
  id: string;
  name: string;
}

interface LoveHateItem {
  subject?: Subject;
  subjectId?: string;
  isLove: boolean;
}

interface AboutModalLoveHateProps {
  isEditing: boolean;
  loveHateItems: LoveHateItem[];
  newItemText: string;
  newItemIsLove: boolean;
  filteredSubjects: Subject[];
  showSubjectDropdown: boolean;
  onNewItemTextChange: (text: string) => void;
  onNewItemIsLoveChange: (isLove: boolean) => void;
  onSubjectSearch: (query: string) => void;
  onAddSubject: (subject: Subject) => void;
  onCreateNewSubject: () => void;
  onRemoveLoveHateItem: (index: number) => void;
}

export function AboutModalLoveHate({
  isEditing,
  loveHateItems,
  newItemText,
  newItemIsLove,
  filteredSubjects,
  showSubjectDropdown,
  onNewItemTextChange,
  onNewItemIsLoveChange,
  onSubjectSearch,
  onAddSubject,
  onCreateNewSubject,
  onRemoveLoveHateItem,
}: AboutModalLoveHateProps) {
  return (
    <div style={{ marginTop: "30px" }}>
      <h5 style={{ color: BaseColor, marginBottom: "15px" }}>
        Loves & Hates
      </h5>
      <div
        style={{
          backgroundColor: "#f0f8ff",
          padding: "15px",
          borderRadius: "8px",
        }}
      >
        {isEditing ? (
          <div>
            <div
              style={{
                display: "flex",
                gap: "10px",
                marginBottom: "15px",
              }}
            >
              <div style={{ flex: 1, position: "relative" }}>
                <Form.Control
                  type="text"
                  placeholder="Search for subjects to love or hate..."
                  value={newItemText}
                  onChange={(e) => {
                    onNewItemTextChange(e.target.value);
                    onSubjectSearch(e.target.value);
                  }}
                  onFocus={() => {
                    if (newItemText.trim()) {
                      onSubjectSearch(newItemText);
                    }
                  }}
                />
                {showSubjectDropdown && (
                  <div
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      backgroundColor: "white",
                      border: "1px solid #ddd",
                      borderRadius: "4px",
                      maxHeight: "200px",
                      overflowY: "auto",
                      zIndex: 1000,
                    }}
                  >
                    {filteredSubjects.map((subject) => (
                      <div
                        key={subject.id}
                        style={{
                          padding: "8px 12px",
                          cursor: "pointer",
                          borderBottom: "1px solid #eee",
                        }}
                        onClick={() => onAddSubject(subject)}
                        onMouseEnter={(e) => {
                          e.target.style.backgroundColor = "#f8f9fa";
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.backgroundColor = "white";
                        }}
                      >
                        {subject.name}
                      </div>
                    ))}
                    {newItemText.trim() && (
                      <div
                        style={{
                          padding: "8px 12px",
                          cursor: "pointer",
                          backgroundColor: "#e9ecef",
                          fontWeight: "bold",
                        }}
                        onClick={onCreateNewSubject}
                      >
                        + Create new subject: "{newItemText}"
                      </div>
                    )}
                  </div>
                )}
              </div>
              <Form.Select
                value={newItemIsLove}
                onChange={(e) =>
                  onNewItemIsLoveChange(e.target.value === "true")
                }
                style={{ width: "120px" }}
              >
                <option value={true}>Love ❤️</option>
                <option value={false}>Hate 💔</option>
              </Form.Select>
            </div>
            {loveHateItems.length > 0 && (
              <div style={{ marginTop: "10px" }}>
                {loveHateItems.map((lhItem, index) => (
                  <div
                    key={index}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px",
                      backgroundColor: "white",
                      marginBottom: "5px",
                      borderRadius: "4px",
                      border: "1px solid #ddd",
                    }}
                  >
                    <span>
                      {lhItem.isLove ? "❤️" : "💔"}{" "}
                      {lhItem.subject?.name || "Unknown Subject"}
                    </span>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => onRemoveLoveHateItem(index)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            {loveHateItems && loveHateItems.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                }}
              >
                {loveHateItems.map((lhItem, index) => (
                  <div
                    key={index}
                    style={{
                      padding: "8px",
                      backgroundColor: "white",
                      borderRadius: "4px",
                      border: `1px solid ${
                        lhItem.isLove ? "#d4edda" : "#f8d7da"
                      }`,
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span style={{ fontSize: "16px" }}>
                      {lhItem.isLove ? "❤️" : "💔"}
                    </span>
                    <span>
                      {lhItem.subject?.name || "Unknown Subject"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: "#666", textAlign: "center" }}>
                No loves or hates added yet.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
