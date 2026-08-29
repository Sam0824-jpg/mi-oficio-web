export type FeedPost = {
  id: number;
  content: string;
  imageUrl?: string;
  images?: string[];
  createdAt: string;
  authorId: number;
  priority?: number;
  oficio?: {
    id: number;
    titulo: string;
    logo?: string;
    localidad?: string;
    estado?: string;
  };
  author: {
    name: string;
    oficios: { titulo: string }[];
  };
  savedBy?: { userId: number }[];
};
