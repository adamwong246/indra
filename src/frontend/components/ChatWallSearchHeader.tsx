import React from "react";
import { SearchForm } from "../UI/SearchForm";

interface ChatWallSearchHeaderProps {
  context: string;
  onSearch: (queryOrResults: any) => void;
}

export function ChatWallSearchHeader({ context, onSearch }: ChatWallSearchHeaderProps) {
  const shouldShowSearch = [
    "profile",
    "feed",
    "search",
    "friends",
    "blocked",
    "following",
    "subject"
  ].includes(context);

  if (!shouldShowSearch) {
    return null;
  }

  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        backgroundColor: "white",
        borderBottom: "1px solid #ddd",
        height: '80px',
      }}
    >
      <SearchForm onSearch={onSearch} context={context} />
    </div>
  );
}
