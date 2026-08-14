import { ContentLibraryService } from "../../../Application/services/contentLibrary/ContentLibraryService";
import type { IContentLibraryService } from "../../../Domain/services/contentLibrary/IContentLibraryService";
import type { AppRepositories } from "../repositories";

export interface ContentLibraryServices {
  contentLibraryService: IContentLibraryService;
}

export function buildContentLibraryServices(repositories: AppRepositories): ContentLibraryServices {
  return { contentLibraryService: new ContentLibraryService(repositories.contentLibraryRepo) };
}
