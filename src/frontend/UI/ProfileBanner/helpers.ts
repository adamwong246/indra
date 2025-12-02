export function getRelationshipSummary(relationship: string): string {
  switch (relationship) {
    case "friends":
      return "Friends";
    case "following":
      return "Following";
    case "followed-by":
      return "Follows you";
    case "blocked":
      return "Blocked";
    case "blocked-by":
      return "Blocked by user";
    default:
      return "Not connected";
  }
}
