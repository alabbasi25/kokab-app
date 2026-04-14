// shared/types/user.ts

export type UserRole = 'husband' | 'wife';

export interface KokabUserStats {
  daysTogetherStart: string;
  totalAzkar:        number;
  totalTasks:        number;
  level:             number;
  xp:                number;
}

export interface NotificationSettings {
  azkarMorning:    boolean;
  azkarEvening:    boolean;
  partnerMessages: boolean;
  lateTasks:       boolean;
  capsules:        boolean;
}

export interface SoundSettings {
  ui:            boolean;
  notifications: boolean;
  volume:        number;
}

export interface PrivacySettings {
  defaultVisibility: 'private' | 'visible' | 'shared';
}

export interface UserSettings {
  notifications: NotificationSettings;
  sounds:        SoundSettings;
  privacy:       PrivacySettings;
}

export interface KokabUser {
  id:               string;
  name:             string;
  role:             UserRole;
  avatar:           string | null;
  partnerId:        string | null;
  partnerConnected: boolean;
  coupleId?:        string;
  inviteCode:       string;
  theme:            'galaxy' | 'rose' | 'ocean' | 'golden';
  language:         string;
  fcmToken:         string | null;
  lastSeen:         string;
  birthdate:        string | null;
  marriageDate:     string | null;
  settings:         UserSettings;
  stats:            KokabUserStats;
  createdAt:        string;
}
