import rasenganAvatar from '../assets/images/avatar_rasengan_teacher_1795083999917.jpg';

export interface MenuShellTint {
  id: string;
  label: string;
  toneName: string;
  light: string;
  dark: string;
}

export const MENU_SHELL_TINTS: Record<string, MenuShellTint> = {
  utilities: {
    id: 'utilities',
    label: '1. Utilities',
    toneName: 'Whisper Lavender',
    light: '#ECE7FF',
    dark: '#382F63',
  },
  datadisplay: {
    id: 'datadisplay',
    label: '2. Data Display',
    toneName: 'Whisper Sky',
    light: '#E4F0FF',
    dark: '#233A57',
  },
  dataentry: {
    id: 'dataentry',
    label: '3. Data Entry',
    toneName: 'Blush Mist',
    light: '#FCEAF1',
    dark: '#57263A',
  },
  feedback: {
    id: 'feedback',
    label: '4. Feedback',
    toneName: 'Warm Cream',
    light: '#FDF2E4',
    dark: '#543C20',
  },
  tables: {
    id: 'tables',
    label: '5. Tables',
    toneName: 'Soft Mint',
    light: '#E4F6EE',
    dark: '#1F4838',
  },
  charts: {
    id: 'charts',
    label: '6. Charts',
    toneName: 'Pale Periwinkle',
    light: '#E9ECFF',
    dark: '#2D3461',
  },
  maps: {
    id: 'maps',
    label: '7. Maps',
    toneName: 'Ice Cyan',
    light: '#E3F4F8',
    dark: '#1F444D',
  },
  navigation: {
    id: 'navigation',
    label: '8. Navigation',
    toneName: 'Pale Violet',
    light: '#F1E9FE',
    dark: '#402B5C',
  },
  behavioral: {
    id: 'behavioral',
    label: '9. Behavioral',
    toneName: 'Soft Peach',
    light: '#FDECE6',
    dark: '#542F25',
  },
  layout: {
    id: 'layout',
    label: '10. Layout',
    toneName: 'Cool Mist',
    light: '#E9EEF5',
    dark: '#2F3847',
  },
  authstate: {
    id: 'authstate',
    label: '11. Auth & State',
    toneName: 'Pale Sage',
    light: '#ECF6E6',
    dark: '#2D4725',
  },
  mobilekit: {
    id: 'mobilekit',
    label: '12. Mobile Kit',
    toneName: 'Soft Orchid',
    light: '#F7E9FB',
    dark: '#4D2754',
  },
};

export const MENU_SHELL_TINT_LIST: MenuShellTint[] = Object.values(MENU_SHELL_TINTS);

/**
 * Ultra-light radial/diagonal fade masks into pure surface white/slate
 * so the sidebar tint stays airy and non-distracting during menu switches.
 */
export const SHELL_TINT_MASK_LIGHT =
  'linear-gradient(135deg, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.14) 22%, rgba(0,0,0,0) 46%)';

export const SHELL_TINT_MASK_DARK =
  'linear-gradient(135deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.09) 22%, rgba(0,0,0,0) 46%)';

export const WORKSPACE_SHELL_TINTS: Record<string, MenuShellTint> = {
  home: {
    id: 'home',
    label: 'Home',
    toneName: 'Whisper Lavender',
    light: '#ECE7FF',
    dark: '#382F63',
  },
  library: {
    id: 'library',
    label: 'Library',
    toneName: 'Whisper Sky',
    light: '#E4F0FF',
    dark: '#233A57',
  },
  workspace: {
    id: 'workspace',
    label: 'Workspace',
    toneName: 'Pale Violet',
    light: '#F1E9FE',
    dark: '#402B5C',
  },
  servolution: {
    id: 'servolution',
    label: 'Servolution',
    toneName: 'Blush Mist',
    light: '#FCEAF1',
    dark: '#57263A',
  },
  'live-camera': {
    id: 'live-camera',
    label: 'Live Camera',
    toneName: 'Ice Cyan',
    light: '#E3F4F8',
    dark: '#1F444D',
  },
  development: {
    id: 'development',
    label: 'Development',
    toneName: 'Pale Periwinkle',
    light: '#E9ECFF',
    dark: '#2D3461',
  },
  'technical-support': {
    id: 'technical-support',
    label: 'Technical Support',
    toneName: 'Warm Cream',
    light: '#FDF2E4',
    dark: '#543C20',
  },
  'editing-project': {
    id: 'editing-project',
    label: 'Editing Project',
    toneName: 'Soft Peach',
    light: '#FDECE6',
    dark: '#542F25',
  },
  calendar: {
    id: 'calendar',
    label: 'Calendar',
    toneName: 'Soft Mint',
    light: '#E4F6EE',
    dark: '#1F4838',
  },
  'hdd-list': {
    id: 'hdd-list',
    label: 'HDD List',
    toneName: 'Cool Mist',
    light: '#E9EEF5',
    dark: '#2F3847',
  },
  'user-manager': {
    id: 'user-manager',
    label: 'User Manager',
    toneName: 'Soft Orchid',
    light: '#F7E9FB',
    dark: '#4D2754',
  },
  'data-manager': {
    id: 'data-manager',
    label: 'Data Manager',
    toneName: 'Pale Sage',
    light: '#ECF6E6',
    dark: '#2D4725',
  },
  'file-manager': {
    id: 'file-manager',
    label: 'File Manager',
    toneName: 'Soft Mint',
    light: '#E4F6EE',
    dark: '#1F4838',
  },
};

export const SERVOLUTION_SHELL_TINTS: Record<string, MenuShellTint> = {
  overview: MENU_SHELL_TINTS.utilities,
  materials: MENU_SHELL_TINTS.datadisplay,
  prep: MENU_SHELL_TINTS.tables,
  attendance: MENU_SHELL_TINTS.maps,
  exams: MENU_SHELL_TINTS.dataentry,
  assignments: MENU_SHELL_TINTS.feedback,
  livequiz: MENU_SHELL_TINTS.behavioral,
  schedule: MENU_SHELL_TINTS.authstate,
  students: MENU_SHELL_TINTS.charts,
  trainers: MENU_SHELL_TINTS.mobilekit,
  analytics: MENU_SHELL_TINTS.navigation,
  reports: MENU_SHELL_TINTS.layout,
  settings: MENU_SHELL_TINTS.layout,
};

export const EDITING_PROJECT_SHELL_TINTS: Record<string, MenuShellTint> = {
  overview: MENU_SHELL_TINTS.utilities,
  project_manager: MENU_SHELL_TINTS.dataentry,
  kanban_video: MENU_SHELL_TINTS.datadisplay,
  gantt: MENU_SHELL_TINTS.maps,
  tasks: MENU_SHELL_TINTS.tables,
  calendar: MENU_SHELL_TINTS.authstate,
  workload: MENU_SHELL_TINTS.feedback,
  crew: MENU_SHELL_TINTS.mobilekit,
  analytics: MENU_SHELL_TINTS.charts,
  settings: MENU_SHELL_TINTS.layout,
};

export const PROFILE_SHELL_TINT: MenuShellTint = {
  id: 'profile',
  label: 'Account Profile',
  toneName: 'Soft Slate',
  light: '#ECEEF6',
  dark: '#2D3343',
};

export interface UserProfileData {
  name: string;
  role: string;
  initials: string;
  email: string;
  department: string;
  location: string;
  timezone: string;
  bio: string;
  followers: number;
  projects: number;
  verified: boolean;
  avatarSrc: string;
}

export const USER_PROFILE: UserProfileData = {
  name: 'Rasengan',
  role: 'Teacher',
  initials: 'RS',
  email: 'rasengan@multimedia.gms',
  department: 'Multimedia & Servolution',
  location: 'Surabaya, Indonesia',
  timezone: 'Asia/Jakarta (WIB)',
  bio: 'Berkomitmen merancang pengalaman digital dan pelayanan multimedia yang mulus, konsisten, dan berdampak.',
  followers: 416,
  projects: 54,
  verified: true,
  avatarSrc: rasenganAvatar,
};
