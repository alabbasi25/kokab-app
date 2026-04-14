// shared/types/privacy.ts
export type VisibilityMode = 'private' | 'visible' | 'shared';

export interface PrivacyItem {
  visibility: VisibilityMode;
  ownerId: string;
  sharedWith?: string;
  partnerApproved?: boolean;
  sharedAt?: number;
}
