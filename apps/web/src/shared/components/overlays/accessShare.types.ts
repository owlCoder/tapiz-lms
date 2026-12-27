export interface AccessShare {
  assistantId: number;
  name: string;
  email: string;
  permissionLabel: string;
}

export interface AccessShareLabels {
  title: string;
  subtitle: string;
  sharedWith: string;
  noShares: string;
  loading: string;
  loadError: string;
  member: string;
  choose: string;
  permission: string;
  confirm: string;
  cancel: string;
  remove: string;
  hint?: string;
}
