import { ContentLibraryRepository } from "../../repositories/contentLibrary/ContentLibraryRepository";

export interface ContentLibraryRepositories {
  contentLibraryRepo: ContentLibraryRepository;
}

export function buildContentLibraryRepositories(): ContentLibraryRepositories {
  return { contentLibraryRepo: new ContentLibraryRepository() };
}
