/** What pruneNativeAudio removed for one platform. */
export interface PrunedPlatform {
  platform: "android" | "ios";
  files: string[];
  bytes: number;
}

/** Remove each native app's unneeded narration and music encodings, and all music while the soundscape is off (see prune-native-audio.mjs). */
export function pruneNativeAudio(root: string, log?: (line: string) => void, soundscape?: boolean): PrunedPlatform[];

/** Whether core/constants.ts switches the music and sound effects on for everyone. */
export function soundscapeEnabled(root: string): boolean;
