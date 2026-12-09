import { VideoPost, HubCategory } from "./tavisData";

export function generateInfiniteVideoBatch(
  _page: number,
  _targetLang: string,
  _existingIds: Set<string>,
  _category?: HubCategory,
  _region?: string
): VideoPost[] {
  return [];
}

export function searchCatalogVideos(
  _query: string,
  _targetLang: string,
  _basePosts: VideoPost[]
): VideoPost[] {
  return [];
}
