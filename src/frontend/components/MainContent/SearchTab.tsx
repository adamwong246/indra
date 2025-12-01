import React from "react";
import { SearchForm } from "./../../UI/SearchForm";
import { SearchResults } from "./SearchResults";

interface SearchTabProps {
  onSearch: (results: any[]) => void;
  searchResults: any[];
  onItemClick: (item: any) => void;
}

export const SearchTab: React.FC<SearchTabProps> = ({
  onSearch,
  searchResults,
  onItemClick,
}) => {
  const handleItemClick = (result: any) => {
    if (result.type === "user") {
      onItemClick({
        type: "user",
        uid: result.data.uid,
        name: result.data.name,
      });
    } else if (result.type === "subject") {
      onItemClick({
        type: "subject",
        uid: result.data.id,
        name: result.data.name,
      });
    } else {
      alert(`Post: ${result.data.text}`);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2 style={{ marginBottom: "20px", color: "#333" }}>
        🔍 Search Everything
      </h2>
      <p style={{ marginBottom: "30px", color: "#666" }}>
        Use the search bar below to find users, posts, and subjects across the
        platform.
      </p>
      <SearchForm onSearch={onSearch} context="search" />
      <SearchResults results={searchResults} onItemClick={handleItemClick} />
      <div
        style={{
          marginTop: "40px",
          padding: "20px",
          backgroundColor: "#f8f9fa",
          borderRadius: "5px",
        }}
      >
        <h5>About Search</h5>
        <p style={{ margin: 0, color: "#666" }}>
          Search across all users, posts, and subjects in the platform. You can
          find people to connect with, interesting discussions, and topics to
          explore.
        </p>
      </div>
    </div>
  );
};
