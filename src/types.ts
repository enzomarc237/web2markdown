export interface ScrapedContent {
  id: string;
  url: string;
  title: string;
  markdown: string;
  createdAt: number;
  folderId?: string;
}

export interface Folder {
  id: string;
  name: string;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
}
