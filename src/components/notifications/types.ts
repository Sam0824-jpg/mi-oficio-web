export type NotificationItem = {
  id: number;
  title: string;
  message: string;
  type: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export type NotificationFilter = "all" | "unread";
