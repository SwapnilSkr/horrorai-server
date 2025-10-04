export interface GoogleProfile {
  id: string;
  emails: Array<{
    value: string;
    verified: boolean;
  }>;
  photos: Array<{
    value: string;
  }>;
  name?: {
    familyName: string;
    givenName: string;
  };
  displayName?: string;
}

export interface GoogleUserInfo {
  id: string;
  email: string;
  picture?: string;
  name?: string;
}
