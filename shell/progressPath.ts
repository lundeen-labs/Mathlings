// Firestore document path for a player's synced progress.
// A document path must have an even number of segments (collection/doc pairs):
// users/{uid}/state/progress -> users (collection), uid (doc), state (collection), progress (doc).
export function progressDocSegments(uid: string): [string, string, string, string] {
  return ["users", uid, "state", "progress"];
}
