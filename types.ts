
export interface PoseConfig {
  theme: string;
  style: string;
  background: string;
  lighting: string;
  props: string;
}

export interface GeneratedPose {
  id: number;
  label: string;
  imageUrl: string;
  prompt: string;
}

export enum AppStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
