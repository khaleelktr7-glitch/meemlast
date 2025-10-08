export interface Result {
  id: string;
  created_at: string;
  category: string;
  event: string;
  participant: string;
  school: string;
  position: number;
  year: string;
  result_number: number;
  poster_url_1?: string | null;
  poster_url_2?: string | null;
  poster_url_3?: string | null;
  poster_url_4?: string | null;
  poster_url_5?: string | null;
}

export interface Team {
  id: string;
  created_at: string;
  name: string;
  points: number;
}

export interface GalleryItem {
    id: string;
    created_at: string;
    title: string;
    description: string;
    category: string;
    image_url: string;
    photographer: string;
    views: number;
    isDownloadLink?: boolean;
}

export interface NewsItem {
  id: string;
  created_at: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  category: string;
  image_url: string;
  is_featured: boolean;
  status: 'published' | 'draft';
  views: number;
}

export interface ContactMessage {
    id: string;
    created_at: string;
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
    status: 'unread' | 'read' | 'replied';
}

export interface AboutContent {
    id: number;
    section: 'mission' | 'vision' | 'history';
    content: string;
    updated_at: string;
}

export interface TeamMember {
    id: string;
    created_at: string;
    name: string;
    position: string;
    bio: string;
    image_url: string;
}

export interface HomepageBackground {
  id: string;
  created_at: string;
  type: 'image' | 'video';
  url: string;
  is_active: boolean;
}

export interface SiteSetting {
  key: string;
  value: string | null;
}
